// ABOUTME: Tests kali/mux.js, the page's end of the terminal multiplexer, with a fake emulator: frame parsing with 0xA5
// ABOUTME: bytes in payloads, junk before frames, stale half-frames, acknowledged multi-frame saves. Run: node kali-src/test-mux-page.mjs
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const here = dirname(fileURLToPath(import.meta.url));
const sandbox = { module: { exports: {} }, TextEncoder, TextDecoder, setTimeout, clearTimeout, Uint8Array, Map, Promise };
vm.runInNewContext(readFileSync(resolve(here, "../kali/mux.js"), "utf8"), sandbox);
const { TerminalMux, TYPE, check, crc32 } = sandbox.module.exports;

let failures = 0;
const ok = (label, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${label}`);
  if (!pass) failures++;
};

function fakeEmulator() {
  const sent = [];
  let listener = null;
  return {
    sent,
    add_listener: (name, fn) => { if (name === "serial0-output-byte") listener = fn; },
    serial_send_bytes: (port, bytes) => sent.push(...bytes),
    emit: (bytes) => { for (const b of bytes) listener(b); },
  };
}

function frame(type, id, payload) {
  const bytes = typeof payload === "string" ? new TextEncoder().encode(payload) : payload;
  return [0xa5, type, id, bytes.length >> 8, bytes.length & 0xff, check(type, id, bytes.length), ...bytes];
}

// Parses the frames the page sent, so a test can see what reached the box.
function parseSent(bytes) {
  const frames = [];
  for (let i = 0; i < bytes.length;) {
    const length = (bytes[i + 3] << 8) | bytes[i + 4];
    frames.push({ type: bytes[i + 1], id: bytes[i + 2], payload: bytes.slice(i + 6, i + 6 + length) });
    i += 6 + length;
  }
  return frames;
}

let clock = 0;
let instructions = 0;
const emu = fakeEmulator();
const got = {};
const mux = new TerminalMux(emu, { data: (id, bytes) => { got[id] = [...(got[id] || []), ...bytes]; } }, () => clock, () => instructions);

// Output containing the marker byte everywhere, longer than one frame, delivered one byte at a time.
const output = Array.from({ length: 5000 }, (_, i) => (i % 3 === 0 ? 0xa5 : i % 256));
for (let start = 0; start < output.length; start += 2048) emu.emit(frame(TYPE.DATA, 4, output.slice(start, start + 2048)));
ok("0xA5 bytes inside output, over several frames, arrive intact", JSON.stringify(got[4]) === JSON.stringify(output));

// Junk, including a false marker with a bad check and a huge length, must not swallow the next frame.
got[5] = [];
emu.emit([0x00, 0xa5, 2, 5, 0xff, 0xff, 0x00, 0x11, 0xa5, 0xa5]);
emu.emit(frame(TYPE.DATA, 5, "after junk"));
ok("junk with false markers does not swallow the next frame", new TextDecoder().decode(new Uint8Array(got[5])) === "after junk");

// A half frame (as left by a machine saved mid-frame) is dropped after a second of silence the guest lived through.
got[6] = [];
emu.emit(frame(TYPE.DATA, 6, "lost").slice(0, 8));
clock += 1500;
instructions += 50000000;
emu.emit(frame(TYPE.DATA, 6, "kept"));
ok("a stale half frame is dropped, the next frame arrives", new TextDecoder().decode(new Uint8Array(got[6])) === "kept");

// A pause of the page's own thread pauses the guest too: the frame in flight is not stale and must survive it.
got[7] = [];
const paused = frame(TYPE.DATA, 7, "whole after a pause");
emu.emit(paused.slice(0, 9));
clock += 5000;
instructions += 1000;
emu.emit(paused.slice(9));
ok("a frame split by a pause of the page (guest paused too) arrives whole", new TextDecoder().decode(new Uint8Array(got[7])) === "whole after a pause");

// A save of 300 KB goes as WRITE frames of at most 2048 bytes, no more than 8 ahead of the box's acknowledgements,
// then one WRITE_END carrying the length and CRC-32 of everything sent, all with the same id.
const big = new Uint8Array(300000).map((_, i) => (i % 5 === 0 ? 0xa5 : i % 251));
emu.sent.length = 0;
const answer = mux.writeFile("/home/kali/big.bin", big, { stallMs: 1000 });
const firstBurst = parseSent(emu.sent);
ok("before any acknowledgement only 8 frames are sent", firstBurst.length === 8 && firstBurst.every((f) => f.type === TYPE.WRITE));
const saveId = firstBurst[0].id;
let acksSent = 0;
let neverAhead = true;
while (!parseSent(emu.sent).some((f) => f.type === TYPE.WRITE_END) && acksSent < 1000) {
  emu.emit(frame(TYPE.WRITE_ACK, saveId, ""));
  acksSent += 1;
  if (parseSent(emu.sent).filter((f) => f.type === TYPE.WRITE).length - acksSent > 8) neverAhead = false;
}
const sentFrames = parseSent(emu.sent);
const writes = sentFrames.filter((f) => f.type === TYPE.WRITE);
const end = sentFrames.filter((f) => f.type === TYPE.WRITE_END);
const joined = writes.flatMap((f) => [...f.payload]);
const headLength = "/home/kali/big.bin\n".length;
ok("frames never run more than 8 ahead of the acknowledgements", neverAhead);
ok("a 300 KB save is split into frames of at most 2048 bytes", writes.length > 100 && writes.every((f) => f.payload.length <= 2048));
ok("WRITE_END goes once, after the last acknowledgement, with the same id", end.length === 1 && acksSent === writes.length
  && writes.every((f) => f.id === end[0].id));
ok("the frames rebuild the file exactly", joined.length === headLength + big.length
  && joined.slice(headLength).every((b, i) => b === big[i]));
ok("WRITE_END carries the length and CRC-32 of what was sent",
  new TextDecoder().decode(new Uint8Array(end[0].payload)) === `${joined.length} ${crc32(new Uint8Array(joined)).toString(16)}`);
ok("the CRC-32 gives the standard check value", crc32(new TextEncoder().encode("123456789")) === 0xcbf43926);
emu.emit(frame(TYPE.WROTE, end[0].id, ""));
ok("the box's empty answer resolves the save as success", (await answer) === "");

// A save for an editor that root opened says so at the end, and only then.
emu.sent.length = 0;
const rootSave = mux.writeFile("/etc/hosts", new TextEncoder().encode("127.0.0.1 localhost\n"), { asRoot: true, stallMs: 1000 });
const rootId = parseSent(emu.sent)[0].id;
emu.emit(frame(TYPE.WRITE_ACK, rootId, ""));
const rootEnd = parseSent(emu.sent).find((f) => f.type === TYPE.WRITE_END);
ok("a root editor's save ends with \"root\", a kali one does not", new TextDecoder().decode(new Uint8Array(rootEnd.payload)).endsWith(" root")
  && !new TextDecoder().decode(new Uint8Array(end[0].payload)).includes("root"));
emu.emit(frame(TYPE.WROTE, rootId, ""));
await rootSave;

// A box that stops acknowledging part way must not look like a successful save, and no WRITE_END goes out.
emu.sent.length = 0;
const stalled = mux.writeFile("/y", new Uint8Array(40000), { stallMs: 50 });
emu.emit(frame(TYPE.WRITE_ACK, parseSent(emu.sent)[0].id, ""));
ok("a save the box stops acknowledging fails", (await stalled) === "The machine did not answer."
  && !parseSent(emu.sent).some((f) => f.type === TYPE.WRITE_END));

// A box that never answers must not look like a successful save.
const silent = await mux.writeFile("/x", new Uint8Array(1), { stallMs: 50 });
ok("no answer resolves to a failure message, not success", silent === "The machine did not answer.");

// polkit: the box asks for the Authenticate dialog, the page answers with the password or a cancel, and the box says
// whether it was right.
const asked = [];
mux.handlers.polkit = (id, message) => asked.push(["ask", id, message]);
mux.handlers.polkitRetry = (id) => asked.push(["retry", id]);
mux.handlers.polkitDone = (id) => asked.push(["done", id]);
emu.emit(frame(TYPE.POLKIT_ASK, 7, "Authentication is required to start 'ssh.service'."));
emu.emit(frame(TYPE.POLKIT_RETRY, 7, ""));
emu.emit(frame(TYPE.POLKIT_DONE, 7, ""));
ok("the box's polkit request, retry and done reach the page", JSON.stringify(asked)
  === JSON.stringify([["ask", 7, "Authentication is required to start 'ssh.service'."], ["retry", 7], ["done", 7]]));
emu.sent.length = 0;
mux.polkitAnswer(7, "kali\npass");
mux.polkitAnswer(8, null);
const answers = parseSent(emu.sent).map((f) => [f.type, f.id, new TextDecoder().decode(new Uint8Array(f.payload))]);
ok("a password goes back whole, newlines included, and a cancel is a word of its own",
  JSON.stringify(answers) === JSON.stringify([[TYPE.POLKIT_ANSWER, 7, "password\nkali\npass"], [TYPE.POLKIT_ANSWER, 8, "cancel"]]));

// refresh waits for the box's answer, and a box that never answers is a failure.
emu.sent.length = 0;
const refreshed = mux.refresh(1000);
const refreshFrame = parseSent(emu.sent)[0];
emu.emit(frame(TYPE.SYNCED, refreshFrame.id, ""));
ok("refresh sends REFRESH and resolves true on the box's answer", refreshFrame.type === TYPE.REFRESH && (await refreshed) === true);
ok("refresh with no answer resolves false", (await mux.refresh(50)) === false);

// The network card's link: the box's answer is passed on, empty for done or its reason, and silence is a failure.
const text = (bytes) => new TextDecoder().decode(new Uint8Array(bytes));
emu.sent.length = 0;
const down = mux.setLink(false, 1000);
const downFrame = parseSent(emu.sent)[0];
emu.emit(frame(TYPE.LINKED, downFrame.id, ""));
ok("setLink(false) sends LINK down and resolves empty when the box has done it", downFrame.type === TYPE.LINK && text(downFrame.payload) === "down" && (await down) === "");
emu.sent.length = 0;
const up = mux.setLink(true, 1000);
const upFrame = parseSent(emu.sent)[0];
emu.emit(frame(TYPE.LINKED, upFrame.id, "RTNETLINK answers: Operation not permitted"));
ok("setLink(true) sends LINK up and resolves to the box's reason when it could not", text(upFrame.payload) === "up" && (await up) === "RTNETLINK answers: Operation not permitted");
ok("setLink with no answer resolves to a failure, never to success", (await mux.setLink(true, 50)) === "The machine did not answer.");

// A file read through the box: "ok <length>", a newline, then the bytes over several frames, as the box's send()
// cuts them; marker bytes inside are data. An error, a short answer and silence are errors, never an empty file.
const encode = (string) => [...new TextEncoder().encode(string)];
const fileBytes = Array.from({ length: 5000 }, (_, i) => (i % 5 === 0 ? 0xa5 : (i * 7) % 256));
emu.sent.length = 0;
const reading = mux.readFile("/tmp/notes.txt");
const readFrame = parseSent(emu.sent)[0];
const whole = [...encode(`ok ${fileBytes.length}\n`), ...fileBytes];
for (let start = 0; start < whole.length; start += 2048) emu.emit(frame(TYPE.FILE, readFrame.id, whole.slice(start, start + 2048)));
const read = await reading;
ok("readFile asks for the path as kali and puts a file sent over three frames back together",
  readFrame.type === TYPE.READ && text(readFrame.payload) === "/tmp/notes.txt\n" && JSON.stringify([...read.bytes]) === JSON.stringify(fileBytes));
emu.sent.length = 0;
const readingAsRoot = mux.readFile("/root/secret", true);
const rootFrame = parseSent(emu.sent)[0];
emu.emit(frame(TYPE.FILE, rootFrame.id, "ok 0\n"));
const empty = await readingAsRoot;
ok("readFile for root says so, and an empty file is an answer of no bytes, not an error", text(rootFrame.payload) === "/root/secret\nroot" && empty.bytes.length === 0 && !empty.error);
emu.sent.length = 0;
const refused = mux.readFile("/etc/shadow");
emu.emit(frame(TYPE.FILE, parseSent(emu.sent)[0].id, "error Permission denied"));
ok("the box's refusal comes back as its reason", JSON.stringify(await refused) === JSON.stringify({ error: "Permission denied" }));
ok("a box that never answers a read is an error", (await mux.requestData(TYPE.READ, TYPE.FILE, "/tmp/x\n", 50)).error === "The machine did not answer.");
emu.sent.length = 0;
const cutShort = mux.requestData(TYPE.READ, TYPE.FILE, "/tmp/y\n", 50);
emu.emit(frame(TYPE.FILE, parseSent(emu.sent)[0].id, "ok 100\nonly this much"));
ok("a file that stops arriving part way is an error, not a short file", (await cutShort).error === "The machine did not answer.");

// A folder's listing through the box: JSON, parsed; anything else is an error.
emu.sent.length = 0;
const listing = mux.list("/tmp");
const listFrame = parseSent(emu.sent)[0];
const listed = JSON.stringify({ self: ["tmp", 0o41777, 60, 5, 0, 0, null], entries: [["a.txt", 0o100644, 3, 6, 1000, 1000, null], ["link", 0o120777, 5, 7, 1000, 1000, "a.txt"]] });
emu.emit(frame(TYPE.LISTED, listFrame.id, `ok ${listed.length}\n${listed}`));
const folder = await listing;
ok("list asks for the folder and returns what it holds", listFrame.type === TYPE.LIST && text(listFrame.payload) === "/tmp\n"
  && folder.self[1] === 0o41777 && folder.entries.length === 2 && folder.entries[1][6] === "a.txt");
emu.sent.length = 0;
const garbled = mux.list("/tmp");
emu.emit(frame(TYPE.LISTED, parseSent(emu.sent)[0].id, "ok 7\nnot json"));
ok("a listing that is not what the box sends is an error", Boolean((await garbled).error));

// polkit's request carries the message and, on a second line, the action's name, for the dialog's Details.
const withAction = [];
mux.handlers.polkit = (id, message, action) => withAction.push([id, message, action]);
emu.emit(frame(TYPE.POLKIT_ASK, 9, "Authentication is required to start 'ssh.service'.\norg.freedesktop.systemd1.manage-units"));
ok("a polkit request gives the page the message and the action", JSON.stringify(withAction)
  === JSON.stringify([[9, "Authentication is required to start 'ssh.service'.", "org.freedesktop.systemd1.manage-units"]]));

console.log(failures ? `RESULT FAIL (${failures})` : "RESULT PASS");
process.exitCode = failures ? 1 : 0;

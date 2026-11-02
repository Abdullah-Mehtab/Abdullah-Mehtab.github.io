// ABOUTME: Tests kali/carry.js, which reads the visitor's home folders out of a machine saved by an earlier build, on
// ABOUTME: the published machine's own saved state and on built states with the cases that matter. Part of npm test.
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import zlib from "node:zlib";

const here = dirname(fileURLToPath(import.meta.url));
const sandbox = { window: {}, TextDecoder, Uint8Array, DataView, Map, JSON, Math, Number, Error, Array };
vm.runInNewContext(readFileSync(resolve(here, "../kali/carry.js"), "utf8"), sandbox);
const { savedFiles } = sandbox.window.KaliCarry;

let failures = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok || !detail ? "" : `: ${detail}`}`);
  if (!ok) failures += 1;
}

// A saved state laid out as v86's save_state writes it: header, info JSON, then 4-byte aligned buffers.
function buildState(fsState, buffers, { magic = 0x86768676, version = 6, slot = 45 } = {}) {
  const infos = [];
  let offset = 0;
  for (const b of buffers) {
    infos.push({ offset, length: b.length });
    offset += (b.length + 3) & ~3;
  }
  const state = [];
  state[slot] = [0, 0, 0, 0, 0, 0, 0, 0, [], fsState];
  const info = new TextEncoder().encode(JSON.stringify({ buffer_infos: infos, state }));
  const start = (16 + info.length + 3) & ~3;
  const out = new Uint8Array(start + offset);
  const head = new DataView(out.buffer);
  head.setUint32(0, magic, true);
  head.setInt32(4, version, true);
  head.setInt32(8, out.length, true);
  head.setInt32(12, info.length, true);
  out.set(info, 16);
  buffers.forEach((b, i) => out.set(b, start + infos[i].offset));
  return out;
}

// Inodes as Inode.get_state stores them: mode, detail, locks, status, size, uid, gid, fid, ctime, atime, mtime, ...
const inode = (mode, detail, { status = 0, size = 0, uid = 1000, gid = 1000, mtime = 1700000000 } = {}) =>
  [mode, detail, [], status, size, uid, gid, 0, mtime, mtime, mtime, 0, 0, 1];
const DIR = 0o40755;
const FILE = 0o100644;
const fsState = [[
  inode(DIR, [[".", 0], ["..", 0], ["home", 1], ["root", 7], ["etc", 9]], { uid: 0, gid: 0 }),
  inode(DIR, [[".", 1], ["..", 0], ["kali", 2]], { uid: 0, gid: 0 }),
  inode(DIR, [[".", 2], ["..", 1], ["notes.txt", 3], ["Projects", 4], ["link", 6], [".bashrc", 8], ["socket", 10], ["empty", 11]]),
  inode(FILE, "", { size: 5 }),
  inode(DIR, [[".", 4], ["..", 2], ["scan.sh", 5]]),
  inode(0o100755, "", { size: 3, mtime: 1700000500 }),
  inode(0o120777, "Projects/scan.sh"),
  inode(0o40700, [[".", 7], ["..", 0], ["secret", 12]], { uid: 0, gid: 0 }),
  inode(FILE, "3198cdeb02.bin.zst", { status: 2, size: 5578 }),
  inode(DIR, [[".", 9], ["..", 0], ["passwd", 13]], { uid: 0, gid: 0 }),
  inode(0o140755, null),
  inode(FILE, ""),
  inode(0o100600, "", { size: 2, uid: 0, gid: 0 }),
  inode(FILE, "", { size: 4, uid: 0, gid: 0 }),
], 14, [["3", { __state_type__: "Uint8Array", buffer_id: 0 }], ["5", { __state_type__: "Uint8Array", buffer_id: 1 }],
  ["12", { __state_type__: "Uint8Array", buffer_id: 2 }], ["13", { __state_type__: "Uint8Array", buffer_id: 3 }]], 0, 0];
// Write grows a file's buffer past its size (by half), so the buffer for notes.txt is longer than the file.
const buffers = [new TextEncoder().encode("hello, extra"), new TextEncoder().encode("ls\n"), new TextEncoder().encode("42"),
  new TextEncoder().encode("root")];

const entries = savedFiles(buildState(fsState, buffers));
const at = (path) => entries?.find((e) => e.path === path);
const text = (e) => (e?.bytes ? new TextDecoder().decode(e.bytes) : null);
check("a built state is read", Array.isArray(entries), String(entries));
check("a written file comes back with only its own bytes", text(at("/home/kali/notes.txt")) === "hello", JSON.stringify(text(at("/home/kali/notes.txt"))));
check("a folder comes before the files in it", entries.findIndex((e) => e.path === "/home/kali/Projects") < entries.findIndex((e) => e.path === "/home/kali/Projects/scan.sh"));
check("a nested file keeps its mode and time", at("/home/kali/Projects/scan.sh")?.mode === 0o100755 && at("/home/kali/Projects/scan.sh")?.mtime === 1700000500);
check("a symbolic link keeps its target", at("/home/kali/link")?.kind === "link" && at("/home/kali/link")?.target === "Projects/scan.sh");
check("a file from the build that was never changed is carried by name, not bytes",
  at("/home/kali/.bashrc")?.kind === "stored" && at("/home/kali/.bashrc")?.hash === "3198cdeb02.bin.zst" && at("/home/kali/.bashrc")?.size === 5578);
check("an empty file the machine made is carried as empty", at("/home/kali/empty")?.kind === "file" && at("/home/kali/empty")?.bytes.length === 0);
check("a socket is left behind", !at("/home/kali/socket"));
check("root's home is carried, with its owner", text(at("/root/secret")) === "42" && at("/root/secret")?.uid === 0 && at("/root/secret")?.mode === 0o100600);
check("the home folders themselves stay as the new build has them", !at("/root") && !at("/home/kali"));
check("nothing outside the home folders is carried", !entries.some((e) => e.path.startsWith("/etc")));
check("carried bytes are copies, not views of the old state", at("/home/kali/notes.txt")?.bytes.buffer.byteLength === 5);

// Failures must be told apart from an empty result: anything unknown is null, never [].
check("a different magic number is refused", savedFiles(buildState(fsState, buffers, { magic: 0x12345678 })) === null);
check("a different state format is refused", savedFiles(buildState(fsState, buffers, { version: 7 })) === null);
check("a state without the filesystem in its slot is refused", savedFiles(buildState(fsState, buffers, { slot: 44 })) === null);
const cut = buildState(fsState, buffers);
check("a cut-off state is refused", savedFiles(cut.subarray(0, 40)) === null);
const missing = [...fsState];
missing[2] = [["3", { __state_type__: "Uint8Array", buffer_id: 9 }]];
check("a file whose bytes are missing is refused, not carried empty", savedFiles(buildState(missing, buffers)) === null);
check("something that is not a state is refused", savedFiles(new Uint8Array(8)) === null && savedFiles("text") === null);
const homeless = [[inode(DIR, [[".", 0], ["..", 0]], { uid: 0, gid: 0 })], 1, [], 0, 0];
const none = savedFiles(buildState(homeless, []));
check("a machine with no home folders gives an empty list, not a failure", Array.isArray(none) && none.length === 0);

// The published machine's own saved state, as a visitor's record would hold it.
const published = resolve(here, "../kali/machine/state.bin.zst");
if (existsSync(published) && typeof zlib.zstdDecompressSync === "function") {
  const real = savedFiles(new Uint8Array(zlib.zstdDecompressSync(readFileSync(published))));
  check("the published machine's state is read", Array.isArray(real) && real.length > 0, String(real?.length));
  const find = (path) => real?.find((e) => e.path === path);
  check("its home folder holds the XDG folders", ["Desktop", "Documents", "Downloads"].every((n) => find(`/home/kali/${n}`)?.kind === "dir"));
  check("its .zshrc is a build file, named by its flat file", /^[0-9a-f]{10}\.bin\.zst$/.test(find("/home/kali/.zshrc")?.hash ?? ""),
    JSON.stringify(find("/home/kali/.zshrc")));
} else {
  check("the published machine's state is present to test against", false, `${published} or zstd support missing`);
}

console.log(failures ? `RESULT FAIL (${failures})` : "RESULT PASS");
process.exit(failures ? 1 : 0);

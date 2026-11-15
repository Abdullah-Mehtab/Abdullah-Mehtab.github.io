// ABOUTME: End-to-end test of the real /kali/ page: boots the saved machine in a headless browser and works the desktop,
// ABOUTME: terminals, editor, file manager, dialogs, polkit, a machine update, the network and its switch, reboot and power off. Run: npm run test:kali (CHROME_PATH required).
// About ten minutes. Screenshots go to KALI_SHOTS (default: .claude-tools/kali-page-test-shots, git-ignored).
import { createHash } from "node:crypto";
import { createReadStream, existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "..");
const shots = process.env.KALI_SHOTS ? resolve(process.env.KALI_SHOTS) : resolve(repo, ".claude-tools", "kali-page-test-shots");
// Pictures from an earlier run would read as this run's, a failed.png above all. Only .png files go: KALI_SHOTS may
// name a folder that holds other things.
mkdirSync(shots, { recursive: true });
for (const name of readdirSync(shots)) if (name.endsWith(".png")) rmSync(resolve(shots, name));
const chrome = process.env.CHROME_PATH;
if (!chrome || !existsSync(chrome)) {
  console.error("Set CHROME_PATH to Chrome or chrome-headless-shell.");
  process.exit(2);
}

// failState: while true, the saved machine's download fails, to test a start that fails in GRUB.
let failState = false;
// networkOff: while true, the manifest is served with the network switch off.
let networkOff = false;
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".wasm": "application/wasm", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml", ".txt": "text/plain", ".woff2": "font/woff2" };
const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  let path = resolve(repo, "." + decodeURIComponent(url.pathname));
  // A 404 with a body: v86 retries 5xx answers quietly, and reports a 4xx through its download-error event.
  // It answers after 3 s, so the failure comes while GRUB is up and has had a key pressed.
  if (failState && url.pathname.endsWith("state.bin.zst")) {
    setTimeout(() => { res.writeHead(404, { "content-type": "text/plain" }); res.end("not found".repeat(100)); }, 3000);
    return;
  }
  try {
    if ((await stat(path)).isDirectory()) path = resolve(path, "index.html");
    if (!path.startsWith(repo) || !(await stat(path)).isFile()) throw new Error();
    res.writeHead(200, { "content-type": types[extname(path)] || "application/octet-stream" });
    if (networkOff && url.pathname.endsWith("machine/manifest.json")) {
      res.end(JSON.stringify({ ...JSON.parse(readFileSync(path, "utf8")), network: "off" }));
      return;
    }
    createReadStream(path).pipe(res);
  } catch { res.writeHead(404); res.end(); }
}).listen(4176, "127.0.0.1");

const profile = resolve(repo, ".claude-tools", "kali-page-test-profile");
rmSync(profile, { recursive: true, force: true });
const browser = await puppeteer.launch({ executablePath: chrome, headless: true, userDataDir: profile, protocolTimeout: 0, defaultViewport: { width: 1440, height: 900 } });
const page = await browser.newPage();
const errors = [];
const dialogs = [];
page.on("pageerror", (e) => errors.push(e.message));
// While the network checks run, the browser reports each fetch a server refused (a site that does not let web pages
// read it, a probed port) as a console error. Those are what the checks ask for, so they are counted apart; any other
// error, or one of these at another time, is a page error.
let networkChecks = false;
const refusals = [];
const isRefusal = (text) => /^Access to fetch at '[^']+' from origin '[^']+' has been blocked by CORS policy/.test(text) || /^Failed to load resource: net::ERR_[A-Z_]+$/.test(text);
page.on("console", (m) => {
  if (m.type() !== "error" || m.text().includes("404")) return;
  (networkChecks && isRefusal(m.text()) ? refusals : errors).push(m.text());
});
page.on("dialog", (d) => { dialogs.push(d.type()); d.accept(); });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (s) => console.log(s);
const check = (label, pass, detail = "") => {
  log(`${pass ? "ok  " : "FAIL"} ${label}${detail ? `: ${detail}` : ""}`);
  if (!pass) throw new Error(label);
};

// Text of the Nth visible terminal on screen (document order), visible rows only: the pane's whole text also holds
// xterm.js's hidden font-measuring element.
const termText = (n) => page.evaluate((i) => {
  const panes = [...document.querySelectorAll(".window:not([hidden]) .terminal-group:not([hidden]) .terminal-pane")];
  const rows = panes[i]?.querySelectorAll(".xterm-rows > div");
  return rows ? [...rows].map((r) => r.textContent).join("\n") : "";
}, n);
const paneCount = () => page.evaluate(() => document.querySelectorAll(".window:not([hidden]) .terminal-group:not([hidden]) .terminal-pane").length);
const lineIs = (n, text) => async () => (await termText(n)).split("\n").some((l) => l.trim() === text);
// Kali's prompt ends its second line with "└─$"; a bare "$" can be the middle of a command still being echoed.
const promptBack = (n) => async () => /└─\$\s*$/.test((await termText(n)).trimEnd() + " ");
const titles = () => page.evaluate(() => [...document.querySelectorAll(".window .titlebar h2")].map((h) => h.textContent));
const visible = (id) => page.$eval(`#${id}`, (e) => !e.hidden);
const dialogTexts = () => page.evaluate(() => [...document.querySelectorAll(".window.is-dialog")].map((w) => w.textContent));
const fileNames = () => page.evaluate(() => [...document.querySelectorAll(".window:not([hidden]) .files-grid span")].map((s) => s.textContent));
const press = async (...keys) => {
  for (const k of keys.slice(0, -1)) await page.keyboard.down(k);
  await page.keyboard.press(keys[keys.length - 1]);
  for (const k of keys.slice(0, -1).reverse()) await page.keyboard.up(k);
};

async function waitUntil(label, fn, seconds) {
  const t0 = Date.now();
  while (Date.now() - t0 < seconds * 1000) {
    if (await fn()) return (Date.now() - t0) / 1000;
    await wait(300);
  }
  throw new Error(`timed out after ${seconds}s: ${label}`);
}

// The prompt that was there before the command must not count as the one after it: while the machine is busy the
// echo can lag (seen: only "clear; c" shown, so the old prompt still ended the screen), so the screen has to change
// first, then show a prompt again.
async function run(n, command, seconds = 120) {
  const before = await termText(n);
  await page.keyboard.type(`${command}\n`);
  await waitUntil(`"${command}" reaches the terminal`, async () => (await termText(n)) !== before, 60);
  await wait(500);
  return waitUntil(`prompt after "${command}"`, promptBack(n), seconds);
}

async function menuItem(windowMatch, menu, item) {
  await page.evaluate((w, m, it) => {
    const win = [...document.querySelectorAll(".window")].find((x) => x.querySelector(".titlebar h2").textContent.includes(w));
    [...win.querySelectorAll(".menubar > div > button")].find((b) => b.textContent === m).click();
    [...win.querySelectorAll(".menubar ul button")].find((b) => b.firstChild.textContent === it).click();
  }, windowMatch, menu, item);
}

async function dialogAnswer(text, button) {
  await waitUntil(`dialog "${text}"`, async () => (await dialogTexts()).some((t) => t.includes(text)), 15);
  await page.evaluate((t, b) => {
    const win = [...document.querySelectorAll(".window.is-dialog")].find((w) => w.textContent.includes(t));
    [...win.querySelectorAll(".dialog-buttons button")].find((x) => x.textContent === b).click();
  }, text, button);
}

async function contextItem(label) {
  await waitUntil(`context menu item "${label}"`, () => page.evaluate((l) => [...document.querySelectorAll("#context-menu button")].some((b) => b.textContent === l), label), 5);
  await page.evaluate((l) => [...document.querySelectorAll("#context-menu button")].find((b) => b.textContent === l).click(), label);
}

async function rightClickFile(name) {
  const handle = await page.evaluateHandle((n) => [...document.querySelectorAll(".window:not([hidden]) .files-grid button")].find((b) => b.textContent === n), name);
  const box = await handle.boundingBox();
  await page.mouse.click(box.x + 20, box.y + 20, { button: "right" });
}

async function clickFile(name, options = {}) {
  const handle = await page.evaluateHandle((n) => [...document.querySelectorAll(".window:not([hidden]) .files-grid button")].find((b) => b.textContent === n), name);
  const box = await handle.boundingBox();
  await page.mouse.click(box.x + 20, box.y + 20, options);
}

// Brings a window forward through its taskbar button. A click on the active window's button minimises it, as in
// Xfce, so an already active window is left alone.
const focusTask = (prefix) => page.evaluate((p) => {
  const win = [...document.querySelectorAll(".window")].find((w) => w.querySelector(".titlebar h2").textContent.includes(p));
  if (win && win.classList.contains("is-active") && !win.hidden) return;
  [...document.querySelectorAll("#tasks button")].find((b) => b.title.includes(p)).click();
}, prefix);

// Kali's greeter asks for the name as well (it lists no users); an unlock already has it, read-only.
async function logIn(password = "kali", user = "kali") {
  if (!(await page.$eval("#login-user", (e) => e.readOnly))) {
    await page.$eval("#login-user", (e) => { e.value = ""; });
    await page.type("#login-user", user);
  }
  await page.$eval("#login-pass", (e) => { e.value = ""; });
  await page.type("#login-pass", password);
  await page.click("#login-button");
}

// Records each terminal search the page makes, with its result and the selection it left.
await page.evaluateOnNewDocument(() => {
  window.__findCalls = [];
  const watch = setInterval(() => {
    if (!window.SearchAddon) return;
    clearInterval(watch);
    const proto = window.SearchAddon.SearchAddon.prototype;
    const original = proto.findNext;
    proto.findNext = function (term, opts) {
      const result = original.call(this, term, opts);
      window.__findCalls.push({ term, result, selection: this._terminal?.getSelection?.(), decorated: Boolean(opts?.decorations) });
      return result;
    };
  }, 5);
});

let failed = false;
try {
  await page.goto("http://127.0.0.1:4176/kali/", { waitUntil: "load" });
  await waitUntil("download size on the power card", () => visible("power-size"), 10);
  check("power card shows the measured download size", /^About \d+ MB to download$/.test(await page.$eval("#power-size", (e) => e.textContent)),
    await page.$eval("#power-size", (e) => e.textContent));
  await page.screenshot({ path: resolve(shots, "1-power.png") });

  // A start that fails while GRUB has the keyboard: the retry must leave the keyboard working.
  failState = true;
  await page.click("#power-button");
  await waitUntil("GRUB screen", () => visible("grub"), 20);
  check("GRUB counts down from Debian's 5 seconds", (await page.$eval("#grub-countdown", (e) => e.textContent)) === "Booting in 5 seconds");
  await page.screenshot({ path: resolve(shots, "2-grub.png") });
  await page.keyboard.press("ArrowDown");
  await waitUntil("the failed start is reported", () => page.$eval("#boot-error", (e) => !e.hidden), 100);
  failState = false;
  // Start fresh deletes the saved machine, so its first press only says so.
  await page.click("#boot-fresh");
  check("Start fresh asks before deleting the saved machine", await page.$eval("#boot-fresh-note", (e) => !e.hidden)
    && await page.$eval("#boot-error", (e) => !e.hidden));
  await page.click("#boot-retry");
  await waitUntil("login screen after Try again", () => visible("login"), 120);
  await page.click("#login-pass");
  await page.keyboard.type("typed");
  check("after a failed start and Try again, the keyboard reaches the password box", (await page.$eval("#login-pass", (e) => e.value)) === "typed");

  // The greeter's indicators.
  await page.click("#greeter-power");
  const powerItems = await page.evaluate(() => [...document.querySelectorAll("#greeter-menu button")].map((b) => b.textContent));
  check("greeter power menu", powerItems.includes("Restart...") && powerItems.includes("Shut Down..."), powerItems.join(", "));
  await page.keyboard.press("Escape");
  await page.mouse.click(10, 500);

  // Kali 2026's greeter: the name typed into "Enter your username", Enter moves to the password, Cancel starts over;
  // behind it kali-cubes2, Kali's login wallpaper without its logo.
  check("the greeter asks for the name and the password, as Kali 2026's does",
    await page.$eval("#login-user", (e) => e.placeholder === "Enter your username" && !e.readOnly)
    && await page.$eval("#login-pass", (e) => e.placeholder === "Enter your password"));
  await page.$eval("#login-pass", (e) => { e.value = ""; });
  await page.click("#login-user");
  await page.keyboard.type("kali");
  await page.keyboard.press("Enter");
  check("Enter on the name moves to the password", await page.evaluate(() => document.activeElement.id === "login-pass"));
  await page.click("#login-cancel");
  check("Cancel clears the name and goes back to it", await page.evaluate(() => document.getElementById("login-user").value === ""
    && document.activeElement.id === "login-user"));
  const loginWallpaper = await page.evaluate(async () => {
    const url = getComputedStyle(document.getElementById("login")).backgroundImage.match(/url\("?(.*?)"?\)/)?.[1];
    if (!url) return "";
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => {});
    return `${url.split("/").pop()} ${img.naturalWidth}x${img.naturalHeight}`;
  });
  check("the login screen shows Kali's kali-cubes2 wallpaper", loginWallpaper === "kali-cubes2.jpg 1920x1080", loginWallpaper);

  await logIn("wrong");
  await waitUntil("wrong password answered by the machine", async () => (await page.$eval("#login-error", (e) => e.textContent)).length > 0, 30);
  check("wrong password message", (await page.$eval("#login-error", (e) => e.textContent)) === "Your password is incorrect. Please try again.");
  await page.screenshot({ path: resolve(shots, "3-login.png") });
  const t0 = Date.now();
  await logIn("kali");
  await waitUntil("desktop", () => visible("desktop"), 60);
  log(`right password: desktop in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  await page.screenshot({ path: resolve(shots, "4-desktop.png") });
  const desktopLook = await page.evaluate(() => ({
    icons: [...document.querySelectorAll(".icons > .icon span")].map((s) => s.textContent).join(","),
    wallpaper: getComputedStyle(document.getElementById("desktop")).backgroundImage.includes("kali-cubes.jpg"),
    panel: getComputedStyle(document.querySelector(".panel")).backgroundColor,
  }));
  check("the desktop as Kali 2026 lays it out: Home, File System, Trash on kali-cubes, under a see-through panel",
    desktopLook.icons === "Home,File System,Trash" && desktopLook.wallpaper && desktopLook.panel === "rgba(35, 37, 48, 0.8)", JSON.stringify(desktopLook));

  await page.click('.panel button[data-open="terminal"]');
  await waitUntil("prompt in terminal 1", promptBack(0), 30);
  await run(0, "echo LANG=$LANG; ls /usr/share/wordlists; findmnt -n -o FSTYPE /tmp");
  const t1 = await termText(0);
  check("terminal basics", /^LANG=en_US\.UTF-8$/m.test(t1) && t1.includes("rockyou.txt.gz") && /^tmpfs$/m.test(t1));
  await run(0, "clear; systemctl status ssh | head -3");
  check("systemctl status answers as systemd does", (await termText(0)).includes("Active: inactive (dead)"));

  // Zoom with Ctrl+= changes the terminal's size in columns.
  await press("Control", "Equal");
  await wait(600);
  await run(0, "clear; stty size");
  log(`Ctrl+= zoom: ${(await termText(0)).match(/^(\d+ \d+)$/m)?.[1]} (rows cols, was 24 80)`);
  await press("Control", "Digit0");

  // Tabs, and Alt+number between them.
  await menuItem("kali@kali", "Session", "New Tab");
  await waitUntil("tab bar shows two tabs", () => page.evaluate(() => document.querySelectorAll(".terminal-tabs button").length === 2 && !document.querySelector(".terminal-tabs").hidden), 15);
  await waitUntil("prompt in the new tab", promptBack(0), 30);
  await run(0, "echo tab-two-works");
  await page.screenshot({ path: resolve(shots, "9-tabs.png") });
  await press("Alt", "Digit1");
  await wait(300);
  check("Alt+1 shows the first tab", !(await termText(0)).includes("tab-two-works"));
  await press("Alt", "Digit2");
  await wait(300);
  check("Alt+2 shows the second tab", await lineIs(0, "tab-two-works")());
  await page.keyboard.type("exit\n");
  await waitUntil("exit closes the tab, the bar hides", () => page.evaluate(() => document.querySelectorAll(".terminal-tabs button").length === 1 && document.querySelector(".terminal-tabs").hidden), 20);
  log("ok   tab exit: back to one tab, bar hidden");

  // Split View Left-Right (Ctrl+Shift+R), then Close Subterminal (Ctrl+Shift+E).
  await press("Control", "Shift", "KeyR");
  await waitUntil("two terminals side by side", async () => (await paneCount()) === 2, 10);
  await waitUntil("prompt in the split", promptBack(1), 30);
  await run(1, "echo right-side");
  const sides = await page.evaluate(() => [...document.querySelectorAll(".terminal-split .terminal-pane")].map((p) => Math.round(p.getBoundingClientRect().left)));
  check("Split View Left-Right puts two terminals side by side, each its own shell", sides.length === 2 && sides[1] > sides[0] && await lineIs(1, "right-side")()
    && !(await termText(0)).includes("right-side"));
  await page.screenshot({ path: resolve(shots, "14-split.png") });
  await press("Control", "Shift", "KeyE");
  await waitUntil("back to one terminal", async () => (await paneCount()) === 1, 10);
  log("ok   Close Subterminal");
  await page.click(".xterm");

  // Find in the terminal: QTerminal's bar under the terminal, Match case on and highlights off until chosen.
  await run(0, "echo needle-in-haystack");
  await menuItem("kali@kali", "Actions", "Find...");
  check("the find bar sits inside the terminal's own pane", await page.evaluate(() =>
    Boolean(document.activeElement.closest(".terminal-pane .terminal-find"))));
  await page.keyboard.type("needle");
  await page.keyboard.press("Enter");
  await wait(500);
  // The search's own answer and selection, recorded as it runs: output arriving afterwards can redraw the line and
  // clear the selection, so the screen alone is not a reliable witness.
  const findCall = await page.evaluate(() => window.__findCalls?.[window.__findCalls.length - 1]);
  check("Find finds and selects the match, without highlights by default", Boolean(findCall?.result && findCall.selection === "needle" && !findCall.decorated),
    JSON.stringify(findCall));
  await page.click(".terminal-find [data-find=\"options\"]");
  check("the options menu has QTerminal's three choices, Match case ticked", JSON.stringify(await page.$$eval(".terminal-find .find-menu button",
    (b) => b.map((x) => `${x.textContent}:${x.getAttribute("aria-checked")}`))) === JSON.stringify(["Match case:true", "Regular expression:false", "Highlight all matches:false"]));
  await page.click(".terminal-find [data-option=\"all\"]");
  await page.focus(".terminal-find input");
  await page.keyboard.press("Enter");
  await wait(300);
  const lit = await page.evaluate(() => window.__findCalls?.[window.__findCalls.length - 1]);
  check("with Highlight all matches chosen, the search highlights", Boolean(lit?.result && lit.decorated), JSON.stringify(lit));
  await page.screenshot({ path: resolve(shots, "10-find.png") });
  await page.$eval(".terminal-find input", (e) => { e.value = ""; });
  await page.keyboard.type("NEEDLE");
  await wait(300);
  check("with Match case on, a match in other letters is not found and the field turns red",
    await page.$eval(".terminal-find input", (e) => e.classList.contains("is-missing") && getComputedStyle(e).backgroundColor === "rgb(255, 128, 128)"));
  await page.keyboard.press("Escape");
  check("Esc closes the find bar", await page.$eval(".terminal-find", (e) => e.hidden));

  // Ctrl+Shift+V pastes through the browser's own paste, as Chrome runs it (PasteAndMatchStyle), with no permission to
  // read the clipboard: only writing to it is allowed here, so a paste that asked to read it would fail.
  await browser.defaultBrowserContext().overridePermissions("http://127.0.0.1:4176", ["clipboard-sanitized-write"]);
  await page.evaluate(() => navigator.clipboard.writeText("echo pasted-natively"));
  await page.click(".xterm");
  await page.keyboard.down("Control");
  await page.keyboard.down("Shift");
  await page.keyboard.press("KeyV", { commands: ["PasteAndMatchStyle"] });
  await page.keyboard.up("Shift");
  await page.keyboard.up("Control");
  await page.keyboard.press("Enter");
  await waitUntil("Ctrl+Shift+V pastes into the terminal", lineIs(0, "pasted-natively"), 20);
  log("ok   Ctrl+Shift+V pastes with no clipboard permission prompt");

  // Focus returns to the terminal after Esc closes the menu.
  await page.click("#menu-button");
  await page.keyboard.press("Escape");
  await page.keyboard.type("echo focus-came-back\n");
  await waitUntil("typing reaches the terminal after Esc", lineIs(0, "focus-came-back"), 20);
  log("ok   focus after Esc from the menu returns to the terminal");

  // A 900 KB file through the editor, acknowledged frame by frame and checked by CRC in the machine.
  await run(0, "clear");
  await page.click('.panel button[data-open="editor"]');
  const bigText = Array.from({ length: 18000 }, (_, i) => `line ${String(i).padStart(5, "0")} ${"x".repeat(38)}`).join("\n");
  await page.$eval(".editor", (e, t) => { e.value = t; e.dispatchEvent(new Event("input", { bubbles: true })); }, bigText);
  await page.screenshot({ path: resolve(shots, "7-editor.png") });
  await page.click(".editor");
  await press("Control", "Shift", "KeyS");
  await page.waitForSelector(".is-dialog input");
  // Mousepad's Save As is modal: a second Ctrl+Shift+S brings the same dialog back, never a second one.
  // A corner of the editor the dialog does not cover, then the dialog's own blank space.
  const editorBox = await (await page.$(".editor")).boundingBox();
  await page.mouse.click(editorBox.x + 12, editorBox.y + editorBox.height - 12);
  check("a click on the window under a dialog puts the focus in the dialog",
    await page.evaluate(() => document.activeElement === document.querySelector(".is-dialog input")));
  await page.click(".is-dialog .chooser-files th");
  check("a click on the dialog's blank parts leaves the focus in its field",
    await page.evaluate(() => document.activeElement === document.querySelector(".is-dialog input")),
    await page.evaluate(() => `focus on ${document.activeElement?.outerHTML.slice(0, 60)}`));
  await press("Control", "Shift", "KeyS");
  check("one Save As dialog at a time", (await page.$$(".window.is-dialog")).length === 1);
  check("Save As is GTK's file chooser, with the folder's files", (await page.$$eval(".is-dialog .chooser-files tbody tr", (r) => r.length)) > 3);
  await page.screenshot({ path: resolve(shots, "16-save-as.png") });
  await page.$eval(".is-dialog input", (e) => { e.value = "big-note.txt"; });
  const saveStart = Date.now();
  await page.keyboard.press("Enter");
  await waitUntil("editor saved", async () => (await titles()).some((t) => t === "~/big-note.txt - Mousepad"), 180);
  log(`editor: 900 KB saved in ${((Date.now() - saveStart) / 1000).toFixed(1)} s as "${(await titles()).find((t) => t.includes("Mousepad"))}"`);
  await focusTask("kali@kali");
  await run(0, "clear; md5sum ~/big-note.txt; wc -c < ~/big-note.txt; head -c 30 ~/big-note.txt; echo; tail -c 30 ~/big-note.txt; echo");
  const expected = createHash("md5").update(bigText).digest("hex");
  check("the 900 KB save is whole, byte for byte", (await termText(0)).includes(expected), `expected md5 ${expected}, ${Buffer.byteLength(bigText)} bytes, ends "${bigText.slice(-30)}"`);

  // Save As onto an existing file asks before replacing it.
  await page.click('.panel button[data-open="editor"]');
  await page.click(".editor");
  await page.keyboard.type("short");
  await press("Control", "Shift", "KeyS");
  await page.waitForSelector(".is-dialog input");
  await page.$eval(".is-dialog input", (e) => { e.value = "big-note.txt"; });
  await page.keyboard.press("Enter");
  await dialogAnswer("already exists", "Cancel");
  await focusTask("kali@kali");
  await run(0, "clear; md5sum ~/big-note.txt");
  check("Save As over an existing file asks first; Cancel keeps the file", (await termText(0)).includes(expected));

  // Mousepad's search bar (Ctrl+F) in the 900 KB file: Enter finds and selects the match.
  await focusTask("big-note.txt");
  await press("Control", "KeyF");
  await page.keyboard.type("line 09042");
  await page.keyboard.press("Enter");
  const found = await page.evaluate(() => {
    const area = [...document.querySelectorAll(".window")].find((w) => w.querySelector(".titlebar h2").textContent.includes("big-note")).querySelector(".editor");
    return area.value.slice(area.selectionStart, area.selectionEnd);
  });
  check("the search bar finds and selects the text", found === "line 09042", `selected "${found}"`);
  check("its hits label counts as Mousepad's does", (await page.$eval(".window.is-active .search-hits", (e) => e.textContent)) === "1 of 1 match");
  await page.keyboard.press("Escape");

  // Log Out with unsaved text: the editor asks, and Cancel keeps the session. Asking twice gives one dialog.
  await page.click('.panel button[data-open="logout"]');
  await press("Control", "Alt", "Delete");
  check("Log Out asked for twice opens one dialog", (await page.$$(".window.is-dialog")).length === 1);
  await page.screenshot({ path: resolve(shots, "17-logout.png") });
  await page.click('.logout [data-choice="logout"]');
  await dialogAnswer("Do you want to save the changes before closing?", "Cancel");
  await wait(500);
  check("Log Out with unsaved text asks first; Cancel stays logged in", await visible("desktop") && (await titles()).some((t) => t.startsWith("*Untitled")));
  // Esc cancels a dialog (Find and Replace, Ctrl+R).
  await focusTask("Untitled");
  await press("Control", "KeyR");
  await page.waitForSelector(".is-dialog input");
  check("Ctrl+R opens Mousepad's Find and Replace", (await dialogTexts()).some((t) => t.includes("Replace with:")));
  await page.keyboard.press("Escape");
  await wait(300);
  check("Esc closes a dialog", (await page.$$(".window.is-dialog")).length === 0);
  // Tab types a tab into the text.
  await page.evaluate(() => [...document.querySelectorAll(".window")].find((w) => w.querySelector(".titlebar h2").textContent.startsWith("*Untitled")).querySelector(".editor").focus());
  await page.keyboard.press("Tab");
  check("Tab types a tab in the editor", await page.evaluate(() => document.activeElement.classList.contains("editor") && document.activeElement.value.includes("\t")));
  // Tab on lines indents each of them and Shift+Tab takes it off again, as GtkSourceView does; empty lines stay empty.
  await page.evaluate(() => {
    const area = document.activeElement;
    area.value = "alpha\n\nbeta\ngamma";
    area.setSelectionRange(0, 11);
  });
  await page.keyboard.press("Tab");
  check("Tab on a selection of lines indents each line that has text",
    await page.evaluate(() => document.activeElement.value) === "\talpha\n\n\tbeta\ngamma", JSON.stringify(await page.evaluate(() => document.activeElement.value)));
  await press("Shift", "Tab");
  check("Shift+Tab unindents them", await page.evaluate(() => document.activeElement.value) === "alpha\n\nbeta\ngamma");
  // File > New in Mousepad is a tab in the same window; the tab bar shows only with two.
  await menuItem("*Untitled", "File", "New");
  await waitUntil("a second tab", () => page.evaluate(() => {
    const win = [...document.querySelectorAll(".window")].find((w) => w.querySelector(".editor-tabs") && w.querySelectorAll(".editor-tab").length === 2);
    return Boolean(win && !win.querySelector(".editor-tabs").hidden);
  }), 10);
  log("ok   Mousepad's File > New opens a tab, and the tab bar shows");
  await menuItem("Untitled", "File", "Close Tab");
  await waitUntil("back to one tab, bar hidden", () => page.evaluate(() =>
    [...document.querySelectorAll(".editor-tabs")].every((bar) => bar.hidden)), 10);
  await page.evaluate(() => [...document.querySelectorAll(".window")].find((w) => w.querySelector(".titlebar h2").textContent.startsWith("*Untitled")).querySelector(".close").click());
  await dialogAnswer("Do you want to save the changes before closing?", "Don't Save");
  await waitUntil("untitled editor closed", async () => !(await titles()).some((t) => t.includes("Untitled")), 10);
  for (const win of await page.$$(".window:not(.terminal-window) .titlebar .close")) await win.click().catch(() => {});

  // A Windows-style file (CR LF) keeps its line endings through an edit and a save.
  await focusTask("kali@kali");
  await run(0, "clear; printf 'one\\r\\ntwo\\r\\n' > ~/crlf.txt; cp ~/crlf.txt ~/Desktop/desk-note.txt");
  await page.click('.icon[data-dblopen="home"]', { count: 2 });
  await waitUntil("home listed", async () => (await fileNames()).includes("crlf.txt"), 15);
  await clickFile("crlf.txt", { count: 2 });
  await waitUntil("crlf.txt open", async () => (await titles()).includes("~/crlf.txt - Mousepad"), 15);
  await page.$eval(".editor", (e) => { e.focus(); e.setSelectionRange(e.value.length, e.value.length); });
  await page.keyboard.type("three\n");
  await press("Control", "KeyS");
  await waitUntil("crlf.txt saved", async () => (await titles()).includes("~/crlf.txt - Mousepad"), 30);
  await focusTask("kali@kali");
  // od's characters on one line, its 16-byte rows joined: one\r\ntwo\r\nthree\r\n if every line kept its CR.
  await run(0, "clear; od -An -c ~/crlf.txt | tr -d ' \\n'; echo");
  const od = await termText(0);
  check("CR LF line endings are kept on save", od.split("\n").some((l) => l.trim() === "one\\r\\ntwo\\r\\nthree\\r\\n"), od.split("\n").slice(0, 3).join(" | "));

  // A file with mixed endings opens, as in Mousepad: its first ending is LF, so it is Unix mode and saved as it was.
  await run(0, "clear; printf 'a\\nb\\r\\nc\\n' > ~/mixed.txt; mousepad ~/mixed.txt");
  await waitUntil("mixed.txt open, as a tab beside crlf.txt", async () => (await titles()).includes("~/mixed.txt - Mousepad")
    && await page.evaluate(() => document.querySelectorAll(".window.is-active .editor-tab").length === 2), 15);
  await page.$eval(".window.is-active .editor:not([hidden])", (e) => { e.focus(); e.setSelectionRange(e.value.length, e.value.length); });
  await page.keyboard.type("d\n");
  await press("Control", "KeyS");
  await waitUntil("mixed.txt saved", async () => (await titles()).includes("~/mixed.txt - Mousepad"), 30);
  await focusTask("kali@kali");
  await run(0, "clear; od -An -c ~/mixed.txt | tr -d ' \\n'; echo");
  check("a file with mixed endings keeps every byte it had", await lineIs(0, "a\\nb\\r\\nc\\nd\\n")(), (await termText(0)).split("\n").slice(0, 2).join(" | "));
  // Changed on disk while open: Mousepad asks, on coming back to it, whether to load it again.
  await run(0, "clear; sleep 1; echo changed-outside >> ~/mixed.txt");
  await focusTask("mixed.txt");
  await dialogAnswer("Do you want to reload it from disk?", "Reload");
  await waitUntil("reloaded", () => page.evaluate(() => document.querySelector(".window.is-active .editor:not([hidden])")?.value.endsWith("changed-outside\n")), 15);
  log("ok   a file changed outside the editor is offered again, Reload loads it");

  // A file made from a terminal in ~/Desktop shows on the desktop.
  await waitUntil("desktop icon for desk-note.txt", () => page.evaluate(() => [...document.querySelectorAll("#desktop-files .icon span")].some((s) => s.textContent === "desk-note.txt")), 15);
  log("ok   ~/Desktop files appear on the desktop");

  // thunar and mousepad typed in a terminal open the desktop's windows, with paths taken from the shell's folder.
  await focusTask("kali@kali");
  await run(0, "clear; cd ~/Documents && thunar . && mousepad from-term.txt; cd");
  await waitUntil("thunar . opens Documents", async () => (await titles()).includes("Documents - Thunar"), 20);
  await waitUntil("mousepad opens a new document there", async () => (await titles()).includes("~/Documents/from-term.txt - Mousepad"), 20);
  log("ok   thunar and mousepad from a terminal open their windows");
  await page.evaluate(() => {
    for (const w of document.querySelectorAll(".window")) {
      const t = w.querySelector(".titlebar h2").textContent;
      if (t === "Documents - Thunar" || t === "~/Documents/from-term.txt - Mousepad") w.querySelector(".close").click();
    }
  });

  // File manager: create, rename, copy and paste, Delete key to the Trash, Restore, Properties, Empty Trash.
  await focusTask("kali - Thunar");
  const gridBox = await (await page.$(".window:not([hidden]) .files-grid")).boundingBox();
  await page.mouse.click(gridBox.x + gridBox.width - 30, gridBox.y + gridBox.height - 30, { button: "right" });
  await page.screenshot({ path: resolve(shots, "11-files-menu.png") });
  await contextItem("Create Folder...");
  await page.waitForSelector(".is-dialog input");
  await page.$eval(".is-dialog input", (e) => { e.value = "made-here"; });
  await page.keyboard.press("Enter");
  await waitUntil("new folder listed", async () => (await fileNames()).includes("made-here"), 20);
  await clickFile("made-here");
  await page.keyboard.press("F2");
  await page.waitForSelector(".is-dialog input");
  await page.$eval(".is-dialog input", (e) => { e.value = "renamed-here"; });
  await page.keyboard.press("Enter");
  await waitUntil("F2 renames", async () => (await fileNames()).includes("renamed-here"), 20);
  await clickFile("crlf.txt");
  await press("Control", "KeyC");
  await press("Control", "KeyV");
  await waitUntil("Ctrl+C, Ctrl+V makes a copy named as Thunar does", async () => (await fileNames()).includes("crlf (copy 1).txt"), 20);
  log("ok   copy and paste: crlf (copy 1).txt");
  await clickFile("crlf (copy 1).txt");
  await page.keyboard.down("Control");
  await clickFile("renamed-here");
  await page.keyboard.up("Control");
  check("Ctrl+click selects two items; the statusbar counts them as Thunar does", (await page.$eval(".window:not([hidden]) .files-status", (e) => e.textContent)) === "Selection: 1 folder  |  1 file: 17 bytes",
    await page.$eval(".window:not([hidden]) .files-status", (e) => e.textContent));
  await page.keyboard.press("Delete");
  await waitUntil("Delete moves both to the Trash", async () => !(await fileNames()).includes("renamed-here") && !(await fileNames()).includes("crlf (copy 1).txt"), 20);
  await rightClickFile("crlf.txt");
  await contextItem("Properties...");
  await waitUntil("properties dialog", async () => (await dialogTexts()).some((t) => t.includes("Permissions:") && t.includes("-rw-rw-r--") && t.includes("Size:17 bytesModified")), 10);
  await page.screenshot({ path: resolve(shots, "15-properties.png") });
  await page.keyboard.press("Escape");
  await page.evaluate(() => [...document.querySelectorAll(".window:not([hidden]) .files-places button")].find((b) => b.textContent === "Trash").click());
  await waitUntil("both in the trash", async () => (await fileNames()).includes("renamed-here") && (await fileNames()).includes("crlf (copy 1).txt"), 20);
  await rightClickFile("renamed-here");
  await contextItem("Restore");
  await waitUntil("restored out of the Trash", async () => !(await fileNames()).includes("renamed-here"), 20);
  await page.screenshot({ path: resolve(shots, "6-files.png") });
  const trashBox = await (await page.$(".window:not([hidden]) .files-grid")).boundingBox();
  await page.mouse.click(trashBox.x + trashBox.width - 30, trashBox.y + trashBox.height - 30, { button: "right" });
  await contextItem("Empty Trash");
  await dialogAnswer("Remove all files and folders from the Trash?", "Empty Trash");
  await waitUntil("Trash empty", async () => (await fileNames()).length === 0, 20);
  await focusTask("kali@kali");
  await run(0, "clear; ls -d ~/renamed-here; ls -A ~/.local/share/Trash/files | wc -l");
  check("Restore put the folder back home and Empty Trash emptied it", (await termText(0)).includes("/home/kali/renamed-here") && await lineIs(0, "0")());

  // Thunar: its statusbar with nothing selected, List View, the Bookmarks menu and Make Link.
  await focusTask("Thunar");
  await page.evaluate(() => [...document.querySelectorAll(".window:not([hidden]) .files-places button")].find((b) => b.textContent === "kali").click());
  await waitUntil("home listed again", async () => (await fileNames()).includes("crlf.txt"), 15);
  const homeStatus = await page.$eval(".window:not([hidden]) .files-status", (e) => e.textContent);
  check("with nothing selected the statusbar gives folders, files with their size, and free space",
    /^\d+ folders {2}\| {2}\d+ files: [\d.]+ [KMG]iB \([\d,]+ bytes\) {2}\| {2}Free space: [\d.]+ GiB$/.test(homeStatus), homeStatus);
  // Kali-Dark's location bar: the path from the home folder, with the arrow for the folders above; search finds a file
  // in a folder below by part of its name, and Esc puts the folder back.
  const pathButtons = () => page.$$eval(".window.is-active .files-crumbs button", (b) => b.map((x) => x.textContent || "<"));
  check("the path starts at the home folder, with an arrow for the folders above", (await pathButtons()).join(",") === "<,kali", (await pathButtons()).join(","));
  await page.click(".window.is-active .files-crumbs-more");
  check("the arrow shows the folders above", (await pathButtons()).join(",") === "File System,home,kali", (await pathButtons()).join(","));
  await page.click('.window.is-active [data-go="search"]');
  await page.keyboard.type("desk-no");
  await waitUntil("search results", async () => (await fileNames()).includes("desk-note.txt"), 15);
  check("search finds Desktop/desk-note.txt from the home folder", (await fileNames()).join(",") === "desk-note.txt", (await fileNames()).join(","));
  await page.keyboard.press("Escape");
  await waitUntil("the folder back after Esc", async () => (await fileNames()).includes("crlf.txt"), 15);
  // Thunar counts hidden files too, though the view hides them; the home folder has several (.zshrc, .config...).
  const counted = (homeStatus.match(/^(\d+) folders {2}\| {2}(\d+) files/) || []).slice(1).reduce((s, n) => s + Number(n), 0);
  check("the statusbar counts the folder's hidden items as Thunar does", counted > (await fileNames()).length, `${counted} counted, ${(await fileNames()).length} shown`);
  await menuItem("kali - Thunar", "View", "List View");
  await waitUntil("List View", () => page.evaluate(() => [...document.querySelectorAll(".window.is-active .files-head button")].map((b) => b.textContent.replace(/ .$/, "")).join(",") === "Name,Size,Type,Date Modified"), 10);
  await page.screenshot({ path: resolve(shots, "18-list-view.png") });
  await menuItem("kali - Thunar", "View", "Icon View");
  await page.evaluate(() => [...document.querySelectorAll(".window.is-active .menubar > div > button")].find((b) => b.textContent === "Bookmarks").click());
  const marks = await page.evaluate(() => [...document.querySelectorAll(".window.is-active .menubar > div.is-open ul button")].map((b) => b.firstChild.textContent));
  check("the Bookmarks menu has Add Bookmark and the GTK bookmarks for the XDG folders",
    JSON.stringify(marks) === JSON.stringify(["Add Bookmark", "Documents", "Downloads", "Music", "Pictures", "Videos"]), marks.join(", "));
  await page.keyboard.press("Escape");
  await clickFile("crlf.txt");
  await menuItem("kali - Thunar", "Edit", "Make Link");
  await waitUntil("Make Link makes \"link to crlf.txt\"", async () => (await fileNames()).includes("link to crlf.txt"), 20);
  log("ok   Make Link: link to crlf.txt");

  // The panel: the Web Browser launcher (no browser here, so xfce4-mime-helper's error) and the Directory Menu.
  await page.click('.panel button[data-open="browser"]');
  await dialogAnswer("Failed to execute default Web Browser.", "Close");
  // Kali's web links in the Applications menu go to the same missing browser, not to a tab outside the machine.
  const tabsBefore = (await browser.pages()).length;
  await page.click("#menu-button");
  await page.evaluate(() => [...document.querySelectorAll("#menu-categories button")].find((b) => b.textContent === "Favorites").dispatchEvent(new MouseEvent("mouseenter")));
  await page.evaluate(() => [...document.querySelectorAll("#menu-apps button")].find((b) => b.textContent === "Kali Docs").click());
  await dialogAnswer("Failed to execute default Web Browser.", "Close");
  check("the menu's Kali Docs link fails like the launcher and opens no tab", (await browser.pages()).length === tabsBefore);
  // xfce4-notifyd's menu: a bold Do not disturb with a switch, the log, then its three actions.
  await page.click("#notification-button");
  const notifyItems = await page.$$eval("#context-menu button", (b) => b.map((x) => x.textContent));
  const dndSwitch = await page.$eval("#context-menu button", (b) => Boolean(b.querySelector(".menu-switch")) && getComputedStyle(b).fontWeight >= 600);
  check("the notification menu matches xfce4-notifyd's", dndSwitch && notifyItems[0] === "Do not disturb"
    && notifyItems.slice(-3).join(",") === "Clear log,Mark all read,Notification settings…", notifyItems.join(", "));
  await page.keyboard.press("Escape");
  await page.click("#places-button");
  const dirMenu = await page.$$eval("#places-menu > button, #places-menu > .context-sub > button", (b) => b.map((x) => x.textContent));
  check("the Directory Menu starts with its four actions, then the home folder's folders",
    dirMenu.slice(0, 4).join(",") === "Open Folder,Open in Terminal,Create Folder...,Create Text Document..." && dirMenu.includes("Documents"), dirMenu.join(", "));
  await page.keyboard.press("Escape");

  // In the terminal: the desktop session's variables and who; systemctl without sudo asks for the password.
  await focusTask("kali@kali");
  await run(0, "clear; echo display=$DISPLAY; who");
  check("DISPLAY is set and who lists the desktop session", await lineIs(0, "display=:0")()
    && (await termText(0)).split("\n").some((l) => /^kali\s+seat0\s+\d{4}-\d\d-\d\d \d\d:\d\d \(:0\)$/.test(l.trim())), (await termText(0)).split("\n").slice(0, 3).join(" | "));
  await page.keyboard.type("clear; systemctl start ssh\n");
  await waitUntil("the Authenticate dialog", async () => (await dialogTexts()).some((t) => t.includes("Authentication is required to start 'ssh.service'.")), 30);
  await page.screenshot({ path: resolve(shots, "19-authenticate.png") });
  await page.keyboard.type("wrong\n");
  await waitUntil("a wrong password clears the field for another try", () => page.$eval(".polkit input", (e) => !e.disabled && e.value === ""), 60);
  await page.keyboard.type("kali\n");
  await waitUntil("the right one closes the dialog", async () => !(await dialogTexts()).some((t) => t.includes("Authenticate")), 60);
  await waitUntil("systemctl returns", promptBack(0), 60);
  await run(0, "clear; systemctl is-active ssh");
  check("and the service started", await lineIs(0, "active")());
  // QTerminal's Help menu, as qterminal.ui has it, and its About with the version Kali ships.
  await menuItem("kali@kali", "Help", "About...");
  await dialogAnswer("QTerminal 2.4.0", "Close");
  await menuItem("kali@kali", "Help", "About Qt...");
  await dialogAnswer("This program uses Qt version 6.11.2.", "Close");
  log("ok   QTerminal's Help menu: About... (QTerminal 2.4.0) and About Qt...");

  networkChecks = true;
  // The network, through this browser: GitHub's API and PyPI answer, a site that does not let web pages read it is a
  // reset, and other hosts are reported only as far as the browser can tell (kali/network.js).
  await run(0, "clear; curl -sS -m 60 -o /dev/null -w 'web-%{http_code}\\n' https://api.github.com/zen; curl -sS -m 30 https://example.com/ 2>&1 | grep -o 'reset by peer'", 150);
  check("curl reaches GitHub's API, and a site that refuses web pages is a reset", await lineIs(0, "web-200")() && await lineIs(0, "reset by peer")(),
    (await termText(0)).split("\n").slice(0, 4).join(" | "));
  await run(0, "clear; pip download --no-deps -q -d ~/dl six && ls ~/dl | cut -c1-4; rm -rf ~/dl", 300);
  check("pip downloads a package from PyPI", await lineIs(0, "six-")(), (await termText(0)).split("\n").slice(0, 6).join(" | "));
  await run(0, "clear; wget -q -O - https://raw.githubusercontent.com/nmap/nmap/master/README.md | head -c 4; echo; "
    + "python3 -c \"import json, urllib.request as u; print('py-' + json.load(u.urlopen('https://pypi.org/pypi/six/json'))['info']['name'])\"; "
    + "npm view left-pad name 2>/dev/null", 300);
  check("wget, Python's own TLS and npm reach GitHub, PyPI and npm's registry", await lineIs(0, "Nmap")() && await lineIs(0, "py-six")()
    && await lineIs(0, "left-pad")(), (await termText(0)).split("\n").slice(0, 6).join(" | "));
  await run(0, "clear; curl -sS -m 60 -o /dev/null -w 'post-%{http_code}\\n' -d a=1 https://httpbin.org/post; "
    + "curl -sS -m 60 -I --suppress-connect-headers https://raw.githubusercontent.com/nmap/nmap/master/README.md | head -1 | tr -d '\\r'; "
    + "curl -sS -m 60 -o /dev/null -w 'redirected-%{http_code}\\n' https://pypi.org/simple/Six/", 200);
  check("a POST, a HEAD and a redirect (followed by the browser) come back", await lineIs(0, "post-200")() && await lineIs(0, "HTTP/1.1 200 OK")()
    && await lineIs(0, "redirected-200")(), (await termText(0)).split("\n").slice(0, 5).join(" | "));
  check("the page sends no Referer, so a scanned host's logs do not name the site",
    await page.evaluate(() => document.querySelector('meta[name="referrer"]')?.content) === "no-referrer");
  await run(0, "clear; nmap -sn 10.0.2.0/24 | grep -o '2 hosts up'; nmap -Pn -p 443,8443 github.com | grep -E '^(443|8443)/tcp' | tr -s ' '", 180);
  check("nmap: only the gateway shares the network; GitHub's 443 is open and 8443 filtered", await lineIs(0, "2 hosts up")()
    && await lineIs(0, "443/tcp open https")() && await lineIs(0, "8443/tcp filtered https-alt")(), (await termText(0)).split("\n").slice(0, 5).join(" | "));
  await run(0, "clear; ping -c 1 -W 5 1.1.1.1 | grep -o '1 received'; ping -c 1 -W 3 203.0.113.9 | grep -o '100% packet loss'", 60);
  check("ping: a host that answers the browser replies, an address nobody has does not", await lineIs(0, "1 received")() && await lineIs(0, "100% packet loss")(),
    (await termText(0)).split("\n").slice(0, 4).join(" | "));
  await page.screenshot({ path: resolve(shots, "20-network.png") });
  networkChecks = false;
  check("the network checks' refused fetches reached the browser's console as refusals", refusals.some((t) => t.includes("https://example.com/")), `${refusals.length} refusals`);

  // Menu launch.
  await page.click("#menu-button");
  await page.evaluate(() => [...document.querySelectorAll("#menu-categories button")].find((b) => b.textContent === "01 - Reconnaissance").dispatchEvent(new MouseEvent("mouseenter")));
  await page.screenshot({ path: resolve(shots, "8-menu.png") });
  await page.evaluate(() => [...document.querySelectorAll("#menu-apps button")].find((b) => b.textContent === "nmap").click());
  const menuPrompt = await waitUntil("nmap help, then a prompt", async () => {
    const texts = await page.evaluate(() => [...document.querySelectorAll(".terminal-pane")]
      .map((p) => [...p.querySelectorAll(".xterm-rows > div")].map((r) => r.textContent).join("\n")));
    return texts.some((t) => t.includes("SEE THE MAN PAGE") && /└─\$\s*$/.test(t.trimEnd() + " "));
  }, 90);
  log(`ok   menu nmap: help shown in a new terminal, then a prompt after ${menuPrompt.toFixed(1)} s`);
  await page.screenshot({ path: resolve(shots, "5-terminal.png") });

  // Alt+F3: xfce4-appfinder with every application. Then the clock's calendar, for the record.
  await press("Alt", "F3");
  await waitUntil("Application Finder", async () => (await titles()).includes("Application Finder"), 10);
  check("Alt+F3 lists the applications", (await page.$$eval(".appfinder li", (l) => l.map((x) => x.textContent))).includes("nmap"));
  await page.screenshot({ path: resolve(shots, "12-appfinder.png") });
  await page.evaluate(() => [...document.querySelectorAll(".window")].find((w) => w.querySelector(".titlebar h2").textContent === "Application Finder").querySelector(".close").click());
  await page.click("#clock");
  await page.screenshot({ path: resolve(shots, "13-calendar.png") });
  await page.keyboard.press("Escape");

  // reboot from the terminal: a real restart (the uptime starts again and /tmp is empty), files kept.
  await focusTask("kali@kali");
  await run(0, "touch /tmp/gone-after-reboot");
  await page.keyboard.type("reboot\n");
  await waitUntil("reboot shows GRUB", () => visible("grub"), 60);
  const rebootStart = Date.now();
  await waitUntil("then the login", () => visible("login"), 300);
  log(`reboot: GRUB, then the login after ${((Date.now() - rebootStart) / 1000).toFixed(1)} s`);
  await logIn("kali");
  await waitUntil("desktop after reboot", () => visible("desktop"), 90);
  await page.click('.panel button[data-open="terminal"]');
  await waitUntil("prompt after reboot", promptBack(0), 60);
  await run(0, "clear; ls ~/big-note.txt; test -e /tmp/gone-after-reboot || echo tmp-emptied; awk '{print ($1 < 300) ? \"uptime-reset\" : $1}' /proc/uptime");
  const afterReboot = await termText(0);
  check("reboot really restarts: files kept, /tmp emptied, uptime from zero", afterReboot.includes("/home/kali/big-note.txt")
    && await lineIs(0, "tmp-emptied")() && await lineIs(0, "uptime-reset")(), afterReboot.split("\n").filter(Boolean).slice(-4).join(" | "));

  // Unsaved changes ask before the page goes away.
  await page.keyboard.type("touch ~/unsaved-marker\n");
  await wait(1000);
  dialogs.length = 0;
  await page.reload({ waitUntil: "load" }).catch(() => {});
  check("leaving with unsaved changes asks first", dialogs.includes("beforeunload"));

  // poweroff from the terminal: back to the power card.
  await page.click("#power-button");
  await waitUntil("login after reload", () => visible("login"), 120);
  await logIn("kali");
  await waitUntil("desktop", () => visible("desktop"), 60);
  await page.click('.panel button[data-open="terminal"]');
  await waitUntil("prompt", promptBack(0), 30);
  // A file outside the home folder, made just before, shows below that a machine update keeps only the home folder.
  await page.keyboard.type("sudo sh -c 'touch /etc/not-carried; poweroff'\n");
  await waitUntil("sudo asks for the password", async () => (await termText(0)).includes("[sudo] password for kali"), 30);
  await page.keyboard.type("kali\n");
  // The session ends at once, black as a VM goes, before the machine is saved (seconds): a desktop left up meanwhile
  // read as Shut Down doing nothing.
  await waitUntil("the screen goes black at once", async () => (await visible("halt")) || (await visible("power")), 3);
  check("poweroff blanks the screen while the machine is saved", (await visible("halt")) || (await visible("power")));
  await waitUntil("sudo poweroff shows the power card", () => visible("power"), 60);
  log("ok   sudo poweroff: saved, back to the power card");

  // A machine update: the saved record is marked as an earlier build's. Power on starts this build's machine with the
  // files from the home folder written into it, and nothing else of the old one.
  await page.evaluate(() => new Promise((resolve, reject) => {
    const open = indexedDB.open("kali-box", 1);
    // Done when the transaction commits, not when the put succeeds: a reload straight after would drop it.
    open.onsuccess = () => {
      const tx = open.result.transaction("machine", "readwrite");
      const store = tx.objectStore("machine");
      const get = store.get("current");
      get.onsuccess = () => { store.put({ ...get.result, version: "an-earlier-build" }, "current"); };
      tx.oncomplete = () => { open.result.close(); resolve(); };
      tx.onerror = reject;
    };
    open.onerror = reject;
  }));
  await page.reload({ waitUntil: "load" });
  await waitUntil("the power card says the machine was updated", async () => (await page.$eval("#power-status", (e) => e.textContent)).includes("with the files from your home folder"), 15);
  await page.click("#power-button");
  await waitUntil("login on the updated machine", () => visible("login"), 180);
  await logIn("kali");
  await waitUntil("desktop on the updated machine", () => visible("desktop"), 60);
  check("the visitor is told the home folder was kept", (await page.$eval("#notices", (e) => e.textContent)).includes("The files in your home folder were kept"),
    await page.$eval("#notices", (e) => e.textContent));
  await page.click('.panel button[data-open="terminal"]');
  await waitUntil("prompt on the updated machine", promptBack(0), 60);
  await run(0, "clear; md5sum ~/big-note.txt; readlink ~/'link to crlf.txt'; test -e /etc/not-carried && echo etc-carried || echo etc-fresh");
  const carriedText = await termText(0);
  check("after an update the home folder's files are there, byte for byte, links included, and /etc is the new build's",
    carriedText.includes(expected) && await lineIs(0, "/home/kali/crlf.txt")() && await lineIs(0, "etc-fresh")(), carriedText.split("\n").slice(0, 4).join(" | "));
  // sudo may remember the build's own use of it, so the password is typed only if it asks.
  await page.keyboard.type("sudo poweroff\n");
  await waitUntil("sudo asks, or the machine powers off", async () => (await visible("power")) || (await termText(0)).includes("[sudo] password for kali"), 30);
  if (!(await visible("power"))) await page.keyboard.type("kali\n");
  await waitUntil("powered off again", () => visible("power"), 60);
  const keys = await page.evaluate(() => new Promise((resolve, reject) => {
    const open = indexedDB.open("kali-box", 1);
    open.onsuccess = () => {
      const all = open.result.transaction("machine").objectStore("machine").getAllKeys();
      all.onsuccess = () => resolve(all.result);
    };
    open.onerror = reject;
  }));
  check("a carry that lost nothing removes the earlier machine's copy once the new one has saved", JSON.stringify(keys) === JSON.stringify(["current"]), JSON.stringify(keys));
  // Reset sits on the power card and asks first; after it, Power on starts the machine as shipped.
  await waitUntil("Reset shows for a saved machine", () => page.$eval("#power-reset", (e) => !e.hidden), 10);
  await page.click("#reset-button");
  await page.click("#reset-yes");
  await waitUntil("the saved machine is deleted", async () => (await page.$eval("#power-status", (e) => e.textContent)).includes("deleted"), 10);
  await page.click("#power-button");
  await waitUntil("powers on again", () => visible("login"), 120);
  await logIn("kali");
  await waitUntil("desktop after reset", () => visible("desktop"), 60);
  await page.click('.panel button[data-open="terminal"]');
  await waitUntil("prompt after reset", promptBack(0), 30);
  await run(0, "test -e ~/big-note.txt && echo still-there || echo fresh-machine");
  check("after Reset the machine is the one shipped", await lineIs(0, "fresh-machine")());

  // The network switch off in the published manifest, with no rebuild: the saved machine starts with no network, as
  // before the network existed.
  await page.keyboard.type("sudo poweroff\n");
  await waitUntil("sudo asks, or the machine powers off", async () => (await visible("power")) || (await termText(0)).includes("[sudo] password for kali"), 30);
  if (!(await visible("power"))) await page.keyboard.type("kali\n");
  await waitUntil("powered off before the switch", () => visible("power"), 60);
  networkOff = true;
  await page.reload({ waitUntil: "load" });
  await page.click("#power-button");
  await waitUntil("login with the network off", () => visible("login"), 120);
  await logIn("kali");
  await waitUntil("desktop with the network off", () => visible("desktop"), 60);
  await page.click('.panel button[data-open="terminal"]');
  await waitUntil("prompt with the network off", promptBack(0), 30);
  await run(0, "clear; cat /etc/resolv.conf; echo proxy=$https_proxy; curl -sS -m 10 https://api.github.com/zen 2>&1 | grep -o 'Could not resolve host'", 60);
  check("switched off: the nameserver refuses at once, no proxy, and curl cannot resolve a name, as before",
    await lineIs(0, "nameserver 127.0.0.1")() && await lineIs(0, "proxy=")() && await lineIs(0, "Could not resolve host")(),
    (await termText(0)).split("\n").slice(0, 4).join(" | "));
} catch (e) {
  failed = true;
  log(`FAILED: ${e.message}`);
  const n = await paneCount().catch(() => 0);
  for (let i = 0; i < n; i++) log(`terminal ${i + 1}:\n${(await termText(i).catch(() => "")).trimEnd()}`);
  log(`notices: ${await page.$eval("#notices", (e) => e.textContent).catch(() => "")}`);
  log(`sections: ${await page.evaluate(() => ["power", "grub", "boot", "halt", "login", "desktop"].map((id) => `${id}:${!document.getElementById(id).hidden}`).join(" ")).catch(() => "")}, power status "${await page.$eval("#power-status", (e) => e.textContent).catch(() => "")}"`);
  log(`dialogs: ${JSON.stringify(await dialogTexts().catch(() => []))}`);
  await page.screenshot({ path: resolve(shots, "failed.png") }).catch(() => {});
} finally {
  log(errors.length ? `page errors:\n${errors.join("\n")}` : "page errors: none");
  log(`refused fetches during the network checks (expected): ${refusals.length}`);
  await browser.close();
  server.close();
  process.exitCode = failed ? 1 : 0;
}

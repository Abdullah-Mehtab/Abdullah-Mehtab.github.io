// ABOUTME: End-to-end test of the real /kali/ page: boots the saved machine in a headless browser and works the desktop,
// ABOUTME: terminals (kali's and root's), editor, file manager, tray, dialogs, polkit, a machine update, the network and its switch, reboot and power off. Run: npm run test:kali (CHROME_PATH required).
// About fifteen minutes, and it needs the internet (GitHub's API, PyPI, npm). Screenshots go to KALI_SHOTS (default: .claude-tools/kali-page-test-shots, git-ignored).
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
// Each error with the step the test was at and where in the page it was thrown.
page.on("pageerror", (e) => errors.push(`${e.message} (after "${lastLogged}")\n${String(e.stack || "").split("\n").slice(1, 14).join("\n")}`));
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
let lastLogged = "";
const log = (s) => { lastLogged = String(s).slice(0, 90); console.log(s); };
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
  check("with the network on, the power card says before power on whose address the machine's traffic comes from",
    await page.$eval("#power-network", (e) => !e.hidden && e.textContent.includes("contacted from your own address")));
  await page.screenshot({ path: resolve(shots, "1-power.png") });
  // The pointer over Power on lights the round icon only: the buttons' shared hover colour once painted a box behind
  // the icon and its label. The icon's own change shows the pointer was over the button.
  const powerLook = () => page.$eval("#power-button", (b) => ({ box: getComputedStyle(b).backgroundColor, icon: getComputedStyle(b.querySelector("svg")).backgroundColor }));
  const powerAtRest = await powerLook();
  await page.hover("#power-button");
  await wait(400);
  const powerHovered = await powerLook();
  check("the pointer over Power on lights the icon and paints no box behind it",
    powerHovered.icon !== powerAtRest.icon && powerHovered.box === powerAtRest.box, `${JSON.stringify(powerAtRest)} -> ${JSON.stringify(powerHovered)}`);
  await page.mouse.move(10, 500);

  // A start that fails while GRUB has the keyboard: the retry must leave the keyboard working.
  failState = true;
  await page.click("#power-button");
  await waitUntil("GRUB screen", () => visible("grub"), 20);
  check("GRUB counts down from Debian's 5 seconds", (await page.$eval("#grub-countdown", (e) => e.textContent)) === "Booting in 5 seconds");
  check("GRUB's menu is written in Unifont, GRUB's own font, and the font has loaded",
    await page.evaluate(() => getComputedStyle(document.getElementById("grub")).fontFamily.startsWith("Unifont") && document.fonts.check('16px "Unifont"')));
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
  // Thunar's bar across the Trash: Restore Selected Items needs a selection, Empty Trash empties it.
  const trashBar = () => page.evaluate(() => {
    const bar = document.querySelector(".window:not([hidden]) .files-trash-bar");
    return bar && !bar.hidden ? [...bar.querySelectorAll("button")].map((b) => `${b.textContent}:${b.disabled ? "off" : "on"}`).join("|") : "";
  });
  const barBefore = await trashBar();
  await clickFile("crlf (copy 1).txt");
  check("the Trash has Thunar's bar, and Restore Selected Items waits for a selection",
    barBefore === "Restore Selected Items:off|Empty Trash:on" && (await trashBar()) === "Restore Selected Items:on|Empty Trash:on", `${barBefore} -> ${await trashBar()}`);
  // F2 on a file in the Trash renames nothing, as in Thunar, whose rename returns at once there.
  await page.keyboard.press("F2");
  await wait(600);
  check("F2 opens no rename dialog in the Trash", (await page.$$(".window.is-dialog")).length === 0, (await dialogTexts()).join(" | "));
  const trashBox = await (await page.$(".window:not([hidden]) .files-grid")).boundingBox();
  await page.mouse.click(trashBox.x + trashBox.width - 30, trashBox.y + trashBox.height - 30, { button: "right" });
  check("the Trash's own menu offers Empty Trash too", (await page.$$eval("#context-menu button", (b) => b.map((x) => x.textContent.trim()))).includes("Empty Trash"));
  await page.keyboard.press("Escape");
  const emptyButton = await (await page.$('.window:not([hidden]) .files-trash-bar [data-trash="empty"]')).boundingBox();
  await page.mouse.click(emptyButton.x + emptyButton.width / 2, emptyButton.y + emptyButton.height / 2);
  await dialogAnswer("Remove all files and folders from the Trash?", "Empty Trash");
  await waitUntil("Trash empty", async () => (await fileNames()).length === 0, 20);
  await focusTask("kali@kali");
  await run(0, "clear; ls -d ~/renamed-here; ls -A ~/.local/share/Trash/files | wc -l");
  check("Restore put the folder back home and Empty Trash emptied it", (await termText(0)).includes("/home/kali/renamed-here") && await lineIs(0, "0")());

  // Cut and Paste in the Trash, as in Thunar: a copied file is refused there, a cut one is trashed with the record
  // Restore needs, and a file can be cut out of it. The Edit menu does what the keys do.
  await run(0, "clear; echo copied > ~/bin-copied.txt; echo cut > ~/bin-cut.txt");
  const openPlace = (name) => page.evaluate((n) => [...document.querySelectorAll(".window:not([hidden]) .files-places button")].find((b) => b.textContent === n).click(), name);
  const listed = (name) => async () => (await fileNames()).includes(name);
  const gone = (name) => async () => !(await fileNames()).includes(name);
  await focusTask("Thunar");
  await openPlace("kali");
  await waitUntil("the two new files at home", async () => await listed("bin-copied.txt")() && await listed("bin-cut.txt")(), 20);
  await clickFile("bin-copied.txt");
  await press("Control", "KeyC");
  await openPlace("Trash");
  await waitUntil("the empty Trash", async () => (await fileNames()).length === 0, 15);
  const emptyTrashGrid = await (await page.$(".window:not([hidden]) .files-grid")).boundingBox();
  await page.mouse.click(emptyTrashGrid.x + emptyTrashGrid.width - 30, emptyTrashGrid.y + emptyTrashGrid.height - 30);
  await press("Control", "KeyV");
  await dialogAnswer('Failed to copy "bin-copied.txt".Operation not supported', "Close");
  await wait(1500);
  check("a copied file pasted into the Trash is refused", (await fileNames()).length === 0, (await fileNames()).join(", "));
  await openPlace("kali");
  await waitUntil("home, to cut from", listed("bin-cut.txt"), 15);
  await clickFile("bin-cut.txt");
  await press("Control", "KeyX");
  await openPlace("Trash");
  await waitUntil("the Trash, still empty", async () => (await fileNames()).length === 0, 15);
  await menuItem("Trash - Thunar", "Edit", "Paste");
  await waitUntil("Edit > Paste puts the cut file in the Trash", listed("bin-cut.txt"), 20);
  await rightClickFile("bin-cut.txt");
  await contextItem("Restore");
  await waitUntil("Restore takes it out of the Trash", gone("bin-cut.txt"), 20);
  await openPlace("kali");
  await waitUntil("the restored file at home", listed("bin-cut.txt"), 20);
  log("ok   a cut file pasted into the Trash can be restored");
  await clickFile("bin-cut.txt");
  await page.keyboard.press("Delete");
  await waitUntil("Delete moves it to the Trash", gone("bin-cut.txt"), 20);
  await openPlace("Trash");
  await waitUntil("the file in the Trash", listed("bin-cut.txt"), 20);
  await clickFile("bin-cut.txt");
  await menuItem("Trash - Thunar", "Edit", "Cut");
  await openPlace("kali");
  await waitUntil("home, to paste into", listed("bin-copied.txt"), 15);
  await clickFile("bin-copied.txt");
  await press("Control", "KeyV");
  await waitUntil("the file cut out of the Trash at home", listed("bin-cut.txt"), 20);
  await focusTask("kali@kali");
  await run(0, "clear; cat ~/bin-cut.txt; ls -A ~/.local/share/Trash/files | wc -l; rm -f ~/bin-copied.txt ~/bin-cut.txt ~/.local/share/Trash/info/bin-cut.txt.trashinfo");
  check("a file cut in the Trash with Edit > Cut moves out of it", await lineIs(0, "cut")() && await lineIs(0, "0")(), (await termText(0)).split("\n").slice(0, 2).join(" | "));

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

  // The shell a menu launch leaves owns its terminal, as any terminal's shell does. Started with "su -c" it had none:
  // sudo refused ("a terminal is required to read the password") and Ctrl+C ended the whole terminal.
  const lastPane = async () => (await paneCount()) - 1;
  const rootPrompt = (n) => async () => /└─#\s*$/.test((await termText(n)).trimEnd() + " ");
  const toolPane = await lastPane();
  await page.keyboard.type("clear; sudo -k; sudo id -u\n");
  await waitUntil("sudo asks for the password in the menu's terminal", async () => (await termText(toolPane)).includes("[sudo] password for kali:"), 60);
  await page.keyboard.type("kali\n");
  await waitUntil("sudo runs the command as root", lineIs(toolPane, "0"), 60);
  await waitUntil("the prompt after sudo", promptBack(toolPane), 30);
  await page.keyboard.type("clear; sleep 300; echo slept-through\n");
  await wait(3000);
  await press("Control", "KeyC");
  await waitUntil("Ctrl+C gives the prompt back", promptBack(toolPane), 30);
  await run(toolPane, "echo still-here");
  check("in a terminal the menu opened, sudo asks for its password and Ctrl+C stops the program, not the terminal",
    await lineIs(toolPane, "still-here")() && !(await termText(toolPane)).split("\n").some((l) => l.trim() === "slept-through"),
    (await termText(toolPane)).split("\n").slice(0, 6).join(" | "));
  await page.keyboard.type("exit\n");
  await waitUntil("exit closes the menu's terminal", async () => (await lastPane()) < toolPane, 20);

  // Root Terminal is "pkexec x-terminal-emulator" on Kali: polkit's dialog with kali-menu's message first. Cancel
  // opens nothing, a wrong password asks again, and the right one opens a terminal that is root from its first line.
  const terminalLauncher = (name) => page.evaluate((n) => {
    document.getElementById("terminal-arrow").click();
    [...document.querySelectorAll("#context-menu button")].find((b) => b.textContent === n).click();
  }, name);
  const rootDialog = async () => (await dialogTexts()).some((t) => t.includes("Authentication is required to run x-terminal-emulator as root"));
  const panesBeforeRoot = await paneCount();
  await terminalLauncher("Root Terminal Emulator");
  await waitUntil("the Authenticate dialog for the root terminal", rootDialog, 15);
  await page.screenshot({ path: resolve(shots, "21-root-terminal-authenticate.png") });
  await page.click('.polkit [data-act="cancel"]');
  await wait(2000);
  check("Cancel in the dialog opens no terminal", (await paneCount()) === panesBeforeRoot && !(await rootDialog())
    && !(await titles()).some((t) => t.startsWith("root@kali")), (await titles()).join(" | "));
  await terminalLauncher("Root Terminal Emulator");
  await waitUntil("the Authenticate dialog again", rootDialog, 15);
  // mate-polkit's dialog: Details, closed, with the action and its vendor; a wrong password says so in bold; after
  // the third the agent gives up and nothing opens.
  const polkitDetails = await page.evaluate(() => {
    const details = document.querySelector(".polkit-details");
    return `${details.open ? "open" : "closed"}: ${[...details.querySelectorAll("summary, dt, dd")].map((e) => e.textContent).join(" ")}`;
  });
  check("the dialog has Details with pkexec's action for the terminal and its vendor",
    polkitDetails === "closed: Details Action: org.kali.pkexec.x-terminal-emulator Vendor: Kali Linux", polkitDetails);
  await page.keyboard.type("wrong\n");
  await waitUntil("a wrong password clears the field for another try", () => page.$eval(".polkit input", (e) => !e.disabled && e.value === ""), 60);
  check("a wrong password opens no terminal and says the attempt was unsuccessful", (await paneCount()) === panesBeforeRoot
    && await page.$eval(".polkit-info", (e) => !e.hidden && e.textContent === "Your authentication attempt was unsuccessful. Please try again."));
  await page.keyboard.type("wrong\n");
  await waitUntil("the second wrong password is answered", () => page.$eval(".polkit input", (e) => !e.disabled && e.value === ""), 60);
  await page.keyboard.type("wrong\n");
  await waitUntil("after the third wrong password the dialog gives up", async () => !(await rootDialog()), 60);
  check("three wrong passwords open no terminal", (await paneCount()) === panesBeforeRoot && !(await titles()).some((t) => t.startsWith("root@kali")));
  await terminalLauncher("Root Terminal Emulator");
  await waitUntil("the Authenticate dialog a third time", rootDialog, 15);
  await page.keyboard.type("kali\n");
  await waitUntil("a root terminal window", async () => (await paneCount()) === panesBeforeRoot + 1, 60);
  const rootPane = await lastPane();
  await waitUntil("root's prompt", rootPrompt(rootPane), 60);
  check("the root terminal asks for nothing more and says nothing first: it opens at root's prompt",
    (await termText(rootPane)).trimStart().startsWith("┌──(root㉿kali)-[~]") && !(await termText(rootPane)).toLowerCase().includes("password"),
    (await termText(rootPane)).split("\n").slice(0, 3).join(" | "));
  await page.keyboard.type("clear; echo uid=$(id -u) home=$HOME asked-by=$PKEXEC_UID\n");
  await waitUntil("the root terminal is root, in /root, started for kali", lineIs(rootPane, "uid=0 home=/root asked-by=1000"), 30);
  await page.screenshot({ path: resolve(shots, "22-root-terminal.png") });
  log("ok   Root Terminal: Authenticate dialog, then a root shell (uid 0, /root, PKEXEC_UID 1000)");
  // Programs root starts are root's: thunar typed in the Root Terminal is root's file manager, with Thunar's
  // warning, root's files and root's own Trash; qterminal there is another root terminal.
  const namesInWindow = (title) => page.evaluate((t) => {
    const win = [...document.querySelectorAll(".window")].find((w) => w.querySelector(".titlebar h2").textContent === t);
    return win ? [...win.querySelectorAll(".files-grid [data-path]")].map((b) => b.dataset.path.split("/").pop()) : [];
  }, title);
  const itemInWindow = (title, name) => page.evaluate((t, n) => {
    const win = [...document.querySelectorAll(".window")].find((w) => w.querySelector(".titlebar h2").textContent === t);
    const item = win && [...win.querySelectorAll(".files-grid [data-path]")].find((b) => b.dataset.path.endsWith(`/${n}`));
    if (!item) return null;
    const box = item.getBoundingClientRect();
    return { x: box.x + box.width / 2, y: box.y + 24 };
  }, title, name);
  // A menu's item pressed with the mouse itself, as a visitor presses it.
  const pressMenuItem = async (text) => {
    const at = await page.evaluate((t) => {
      const item = [...document.querySelectorAll("#context-menu button")].find((b) => b.textContent.trim() === t && b.getClientRects().length);
      if (!item) return null;
      const box = item.getBoundingClientRect();
      return { x: box.x + 30, y: box.y + box.height / 2 };
    }, text);
    if (!at) throw new Error(`no menu item "${text}"`);
    await page.mouse.click(at.x, at.y);
    await wait(300);
  };
  await page.keyboard.type("clear; touch /root/root-file.txt; thunar /root\n");
  await waitUntil("root's file manager", async () => (await titles()).includes("root - Thunar"), 20);
  await waitUntil("root's files in it", async () => (await namesInWindow("root - Thunar")).includes("root-file.txt"), 20);
  check("thunar typed in the Root Terminal is root's file manager, on /root, with Thunar's warning for root under its toolbar",
    await page.evaluate(() => {
      const warning = document.querySelector(".window .root-warning");
      const toolbar = warning?.closest(".window").querySelector(".files-toolbar");
      const grid = warning?.closest(".window").querySelector(".files-grid");
      return warning?.textContent === "Warning: you are using the root account. You may harm your system."
        && toolbar.getBoundingClientRect().bottom <= warning.getBoundingClientRect().top + 1
        && warning.getBoundingClientRect().bottom <= grid.getBoundingClientRect().top + 1;
    }));
  await page.screenshot({ path: resolve(shots, "26-root-file-manager.png") });
  const rootFile = await itemInWindow("root - Thunar", "root-file.txt");
  await page.mouse.click(rootFile.x, rootFile.y, { button: "right" });
  await wait(300);
  await pressMenuItem("Move to Trash");
  await waitUntil("root's file goes to the Trash", async () => !(await namesInWindow("root - Thunar")).includes("root-file.txt"), 20);
  await page.evaluate(() => [...document.querySelectorAll(".window")].find((w) => w.querySelector(".titlebar h2").textContent === "root - Thunar").querySelector(".titlebar .close").click());
  await page.evaluate(() => [...document.querySelectorAll(".window")].find((w) => w.querySelector(".titlebar h2").textContent.startsWith("root@kali"))
    .dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })));
  await wait(300);
  await page.keyboard.type("clear; ls /root/.local/share/Trash/files; ls /home/kali/.local/share/Trash/files | grep -c root-file; rm -rf /root/.local/share/Trash; qterminal\n");
  await waitUntil("qterminal in the root shell opens a second root terminal", async () => (await titles()).filter((t) => t.startsWith("root@kali")).length === 2, 30);
  check("root's file manager used root's own Trash, not kali's", await lineIs(rootPane, "root-file.txt")() && await lineIs(rootPane, "0")(),
    (await termText(rootPane)).split("\n").slice(0, 3).join(" | "));
  const secondRootPane = await lastPane();
  await waitUntil("the second root terminal's prompt", rootPrompt(secondRootPane), 60);
  await page.keyboard.type("exit\n");
  await waitUntil("exit closes the second root terminal", async () => (await paneCount()) === panesBeforeRoot + 1, 20);
  await page.keyboard.type("exit\n");
  await waitUntil("exit closes the root terminal", async () => (await paneCount()) === panesBeforeRoot, 20);

  // Folders the machine keeps in memory (/tmp) or that are the kernel's (/proc) are not in v86's filesystem; the
  // page asks the machine for them. A file there opens in the editor with what it holds, and a save writes the real
  // file (read from v86 alone it opens empty, and the save replaces the file); the file manager lists what is there.
  await terminalLauncher("Terminal Emulator");
  await waitUntil("a terminal for the files in memory", async () => (await paneCount()) === panesBeforeRoot + 1, 10);
  const memoryPane = await lastPane();
  await waitUntil("its prompt", promptBack(memoryPane), 30);
  await run(memoryPane, "rm -rf /tmp/mem-dir /tmp/mem-note.txt; printf 'in memory\\n' > /tmp/mem-note.txt; mkdir -p /tmp/mem-dir/deeper; : > /tmp/mem-dir/inside.txt; mousepad /tmp/mem-note.txt");
  await waitUntil("the editor with the file from /tmp", async () => (await titles()).includes("/tmp/mem-note.txt - Mousepad"), 20);
  const visibleEditor = () => page.evaluate(() => [...document.querySelectorAll(".window .editor")].find((e) => e.getClientRects().length)?.value);
  check("a file in /tmp opens in the editor with what it holds", (await visibleEditor()) === "in memory\n", JSON.stringify(await visibleEditor()));
  await page.evaluate(() => { const e = [...document.querySelectorAll(".window .editor")].find((x) => x.getClientRects().length); e.focus(); e.setSelectionRange(e.value.length, e.value.length); });
  await page.keyboard.type("and edited");
  await press("Control", "KeyS");
  await waitUntil("the save of the /tmp file", async () => (await titles()).includes("/tmp/mem-note.txt - Mousepad"), 20);
  await page.evaluate(() => [...document.querySelectorAll(".window")].find((w) => w.querySelector(".titlebar h2").textContent.includes("mem-note.txt")).querySelector(".titlebar .close").click());
  const toMemoryTerminal = async () => {
    await page.evaluate(() => { const panes = [...document.querySelectorAll(".window .terminal-pane")]; panes[panes.length - 1].closest(".window").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); });
    await wait(300);
  };
  await toMemoryTerminal();
  await run(memoryPane, "clear; cat /tmp/mem-note.txt; echo; mousepad /proc/version");
  check("saving it writes the real file in /tmp", await lineIs(memoryPane, "in memory")() && await lineIs(memoryPane, "and edited")(),
    (await termText(memoryPane)).split("\n").slice(0, 3).join(" | "));
  await waitUntil("the editor with /proc/version", async () => (await titles()).some((t) => t.includes("/proc/version")), 20);
  check("a file in /proc opens with what the kernel says", String(await visibleEditor()).startsWith("Linux version"), String(await visibleEditor()).slice(0, 40));
  await page.evaluate(() => [...document.querySelectorAll(".window")].find((w) => w.querySelector(".titlebar h2").textContent.includes("/proc/version")).querySelector(".titlebar .close").click());
  await toMemoryTerminal();
  // Started on a file, Thunar opens the folder that holds it with the file selected, and says nothing.
  await run(memoryPane, "clear; thunar /tmp/mem-dir/inside.txt");
  await waitUntil("the file manager on the folder of a file in /tmp, named on the command line", async () => (await titles()).includes("mem-dir - Thunar"), 20);
  await waitUntil("what the folder really holds", async () => (await namesInWindow("mem-dir - Thunar")).join(",") === "deeper,inside.txt", 20);
  const selectedInWindow = (title) => page.evaluate((t) => {
    const win = [...document.querySelectorAll(".window")].find((w) => w.querySelector(".titlebar h2").textContent === t);
    return win ? [...win.querySelectorAll(".files-grid .is-selected")].map((b) => b.dataset.path.split("/").pop()).join(",") : null;
  }, title);
  check("thunar started on a file opens its folder with the file selected, and no error", (await selectedInWindow("mem-dir - Thunar")) === "inside.txt"
    && !(await dialogTexts()).some((t) => t.includes("Failed to open")), `${await selectedInWindow("mem-dir - Thunar")} | ${(await dialogTexts()).join(" | ")}`);
  // The open window follows its folder: a file made in the terminal beside it appears with nothing done to the window.
  await toMemoryTerminal();
  await run(memoryPane, "clear; : > /tmp/mem-dir/made-beside.txt");
  await waitUntil("a file made in a terminal shows in the open file manager by itself (a folder in memory)",
    async () => (await namesInWindow("mem-dir - Thunar")).includes("made-beside.txt"), 15);
  await run(memoryPane, "rm /tmp/mem-dir/made-beside.txt; mkdir -p ~/follow-dir; thunar ~/follow-dir");
  await waitUntil("and goes again when it is removed", async () => !(await namesInWindow("mem-dir - Thunar")).includes("made-beside.txt"), 15);
  await waitUntil("a file manager on a folder on the disk", async () => (await titles()).includes("follow-dir - Thunar"), 20);
  await toMemoryTerminal();
  await run(memoryPane, "clear; : > ~/follow-dir/made-beside.txt");
  await waitUntil("a file made in a terminal shows in the open file manager by itself (a folder on the disk)",
    async () => (await namesInWindow("follow-dir - Thunar")).includes("made-beside.txt"), 15);
  log("ok   an open file manager follows its folder: files made and removed in a terminal show by themselves");
  await page.evaluate(() => [...document.querySelectorAll(".window")].find((w) => w.querySelector(".titlebar h2").textContent === "follow-dir - Thunar").querySelector(".titlebar .close").click());
  // A path several folders deep that the page has not been through: every folder on the way is asked about.
  await toMemoryTerminal();
  await run(memoryPane, "clear; rm -rf ~/follow-dir; mkdir -p /tmp/far/a/b/c; : > /tmp/far/a/b/c/at-the-end.txt; thunar /tmp/far/a/b/c");
  await waitUntil("the file manager on a folder four deep in /tmp", async () => (await titles()).includes("c - Thunar"), 20);
  await waitUntil("its file", async () => (await namesInWindow("c - Thunar")).join(",") === "at-the-end.txt", 20);
  await toMemoryTerminal();
  await run(memoryPane, "clear; rm -rf /tmp/far; thunar /sys/class/net");
  await waitUntil("the file manager on /sys/class/net", async () => (await titles()).includes("net - Thunar"), 20);
  await waitUntil("the kernel's network devices", async () => (await namesInWindow("net - Thunar")).includes("eth0"), 20);
  check("a folder several deep in memory or in /sys opens from the command line, with no refusal",
    !(await dialogTexts()).some((t) => t.includes("Failed to open")), (await dialogTexts()).join(" | "));
  await waitUntil("the window on the removed folder moves to the nearest folder that is still there", async () => (await titles()).includes("tmp - Thunar"), 15);
  // eth0 there is a link into /sys/devices, which the page has not been through: it shows as the folder it leads to,
  // and a double click opens that folder.
  const linkIcon = await page.evaluate(() => {
    const win = [...document.querySelectorAll(".window")].find((w) => w.querySelector(".titlebar h2").textContent === "net - Thunar");
    return [...win.querySelectorAll(".files-grid [data-path]")].find((b) => b.dataset.path.endsWith("/eth0")).querySelector("img").getAttribute("src");
  });
  const eth0 = await itemInWindow("net - Thunar", "eth0");
  await page.mouse.click(eth0.x, eth0.y, { count: 2 });
  await waitUntil("a double click on a link into /sys opens the folder it leads to", async () => (await titles()).includes("eth0 - Thunar"), 20);
  check("a link to a folder in the kernel's filesystem is drawn as a folder and opens as one, with the device's files",
    linkIcon.includes("folder") && (await namesInWindow("eth0 - Thunar")).includes("address") && !(await dialogTexts()).some((t) => t.includes("Failed to open")),
    `${linkIcon} | ${(await namesInWindow("eth0 - Thunar")).slice(0, 6).join(",")}`);
  for (const title of ["eth0 - Thunar", "tmp - Thunar"]) {
    await page.evaluate((t) => [...document.querySelectorAll(".window")].find((w) => w.querySelector(".titlebar h2").textContent === t).querySelector(".titlebar .close").click(), title);
  }
  // /etc/mtab is a link to /proc/mounts: the editor opens what the kernel says, through the link.
  await toMemoryTerminal();
  await run(memoryPane, "clear; mousepad /etc/mtab");
  await waitUntil("the editor on /etc/mtab", async () => (await titles()).some((t) => t.includes("/etc/mtab")), 20);
  check("a file that is a link into /proc opens with what it leads to", String(await visibleEditor()).includes("proc /proc proc"), String(await visibleEditor()).slice(0, 60));
  await page.evaluate(() => [...document.querySelectorAll(".window")].find((w) => w.querySelector(".titlebar h2").textContent.includes("/etc/mtab")).querySelector(".titlebar .close").click());
  // A folder nothing happens in is not drawn again, and /proc, which differs at every reading, is left as drawn
  // (the kernel reports no changes there, to Thunar either). The witness is a mark on an item, gone after a redraw.
  await toMemoryTerminal();
  await run(memoryPane, "clear; thunar /proc");
  await waitUntil("the file manager on /proc", async () => (await namesInWindow("proc - Thunar")).includes("version"), 20);
  await page.evaluate(() => { for (const item of document.querySelectorAll(".window .files-grid [data-path]")) item.dataset.drawnOnce = "yes"; });
  await wait(6000);
  const stillMarked = await page.evaluate(() => ["proc - Thunar", "mem-dir - Thunar"].map((t) => {
    const win = [...document.querySelectorAll(".window")].find((w) => w.querySelector(".titlebar h2").textContent === t);
    const items = [...win.querySelectorAll(".files-grid [data-path]")];
    return items.length > 0 && items.every((item) => item.dataset.drawnOnce === "yes");
  }));
  check("an open file manager is not drawn again while its folder stays the same, nor on /proc", stillMarked.every(Boolean), stillMarked.join(" "));
  await page.evaluate(() => [...document.querySelectorAll(".window")].find((w) => w.querySelector(".titlebar h2").textContent === "proc - Thunar").querySelector(".titlebar .close").click());
  // Save As onto a file in a folder of /tmp the page has never shown: the machine is asked whether the file is there,
  // and the visitor is asked before it is replaced. Read from what the page already knew, it would be replaced unasked.
  await toMemoryTerminal();
  await run(memoryPane, "clear; mkdir -p /tmp/unseen; echo keep-me > /tmp/unseen/kept.txt; mousepad");
  await waitUntil("an empty Mousepad for Save As", async () => (await titles()).some((t) => t.startsWith("Untitled")), 20);
  // Edit > Undo and Redo are greyed while there is nothing for them to do, as Mousepad greys them.
  const undoRedo = async () => {
    const state = await page.evaluate(() => {
      const win = [...document.querySelectorAll(".window")].find((w) => w.querySelector(".titlebar h2").textContent.includes("Untitled"));
      [...win.querySelectorAll(".menubar > div > button")].find((b) => b.textContent === "Edit").click();
      const item = (label) => [...win.querySelectorAll(".menubar ul button")].find((b) => b.firstChild.textContent === label);
      return `${item("Undo").disabled ? "off" : "on"},${item("Redo").disabled ? "off" : "on"}`;
    });
    await page.keyboard.press("Escape");
    return state;
  };
  const untouched = await undoRedo();
  await page.evaluate(() => [...document.querySelectorAll(".window .editor")].find((e) => e.getClientRects().length).focus());
  await page.keyboard.type("typed");
  const afterTyping = await undoRedo();
  await menuItem("Untitled", "Edit", "Undo");
  await wait(300);
  const afterUndo = `${await undoRedo()} ${JSON.stringify(await visibleEditor())}`;
  await page.evaluate(() => [...document.querySelectorAll(".window .editor")].find((e) => e.getClientRects().length).focus());
  await press("Control", "KeyY");
  const afterRedo = `${await undoRedo()} ${JSON.stringify(await visibleEditor())}`;
  check("Undo and Redo are greyed when they have nothing to do: one Undo takes back what was typed in one go and is then greyed, and Redo puts it back",
    untouched === "off,off" && afterTyping === "on,off" && afterUndo === 'off,on ""' && afterRedo === 'on,off "typed"',
    `${untouched} | ${afterTyping} | ${afterUndo} | ${afterRedo}`);
  // Typing after a pause is a step of its own: Ctrl+Z takes back the last of two, the menu's Undo the other.
  await page.evaluate(() => { const e = [...document.querySelectorAll(".window .editor")].find((x) => x.getClientRects().length); e.focus(); e.setSelectionRange(e.value.length, e.value.length); });
  await wait(1300);
  await page.keyboard.type(" more");
  await press("Control", "KeyZ");
  const oneBack = await visibleEditor();
  await menuItem("Untitled", "Edit", "Undo");
  await wait(300);
  check("typing after a pause is its own step, and Ctrl+Z and the menu's Undo walk back through the same history",
    oneBack === "typed" && (await visibleEditor()) === "" && (await undoRedo()) === "off,on", `${JSON.stringify(oneBack)} | ${JSON.stringify(await visibleEditor())}`);
  // A change the editor makes itself straight after typing is a step of its own: Undo takes back the conversion
  // and leaves what was typed.
  await page.evaluate(() => [...document.querySelectorAll(".window .editor")].find((e) => e.getClientRects().length).focus());
  await page.keyboard.type("abc");
  await press("Control", "KeyA");
  await menuItem("Untitled", "Edit", "To Uppercase");
  await wait(300);
  const converted = await visibleEditor();
  await page.evaluate(() => [...document.querySelectorAll(".window .editor")].find((e) => e.getClientRects().length).focus());
  await press("Control", "KeyZ");
  const unconverted = await visibleEditor();
  await press("Control", "KeyZ");
  check("a conversion made straight after typing is its own step: one Undo takes it back, the next takes back the typing",
    converted === "ABC" && unconverted === "abc" && (await visibleEditor()) === "", `${JSON.stringify(converted)} | ${JSON.stringify(unconverted)} | ${JSON.stringify(await visibleEditor())}`);
  // Save As onto a file made in a terminal while the chooser was open: the machine is asked at the moment of the
  // answer, so the file is seen and the visitor is asked before it is replaced.
  await press("Control", "Shift", "KeyS");
  await page.waitForSelector(".is-dialog input");
  await toMemoryTerminal();
  await run(memoryPane, "clear; echo made-meanwhile > ~/made-meanwhile.txt");
  await page.evaluate(() => {
    const chooser = [...document.querySelectorAll(".window.is-dialog")].find((w) => w.querySelector(".chooser-path"));
    chooser.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    const field = chooser.querySelector("input");
    field.focus();
    field.value = "made-meanwhile.txt";
  });
  await page.keyboard.press("Enter");
  await dialogAnswer("already exists", "Cancel");
  log("ok   Save As onto a file made in a terminal while the chooser was open asks before replacing it");
  await page.evaluate(() => [...document.querySelectorAll(".window .editor")].find((e) => e.getClientRects().length).focus());
  await press("Control", "Shift", "KeyS");
  await page.waitForSelector(".is-dialog input");
  await page.$eval(".is-dialog input", (e) => { e.value = "/tmp/unseen/kept.txt"; });
  await page.keyboard.press("Enter");
  await dialogAnswer("already exists", "Cancel");
  await page.evaluate(() => [...document.querySelectorAll(".window")].find((w) => w.querySelector(".titlebar h2").textContent.includes("Untitled")).querySelector(".titlebar .close").click());
  // The document was typed in and undone above, so closing it asks.
  await dialogAnswer("Do you want to save the changes before closing?", "Don't Save");
  await toMemoryTerminal();
  await run(memoryPane, "clear; cat /tmp/unseen/kept.txt; cat ~/made-meanwhile.txt; rm -rf /tmp/unseen ~/made-meanwhile.txt");
  check("Save As onto a file in a folder of /tmp never shown asks before replacing it; Cancel keeps the file", await lineIs(memoryPane, "keep-me")() && await lineIs(memoryPane, "made-meanwhile")(),
    (await termText(memoryPane)).split("\n").slice(0, 2).join(" | "));
  // QTerminal greys Close Subterminal while the window has one subterminal.
  const closeSubterminal = await page.evaluate(() => {
    const panes = [...document.querySelectorAll(".window .terminal-pane")];
    const win = panes[panes.length - 1].closest(".window");
    [...win.querySelectorAll(".menubar > div > button")].find((b) => b.textContent === "Actions").click();
    const item = [...win.querySelectorAll(".menubar ul button")].find((b) => b.firstChild.textContent === "Close Subterminal");
    return item ? item.disabled : null;
  });
  await page.keyboard.press("Escape");
  check("Actions > Close Subterminal is greyed while there is one subterminal", closeSubterminal === true, String(closeSubterminal));
  // File > Open with two items selected opens both: the folder in a window of its own, the file in the editor.
  await page.evaluate(() => [...document.querySelectorAll(".window")].find((w) => w.querySelector(".titlebar h2").textContent === "mem-dir - Thunar")
    .dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })));
  await wait(300);
  await waitUntil("the file manager on /tmp/mem-dir still shows its two items",
    async () => (await namesInWindow("mem-dir - Thunar")).join(",") === "deeper,inside.txt", 15).catch(async (error) => {
    throw new Error(`${error.message}; it shows [${(await namesInWindow("mem-dir - Thunar")).join(",")}], windows [${(await titles()).join(" | ")}], dialogs [${(await dialogTexts()).join(" | ")}]`);
  });
  // Both are selected with GTK's selection rectangle: a drag from the empty part of the view across the items.
  const bandArea = await page.evaluate(() => {
    const win = [...document.querySelectorAll(".window")].find((w) => w.querySelector(".titlebar h2").textContent === "mem-dir - Thunar");
    const box = win.querySelector(".files-grid").getBoundingClientRect();
    return { left: box.left, top: box.top, right: box.right, bottom: box.bottom };
  });
  await page.mouse.move(bandArea.right - 30, bandArea.bottom - 30);
  await page.mouse.down();
  await page.mouse.move(bandArea.right - 60, bandArea.bottom - 60, { steps: 4 });
  const bandShown = await page.evaluate(() => Boolean(document.querySelector(".rubber-band")));
  await page.mouse.move(bandArea.left + 4, bandArea.top + 4, { steps: 12 });
  await page.mouse.up();
  await wait(300);
  check("a drag from empty space in the file manager draws the selection rectangle and selects the items it crosses, and they stay selected",
    bandShown && (await selectedInWindow("mem-dir - Thunar")) === "deeper,inside.txt" && !(await page.evaluate(() => Boolean(document.querySelector(".rubber-band")))),
    `${bandShown} | ${await selectedInWindow("mem-dir - Thunar")}`);
  // With Ctrl held, a second rectangle over one of them takes it out of the selection, and a plain one puts both back.
  const overFile = await itemInWindow("mem-dir - Thunar", "inside.txt");
  await page.keyboard.down("Control");
  await page.mouse.move(bandArea.right - 30, bandArea.bottom - 30);
  await page.mouse.down();
  await page.mouse.move(overFile.x + 20, overFile.y + 10, { steps: 10 });
  await page.mouse.move(overFile.x, overFile.y, { steps: 3 });
  await page.mouse.up();
  await page.keyboard.up("Control");
  await wait(300);
  const afterCtrlBand = await selectedInWindow("mem-dir - Thunar");
  await page.mouse.move(bandArea.right - 30, bandArea.bottom - 30);
  await page.mouse.down();
  await page.mouse.move(bandArea.left + 4, bandArea.top + 4, { steps: 12 });
  await page.mouse.up();
  await wait(300);
  check("a rectangle drawn with Ctrl held toggles what it crosses, and no text on the page is selected by either drag",
    afterCtrlBand === "deeper" && (await selectedInWindow("mem-dir - Thunar")) === "deeper,inside.txt" && (await page.evaluate(() => String(getSelection()))) === "",
    `${afterCtrlBand} | ${await selectedInWindow("mem-dir - Thunar")} | ${JSON.stringify(await page.evaluate(() => String(getSelection())))}`);
  await press("Control", "KeyO");
  await waitUntil("Open with two items selected opens the folder and the file",
    async () => (await titles()).includes("deeper - Thunar") && (await titles()).includes("/tmp/mem-dir/inside.txt - Mousepad"), 20);
  log("ok   File > Open with two items selected opens both of them");
  for (const title of ["deeper - Thunar", "/tmp/mem-dir/inside.txt - Mousepad"]) {
    await page.evaluate((t) => [...document.querySelectorAll(".window")].find((w) => w.querySelector(".titlebar h2").textContent === t).querySelector(".titlebar .close").click(), title);
  }
  // A file's path typed into the location bar opens the file.
  await page.evaluate(() => [...document.querySelectorAll(".window")].find((w) => w.querySelector(".titlebar h2").textContent === "mem-dir - Thunar")
    .dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })));
  await wait(300);
  await press("Control", "KeyL");
  await wait(300);
  await page.evaluate(() => { document.activeElement.value = "/etc/hostname"; });
  await page.keyboard.press("Enter");
  await waitUntil("a file's path in the location bar opens the file in the editor", async () => (await titles()).includes("/etc/hostname - Mousepad"), 20);
  check("a file's path typed into the location bar opens the file, with no error and the folder left in view",
    !(await dialogTexts()).some((t) => t.includes("Failed to open")) && (await titles()).includes("mem-dir - Thunar"), (await dialogTexts()).join(" | "));
  await page.evaluate(() => [...document.querySelectorAll(".window")].find((w) => w.querySelector(".titlebar h2").textContent === "/etc/hostname - Mousepad").querySelector(".titlebar .close").click());
  // The terminal was used since: the file manager comes to the front again before it is clicked in.
  await page.evaluate(() => [...document.querySelectorAll(".window")].find((w) => w.querySelector(".titlebar h2").textContent === "mem-dir - Thunar")
    .dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })));
  await wait(300);
  const memoryFile = await itemInWindow("mem-dir - Thunar", "inside.txt");
  // A plain click first: both items are still selected from the step above, and the menu acts on the selection.
  await page.mouse.click(memoryFile.x, memoryFile.y);
  await wait(200);
  await page.mouse.click(memoryFile.x, memoryFile.y, { button: "right" });
  await wait(300);
  await pressMenuItem("Move to Trash");
  await waitUntil("the file in /tmp goes to the Trash, which is on another filesystem", async () => !(await namesInWindow("mem-dir - Thunar")).includes("inside.txt"), 20);
  const deeper = await itemInWindow("mem-dir - Thunar", "deeper");
  await page.mouse.click(deeper.x, deeper.y, { count: 2 });
  await waitUntil("a folder inside opens on a double click", async () => (await titles()).includes("deeper - Thunar"), 20);
  // A double click on the title bar's icon closes the window, as xfwm4's menu button does.
  const titleIcon = await page.evaluate(() => {
    const box = [...document.querySelectorAll(".window")].find((w) => w.querySelector(".titlebar h2").textContent === "deeper - Thunar").querySelector(".titlebar img").getBoundingClientRect();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  });
  await page.mouse.click(titleIcon.x, titleIcon.y, { count: 2 });
  await wait(500);
  check("a double click on a title bar's icon closes the window and leaves no menu open",
    !(await titles()).includes("deeper - Thunar") && await page.$eval("#context-menu", (m) => m.hidden), (await titles()).join(" | "));
  await toMemoryTerminal();
  await run(memoryPane, "clear; ls /tmp/mem-dir; ls ~/.local/share/Trash/files | grep -c inside.txt; rm -rf /tmp/mem-dir /tmp/mem-note.txt ~/.local/share/Trash/files/inside.txt ~/.local/share/Trash/info/inside.txt.trashinfo");
  check("the file manager shows and changes what is really in /tmp", await lineIs(memoryPane, "deeper")() && await lineIs(memoryPane, "1")(),
    (await termText(memoryPane)).split("\n").slice(0, 3).join(" | "));

  // The power commands take systemd's options: --help prints its help and powers nothing off,
  // and shutdown with a time is kept, shown and cancelled.
  await run(memoryPane, "clear; poweroff --help | head -1; reboot --nope; shutdown bogus");
  check("poweroff --help, a bad option and a bad time say what systemd's would, and the machine stays on",
    (await termText(memoryPane)).includes("poweroff [OPTION") && (await termText(memoryPane)).includes("reboot: unrecognized option '--nope'")
    && (await termText(memoryPane)).includes("Failed to parse time specification: bogus") && await visible("desktop"), (await termText(memoryPane)).split("\n").slice(0, 4).join(" | "));
  await run(memoryPane, "clear; shutdown +5 2>&1 | cut -c1-22; sleep 2; shutdown --show 2>&1 | cut -c1-22; shutdown -c; sleep 2; shutdown --show");
  const scheduleLines = (await termText(memoryPane)).split("\n").map((l) => l.trim()).filter(Boolean);
  check("shutdown +5 is scheduled, shown by --show and cancelled by -c", scheduleLines.slice(0, 3).join("|") === "Shutdown scheduled for|Shutdown scheduled for|No scheduled shutdown."
    && await visible("desktop"), scheduleLines.slice(0, 4).join(" | "));

  // xfwm4's window menu, on the title bar's right button, its icon, and the window's button in the panel.
  const windowBox = () => page.evaluate(() => {
    const panes = [...document.querySelectorAll(".window .terminal-pane")];
    const win = panes[panes.length - 1].closest(".window");
    return { left: win.offsetLeft, top: win.offsetTop, height: win.offsetHeight, hidden: win.hidden, max: win.classList.contains("is-maximized"), z: Number(win.style.zIndex) };
  });
  const titleBarMenu = async () => {
    const at = await page.evaluate(() => {
      const panes = [...document.querySelectorAll(".window .terminal-pane")];
      const box = panes[panes.length - 1].closest(".window").querySelector(".titlebar h2").getBoundingClientRect();
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    });
    await page.mouse.click(at.x, at.y, { button: "right" });
    await wait(300);
    return at;
  };
  const topItems = () => page.$$eval("#context-menu > button, #context-menu > .context-sub > button", (b) => b.map((x) => x.textContent.trim()));
  await titleBarMenu();
  check("a right click on a title bar opens xfwm4's window menu", (await topItems()).join("|")
    === "Maximize|Minimize|Minimize Other Windows|Move|Resize|Always on Top|Roll Window Up|Fullscreen|Always on Visible Workspace|Move to Another Workspace|Close", (await topItems()).join("|"));
  await page.screenshot({ path: resolve(shots, "27-window-menu.png") });
  await pressMenuItem("Maximize");
  const maximised = (await windowBox()).max;
  await titleBarMenu();
  await pressMenuItem("Unmaximize");
  const normal = await windowBox();
  await titleBarMenu();
  await pressMenuItem("Roll Window Up");
  const rolled = (await windowBox()).height;
  await titleBarMenu();
  await pressMenuItem("Roll Window Down");
  check("Maximize, Unmaximize, Roll Window Up and Roll Window Down do what they say", maximised && !normal.max && rolled < 60 && (await windowBox()).height === normal.height,
    `${maximised} ${normal.max} ${rolled} ${(await windowBox()).height} ${normal.height}`);
  const grabbed = await titleBarMenu();
  await pressMenuItem("Move");
  await page.mouse.move(grabbed.x + 10, grabbed.y + 10);
  await page.mouse.move(grabbed.x + 130, grabbed.y + 90, { steps: 8 });
  await page.mouse.click(grabbed.x + 130, grabbed.y + 90);
  await wait(300);
  check("Move makes the window follow the pointer until a click", (await windowBox()).left > normal.left + 60 && (await windowBox()).top > normal.top + 40,
    `${normal.left},${normal.top} -> ${(await windowBox()).left},${(await windowBox()).top}`);
  await titleBarMenu();
  await pressMenuItem("Always on Top");
  check("Always on Top puts the window above the others' band", (await windowBox()).z > 50000, String((await windowBox()).z));
  await titleBarMenu();
  await pressMenuItem("Same as Other Windows");
  // Minimize, Resize, Fullscreen and Minimize Other Windows, each by what it does to the windows.
  const lastTask = async (button = "left") => {
    const at = await page.evaluate(() => { const all = [...document.querySelectorAll("#tasks button")].filter((b) => b.getClientRects().length); const box = all[all.length - 1].getBoundingClientRect(); return { x: box.x + box.width / 2, y: box.y + box.height / 2 }; });
    await page.mouse.click(at.x, at.y, { button });
    await wait(300);
  };
  await titleBarMenu();
  await pressMenuItem("Minimize");
  const minimised = (await windowBox()).hidden;
  await lastTask();
  check("Minimize hides the window, and its panel button brings it back", minimised && !(await windowBox()).hidden, `${minimised} ${(await windowBox()).hidden}`);
  const sizeOf = () => page.evaluate(() => { const panes = [...document.querySelectorAll(".window .terminal-pane")]; const win = panes[panes.length - 1].closest(".window"); return { w: win.offsetWidth, h: win.offsetHeight, full: win.classList.contains("is-fullscreen") }; });
  const sizeBefore = await sizeOf();
  const held = await titleBarMenu();
  await pressMenuItem("Resize");
  await page.mouse.move(held.x + 10, held.y + 10);
  await page.mouse.move(held.x + 90, held.y + 70, { steps: 8 });
  await page.mouse.click(held.x + 90, held.y + 70);
  await wait(300);
  check("Resize makes the window's size follow the pointer until a click", (await sizeOf()).w > sizeBefore.w + 40 && (await sizeOf()).h > sizeBefore.h + 30,
    `${sizeBefore.w}x${sizeBefore.h} -> ${(await sizeOf()).w}x${(await sizeOf()).h}`);
  await titleBarMenu();
  await pressMenuItem("Fullscreen");
  const wentFull = (await sizeOf()).full;
  // Nothing of the window's frame or the panel is in sight now: Alt+Space, xfwm4's key for the window menu, opens it.
  await press("Alt", "Space");
  await wait(300);
  const whileFull = await topItems();
  await pressMenuItem("Leave Fullscreen");
  check("Fullscreen fills the screen, and the menu then offers Leave Fullscreen, which undoes it",
    wentFull && whileFull.includes("Leave Fullscreen") && !whileFull.includes("Fullscreen") && !(await sizeOf()).full, `${wentFull} ${whileFull.join("|")}`);
  const shownWindows = () => page.evaluate(() => [...document.querySelectorAll(".window")].filter((w) => !w.hidden && !w.classList.contains("is-dialog")).map((w) => w.querySelector(".titlebar h2").textContent));
  const shownBefore = await shownWindows();
  // Two windows can share a title, so the windows in view are marked, and each comes back by its own panel button:
  // the panel's buttons stand in the order the windows were opened, as the windows do in the page.
  await page.evaluate(() => { for (const w of document.querySelectorAll(".window:not(.is-dialog)")) w.dataset.wasShown = String(!w.hidden); });
  await titleBarMenu();
  await pressMenuItem("Minimize Other Windows");
  const shownAfter = await shownWindows();
  await page.evaluate(() => {
    const all = [...document.querySelectorAll(".window:not(.is-dialog)")];
    const tasks = [...document.querySelectorAll("#tasks button")];
    if (all.length !== tasks.length) throw new Error(`${all.length} windows, ${tasks.length} panel buttons`);
    all.forEach((w, i) => { if (w.dataset.wasShown === "true" && w.hidden) tasks[i].click(); });
  });
  await wait(300);
  await toMemoryTerminal();
  check("Minimize Other Windows leaves this window alone on the screen, and the others come back from the panel",
    shownBefore.length > 1 && shownAfter.length === 1 && (await shownWindows()).length === shownBefore.length, `${shownBefore.length} -> ${shownAfter.length} -> ${(await shownWindows()).length}`);
  // Always on Visible Workspace: the window is on every workspace until it is unticked.
  await titleBarMenu();
  await pressMenuItem("Always on Visible Workspace");
  await page.click('#workspaces [data-workspace="2"]');
  await wait(300);
  const onSecond = !(await windowBox()).hidden;
  await page.click('#workspaces [data-workspace="1"]');
  await wait(300);
  await titleBarMenu();
  await pressMenuItem("✓ Always on Visible Workspace");
  await page.click('#workspaces [data-workspace="2"]');
  await wait(300);
  const goneFromSecond = (await windowBox()).hidden;
  await page.click('#workspaces [data-workspace="1"]');
  await wait(300);
  check("Always on Visible Workspace shows the window on every workspace until it is unticked", onSecond && goneFromSecond && !(await windowBox()).hidden, `${onSecond} ${goneFromSecond}`);
  await titleBarMenu();
  const workspaceItem = await page.evaluate(() => {
    const box = [...document.querySelectorAll("#context-menu > .context-sub > button")].find((b) => b.textContent.trim() === "Move to Another Workspace").getBoundingClientRect();
    return { x: box.x + 40, y: box.y + box.height / 2 };
  });
  await page.mouse.move(workspaceItem.x - 4, workspaceItem.y);
  await page.mouse.move(workspaceItem.x, workspaceItem.y);
  await wait(400);
  await pressMenuItem("Workspace 2");
  check("Move to Another Workspace sends the window there and leaves the view here",
    (await windowBox()).hidden && (await page.$eval("#workspaces .is-current", (e) => e.textContent)) === "1");
  await page.click('#workspaces [data-workspace="2"]');
  await wait(300);
  const taskButton = await page.evaluate(() => { const box = document.querySelector("#tasks button:not([hidden])").getBoundingClientRect(); return { x: box.x + box.width / 2, y: box.y + box.height / 2 }; });
  await page.mouse.click(taskButton.x, taskButton.y, { button: "right" });
  await wait(300);
  check("on workspace 2 the window is there, and its panel button opens the same menu", !(await windowBox()).hidden && (await topItems()).includes("Minimize Other Windows"), (await topItems()).join("|"));
  await page.keyboard.press("Escape");
  await page.keyboard.type("exit\n");
  await waitUntil("exit closes the terminal on workspace 2", async () => (await paneCount()) === 0, 20);
  await page.click('#workspaces [data-workspace="1"]');
  await wait(300);
  check("back on workspace 1 the other windows are as they were", (await paneCount()) === panesBeforeRoot, `${await paneCount()} of ${panesBeforeRoot}`);

  // A new terminal takes over a shell started ahead of it, so its prompt is there with the window (zsh needs two to
  // four seconds here otherwise). The witness is the shell's own age: older than the window. A shell that ends also
  // replaces the waiting one, so the next terminal has the commands just typed, as on Kali.
  await wait(12000);
  await terminalLauncher("Terminal Emulator");
  await waitUntil("the new terminal's window", async () => (await paneCount()) === panesBeforeRoot + 1, 10);
  const readyPane = await lastPane();
  await waitUntil("the new terminal's prompt", promptBack(readyPane), 30);
  await run(readyPane, "echo shell-age=$(ps -o etimes= -p $$ | tr -d ' ') shell-nice=$(ps -o ni= -p $$ | tr -d ' ')");
  const shellAge = Number((await termText(readyPane)).match(/^shell-age=(\d+) /m)?.[1]);
  check("a new terminal's shell was started before its window opened", shellAge >= 6, `shell age ${shellAge} s`);
  // Started at the lowest priority so it does not compete with the terminal in use, and given a normal one when taken.
  const shellNice = (await termText(readyPane)).match(/shell-nice=(-?\d+)$/m)?.[1];
  check("the shell kept ready runs at a normal priority once a terminal has it", shellNice === "0", `nice ${shellNice}`);
  await run(readyPane, "echo hist-marker-77");
  await page.keyboard.type("exit\n");
  await waitUntil("exit closes that terminal", async () => (await paneCount()) === panesBeforeRoot, 20);
  await wait(12000);
  await page.click('.panel button[data-open="terminal"]');
  await waitUntil("the next terminal's window", async () => (await paneCount()) === panesBeforeRoot + 1, 10);
  await waitUntil("the next terminal's prompt", promptBack(readyPane), 30);
  // The marker is split in the command, so the command's own line in the history does not count.
  await run(readyPane, "clear; echo found=$(fc -l 1 | grep -c 'hist-mark''er-77')");
  check("the next terminal has the last terminal's commands in its history", await lineIs(readyPane, "found=1")(),
    (await termText(readyPane)).split("\n").slice(0, 3).join(" | "));
  // A shell reads ~/.zshrc as it starts. The shell kept ready was started before this edit, so a terminal opened
  // now must not be given it: its shell has to know the alias. No shell ends in between, so nothing else renews it.
  await wait(3000);
  await run(readyPane, "clear; cp ~/.zshrc /tmp/zshrc-kept; echo \"alias rc-witness='echo read-after-the-edit'\" >> ~/.zshrc");
  await wait(7000);
  await terminalLauncher("Terminal Emulator");
  await waitUntil("a terminal opened after the edit", async () => (await paneCount()) === panesBeforeRoot + 2, 10);
  const editedPane = await lastPane();
  await waitUntil("its prompt", promptBack(editedPane), 90);
  await run(editedPane, "clear; rc-witness");
  check("a terminal opened after ~/.zshrc was edited has a shell that read the edit", await lineIs(editedPane, "read-after-the-edit")(),
    (await termText(editedPane)).split("\n").slice(0, 3).join(" | "));
  await run(editedPane, "cp /tmp/zshrc-kept ~/.zshrc; rm /tmp/zshrc-kept");
  await page.keyboard.type("exit\n");
  await waitUntil("exit closes that terminal", async () => (await paneCount()) === panesBeforeRoot + 1, 20);
  await page.evaluate(() => { const panes = [...document.querySelectorAll(".window .terminal-pane")]; panes[panes.length - 1].closest(".window").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); });
  await wait(300);
  await page.keyboard.type("exit\n");
  await waitUntil("exit closes it", async () => (await paneCount()) === panesBeforeRoot, 20);

  // The tray. nm-applet's menu, and its Disconnect, which takes eth0 down inside the machine; connecting again
  // brings it back.
  const menuTexts = () => page.$$eval("#context-menu button", (b) => b.map((x) => x.textContent));
  const menuClick = (text) => page.evaluate((t) => [...document.querySelectorAll("#context-menu button")].find((b) => b.textContent === t).click(), text);
  const networkIcon = () => page.$eval("#network-button img", (i) => i.getAttribute("src"));
  await page.click("#network-button");
  check("the network icon opens nm-applet's menu for a wired connection",
    (await menuTexts()).join("|") === "Ethernet Network|Wired connection 1|Disconnect|VPN Connections|Add a VPN connection…", (await menuTexts()).join("|"));
  await page.screenshot({ path: resolve(shots, "23-network-menu.png") });
  // Pressed with the mouse itself, and typed after with no click on the terminal in between: the panel and its menu
  // must not have taken the keyboard.
  await pressMenuItem("Disconnect");
  await waitUntil("the icon shows no connection", async () => (await networkIcon()).includes("nm-no-connection"), 30);
  check("disconnecting is announced as nm-applet announces it",
    (await page.$eval("#notices", (e) => e.textContent)).includes("DisconnectedThe network connection has been disconnected."), await page.$eval("#notices", (e) => e.textContent));
  await focusTask("kali@kali");
  await run(0, "clear; ip -br addr show eth0 | tr -s ' '; ping -c 1 -W 2 10.0.2.2 2>&1 | tail -1");
  check("Disconnect takes eth0 down in the machine: no address, and the network is unreachable",
    await lineIs(0, "eth0 DOWN")() && (await termText(0)).includes("Network is unreachable"), (await termText(0)).split("\n").slice(0, 4).join(" | "));
  await page.click("#network-button");
  check("disconnected, the menu offers the connection again",
    (await menuTexts()).join("|") === "Ethernet Network|disconnected|Available|Wired connection 1|VPN Connections|Add a VPN connection…", (await menuTexts()).join("|"));
  await pressMenuItem("Wired connection 1");
  await waitUntil("the icon shows the wired connection", async () => (await networkIcon()).includes("network-wired-symbolic"), 30);
  check("connecting is announced with the connection's name, as nm-applet words it",
    (await page.$eval("#notices", (e) => e.textContent)).includes("Connection EstablishedYou are now connected to “Wired connection 1”."), await page.$eval("#notices", (e) => e.textContent));
  // A second click on a panel plugin's button closes its menu, as a GTK menu button's does.
  const closesOnSecondClick = [];
  for (const id of ["network-button", "volume-button", "notification-button", "power-manager-button", "terminal-arrow"]) {
    await page.click(`#${id}`);
    await wait(250);
    const opened = await page.$eval("#context-menu", (m) => !m.hidden);
    await page.click(`#${id}`);
    await wait(250);
    closesOnSecondClick.push(`${id}:${opened && await page.$eval("#context-menu", (m) => m.hidden)}`);
  }
  check("a second click on each panel plugin's button closes its menu", closesOnSecondClick.every((r) => r.endsWith(":true")), closesOnSecondClick.join(" "));
  await focusTask("kali@kali");
  await run(0, "clear; ip -4 -br addr show eth0 | grep -o 10.0.2.15/24; ip route | grep -o 'default via 10.0.2.2'; nmap -sn -n 10.0.2.2 | grep -o '1 host up'; "
    + "cat /sys/class/net/eth0/address; ip -6 -o addr show eth0 scope link | grep -o 'fe80[0-9a-f:]*/64'", 120);
  check("connecting again gives eth0 its address and route back, and the gateway answers",
    await lineIs(0, "10.0.2.15/24")() && await lineIs(0, "default via 10.0.2.2")() && await lineIs(0, "1 host up")(), (await termText(0)).split("\n").slice(0, 5).join(" | "));
  const cardAddress = (await termText(0)).match(/^([0-9a-f]{2}(:[0-9a-f]{2}){5})$/m)?.[1];
  const linkLocal = (await termText(0)).match(/^(fe80[0-9a-f:]*\/64)$/m)?.[1];
  // Its other menu, on the right button, and Connection Information with the card's own hardware address.
  await page.click("#network-button", { button: "right" });
  check("a right click opens nm-applet's other menu",
    (await menuTexts()).join("|") === "✓ Enable Networking|✓ Enable Notifications|Connection Information|Edit Connections…|About", (await menuTexts()).join("|"));
  await menuClick("Connection Information");
  const information = await page.evaluate(() => [...document.querySelectorAll(".connection-information dl")].map((dl) =>
    [...dl.children].map((c) => c.textContent).join("|")).join(" / "));
  check("Connection Information shows the machine's own card and addresses", Boolean(cardAddress) && Boolean(linkLocal)
    && information === `Interface|Ethernet (eth0)|Hardware Address|${String(cardAddress).toUpperCase()}|Driver|ne2k-pci|Speed|Unknown|Security|None`
      + " / IP Address|10.0.2.15|Broadcast Address|10.0.2.255|Subnet Mask|255.255.255.0|Default Route|10.0.2.2|Primary DNS|10.0.2.2"
      + ` / IP Address|${linkLocal}`, `${cardAddress} ${linkLocal}: ${information}`);
  await page.screenshot({ path: resolve(shots, "24-connection-information.png") });
  await dialogAnswer("Hardware Address", "Close");

  // The panel and its menus never take the keyboard from the window in front, and an Esc that closes a menu stops
  // there. With either wrong, what is typed next is lost: the panel button took a typed space as a press, and the
  // shell took the letter after the Esc as an Esc combination.
  await focusTask("kali@kali");
  await page.click(".window.is-active .xterm", { button: "right" });
  await waitUntil("the terminal's own menu", async () => (await menuTexts()).includes("Paste Clipboard"), 5);
  await page.keyboard.press("Escape");
  // No "clear;" before it: with the first letter eaten, "cho ..." is no command and the line below never prints.
  await run(0, "echo esc-stayed-in-the-menu");
  await page.click("#notification-button");
  await waitUntil("the notification menu", async () => (await menuTexts()).includes("Do not disturb"), 5);
  await page.keyboard.press("Escape");
  await run(0, "echo typed after the panel");
  check("after a menu is closed with Esc, in a window or on the panel, typing reaches the terminal whole",
    await lineIs(0, "esc-stayed-in-the-menu")() && await lineIs(0, "typed after the panel")(), (await termText(0)).split("\n").slice(0, 6).join(" | "));

  // The desktop's programs read the machine's files as kali may, no further: an empty file opens as an empty
  // document (v86 hands back nothing for one, which must not read as an error), a file only root may read is refused
  // (v86's filesystem checks no permissions itself), a folder only root may list is refused with Thunar's words, and
  // root's own Mousepad reads what root may.
  const editorText = () => page.evaluate(() => [...document.querySelectorAll(".window .editor")].find((e) => e.getClientRects().length)?.value);
  const closeWindowTitled = (part) => page.evaluate((p) => [...document.querySelectorAll(".window")]
    .find((w) => w.querySelector(".titlebar h2").textContent.includes(p)).querySelector(".titlebar .close").click(), part);
  await run(0, "clear; : > ~/empty-note.txt; mousepad ~/empty-note.txt");
  await waitUntil("the empty file opens in the editor", async () => (await titles()).includes("~/empty-note.txt - Mousepad"), 20);
  check("an empty file opens as an empty document", (await editorText()) === "", JSON.stringify(await editorText()));
  await closeWindowTitled("empty-note.txt");
  await focusTask("kali@kali");
  await run(0, "rm ~/empty-note.txt; mousepad /etc/shadow");
  await dialogAnswer('Failed to open "shadow".Permission denied', "Close");
  check("kali's editor does not open a file only root may read", !(await titles()).some((t) => t.includes("shadow")), (await titles()).join(" | "));
  // GTK's file chooser, asked for a folder kali may not list, shows it empty and says why in a dialog.
  await focusTask("kali@kali");
  await run(0, "clear; mousepad");
  await waitUntil("an empty Mousepad", async () => (await titles()).some((t) => t.startsWith("Untitled")), 20);
  await press("Control", "KeyO");
  await waitUntil("its Open File chooser", () => page.evaluate(() => Boolean(document.querySelector(".is-dialog .chooser-path button"))), 10);
  await page.evaluate(() => document.querySelector(".is-dialog .chooser-path button").click());
  const chooserRow = (name) => page.evaluate((n) => {
    const row = [...document.querySelectorAll(".is-dialog .chooser-files tbody tr")].find((r) => r.querySelector("span")?.textContent === n);
    if (!row) return null;
    row.scrollIntoView({ block: "center" });
    const box = row.getBoundingClientRect();
    return { x: box.x + 60, y: box.y + box.height / 2 };
  }, name);
  await waitUntil("the top of the filesystem in the chooser", async () => Boolean(await chooserRow("root")), 10);
  const rootRow = await chooserRow("root");
  await page.mouse.click(rootRow.x, rootRow.y, { count: 2 });
  await dialogAnswer("Could not read the contents of root", "Close");
  check("the file chooser shows a folder kali may not list as empty, with GTK's dialog for the reason",
    (await page.$$eval(".is-dialog .chooser-files tbody tr", (r) => r.length)) === 0);
  await page.evaluate(() => [...document.querySelectorAll(".window.is-dialog")].find((w) => w.querySelector(".chooser-path")).querySelector('[data-act="cancel"]').click());
  await closeWindowTitled("Untitled");
  await focusTask("kali@kali");
  await run(0, "thunar /root");
  await dialogAnswer('Failed to open directory "root".Error opening directory “/root”: Permission denied', "Close");
  await waitUntil("the file manager shows the folder above instead", async () => (await titles()).includes("File System - Thunar"), 10);
  check("the file manager does not list a folder only root may list, and shows the folder above", !(await fileNames()).includes(".zshrc"), (await fileNames()).slice(0, 8).join(","));
  await closeWindowTitled("File System - Thunar");
  await focusTask("kali@kali");
  await page.keyboard.type("clear; sudo -k; sudo mousepad /etc/shadow\n");
  await waitUntil("sudo asks for the password", async () => (await termText(0)).includes("[sudo] password for kali:"), 60);
  await page.keyboard.type("kali\n");
  await waitUntil("root's editor opens the file", async () => (await titles()).includes("/etc/shadow - Mousepad"), 30);
  check("root's Mousepad reads what root may", String(await editorText()).startsWith("root:"), String(await editorText()).slice(0, 20));
  await closeWindowTitled("/etc/shadow - Mousepad");
  await focusTask("kali@kali");
  await waitUntil("the prompt after sudo mousepad", promptBack(0), 30);

  // Drag and drop in the file manager: a file dragged onto a folder moves into it. The pointer moves as a hand does;
  // one that jumps to the folder and lets go at once gets no dragover from the browser, and so no drop.
  await run(0, "clear; mkdir -p ~/dnd/box; : > ~/dnd/drag-me.txt; thunar ~/dnd");
  await waitUntil("the folder for the drag", async () => (await titles()).includes("dnd - Thunar"), 20);
  const dndItem = (name) => page.evaluate((n) => {
    const win = [...document.querySelectorAll(".window")].find((w) => w.querySelector(".titlebar h2").textContent === "dnd - Thunar");
    const item = [...win.querySelectorAll(".files-grid [data-path]")].find((b) => b.dataset.path.endsWith(`/${n}`));
    if (!item) return null;
    const box = item.getBoundingClientRect();
    return { x: box.x + box.width / 2, y: box.y + 24 };
  }, name);
  await waitUntil("the file and the folder in the view", async () => Boolean(await dndItem("drag-me.txt")) && Boolean(await dndItem("box")), 15);
  const dragFrom = await dndItem("drag-me.txt");
  const dragTo = await dndItem("box");
  await page.mouse.move(dragFrom.x, dragFrom.y);
  await page.mouse.down();
  for (let i = 1; i <= 30; i++) {
    await page.mouse.move(dragFrom.x + (dragTo.x - dragFrom.x) * i / 30, dragFrom.y + 6 + (dragTo.y - dragFrom.y - 6) * i / 30);
    await wait(25);
  }
  await page.mouse.move(dragTo.x + 2, dragTo.y + 2);
  await wait(700);
  await page.mouse.up();
  await waitUntil("the dragged file leaves the folder's view", async () => !(await dndItem("drag-me.txt")), 20);
  await closeWindowTitled("dnd - Thunar");
  await focusTask("kali@kali");
  await run(0, "clear; ls ~/dnd/box; rm -rf ~/dnd");
  check("a file dragged onto a folder in the file manager moves into it", await lineIs(0, "drag-me.txt")(), (await termText(0)).split("\n").slice(0, 3).join(" | "));

  // The volume plugin: a slider to 153% with a switch, the icon following both, and Audio mixer..., which runs a
  // program this machine does not have.
  const volumeIcon = () => page.$eval("#volume-button img", (i) => i.getAttribute("src"));
  await page.click("#volume-button");
  check("the volume icon opens the plugin's menu: a slider at 100 of 153, the sound switch on, and Audio mixer...",
    await page.$eval("#context-menu .menu-scale input", (e) => `${e.value}/${e.max}`) === "100/153"
    && await page.$eval("#context-menu .menu-scale .menu-switch", (e) => e.classList.contains("is-on")) && (await menuTexts()).join("|") === "Audio mixer...");
  await page.$eval("#context-menu .menu-scale input", (e) => { e.value = "20"; e.dispatchEvent(new Event("input", { bubbles: true })); });
  check("the slider moves the level and the panel icon follows", (await volumeIcon()).includes("audio-volume-low")
    && (await page.$eval("#volume-button", (e) => e.title)).startsWith("Volume 20%"), await volumeIcon());
  await page.click("#context-menu .menu-scale .menu-switch");
  check("the switch mutes", (await volumeIcon()).includes("audio-volume-muted") && (await page.$eval("#volume-button", (e) => e.title)).startsWith("Volume 20% (muted)"));
  await page.screenshot({ path: resolve(shots, "25-volume-menu.png") });
  await menuClick("Audio mixer...");
  await dialogAnswer('Failed to execute command "pavucontrol".', "Close");
  // The power manager's plugin, as on a machine with no battery.
  await page.click("#power-manager-button");
  check("the power icon opens the plugin's menu: Presentation mode with a switch, and Settings...",
    (await menuTexts()).join("|") === "Presentation mode|Settings..." && await page.$eval("#context-menu button", (b) => Boolean(b.querySelector(".menu-switch"))));
  await page.keyboard.press("Escape");

  // Alt+F3: xfce4-appfinder with every application. Then the clock's calendar, for the record.
  await press("Alt", "F3");
  await waitUntil("Application Finder", async () => (await titles()).includes("Application Finder"), 10);
  check("Alt+F3 lists the applications", (await page.$$eval(".appfinder li", (l) => l.map((x) => x.textContent))).includes("nmap"));
  await page.screenshot({ path: resolve(shots, "12-appfinder.png") });
  await page.evaluate(() => [...document.querySelectorAll(".window")].find((w) => w.querySelector(".titlebar h2").textContent === "Application Finder").querySelector(".close").click());
  await page.click("#clock");
  await page.screenshot({ path: resolve(shots, "13-calendar.png") });
  await page.keyboard.press("Escape");

  // Alt+F2 with exo-open --launch WebBrowser is the Web Browser launcher typed by hand: the same error, and no terminal.
  const panesBeforeRun = await paneCount();
  await press("Alt", "F2");
  await page.waitForSelector(".is-dialog input");
  await page.keyboard.type("exo-open --launch WebBrowser");
  await page.evaluate(() => [...document.querySelectorAll(".window.is-dialog .dialog-buttons button")].find((b) => b.textContent === "Launch").click());
  await wait(1500);
  check("exo-open --launch WebBrowser in the run dialog fails as the Web Browser launcher does and opens no terminal",
    (await dialogTexts()).some((t) => t.includes("Failed to execute default Web Browser.")) && (await paneCount()) === panesBeforeRun,
    `dialogs: ${(await dialogTexts()).length}; terminals ${panesBeforeRun} -> ${await paneCount()}`);
  await dialogAnswer("Failed to execute default Web Browser.", "Close");

  // Find and Replace in a document of its own. A plain text search puts "Replace with" in as typed, dollar signs
  // included; a regular expression that does not parse is no match, with text selected or not.
  await page.click('.panel button[data-open="editor"]');
  await waitUntil("an editor window in front", () => page.evaluate(() => Boolean(document.querySelector(".window.is-active .editor-docs"))), 15);
  await page.evaluate(() => {
    window.__replaceArea = [...document.querySelectorAll(".window.is-active .editor-docs textarea")].find((area) => area.offsetParent !== null);
    window.__replaceArea.focus();
  });
  await page.keyboard.type("it costs 5 and (x");
  await press("Control", "KeyR");
  await page.waitForSelector('.is-dialog [data-field="find"]');
  const replaceField = (name, text) => page.$eval(`.is-dialog [data-field="${name}"]`, (el, t) => { el.value = t; el.dispatchEvent(new Event("input", { bubbles: true })); }, text);
  const replaceOption = (name, on) => page.$eval(`.is-dialog [data-option="${name}"]`, (el, want) => { if (el.checked !== want) el.click(); }, on);
  const replaceText = () => page.evaluate(() => window.__replaceArea.value);
  const replaceOptionsBefore = await page.$$eval(".is-dialog [data-option]", (all) => all.filter((el) => el.type === "checkbox").map((el) => [el.dataset.option, el.checked]));
  await replaceOption("regex", false);
  await replaceOption("replaceAll", true);
  await replaceField("find", "5");
  await replaceField("with", "$$9 or $&");
  await page.click('.is-dialog [data-act="replace"]');
  await wait(500);
  check("a plain text replace puts the typed text in as typed, dollar signs included", (await replaceText()) === "it costs $$9 or $& and (x", await replaceText());
  await replaceOption("regex", true);
  await replaceOption("replaceAll", false);
  await replaceField("find", "(");
  await replaceField("with", "y");
  await page.evaluate(() => window.__replaceArea.setSelectionRange(0, 2));
  const errorsBeforeReplace = errors.length;
  await page.click('.is-dialog [data-act="replace"]');
  await wait(500);
  check("Replace with a regular expression that does not parse and text selected changes nothing and throws nothing",
    errors.length === errorsBeforeReplace && (await replaceText()) === "it costs $$9 or $& and (x", errors.slice(errorsBeforeReplace).join(" | ").slice(0, 160));
  // The search options are shared by every editor window, so they go back as they were.
  for (const [name, on] of replaceOptionsBefore) await replaceOption(name, on);
  await page.keyboard.press("Escape");
  await page.evaluate(() => document.querySelector(".window.is-active .close").click());
  await dialogAnswer("Do you want to save the changes before closing?", "Don't Save");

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
  await waitUntil("the power card with the network off", () => visible("power-size"), 10);
  check("switched off: the power card no longer says the machine goes online", await page.$eval("#power-network", (e) => e.hidden));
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
  // An error thrown in the page fails the run, whatever the checks said.
  process.exitCode = failed || errors.length ? 1 : 0;
}

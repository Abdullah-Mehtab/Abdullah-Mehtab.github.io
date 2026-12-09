// ABOUTME: Builds kali/machine/: the Kali box's packed filesystem and the saved, already booted machine the page restores.
// ABOUTME: Needs Docker and a Chrome or chrome-headless-shell (CHROME_PATH). Run: node kali-src/build.mjs (KALI_KEEP_PACKAGES=1 to keep the last build's packages).
import { execFileSync } from "node:child_process";
import { createReadStream, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync, readdirSync } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { dirname, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { zstdCompressSync, constants as zlib } from "node:zlib";
import puppeteer from "puppeteer-core";

const src = dirname(fileURLToPath(import.meta.url));
const repo = resolve(src, "..");
const site = resolve(repo, "kali");
const machine = resolve(site, "machine");
const work = resolve(repo, ".claude-tools", "kali-build");
const PORT = 4175;
// Packs the filesystem (Python 3.14 has zstd built in), pinned so a rebuild packs with the same tools.
const PACKER = "python:3.14-slim@sha256:cd89c30eda26ee911a4611b18680086e0ea42e6f5f8cbe653d07fa7958c9cec8";

// Must match the options in kali/kali.js: a state only restores into the machine it was saved from.
const MEMORY_MB = 256;
// The page's network switch, written into the manifest: "fetch", the visitor's browser carries the machine's web
// requests (v86's fetch network, kali/network.js and kali-web-bridge), and the smoke test below checks it does. To turn
// the network off, set "network": "off" in the published manifest.json: no rebuild, the page tells the machine at each
// start and it runs with no network, as before the network existed.
const NETWORK = "fetch";
// The bridge's CA key: made in the machine while the build runs, and removed before the machine is saved.
const CA_KEY = "/etc/kali-web-bridge/ca.key";

function sh(cmd, args, options = {}) {
  console.log(`$ ${cmd} ${args.join(" ")}`);
  return execFileSync(cmd, args, { stdio: options.capture ? ["ignore", "pipe", "inherit"] : "inherit", encoding: "utf8", ...options });
}

// Only the browser named in CHROME_PATH is used, never one found on the system: on the owner's machine that would be
// their own Chrome, which build runs must not touch.
function findChrome() {
  const path = process.env.CHROME_PATH;
  if (!path || !existsSync(path)) throw new Error("Set CHROME_PATH to chrome-headless-shell (or another Chrome to use for the build).");
  return path;
}

// KALI_BOOT_ONLY=1 reuses the packed filesystem from the last run and only boots and saves; KALI_VERBOSE=1
// shows the kernel's boot messages. Both are for working on the boot; a release build uses neither.
const bootOnly = process.env.KALI_BOOT_ONLY === "1";
// KALI_KEEP_PACKAGES=1 builds on the packages and kernel of the last full build (the images kali-box-packages and
// kali-box-kernel), for a change to the machine's own programs: only rootfs/ and the Dockerfile's last stage run.
// A full build installs from the live mirrors, so it brings that day's kernel and tools and replaces most of the
// machine's published files. Without those two images this stops and says so; it never falls back to a full build.
const keepPackages = process.env.KALI_KEEP_PACKAGES === "1";
function requireImage(name) {
  try { execFileSync("docker", ["image", "inspect", name], { stdio: "ignore" }); } catch {
    throw new Error(`KALI_KEEP_PACKAGES=1 needs the image "${name}" from the last full build, and Docker does not have it. Run a full build (without KALI_KEEP_PACKAGES).`);
  }
}
const cmdline = "rw init=/sbin/kali-init console=ttyS3 tsc=reliable mitigations=off random.trust_cpu=on" +
  (process.env.KALI_VERBOSE === "1" ? "" : " quiet");

// 1. Image and kernel.
if (!bootOnly) {
  rmSync(work, { recursive: true, force: true });
  mkdirSync(work, { recursive: true });
  if (keepPackages) {
    requireImage("kali-box-kernel");
    requireImage("kali-box-packages");
    sh("docker", ["build", "--platform", "linux/386", "--build-arg", "PACKAGES=kali-box-packages", "-t", "kali-box", src]);
  } else {
    sh("docker", ["build", "--platform", "linux/386", "--target", "kernel", "-t", "kali-box-kernel", src]);
    sh("docker", ["build", "--platform", "linux/386", "--target", "packages", "-t", "kali-box-packages", src]);
    sh("docker", ["build", "--platform", "linux/386", "-t", "kali-box", src]);
  }
  for (const [name, image] of [["kali-box-kernel-out", "kali-box-kernel"], ["kali-box-out", "kali-box"]]) {
    try { execFileSync("docker", ["rm", "-f", name], { stdio: "ignore" }); } catch {}
    sh("docker", ["create", "--platform", "linux/386", "--name", name, image]);
  }
  sh("docker", ["cp", "kali-box-kernel-out:/out/boot", resolve(work, "boot")]);
  sh("docker", ["export", "kali-box-out", "-o", resolve(work, "rootfs.tar")]);
  sh("docker", ["rm", "kali-box-kernel-out", "kali-box-out"]);
  // The page shows these (GRUB entries); read from the images so they cannot drift from what was built.
  const kernel = sh("docker", ["run", "--rm", "--platform", "linux/386", "kali-box-kernel", "ls", "/lib/modules"], { capture: true }).trim();
  const os = sh("docker", ["run", "--rm", "--platform", "linux/386", "kali-box", "sh", "-c", ". /etc/os-release; echo $VERSION_ID"], { capture: true }).trim();
  if (!/^\d[\w.-]+$/.test(kernel) || !/^\d{4}\.\d+$/.test(os)) throw new Error(`could not read the versions (kernel "${kernel}", Kali "${os}")`);
  writeFileSync(resolve(work, "versions.json"), JSON.stringify({ kernel, os }));
  // The package list the power card links to, beside each package's licence inside the machine.
  const packages = sh("docker", ["run", "--rm", "--platform", "linux/386", "kali-box", "dpkg-query", "-W", "-f", "${Package} ${Version}\\n"], { capture: true });
  if (packages.split("\n").length < 100) throw new Error("could not read the machine's package list");
  writeFileSync(resolve(work, "packages.txt"), `Packages in the /kali/ machine (Kali ${os}), with the Debian 12 kernel ${kernel}:\n\n${packages}`);

  // 2. Pack into v86's 9p layout, zstd compressed. Python 3.14 has zstd built in, so this runs in a container.
  // The files under flat/ are named by the hash of what they hold, and the packer leaves alone a name that is already
  // there, so the folder is kept: only files that changed are compressed (all 50,000 took 35 minutes), and the ones
  // the new file list no longer names are removed afterwards. Everything else of the last machine goes first, so a
  // build that fails leaves no saved machine behind.
  for (const name of ["fs.json", "state.bin.zst", "manifest.json", "packages.txt"]) rmSync(resolve(machine, name), { force: true });
  mkdirSync(resolve(machine, "flat"), { recursive: true });
  const mounts = ["-v", `${resolve(src, "vendor")}:/tools:ro`, "-v", `${work}:/work:ro`, "-v", `${machine}:/out`];
  sh("docker", ["run", "--rm", ...mounts, PACKER, "python", "-I", "/tools/fs2json.py", "--zstd", "--out", "/out/fs.json", "/work/rootfs.tar"]);
  sh("docker", ["run", "--rm", ...mounts, PACKER, "sh", "-c", "python -I /tools/copy-to-sha256.py --zstd /work/rootfs.tar /out/flat > /dev/null"]);
  const named = new Set();
  const collect = (entries) => {
    for (const entry of entries) {
      const target = entry[6];
      if (Array.isArray(target)) collect(target);
      else if (typeof target === "string" && (entry[3] & 0xf000) === 0x8000) named.add(target);
    }
  };
  collect(JSON.parse(readFileSync(resolve(machine, "fs.json"), "utf8")).fsroot);
  const onDisk = readdirSync(resolve(machine, "flat"));
  const present = new Set(onDisk);
  const stale = onDisk.filter((name) => !named.has(name));
  const lacking = [...named].filter((name) => !present.has(name));
  if (lacking.length) throw new Error(`the packer left out ${lacking.length} file(s) the file list names, for example ${lacking.slice(0, 3).join(", ")}`);
  for (const name of stale) rmSync(resolve(machine, "flat", name));
  console.log(`packed: ${named.size} files named, ${stale.length} no longer named and removed`);
}

// 3. Boot once, smoke test the tools and the setup, save the machine.
const types = { ".html": "text/html", ".js": "text/javascript", ".wasm": "application/wasm", ".json": "application/json" };
const roots = { "/kali/": site, "/boot/": resolve(work, "boot") };
// The page posts the saved machine back here: a 170 MB buffer is too big to return through page.evaluate.
let receiveState;
const stateArrived = new Promise((r) => { receiveState = r; });
const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (req.method === "POST" && path === "/state") {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => { res.writeHead(204); res.end(); receiveState(Buffer.concat(chunks)); });
    return;
  }
  if (path === "/") {
    res.writeHead(200, { "content-type": "text/html" });
    res.end(`<!doctype html><meta charset="utf-8"><script src="/kali/vendor/libv86.js"></script><script src="/kali/mux.js"></script><script src="/kali/network.js"></script>`);
    return;
  }
  const prefix = Object.keys(roots).find((p) => path.startsWith(p));
  const file = prefix && resolve(roots[prefix], "." + path.slice(prefix.length - 1));
  try {
    const info = !file || !file.startsWith(roots[prefix]) ? null : await stat(file);
    if (!info || !info.isFile()) throw new Error();
    if (countFlat && path.startsWith("/kali/machine/flat/")) flatServed += info.size;
    res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream" });
    createReadStream(file).pipe(res);
  } catch { res.writeHead(404); res.end(); }
}).listen(PORT, "127.0.0.1");
// While the first visit is measured, the machine's own files fetched on demand are counted here.
let countFlat = false;
let flatServed = 0;

// The browser profile lives in the build folder; left to itself Chrome would put one in the system temp folder.
const browser = await puppeteer.launch({ executablePath: findChrome(), headless: true, protocolTimeout: 0, userDataDir: resolve(work, "browser-profile") });
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.log("page error:", e.message));
  if (process.env.KALI_VERBOSE === "1") page.on("console", (m) => console.log(`page ${m.type()}: ${m.text()}`));
  await page.goto(`http://127.0.0.1:${PORT}/`);
  await page.evaluate((memory, cmdline, verbose) => {
    window.out = ["", "", "", ""];
    window.term = {};
    window.exited = {};
    window.verbose = verbose;
    window.emu = new V86({
      wasm_path: "/kali/vendor/v86.wasm",
      memory_size: memory * 1024 * 1024,
      vga_memory_size: 2 * 1024 * 1024,
      bios: { url: "/kali/vendor/seabios.bin" },
      vga_bios: { url: "/kali/vendor/vgabios.bin" },
      filesystem: { basefs: "/kali/machine/fs.json", baseurl: "/kali/machine/flat/" },
      bzimage: { url: "/boot/vmlinuz" },
      initrd: { url: "/boot/initrd.img" },
      cmdline,
      uart1: false, uart2: false, uart3: true,
      disable_keyboard: true, disable_mouse: true, disable_speaker: true,
      autostart: true,
      // The network as the page attaches it with the switch on, so the smoke test reaches the web the same way.
      net_device: { type: "ne2k", relay_url: "fetch", router_ip: "10.0.2.2", vm_ip: "10.0.2.15" },
    });
    window.emu.add_listener("emulator-loaded", () => KaliNetwork.attach(window.emu.network_adapter));
    for (const name of ["9p-read-start", "9p-read-end", "9p-write-end", "download-error"]) {
      window.emu.add_listener(name, (args) => { if (window.verbose) console.log(name, JSON.stringify(args)); });
    }
    // ttyS3 is the kernel's console. Every terminal travels over ttyS0 through the multiplexer.
    window.emu.add_listener("serial3-output-byte", (b) => { window.out[3] += String.fromCharCode(b); });
    const decoder = new TextDecoder();
    window.mux = new TerminalMux(window.emu, {
      ready: () => { window.muxReady = true; },
      data: (id, bytes) => { window.term[id] = (window.term[id] || "") + decoder.decode(bytes, { stream: true }); },
      exited: (id) => { window.exited[id] = true; },
    });
  }, MEMORY_MB, cmdline, process.env.KALI_VERBOSE === "1");

  // Fails closed: a timeout throws with what that terminal (or the kernel console) showed, and no state is written.
  async function waitFor(id, text, from, seconds) {
    const t0 = Date.now();
    const read = () => page.evaluate((n) => window.term[n] || "", id);
    while (Date.now() - t0 < seconds * 1000) {
      const s = await read();
      writeFileSync(resolve(work, `terminal-${id}.log`), s);
      writeFileSync(resolve(work, "console.log"), await page.evaluate(() => window.out[3]));
      const i = s.indexOf(text, from);
      if (i >= 0) return { at: i + text.length, text: s.slice(from, i) };
      await new Promise((r) => setTimeout(r, 250));
    }
    // The box caches its writes; without the sync the log can read as missing when it is not.
    const muxLog = await page.evaluate(async () => {
      await window.mux.sync(10000);
      const bytes = await window.emu.read_file("/var/log/kali-term-mux.log").catch(() => null);
      return bytes ? new TextDecoder().decode(bytes) : "(no multiplexer log)";
    });
    throw new Error(`terminal ${id}: no ${JSON.stringify(text)} after ${seconds}s. Tail:\n${(await read()).slice(-2000)}\nMultiplexer log:\n${muxLog}`);
  }
  const send = (id, text) => page.evaluate((n, t) => window.mux.write(n, t), id, text);

  const t0 = Date.now();
  const deadline = Date.now() + 600000;
  while (!(await page.evaluate(() => window.muxReady))) {
    if (Date.now() > deadline) {
      throw new Error(`the terminal multiplexer never reported ready. Console:\n${(await page.evaluate(() => window.out[3])).slice(-2000)}`);
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  console.log(`booted in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  await page.evaluate((kind) => window.mux.setNetwork(kind), NETWORK);
  // The network on makes the bridge's CA in the background; the smoke test's HTTPS waits for it.
  const caAt = Date.now();
  while (!(await page.evaluate((p) => window.emu.fs9p.SearchPath(p).id !== -1, CA_KEY))) {
    if (Date.now() - caAt > 300000) throw new Error("the network was turned on but kali-web-bridge never made its CA");
    await new Promise((r) => setTimeout(r, 1000));
  }
  console.log(`bridge CA made in ${((Date.now() - caAt) / 1000).toFixed(1)} s`);
  await page.evaluate(() => window.mux.open(1, 120, 40));
  // Ready means the blue "$" of a Kali prompt. A new terminal that takes longer than this is a regression a
  // visitor would feel (zsh rescanning its completion files took minutes), so it fails the build.
  const shellStart = Date.now();
  await waitFor(1, "34m$", 0, 30);
  console.log(`first terminal ready in ${((Date.now() - shellStart) / 1000).toFixed(1)} s`);

  // The marker is split in the command so the echoed command line never matches it.
  const from = await page.evaluate(() => (window.term[1] || "").length);
  // A web server on the box itself is something to point nmap and whatweb at.
  await send(1, [
    "python3 -m http.server 8000 --bind 127.0.0.1 >/dev/null 2>&1 &!",
    "sleep 4",
    "nmap -sV -n -p 8000 127.0.0.1 | grep -o SimpleHTTPServer",
    "whatweb --color=never http://127.0.0.1:8000/ | grep -o 'SimpleHTTP/'",
    "pkill -f http.server",
    "ip -4 -br addr show eth0 | grep -o 10.0.2.15",
    "getent passwd kali | cut -d: -f7",
    "sudo -n true 2>&1 | grep -o 'a password is required'",
    "stty size",
    "for t in sqlmap hydra john gobuster ffuf; do command -v $t >/dev/null && echo has-$t; done",
    "echo LANG=$LANG",
    "man -w ls",
    "test -e /usr/share/wordlists/dirb/common.txt && test -s /usr/share/wordlists/rockyou.txt.gz && echo has-wordlists",
    "for t in nikto tcpdump smbclient enum4linux netdiscover wfuzz kexec; do command -v $t >/dev/null && echo has-$t; done",
    "systemctl status ssh | grep -o 'Active: inactive (dead)'",
    "findmnt -n -o FSTYPE /tmp",
    "ping -c 1 -W 2 127.0.0.1 | grep -o '1 received'",
    "echo CLOCK $(date +%s)",
    // The web through the visitor's browser (here the build's): GitHub's API answers, a site that does not allow web
    // pages to read it is a reset, programs find the bridge in their environment, and pip, Node.js and npm are there.
    "curl -sS -m 60 -o /dev/null -w 'web-%{http_code}\\n' https://api.github.com/zen",
    "curl -sS -m 60 https://example.com/ 2>&1 | grep -o 'reset by peer'",
    "echo PROXY=$https_proxy",
    "for t in pip3 node npm vim; do command -v $t >/dev/null && echo has-$t; done",
    "echo SMOKE_''DONE",
  ].join("; ") + "\r");
  const smoke = await waitFor(1, "SMOKE_DONE", from, 600);
  const lines = smoke.text.replace(/\x1b\[[0-9;?]*[a-zA-Z]|\x1b\][^\x07\x1b]*(\x07|\x1b\\)/g, "").split(/\r?\n/).map((l) => l.trim());
  console.log("smoke test output:\n" + lines.filter(Boolean).slice(-8).join("\n"));
  const expect = ["SimpleHTTPServer", "SimpleHTTP/", "10.0.2.15", "/usr/bin/zsh", "a password is required", "40 120",
    "has-sqlmap", "has-hydra", "has-john", "has-gobuster", "has-ffuf", "LANG=en_US.UTF-8", "/usr/share/man/man1/ls.1.gz", "has-wordlists",
    "has-nikto", "has-tcpdump", "has-smbclient", "has-enum4linux", "has-netdiscover", "has-wfuzz", "has-kexec",
    "Active: inactive (dead)", "tmpfs", "1 received",
    "web-200", "reset by peer", "PROXY=http://127.0.0.1:3128", "has-pip3", "has-node", "has-npm", "has-vim"];
  for (const e of expect) {
    if (!lines.includes(e)) throw new Error(`smoke test: expected a line "${e}" in the output above`);
  }
  const clock = lines.map((l) => l.match(/^CLOCK (\d+)$/)).find(Boolean);
  if (!clock || Math.abs(Number(clock[1]) * 1000 - Date.now()) > 60000) {
    throw new Error(`smoke test: the box's clock is not within a minute of real time (${clock ? clock[1] : "no CLOCK line"})`);
  }

  // Typing exit must end the terminal (the page closes its window on that), and it leaves no smoke test in history.
  await send(1, "unset HISTFILE; exit\r");
  const exitDeadline = Date.now() + 60000;
  while (!(await page.evaluate(() => window.exited[1]))) {
    if (Date.now() > exitDeadline) throw new Error("typing exit did not end the terminal");
    await new Promise((r) => setTimeout(r, 250));
  }

  // Root Terminal is root's own shell with nothing asked inside it (the page asks first, in polkit's dialog), and the
  // shell a menu launch leaves owns its terminal, so sudo can ask there and Ctrl+C reaches the program. Both were
  // wrong only inside v86 while the Docker test passed, so the machine itself is asked here. The network link goes
  // down and up with the real ip, and the web answers again afterwards.
  await page.evaluate(() => window.mux.open(4, 80, 24, "root"));
  await waitFor(4, "root", 0, 60);
  await send(4, "unset HISTFILE; echo ROOT_''CHECK $(id -u) $HOME $PKEXEC_UID; exit\r");
  await waitFor(4, "ROOT_CHECK 0 /root 1000", 0, 60);
  await page.evaluate(() => window.mux.open(5, 80, 24, "run", "", "true"));
  await waitFor(5, "34m$", 0, 60);
  await send(5, "unset HISTFILE; echo TTY_''CHECK $(ps -o tty= -p $$)\r");
  await waitFor(5, "TTY_CHECK pts/", 0, 60);
  const down = await page.evaluate(() => window.mux.setLink(false));
  const downFrom = await page.evaluate(() => (window.term[5] || "").length);
  // eth0's state and how many IPv4 addresses it has: "DOWN 0" once it is disconnected.
  await send(5, "echo LINK_''DOWN $(ip -br link show eth0 | tr -s ' ' | cut -d' ' -f2) $(ip -4 -o addr show eth0 | wc -l)\r");
  const downSeen = await waitFor(5, "LINK_DOWN DOWN 0", downFrom, 60).then(() => true, (e) => e.message.slice(0, 600));
  const up = await page.evaluate(() => window.mux.setLink(true));
  const upFrom = await page.evaluate(() => (window.term[5] || "").length);
  await send(5, "echo LINK_''UP $(ip -4 -br addr show eth0 | grep -o 10.0.2.15/24) $(curl -sS -m 60 -o /dev/null -w '%{http_code}' https://api.github.com/zen); exit\r");
  const upSeen = await waitFor(5, "LINK_UP 10.0.2.15/24 200", upFrom, 120).then(() => true, (e) => e.message.slice(0, 600));
  if (down !== "" || up !== "" || downSeen !== true || upSeen !== true) {
    throw new Error(`the network link did not go down and come back (down "${down}", ${downSeen}; up "${up}", ${upSeen})`);
  }
  console.log("root terminal, a menu launch's terminal, and the network link down and up: as expected");

  // reboot must really restart the machine (kexec in kali-term-mux): a file in /tmp is gone, one in the home folder
  // stays, and the uptime starts again. A machine that cannot restart fails the build.
  await page.evaluate(() => { window.muxReady = false; window.term = {}; window.exited = {}; });
  await page.evaluate(() => window.mux.open(2, 120, 40));
  await waitFor(2, "34m$", 0, 30);
  await send(2, "touch /tmp/before-restart ~/.before-restart; unset HISTFILE; exit\r");
  const exitedAt = Date.now() + 30000;
  while (!(await page.evaluate(() => window.exited[2]))) {
    if (Date.now() > exitedAt) throw new Error("terminal 2 did not exit before the restart test");
    await new Promise((r) => setTimeout(r, 250));
  }
  const restartAt = Date.now();
  await page.evaluate(() => window.mux.reboot());
  while (!(await page.evaluate(() => window.muxReady))) {
    if (Date.now() - restartAt > 300000) {
      throw new Error(`reboot: the machine did not come back. Console:\n${(await page.evaluate(() => window.out[3])).slice(-3000)}`);
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  console.log(`restarted in ${((Date.now() - restartAt) / 1000).toFixed(1)} s`);
  await page.evaluate(() => window.mux.open(3, 120, 40));
  await waitFor(3, "34m$", 0, 60);
  const afterFrom = await page.evaluate(() => (window.term[3] || "").length);
  await send(3, "test -e /tmp/before-restart || echo tmp-emptied; test -e ~/.before-restart && echo home-kept; rm -f ~/.before-restart; "
    + "awk '{ print ($1 < 120) ? \"uptime-reset\" : \"uptime \" $1 }' /proc/uptime; unset HISTFILE; echo RESTART_''DONE\r");
  const restart = await waitFor(3, "RESTART_DONE", afterFrom, 60);
  for (const e of ["tmp-emptied", "home-kept", "uptime-reset"]) {
    if (!restart.text.includes(e)) throw new Error(`reboot: expected "${e}" after the restart. Output:\n${restart.text.slice(-1000)}`);
  }
  // kexec leaves the old kernel's memory in RAM, which the saved machine would carry as about 20 MB of data that does
  // not compress. The kernel zeroes each page it hands out, so taking all free memory once and letting it go leaves
  // zeros behind, as a first boot has. It takes what the kernel reports available less a margin. Available counts
  // the files the kernel keeps cached, so this empties that cache too: what a first visit needs at once (the login's
  // password check, a first shell) is read again below, so it is in the saved machine's memory.
  const zeroFrom = await page.evaluate(() => (window.term[3] || "").length);
  await send(3, "python3 -c \"import mmap; n = int(open('/proc/meminfo').read().split('MemAvailable:')[1].split()[0]) // 1024 - 24; "
    + "p = [mmap.mmap(-1, 1 << 20) for _ in range(n)]; [m.write(bytes(1 << 20)) for m in p]; print(n, 'MB')\"; echo ZERO_''DONE\r");
  const zeroed = await waitFor(3, "ZERO_DONE", zeroFrom, 300);
  console.log(`free memory zeroed: ${(zeroed.text.match(/(\d+) MB/) || [])[1] || "?"} MB`);
  await send(3, "exit\r");

  // The login checks the password through the machine (su and PAM). The first check after a restore reads those
  // programs file by file and could run past the page's wait; doing both kinds here leaves them in the saved
  // machine's memory, and checks the greeter's answers.
  const wrong = await page.evaluate(() => window.mux.checkPassword("kali", "not-the-password"));
  const right = await page.evaluate(() => window.mux.checkPassword("kali", "kali"));
  console.log(`password check: wrong -> "${wrong}", right -> "${right}"`);
  if (wrong !== "Your password is incorrect. Please try again." || right !== "") {
    throw new Error("the login's password check does not answer as the greeter expects");
  }
  // A first shell, for the same reason: zsh reads its own files, Kali's prompt and its plugins as it starts, which
  // from an empty cache is about twenty seconds on this machine, and a few once they are in memory.
  await page.evaluate(() => window.mux.open(4, 120, 40));
  await waitFor(4, "34m$", 0, 120);
  await send(4, "unset HISTFILE; exit\r");
  const warmedBy = Date.now() + 30000;
  while (!(await page.evaluate(() => window.exited[4]))) {
    if (Date.now() > warmedBy) throw new Error("the shell started to fill the cache did not exit");
    await new Promise((r) => setTimeout(r, 250));
  }
  await new Promise((r) => setTimeout(r, 3000));

  // No private key leaves with the machine: the network off removes the bridge's CA, and each visitor's machine makes
  // its own when the page turns the network on. A key still there fails the build.
  await page.evaluate(() => window.mux.setNetwork("off"));
  await page.evaluate(() => window.mux.sync(10000));
  const keysLeft = await page.evaluate((paths) => paths.filter((p) => window.emu.fs9p.SearchPath(p).id !== -1),
    [CA_KEY, "/etc/kali-web-bridge/host.key", "/usr/local/share/ca-certificates/kali-web-bridge.crt"]);
  if (keysLeft.length) throw new Error(`the bridge's CA is still in the machine about to be saved: ${keysLeft.join(", ")}`);

  await page.evaluate(async () => {
    const buffer = await window.emu.save_state();
    await fetch("/state", { method: "POST", body: buffer });
  });
  const state = await stateArrived;
  const packed = zstdCompressSync(state, { params: { [zlib.ZSTD_c_compressionLevel]: 19 } });
  writeFileSync(resolve(machine, "state.bin.zst"), packed);
  const mib = (n) => (n / 1048576).toFixed(1) + " MiB";

  // A first visit, as a visitor makes it: the saved machine restored from the file just written, the login's password
  // check, and one terminal to its prompt. The machine's own files it reads come on demand and count toward the
  // download the power card names; a saved machine that does not restore and answer fails the build here.
  await page.evaluate(() => window.emu.destroy());
  await page.close();
  const visit = await browser.newPage();
  visit.on("pageerror", (e) => console.log("page error:", e.message));
  await visit.goto(`http://127.0.0.1:${PORT}/`);
  countFlat = true;
  const visitStart = Date.now();
  const firstVisit = await visit.evaluate(async (memory) => {
    const emu = new V86({
      wasm_path: "/kali/vendor/v86.wasm",
      memory_size: memory * 1024 * 1024,
      vga_memory_size: 2 * 1024 * 1024,
      bios: { url: "/kali/vendor/seabios.bin" },
      vga_bios: { url: "/kali/vendor/vgabios.bin" },
      filesystem: { basefs: "/kali/machine/fs.json", baseurl: "/kali/machine/flat/" },
      initial_state: { url: "/kali/machine/state.bin.zst" },
      uart1: false, uart2: false, uart3: true,
      disable_keyboard: true, disable_mouse: true, disable_speaker: true,
      autostart: true,
    });
    await new Promise((r) => emu.add_listener("emulator-loaded", r));
    let text = "";
    const decoder = new TextDecoder();
    const mux = new TerminalMux(emu, { data: (id, bytes) => { text += decoder.decode(bytes, { stream: true }); } });
    mux.closeAll();
    const login = await mux.checkPassword("kali", "kali");
    mux.open(1, 80, 24);
    const started = Date.now();
    while (!text.includes("34m$") && Date.now() - started < 60000) await new Promise((r) => setTimeout(r, 250));
    return { login, prompt: text.includes("34m$") };
  }, MEMORY_MB);
  countFlat = false;
  if (firstVisit.login !== "" || !firstVisit.prompt) {
    throw new Error(`the saved machine, restored as a visitor would, did not log in and give a prompt (${JSON.stringify(firstVisit)})`);
  }
  console.log(`first visit: restored, logged in and a terminal ready in ${((Date.now() - visitStart) / 1000).toFixed(1)} s; `
    + `${mib(flatServed)} of the machine's files fetched on the way`);

  // The version ties a visitor's saved machine to this filesystem: after a rebuild the old file hashes are gone.
  const versions = JSON.parse(readFileSync(resolve(work, "versions.json"), "utf8"));
  writeFileSync(resolve(machine, "packages.txt"), readFileSync(resolve(work, "packages.txt")));
  // What a first visit downloads up to a terminal: the page's own files, the emulator, the file list, the saved
  // machine, and the machine's files that login and the first terminal read (measured above).
  const startFiles = ["index.html", "kali.js", "kali.css", "mux.js", "carry.js", "network.js", "vendor/libv86.js", "vendor/v86.wasm", "vendor/seabios.bin",
    "vendor/vgabios.bin", "vendor/xterm.js", "vendor/xterm.css", "vendor/addon-search.js", "machine/fs.json",
    "backgrounds/grub-16x9.jpg", "backgrounds/kali-cubes.jpg", "backgrounds/kali-cubes2.jpg"];
  const fonts = readdirSync(resolve(site, "fonts")).filter((f) => f.endsWith(".woff2")).map((f) => `fonts/${f}`);
  const downloadBytes = packed.length + flatServed + [...startFiles, ...fonts].reduce((sum, f) => sum + statSync(resolve(site, f)).size, 0);
  writeFileSync(resolve(machine, "manifest.json"),
    JSON.stringify({ version: new Date().toISOString(), network: NETWORK, stateBytes: packed.length, downloadBytes, ...versions }) + "\n");

  const flat = readdirSync(resolve(machine, "flat"));
  const flatBytes = flat.reduce((sum, f) => sum + statSync(resolve(machine, "flat", f)).size, 0);
  console.log(`state: ${mib(state.length)} raw, ${mib(packed.length)} zstd`);
  console.log(`filesystem: ${flat.length} files, ${mib(flatBytes)} zstd, fs.json ${mib(statSync(resolve(machine, "fs.json")).size)}`);
} catch (e) {
  rmSync(resolve(machine, "state.bin.zst"), { force: true });
  rmSync(resolve(machine, "manifest.json"), { force: true });
  console.error(`\nBuild failed, no saved machine written.\n${e.message}`);
  process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
}

// ABOUTME: Runs /kali/: GRUB and boot screens, the saved Kali machine in v86, a LightDM-style login and an Xfce-style
// ABOUTME: desktop whose terminals run through kali/mux.js and whose file manager and editor use the machine's own files.
(() => {
  // Must match kali-src/build.mjs: a saved state only restores into the machine it was saved from.
  const MEMORY_MB = 256;
  // Kali's QTerminal uses Fira Code at 10 pt.
  const FONT_SIZE = 13.333;
  const AUTOSAVE_MS = 2 * 60 * 1000;
  // How long the visitor must have left the keyboard and pointer alone before a due save is taken, and the longest a
  // due save waits for such a pause.
  const SAVE_PAUSE_MS = 4000;
  const SAVE_WAIT_MS = 3 * 60 * 1000;
  // The boot gives up only when nothing has arrived for this long, so a slow connection still gets there.
  const BOOT_STALL_MS = 90000;
  const DB_NAME = "kali-box";
  const DB_STORE = "machine";
  const DB_KEY = "current";
  const HOME = "/home/kali";
  const TRASH = `${HOME}/.local/share/Trash/files`;
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  // Kali's terminal palette (kali-themes: qtermwidget Kali-Dark.colorscheme, alacritty.toml, xfce4 terminalrc), with
  // QTerminal's 95% opacity.
  const TERMINAL_THEME = {
    background: "rgba(35, 37, 46, 0)", foreground: "#ffffff", cursor: "#ffffff", cursorAccent: "#23252e", selectionBackground: "#3d4a66",
    black: "#1f2229", red: "#d41919", green: "#5ebdab", yellow: "#fea44c", blue: "#367bf0", magenta: "#9755b3", cyan: "#49aee6", white: "#e6e6e6",
    brightBlack: "#198388", brightRed: "#ec0101", brightGreen: "#47d4b9", brightYellow: "#ff8a18", brightBlue: "#277fff", brightMagenta: "#962ac3", brightCyan: "#05a1f7", brightWhite: "#ffffff",
  };

  const $ = (id) => document.getElementById(id);
  // Chromium reports the platform as "macOS", Safari and Firefox as "MacIntel".
  const IS_MAC = /mac|iphone|ipad/i.test(navigator.userAgentData?.platform || navigator.platform || navigator.userAgent);
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const icon = (name) => `icons/${name}.svg`;
  const svgUse = (name) => `<svg aria-hidden="true"><use href="#i-${name}" /></svg>`;
  // MB as the browser and GTK print sizes: millions of bytes.
  const mib = (bytes) => `${Math.round(bytes / 1000000)} MB`;
  const pad = (n) => String(n).padStart(2, "0");
  const timeText = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  // Xfce's panel clock in Kali is "%_H:%M": a one-digit hour is padded with a space.
  const panelTime = (d) => `${String(d.getHours()).padStart(2, " ")}:${pad(d.getMinutes())}`;
  // The mark before a menu item that is switched on.
  const tick = (on) => (on ? "✓ " : "");

  let emulator = null;
  // Files read from a machine saved by an earlier build, waiting to be written into the new one.
  let carried = null;
  let mux = null;
  let manifest = null;
  let loaded = false;
  let lockHeld = false;
  let saving = null;
  // Counts changes the visitor makes; the machine is unsaved while it differs from the count at the last save.
  let changes = 0;
  let savedChanges = 0;
  let zIndex = 10;
  let workspace = 1;
  let windowCount = 0;
  let locked = false;
  let grubDone = false;
  let stopGrub = () => {};
  let bootTimer = null;
  // Set from a restart request until the restarted machine's multiplexer reports ready.
  let rebooting = false;
  // A shutdown or restart under way (the screen is black while the machine is saved), so a second one waits its turn.
  let stopping = false;
  let lastSelection = "";
  const terminals = new Map();
  const windows = new Map();
  const markChanged = () => { changes += 1; };
  const unsaved = () => loaded && changes !== savedChanges;

  function setStatus(text, isError = false) {
    $("power-status").textContent = text;
    $("power-status").classList.toggle("is-error", isError);
  }

  // A desktop notification, as xfce4-notifyd shows one, kept in its log. With Do not disturb on it is only logged,
  // unless it is critical: xfce4-notifyd shows critical ones anyway (xfce-notify-daemon.c), and a failed save is one.
  // summary: the notification's bold first line, for a program that sends one (the network applet).
  function notify(text, { critical = false, summary = "" } = {}) {
    noticeLog.push(summary || text);
    if (doNotDisturb && !critical) return;
    const notice = document.createElement("div");
    notice.className = "notice";
    if (summary) {
      const strong = document.createElement("strong");
      strong.textContent = summary;
      notice.append(strong, document.createElement("br"));
    }
    notice.append(text);
    $("notices").append(notice);
    setTimeout(() => notice.remove(), 4500);
  }

  function show(sectionId) {
    for (const id of ["power", "grub", "boot", "halt", "login", "desktop"]) $(id).hidden = id !== sectionId;
  }

  // Storage: one IndexedDB record, the visitor's machine gzip compressed, with the build it came from.
  function openDb() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(DB_STORE);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function dbRequest(mode, act) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, mode);
      const request = act(tx.objectStore(DB_STORE));
      tx.oncomplete = () => { db.close(); resolve(request.result); };
      tx.onerror = () => { db.close(); reject(tx.error); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    });
  }

  const readSaved = () => dbRequest("readonly", (store) => store.get(DB_KEY));
  const writeSaved = (record) => dbRequest("readwrite", (store) => store.put(record, DB_KEY));
  // A machine saved by an earlier build is kept under its own key, one per build, while its files are carried into a
  // new build, and removed only once the carry lost nothing and the new machine has saved; until then it is never
  // lost. One per build, so a second update while an earlier copy is still kept does not lose the machine in between.
  const earlierKey = (version) => `earlier:${version}`;
  const keepEarlier = (record) => dbRequest("readwrite", (store) => {
    const request = store.get(earlierKey(record.version));
    request.onsuccess = () => { if (!request.result) store.put(record, earlierKey(record.version)); };
    return request;
  });
  const dropEarlier = (version) => dbRequest("readwrite", (store) => store.delete(earlierKey(version)));
  // The build whose machine was carried into this one, while that carry may still need it.
  let earlierToDrop = null;
  let carriedFrom = null;
  const deleteSaved = () => dbRequest("readwrite", (store) => {
    store.delete(IDBKeyRange.bound("earlier:", "earlier:￿"));
    return store.delete(DB_KEY);
  });
  const gzip = (buffer) => new Response(new Blob([buffer]).stream().pipeThrough(new CompressionStream("gzip"))).blob();
  const gunzip = (blob) => new Response(blob.stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();

  async function loadManifest() {
    const response = await fetch("machine/manifest.json", { cache: "no-cache" });
    if (!response.ok) throw new Error("Part of the machine could not be downloaded");
    return response.json();
  }

  // One tab runs the machine. Two tabs restoring and saving the same record would overwrite each other's work.
  function holdMachineLock() {
    if (lockHeld || !navigator.locks) return Promise.resolve(true);
    return new Promise((resolve) => {
      navigator.locks.request("kali-box-machine", { ifAvailable: true }, (lock) => {
        lockHeld = Boolean(lock);
        resolve(lockHeld);
        return lock ? new Promise(() => {}) : undefined;
      });
    });
  }

  async function powerOn() {
    $("power-button").disabled = true;
    if (typeof V86 !== "function" || typeof WebAssembly !== "object") {
      setStatus("This browser cannot run the machine: it has no WebAssembly.", true);
      $("power-button").disabled = false;
      return;
    }
    if (!(await holdMachineLock())) {
      setStatus("This machine is already running in another tab of this browser.", true);
      $("power-button").disabled = false;
      return;
    }
    showGrub();
    startMachine(true);
  }

  // GRUB, as Kali's theme lays it out. Kali sets no GRUB_TIMEOUT (kali-themes grub.d/kali-themes.cfg), so Debian's
  // five seconds apply; Enter boots at once.
  function showGrub() {
    stopGrub();
    show("grub");
    grubDone = false;
    const kernel = manifest?.kernel ? `, with Linux ${manifest.kernel}` : "";
    const entries = ["Kali GNU/Linux", "Advanced options for Kali GNU/Linux"];
    const advanced = [`Kali GNU/Linux${kernel}`, `Kali GNU/Linux${kernel} (recovery mode)`];
    let list = entries;
    let selected = 0;
    let seconds = 5;
    let counting = true;
    const draw = () => {
      $("grub-entries").textContent = "";
      list.forEach((text, i) => {
        const li = document.createElement("li");
        li.textContent = text;
        li.classList.toggle("is-selected", i === selected);
        $("grub-entries").append(li);
      });
      $("grub-countdown").textContent = counting ? `Booting in ${seconds} seconds` : "";
    };
    const boot = () => {
      if (grubDone) return;
      stopGrub();
      grubDone = true;
      show("boot");
      if (loaded && !rebooting) showLogin();
    };
    // GRUB takes the keys it uses; the browser keeps the rest (reload, developer tools).
    const keys = (event) => {
      if (!["ArrowDown", "ArrowUp", "Enter", "Escape", "Home", "End"].includes(event.key)) return;
      counting = false;
      if (event.key === "Home") selected = 0;
      else if (event.key === "End") selected = list.length - 1;
      else if (event.key === "ArrowDown") selected = Math.min(list.length - 1, selected + 1);
      else if (event.key === "ArrowUp") selected = Math.max(0, selected - 1);
      else if (event.key === "Enter") {
        if (list === entries && selected === 1) { list = advanced; selected = 0; } else boot();
      } else if (event.key === "Escape" && list === advanced) { list = entries; selected = 1; }
      event.preventDefault();
      draw();
    };
    document.addEventListener("keydown", keys, true);
    const timer = setInterval(() => {
      if (!counting) return;
      seconds -= 1;
      if (seconds <= 0) boot();
      else draw();
    }, 1000);
    // Every way out of GRUB (a boot, a failed start, a retry) removes its key trap, or no key would reach the page.
    stopGrub = () => {
      clearInterval(timer);
      document.removeEventListener("keydown", keys, true);
      stopGrub = () => {};
    };
    draw();
  }

  function armBootTimer() {
    clearTimeout(bootTimer);
    bootTimer = setTimeout(() => { if (!loaded) bootFailed("The machine did not start."); }, BOOT_STALL_MS);
  }

  async function startMachine(useSaved) {
    loaded = false;
    $("boot-error").hidden = true;
    $("boot-status").textContent = "";
    try {
      manifest = manifest || await loadManifest();
      // GitHub Pages lets browsers cache files for ten minutes; the build's version in the address makes a deploy
      // fetch the state and file list that belong together. The files under flat/ are named by their hash.
      const build = `?v=${encodeURIComponent(manifest.version)}`;
      let initialState = { url: `machine/state.bin.zst${build}`, size: manifest.stateBytes };
      let saved = null;
      if (useSaved) {
        try {
          saved = await readSaved();
        } catch {
          notifyLater("This browser blocks storage, so changes will not be kept.");
        }
      }
      carried = null;
      if (saved && saved.version === manifest.version) {
        try {
          initialState = { buffer: await gunzip(saved.blob) };
        } catch {
          notifyLater("Your saved machine could not be read, so a fresh one started.");
        }
      } else if (saved) {
        // A machine saved by an earlier build cannot run on this one. The files in the home folders are read out of it
        // and written into the new machine before it starts (machineLoaded).
        // The copy needs room for a second machine; without it the carry still goes ahead.
        await keepEarlier(saved).catch(() => {});
        carriedFrom = saved.version;
        try {
          carried = KaliCarry.savedFiles(new Uint8Array(await gunzip(saved.blob)));
        } catch {
          // carried stays null: a saved machine that cannot be read carries nothing.
        }
        if (!carried) notifyLater("The machine was updated since your last visit, so a fresh one started. Files from the earlier machine could not be carried over.");
      }

      // The build's switch for the network. Without it the machine has a network card with nothing on the other end.
      const network = manifest.network === "fetch" ? {
        // The visitor's browser fetches the machine's web requests (v86's fetch network), at the addresses kali-init
        // gives eth0, as VirtualBox's NAT does. kali/network.js answers DNS. A restored machine keeps its
        // card's address, which v86's fake network replies to.
        net_device: { type: "ne2k", relay_url: "fetch", router_ip: "10.0.2.2", vm_ip: "10.0.2.15" },
        preserve_mac_from_state_image: true,
      } : {};
      emulator = new V86({
        ...network,
        wasm_path: "vendor/v86.wasm",
        memory_size: MEMORY_MB * 1024 * 1024,
        vga_memory_size: 2 * 1024 * 1024,
        bios: { url: "vendor/seabios.bin" },
        vga_bios: { url: "vendor/vgabios.bin" },
        filesystem: { basefs: `machine/fs.json${build}`, baseurl: "machine/flat/" },
        initial_state: initialState,
        uart1: false,
        uart2: false,
        uart3: true,
        disable_keyboard: true,
        disable_mouse: true,
        disable_speaker: true,
        // With files to carry over, the machine waits until they are written, so it never sees the folders change.
        autostart: !carried,
      });
      mux = new TerminalMux(emulator, {
        data: (id, bytes) => {
          if (spare?.id === id) spare.output.push(bytes);
          else terminals.get(id)?.term.write(bytes);
        },
        exited: (id) => {
          if (spare?.id === id) { spare = null; return; }
          const entry = terminals.get(id);
          if (entry) closeTerminal(entry, true);
        },
        // A restarted multiplexer has no shells left, so every terminal is dead. After a restart it is also the sign
        // that the machine has come back up.
        ready: () => {
          spare = null;
          for (const entry of [...terminals.values()]) closeTerminal(entry, true);
          if (rebooting) machineRestarted();
        },
        power: (word) => {
          if (word === "reboot") rebootMachine();
          else if (word === "poweroff") shutDown();
          else if (word === "reboot-failed" && rebooting) bootFailed("The machine did not restart.");
        },
        // thunar, mousepad, qterminal and xdg-open typed in the machine (kali-open) open the desktop's windows.
        // The third field is the user (kali or root), or for "run" the command to run (qterminal -e).
        open: (kind, path, extra) => {
          if ($("desktop").hidden || locked) return;
          // A program root started (sudo thunar, qterminal typed in a Root Terminal) opens as root's, as on Kali.
          const asRoot = extra === "root";
          if (kind === "terminal") openTerminal(asRoot ? { kind: "root", folder: path } : { folder: path });
          else if (kind === "run") openTerminal({ kind: "run", folder: path, command: extra });
          else if (kind === "files") openFiles(path || null, { asRoot });
          else if (kind === "editor") openEditor(path || null, { create: true, asRoot });
        },
        // systemctl, hostnamectl and timedatectl run without sudo ask polkit, whose agent asks for the password.
        polkit: (id, message, action) => showPolkitDialog(id, message, action),
        polkitRetry: (id) => polkitDialogs.get(id)?.retry(),
        polkitDone: (id) => polkitDialogs.get(id)?.done(),
      });
      emulator.add_listener("download-progress", (event) => {
        armBootTimer();
        if (event.file_name && event.file_name.includes("state") && event.lengthComputable) {
          $("boot-status").textContent = `Loading ${mib(event.loaded)} of ${mib(event.total)}`;
        }
      });
      emulator.add_listener("download-error", () => bootFailed("Part of the machine could not be downloaded."));
      // "emulator-ready" fires before the saved state is restored; input sent then is lost with the old machine.
      emulator.add_listener("emulator-loaded", machineLoaded);
      armBootTimer();
    } catch (error) {
      bootFailed(error && error.message ? `${error.message}.` : "The machine could not start.");
    }
  }

  const pendingNotices = [];
  function notifyLater(text) { pendingNotices.push(text); }

  function sendZone() {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    if (/^[A-Za-z0-9_+\-]+(\/[A-Za-z0-9_+\-]+)*$/.test(zone)) mux.setZone(zone);
  }

  // Sent at every start, so a saved machine follows the build's switch whichever way it was when saved.
  function sendNetwork() {
    mux.setNetwork(manifest.network === "fetch" ? "fetch" : "off");
  }

  // Writes the files read from the earlier machine into the new one, before it runs: folders first, then files and
  // links, each with its owner, mode and times. A file of the old build the visitor never changed stays as the new
  // build has it; one moved to a path the new build lacks keeps pointing at its file under machine/flat/, if that is
  // still published. Returns how many could not be kept.
  async function writeCarriedFiles(entries) {
    const fs = emulator.fs9p;
    let lost = 0;
    for (const entry of entries) {
      const parent = fs.SearchPath(parentOf(entry.path));
      const name = entry.path.split("/").pop();
      // A folder whose place the new build gives to a file or a link was not carried, and neither is what it held.
      if (parent.id === -1 || (fs.GetInode(parent.id).mode & S_IFMT) !== S_IFDIR) { lost++; continue; }
      const existing = fs.SearchPath(entry.path).id;
      const existingIsDir = existing !== -1 && (fs.GetInode(existing).mode & S_IFMT) === S_IFDIR;
      let id;
      if (entry.kind === "dir") {
        if (existing !== -1 && !existingIsDir) { lost++; continue; }
        id = existing !== -1 ? existing : fs.CreateDirectory(name, parent.id);
      } else {
        if (existingIsDir) { lost++; continue; }
        if (existing !== -1) {
          if (entry.kind === "stored") continue;
          fs.Unlink(parent.id, name);
        }
        if (entry.kind === "link") {
          id = fs.CreateSymlink(name, parent.id, entry.target);
        } else if (entry.kind === "file") {
          id = await fs.CreateBinaryFile(name, parent.id, entry.bytes);
        } else {
          // v86 fetches a file on storage when it is first read and waits for ever if it is missing, so it is checked
          // first.
          const published = await fetch(`machine/flat/${entry.hash}`, { method: "HEAD" }).then((r) => r.ok).catch(() => false);
          if (!published) { lost++; continue; }
          id = fs.CreateFile(name, parent.id);
          Object.assign(fs.GetInode(id), { sha256sum: entry.hash, status: 2, size: entry.size });
        }
      }
      Object.assign(fs.GetInode(id), { mode: entry.mode, uid: entry.uid, gid: entry.gid, atime: entry.atime, mtime: entry.mtime });
    }
    return lost;
  }

  async function machineLoaded() {
    watchFileWrites(emulator.fs9p);
    if (manifest.network === "fetch") KaliNetwork.attach(emulator.network_adapter);
    if (carried) {
      clearTimeout(bootTimer);
      const entries = carried;
      carried = null;
      let lost = null;
      try {
        lost = await writeCarriedFiles(entries);
      } catch {
        // lost stays null: the files could not be carried.
      }
      await emulator.run();
      // The new machine's kernel may still hold the build's copies of files that were replaced; it forgets them.
      await mux.refresh();
      notifyLater(lost === null
        ? "The machine was updated since your last visit. Files from the earlier machine could not be carried over."
        : `The machine was updated since your last visit. The files in your home folder were kept${lost ? `, except ${plural(lost, "item", "items")}` : ""}; changes elsewhere were not.`);
      if (lost !== null) markChanged();
      earlierToDrop = lost === 0 ? carriedFrom : null;
    }
    loaded = true;
    clearTimeout(bootTimer);
    // What was learned of the folders in the machine's memory belongs to an earlier run of it.
    memoryNodes.clear();
    // Shells saved with the machine belong to windows that no longer exist.
    mux.closeAll();
    spare = null;
    sendZone();
    sendNetwork();
    connectAtStart();
    startCpuGraph();
    if (grubDone) showLogin();
  }

  function machineRestarted() {
    rebooting = false;
    // A restart empties /tmp and /run: nothing learned of them before it still holds.
    memoryNodes.clear();
    clearTimeout(bootTimer);
    sendZone();
    sendNetwork();
    connectAtStart();
    if (grubDone) showLogin();
  }

  function bootFailed(message) {
    if (loaded && !rebooting) return;
    clearTimeout(bootTimer);
    stopGrub();
    grubDone = true;
    show("boot");
    $("boot-error-text").textContent = message;
    $("boot-error").hidden = false;
  }

  async function restartMachine(fresh) {
    $("boot-error").hidden = true;
    $("boot-fresh-note").hidden = true;
    stopGrub();
    rebooting = false;
    loaded = false;
    if (fresh) {
      try { await deleteSaved(); } catch { /* nothing saved, or storage blocked: the shipped machine starts either way */ }
    }
    if (emulator) await destroyMachine(emulator);
    emulator = null;
    startMachine(!fresh);
  }

  // v86 reports a state it cannot restore by throwing inside its own loader, out of reach of any try here. While
  // the machine is starting, such an error means it will never start, so the boot screen says so and offers a way
  // out. Errors at any other time are left to the browser.
  for (const type of ["unhandledrejection", "error"]) {
    window.addEventListener(type, () => { if (emulator && !loaded) bootFailed("The machine could not start."); });
  }

  // Login and lock, after LightDM's GTK greeter. The password is checked by the machine (su, as PAM would).
  function showLogin(lock = false) {
    locked = lock;
    show("login");
    $("login-error").textContent = "";
    $("login-pass").value = "";
    // Kali's greeter lists no users (greeter-hide-users): the name is typed. Unlocking keeps the session's user.
    $("login-user").value = lock ? "kali" : "";
    $("login-user").readOnly = lock;
    $("login-button").disabled = false;
    $("login-button").textContent = lock ? "Unlock" : "Log In";
    $(lock ? "login-pass" : "login-user").focus();
  }

  // Cancel, as the greeter's: starts the prompt over (an unlock keeps its user).
  function cancelLogin() {
    $("login-error").textContent = "";
    $("login-pass").value = "";
    if (!locked) $("login-user").value = "";
    $(locked ? "login-pass" : "login-user").focus();
  }

  async function logIn(event) {
    event.preventDefault();
    if ($("login-button").disabled) return;
    const user = $("login-user").value.trim();
    // Enter on the name moves to the password, as the greeter asks for it after the name.
    if (document.activeElement === $("login-user") && user && !$("login-pass").value) {
      $("login-pass").focus();
      return;
    }
    $("login-button").disabled = true;
    $("login-error").textContent = "";
    const answer = user ? await mux.checkPassword(user, $("login-pass").value) : "Failed to authenticate";
    $("login-button").disabled = false;
    if (answer) {
      $("login-error").textContent = answer;
      $("login-pass").value = "";
      $("login-pass").focus();
      return;
    }
    if (user !== "kali") {
      // Only kali has a desktop here; other accounts exist for su and ssh-style use inside the machine.
      $("login-error").textContent = "Failed to start session";
      return;
    }
    show("desktop");
    mux.sync(1500).then(renderDesktopFiles);
    if (!locked) startSession();
    locked = false;
    focusTopWindow();
  }

  // Tears a machine down for good. v86's destroy() ends the worker that paces its processor loop, but a device that
  // reports in afterwards (an answer from the network, a byte on the serial line) still wakes that loop, which then
  // throws for want of the worker ("Cannot read properties of null (reading 'postMessage')", seen in about one test
  // run in ten). v86 has no way to refuse such a late report, so once the loop has stopped its wake-up is replaced
  // with nothing: a machine that has been destroyed takes nothing more.
  async function destroyMachine(machine) {
    try { await machine.stop(); } catch { /* a machine that failed to start has no loop to stop */ }
    if (machine.v86) machine.v86.next_tick = () => {};
    try { await machine.destroy(); } catch { /* a machine that failed to start may have nothing to tear down */ }
  }

  let sessionStarted = false;
  function startSession() {
    // The shell kept ready for the first terminal starts with the session, not with the machine: started at power
    // on, it took the machine's one processor for many seconds just as the login's password check needed it, and
    // the greeter gave up waiting.
    startSpare();
    for (const text of pendingNotices.splice(0)) notify(text);
    if (sessionStarted) return;
    sessionStarted = true;
    // A save takes a snapshot of the whole machine, and for that moment the page does nothing else: measured at 0.3
    // to 1.1 s, in which a key typed in a terminal waited that long to show (2026-12-09). So a save that has come due
    // waits for a pause in the visitor's own typing and pointing, and is taken in it. A visitor who never pauses is
    // saved anyway after SAVE_WAIT_MS, and leaving the tab still saves at once (below).
    let saveDueAt = 0;
    let lastInputAt = Date.now();
    for (const type of ["keydown", "pointerdown", "pointermove", "wheel"]) {
      document.addEventListener(type, () => { lastInputAt = Date.now(); }, { capture: true, passive: true });
    }
    setInterval(() => { if (!saveDueAt && unsaved()) saveDueAt = Date.now(); }, AUTOSAVE_MS);
    setInterval(() => {
      if (!saveDueAt || document.visibilityState !== "visible") return;
      if (!unsaved()) { saveDueAt = 0; return; }
      const now = Date.now();
      if (now - lastInputAt < SAVE_PAUSE_MS && now - saveDueAt < SAVE_WAIT_MS) return;
      saveDueAt = 0;
      save();
    }, 1000);
    // Leaving the tab saves whatever changed; a save is a few seconds of work for the browser.
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden" && unsaved()) save();
    });
  }

  // A save cannot finish while the page unloads, so leaving with unsaved changes asks first.
  window.addEventListener("beforeunload", (event) => {
    if (!unsaved()) return;
    event.preventDefault();
    event.returnValue = "";
  });

  function tickClocks() {
    const now = new Date();
    $("clock").textContent = panelTime(now);
    $("clock").title = now.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    // lightdm-gtk-greeter.conf in Kali: clock-format = %d %b, %H:%M
    $("login-clock").textContent = `${pad(now.getDate())} ${MONTHS[now.getMonth()]}, ${timeText(now)}`;
  }

  // CPU graph: the emulated processor's instruction rate, the nearest real thing to the guest's load. An idle guest
  // halts and runs few instructions; the rate is drawn against the fastest second seen, which is the processor's
  // capacity in this browser, so idle stays low. The floor keeps the first idle seconds from filling the graph.
  const CPU_FLOOR = 40000000;
  let cpuTimer = null;
  function startCpuGraph() {
    if (cpuTimer) return;
    const canvas = $("cpugraph");
    const ctx = canvas.getContext("2d");
    const history = new Array(canvas.width / 2).fill(0);
    let last = 0;
    let capacity = CPU_FLOOR;
    cpuTimer = setInterval(() => {
      if (!emulator || !loaded) return;
      const now = emulator.get_instruction_counter();
      const delta = last ? Math.max(0, now - last) : 0;
      last = now;
      capacity = Math.max(capacity, delta);
      history.shift();
      history.push(delta / capacity);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      history.forEach((value, i) => {
        const h = Math.round(value * (canvas.height - 2));
        // Kali's cpugraph draws in one colour, the theme's selected blue (sampled from Kali 2026's panel: #267cff).
        ctx.fillStyle = "#2977ff";
        ctx.fillRect(i * 2, canvas.height - 1 - h, 1, h);
      });
    }, 1000);
  }

  // Windows
  const desktopArea = () => ({ top: 35, width: window.innerWidth, height: window.innerHeight - 35 });

  function focusWindow(win) {
    if (win.workspace !== workspace) switchWorkspace(win.workspace);
    win.el.hidden = false;
    win.minimised = false;
    // A fullscreen window in front covers the panel, and its dialogs with it; with another window in front it goes
    // back among the rest, as xfwm4 lowers a fullscreen window that loses the focus. Menus are above both.
    const full = (w) => Boolean(w.fullscreen || w.owner?.fullscreen);
    for (const other of windows.values()) {
      const z = Number(other.el.style.zIndex);
      if (other !== win && other !== win.owner && other.owner !== win && full(other) && !full(win) && z >= FULLSCREEN_BAND) other.el.style.zIndex = String(z - FULLSCREEN_BAND);
    }
    win.el.style.zIndex = String((full(win) ? FULLSCREEN_BAND : win.above || win.owner?.above ? ABOVE_BAND : 0) + ++zIndex);
    // A window with a dialog open stays under it, and the dialog takes the focus, as a GTK modal dialog does.
    if (win.dialog && windows.has(win.dialog.id)) {
      focusWindow(win.dialog);
      return;
    }
    for (const other of windows.values()) {
      other.el.classList.toggle("is-active", other === win);
      other.task.classList.toggle("is-active", other === win);
    }
    win.onFocus?.();
  }

  // Windows set Always on Top stack among themselves above every other window, and below the menus.
  const ABOVE_BAND = 50000;
  // Above the panel (kali.css gives it 100000) and under the menus.
  const FULLSCREEN_BAND = 100002;

  function focusTopWindow() {
    const visible = [...windows.values()].filter((w) => w.workspace === workspace && !w.minimised && !w.owner?.minimised);
    visible.sort((a, b) => Number(b.el.style.zIndex) - Number(a.el.style.zIndex));
    if (visible[0]) focusWindow(visible[0]);
  }

  // fromBox: the program behind the window already ended, so there is nothing to tell it.
  function closeWindow(win, fromBox = false) {
    if (!windows.has(win.id)) return;
    if (win.dialog) closeWindow(win.dialog);
    win.el.remove();
    win.task.remove();
    windows.delete(win.id);
    if (win.owner && win.owner.dialog === win) {
      win.owner.dialog = null;
      win.owner.el.classList.remove("is-blocked");
    }
    win.onClose?.(fromBox);
    if (win.owner && windows.has(win.owner.id)) focusWindow(win.owner);
    else focusTopWindow();
  }

  // Closing by the window's own controls asks the window first (an editor with unsaved text, for one).
  async function requestClose(win) {
    if (win.beforeClose && !(await win.beforeClose())) return;
    closeWindow(win);
  }

  // dialog: a modal dialog over owner (or over the desktop when owner is null): a close button only, no taskbar
  // entry, no resizing, and its owner takes no input until it closes.
  // modal false: a dialog that leaves its owner usable (Mousepad's Find and Replace).
  function createWindow({ title, iconName, body, menubar, width, height, className, onClose, onFocus, onResize, beforeClose,
    dialog = false, owner = null, modal = true }) {
    const id = `w${++windowCount}`;
    const el = document.createElement("section");
    el.className = `window${className ? ` ${className}` : ""}${dialog ? " is-dialog" : ""}`;
    el.setAttribute("aria-label", title);
    if (dialog) el.setAttribute("role", "dialog");
    const area = desktopArea();
    const cascade = (windows.size % 6) * 28;
    const w = Math.min(width, area.width - 40);
    const h = Math.min(height, area.height - 30);
    if (dialog) {
      const over = owner ? owner.el.getBoundingClientRect() : { left: 0, top: area.top, width: area.width, height: area.height };
      el.style.left = `${Math.max(0, over.left + (over.width - w) / 2)}px`;
      el.style.top = `${Math.max(area.top, over.top + Math.min(80, (over.height - h) / 2))}px`;
    } else {
      el.style.left = `${Math.max(100, (area.width - w) / 2 + cascade - 60)}px`;
      el.style.top = `${area.top + Math.max(10, (area.height - h) / 3) + cascade}px`;
    }
    el.style.width = `${w}px`;
    el.style.height = `${h}px`;

    const bar = document.createElement("div");
    bar.className = "titlebar";
    bar.innerHTML = `<img src="${icon(iconName)}" alt=""><h2></h2><div class="titlebar-buttons">
      ${dialog ? "" : `<button type="button" class="min" aria-label="Minimise"></button>
      <button type="button" class="max" aria-label="Maximise"></button>`}
      <button type="button" class="close" aria-label="Close"></button></div>`;
    bar.querySelector("h2").textContent = title;
    el.append(bar);
    if (menubar) el.append(menubar);
    el.append(body);
    if (!dialog) {
      for (const side of ["n", "s", "e", "w", "ne", "nw", "se", "sw"]) {
        const grip = document.createElement("div");
        grip.className = `grip grip-${side}`;
        grip.dataset.side = side;
        el.append(grip);
      }
    }
    $("desktop").append(el);

    const task = document.createElement("button");
    task.type = "button";
    task.title = title;
    task.innerHTML = `<img src="${icon(iconName)}" alt="">`;
    if (!dialog) $("tasks").append(task);

    const win = { id, el, task, workspace: owner ? owner.workspace : workspace, onFocus, onClose, onResize, beforeClose,
      minimised: false, maximised: false, restore: null, isDialog: dialog, owner, dialog: null, title };
    windows.set(id, win);
    if (owner && modal) {
      owner.dialog = win;
      owner.el.classList.add("is-blocked");
    }
    win.setTitle = (text) => {
      win.title = text;
      bar.querySelector("h2").textContent = text;
      task.title = text;
      el.setAttribute("aria-label", text);
    };
    win.toggleMax = () => {
      if (win.maximised) {
        Object.assign(el.style, win.restore);
        win.maximised = false;
      } else {
        win.restore = placeOf(el);
        fillScreen(win);
        win.maximised = true;
      }
      el.classList.toggle("is-maximized", win.maximised);
      win.onResize?.();
    };
    // Fullscreen, as xfwm4's fullscreen_key: the whole screen, over the panel, without the title bar.
    win.toggleFullscreen = () => {
      if (win.fullscreen) {
        Object.assign(el.style, win.beforeFullscreen);
        win.fullscreen = false;
      } else {
        win.beforeFullscreen = placeOf(el);
        Object.assign(el.style, { left: "0px", top: "0px", width: `${window.innerWidth}px`, height: `${window.innerHeight}px` });
        win.fullscreen = true;
      }
      el.classList.toggle("is-fullscreen", win.fullscreen);
      focusWindow(win);
      win.onResize?.();
    };

    el.addEventListener("pointerdown", () => { if (!el.classList.contains("is-active")) focusWindow(win); });
    // A click on a part of the window that takes no keyboard itself (a status bar, the space beside a tab) must not
    // leave the window in front with no keyboard at all: it goes back to where the window keeps it.
    el.addEventListener("mouseup", () => {
      if (document.activeElement === document.body && el.classList.contains("is-active") && !(win.dialog && windows.has(win.dialog.id))) win.onFocus?.();
    });
    // A click on a window under a dialog must not take the focus away from the dialog: the browser would otherwise
    // move it to the window's overlay after the dialog was focused, and typing would reach nothing.
    el.addEventListener("mousedown", (event) => {
      // In a dialog, a click on its text or blank space keeps the focus where it was (its field), as in GTK.
      if (dialog && !event.target.closest("input, textarea, select, button, a")) event.preventDefault();
      // A press on the title bar or on an edge moves or sizes the window and nothing else: the keyboard stays with
      // what had it. Left to the browser, the press takes the focus away to the page, and a terminal dragged by its
      // title bar hears no key until it is clicked in again.
      if (event.target.closest(".titlebar, .grip") && !event.target.closest("button")) event.preventDefault();
      if (!win.dialog || !windows.has(win.dialog.id)) return;
      event.preventDefault();
      focusWindow(win.dialog);
    });
    task.addEventListener("click", () => {
      if (!el.hidden && (el.classList.contains("is-active") || win.dialog?.el.classList.contains("is-active"))) {
        minimise(win);
      } else {
        focusWindow(win);
      }
    });
    if (!dialog) {
      bar.querySelector(".min").addEventListener("click", (event) => {
        event.stopPropagation();
        minimise(win);
      });
      bar.querySelector(".max").addEventListener("click", (event) => { event.stopPropagation(); win.toggleMax(); });
      bar.addEventListener("dblclick", (event) => { if (!event.target.closest("button")) win.toggleMax(); });
    }
    bar.querySelector(".close").addEventListener("click", (event) => { event.stopPropagation(); requestClose(win); });
    // The window menu: a click on the title bar's icon, or the right button on the title bar or on the window's
    // button in the panel. A double click on the icon closes the window (xfwm4 events.c, the menu button).
    bar.querySelector("img").addEventListener("click", (event) => {
      event.stopPropagation();
      const box = event.currentTarget.getBoundingClientRect();
      openWindowMenu(win, box.left, box.bottom + 4);
    });
    bar.querySelector("img").addEventListener("dblclick", (event) => {
      event.stopPropagation();
      closeMenus();
      requestClose(win);
    });
    const menuAtPointer = (event) => { event.preventDefault(); event.stopPropagation(); openWindowMenu(win, event.clientX, event.clientY); };
    bar.addEventListener("contextmenu", menuAtPointer);
    if (!dialog) task.addEventListener("contextmenu", menuAtPointer);
    makeDraggable(win, bar);
    makeResizable(win);
    focusWindow(win);
    return win;
  }

  function minimise(win) {
    win.el.hidden = true;
    win.minimised = true;
    if (win.dialog) win.dialog.el.hidden = true;
    focusTopWindow();
  }

  // xfwm4's window menu (src/menu.c), in its order and words: Maximize or Unmaximize, Minimize, Minimize Other
  // Windows, Move, Resize; Always on Top or Same as Other Windows, Roll Window Up or Down, Fullscreen; Always on
  // Visible Workspace and Move to Another Workspace; Close. Left out, because nothing here stands for them: Always
  // Below Other Windows, Context Help and Move to Another Monitor.
  function openWindowMenu(win, x, y) {
    if (!windows.has(win.id)) return;
    focusWindow(win);
    // A dialog cannot be maximized, minimized, resized, rolled up or sent elsewhere apart from its window: those
    // stand greyed out in its menu, as xfwm4 greys what a window does not allow.
    const whole = !win.isDialog;
    openContextMenu(x, y, [
      [win.maximised ? "Unmaximize" : "Maximize", () => win.toggleMax(), null, whole && !win.fullscreen],
      ["Minimize", () => minimise(win), null, whole],
      ["Minimize Other Windows", () => {
        for (const other of [...windows.values()]) if (other !== win && !other.isDialog && other.workspace === workspace && !other.minimised) minimise(other);
        focusWindow(win);
      }, null, whole],
      ["Move", () => followPointer(win, "move"), null, !win.maximised && !win.fullscreen],
      ["Resize", () => followPointer(win, "resize"), null, whole && !win.maximised && !win.fullscreen && !win.shaded],
      "-",
      [win.above ? "Same as Other Windows" : "Always on Top", () => { win.above = !win.above; focusWindow(win); }, null, !win.fullscreen],
      [win.shaded ? "Roll Window Down" : "Roll Window Up", () => {
        win.shaded = !win.shaded;
        win.el.classList.toggle("is-shaded", win.shaded);
        if (!win.shaded) win.onResize?.();
      }, null, whole && !win.maximised && !win.fullscreen],
      [win.fullscreen ? "Leave Fullscreen" : "Fullscreen", () => win.toggleFullscreen(), null, whole && !win.shaded],
      "-",
      [`${tick(win.sticky)}Always on Visible Workspace`, () => { win.sticky = !win.sticky; }, null, whole],
      ["Move to Another Workspace", whole ? [1, 2, 3, 4].map((n) => [`Workspace ${n}`, () => sendToWorkspace(win, n), null, n !== win.workspace]) : () => {}, null, whole],
      "-",
      ["Close", () => requestClose(win)],
    ]);
  }

  // The menu's Move to Another Workspace: the window goes, the view stays, as xfwm4 does it from the menu.
  function sendToWorkspace(win, number) {
    win.sticky = false;
    win.workspace = number;
    if (win.dialog) win.dialog.workspace = number;
    switchWorkspace(workspace);
    focusTopWindow();
  }

  // The menu's Move and Resize: the window follows the pointer, with no button held, until a click or Esc, as
  // xfwm4's keyboard and menu moves do.
  function followPointer(win, what) {
    const el = win.el;
    const start = { left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight };
    let from = null;
    const move = (event) => {
      from = from || { x: event.clientX, y: event.clientY };
      const dx = event.clientX - from.x;
      const dy = event.clientY - from.y;
      if (what === "move") {
        moveWindowTo(el, start.left + dx, start.top + dy);
      } else {
        el.style.width = `${Math.max(240, start.width + dx)}px`;
        el.style.height = `${Math.max(120, start.height + dy)}px`;
        win.onResize?.();
      }
    };
    const end = (event) => {
      if (event.type === "keydown" && event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      if (event.type === "keydown") Object.assign(el.style, { left: `${start.left}px`, top: `${start.top}px`, width: `${start.width}px`, height: `${start.height}px` });
      // The click that sets the window down is that and nothing else: it does not press what is under the pointer.
      // Only the left button's press is followed by a click; a blocker armed for another button would wait and take
      // the next real click instead.
      else if (event.button === 0) document.addEventListener("click", (click) => { click.preventDefault(); click.stopPropagation(); }, { capture: true, once: true });
      // The right button's press brings a contextmenu: at the press on some systems, when the button comes up on
      // others (Windows). It is taken until just after the button is up, however long it is held.
      else if (event.button === 2) {
        const block = (menu) => { menu.preventDefault(); menu.stopPropagation(); };
        const unblock = () => document.removeEventListener("contextmenu", block, true);
        document.addEventListener("contextmenu", block, true);
        document.addEventListener("pointerup", () => setTimeout(unblock, 100), { capture: true, once: true });
        // A release the page never hears of must not leave the page without its menus.
        setTimeout(unblock, 15000);
      }
      document.removeEventListener("pointermove", move, true);
      document.removeEventListener("pointerdown", end, true);
      document.removeEventListener("keydown", end, true);
      document.body.classList.remove("is-moving-window");
      win.onResize?.();
    };
    document.addEventListener("pointermove", move, true);
    document.addEventListener("pointerdown", end, true);
    document.addEventListener("keydown", end, true);
    document.body.classList.add("is-moving-window");
  }

  // Where a window stands and how large it is, to put it back there later.
  const placeOf = (el) => ({ left: el.style.left, top: el.style.top, width: el.style.width, height: el.style.height });

  // A moved window keeps 80 pixels of its width on the screen and its title bar below the panel and above the bottom edge.
  function moveWindowTo(el, left, top) {
    el.style.left = `${Math.min(window.innerWidth - 80, Math.max(80 - el.offsetWidth, left))}px`;
    el.style.top = `${Math.min(window.innerHeight - 40, Math.max(35, top))}px`;
  }

  function fillScreen(win) {
    const a = desktopArea();
    Object.assign(win.el.style, { left: "0px", top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` });
  }

  function makeDraggable(win, handle) {
    const el = win.el;
    handle.addEventListener("pointerdown", (event) => {
      // The title bar's icon opens the window menu; a drag begun on it would take its click.
      if (event.target.closest("button, img") || event.button !== 0 || win.maximised) return;
      const startX = event.clientX - el.offsetLeft;
      const startY = event.clientY - el.offsetTop;
      handle.setPointerCapture(event.pointerId);
      const move = (e) => moveWindowTo(el, e.clientX - startX, e.clientY - startY);
      const up = () => {
        handle.removeEventListener("pointermove", move);
        handle.removeEventListener("pointerup", up);
      };
      handle.addEventListener("pointermove", move);
      handle.addEventListener("pointerup", up);
    });
  }

  function makeResizable(win) {
    const el = win.el;
    for (const grip of el.querySelectorAll(".grip")) {
      grip.addEventListener("pointerdown", (event) => {
        event.stopPropagation();
        const side = grip.dataset.side;
        const start = { x: event.clientX, y: event.clientY, left: el.offsetLeft, top: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight };
        grip.setPointerCapture(event.pointerId);
        let frame = 0;
        const move = (e) => {
          const dx = e.clientX - start.x;
          const dy = e.clientY - start.y;
          if (side.includes("e")) el.style.width = `${Math.max(240, start.w + dx)}px`;
          if (side.includes("s")) el.style.height = `${Math.max(120, start.h + dy)}px`;
          if (side.includes("w")) {
            const w = Math.max(240, start.w - dx);
            el.style.width = `${w}px`;
            el.style.left = `${start.left + start.w - w}px`;
          }
          if (side.includes("n")) {
            const h = Math.max(120, start.h - dy);
            el.style.height = `${h}px`;
            el.style.top = `${Math.max(35, start.top + start.h - h)}px`;
          }
          cancelAnimationFrame(frame);
          frame = requestAnimationFrame(() => win.onResize?.());
        };
        const up = () => {
          grip.removeEventListener("pointermove", move);
          grip.removeEventListener("pointerup", up);
        };
        grip.addEventListener("pointermove", move);
        grip.addEventListener("pointerup", up);
      });
    }
  }

  window.addEventListener("resize", () => {
    for (const win of windows.values()) {
      if (win.maximised) fillScreen(win);
      if (win.fullscreen) Object.assign(win.el.style, { width: `${window.innerWidth}px`, height: `${window.innerHeight}px` });
      win.onResize?.();
    }
  });

  function switchWorkspace(number) {
    workspace = number;
    for (const button of $("workspaces").querySelectorAll("button")) {
      button.classList.toggle("is-current", Number(button.dataset.workspace) === number);
    }
    for (const win of windows.values()) {
      // A window set to be on every workspace comes along (and its dialog with it).
      if (win.sticky || win.owner?.sticky) win.workspace = number;
      const here = win.workspace === number;
      win.el.hidden = !here || win.minimised || Boolean(win.owner?.minimised);
      win.task.hidden = !here;
    }
  }

  let shownBeforeDesktop = null;
  function showDesktop() {
    const here = [...windows.values()].filter((w) => w.workspace === workspace);
    const open = here.filter((w) => !w.minimised);
    if (open.length) {
      shownBeforeDesktop = open;
      for (const w of open) { w.el.hidden = true; w.minimised = true; }
    } else if (shownBeforeDesktop) {
      for (const w of shownBeforeDesktop) if (windows.has(w.id)) focusWindow(w);
      shownBeforeDesktop = null;
    }
  }

  // A menubar: each menu a title and its items, or a function that returns them when the menu opens (for lists that
  // change, such as open tabs). An item is "-" for a separator, [label, shortcut, action], or an object
  // { label, shortcut, act, checked, radio, enabled, sub }: checked shows a check box (radio a round one) ticked when
  // true, enabled false greys it out, and sub is a list of items that opens beside it.
  function fillMenubarList(list, items) {
    list.textContent = "";
    for (const entry of items) {
      const li = document.createElement("li");
      if (entry === "-") {
        li.append(document.createElement("hr"));
        list.append(li);
        continue;
      }
      const spec = Array.isArray(entry) ? { label: entry[0], shortcut: entry[1], act: entry[2] } : entry;
      const item = document.createElement("button");
      item.type = "button";
      item.innerHTML = `<span></span>${spec.shortcut ? `<kbd>${spec.shortcut}</kbd>` : ""}`;
      item.firstChild.textContent = spec.label;
      item.disabled = spec.enabled === false;
      if (spec.checked !== undefined) {
        item.setAttribute("role", spec.radio ? "menuitemradio" : "menuitemcheckbox");
        item.setAttribute("aria-checked", String(Boolean(spec.checked)));
      }
      li.append(item);
      if (spec.sub) {
        li.className = "has-sub";
        const sub = document.createElement("ul");
        fillMenubarList(sub, spec.sub);
        li.append(sub);
      } else {
        item.addEventListener("click", () => { closeMenus(); spec.act(); });
      }
      list.append(li);
    }
  }

  function buildMenubar(menus) {
    const bar = document.createElement("nav");
    bar.className = "menubar";
    for (const [label, items] of menus) {
      const holder = document.createElement("div");
      const top = document.createElement("button");
      top.type = "button";
      top.textContent = label;
      const list = document.createElement("ul");
      list.hidden = true;
      if (typeof items !== "function") fillMenubarList(list, items);
      top.addEventListener("click", (event) => {
        event.stopPropagation();
        const open = list.hidden;
        closeMenus();
        if (open && typeof items === "function") fillMenubarList(list, items());
        list.hidden = !open;
        holder.classList.toggle("is-open", open);
      });
      holder.append(top, list);
      bar.append(holder);
    }
    return bar;
  }

  // Context menu: items of [label, action, icon, enabled] or "-" for a separator, at the pointer. An action that is
  // an array of items opens as a submenu, and { lazy } is a submenu whose items are made when it first opens (a
  // folder's subfolders). enabled false greys the item out, as GTK shows an action it cannot take.
  function fillMenu(menu, items) {
    for (const item of items) {
      if (item === "-") { menu.append(document.createElement("hr")); continue; }
      const [label, act, iconName, enabled = true] = item;
      const button = document.createElement("button");
      button.type = "button";
      button.disabled = !enabled;
      if (iconName) button.innerHTML = `<img src="${icon(iconName)}" alt="">`;
      button.append(document.createTextNode(label));
      if (Array.isArray(act) || act?.lazy) {
        const holder = document.createElement("div");
        holder.className = "context-sub";
        button.classList.add("has-sub");
        const sub = document.createElement("div");
        sub.className = "menu context-menu context-submenu";
        if (Array.isArray(act)) fillMenu(sub, act);
        else holder.addEventListener("mouseenter", () => { if (!sub.childElementCount) fillMenu(sub, act.lazy()); });
        holder.append(button, sub);
        menu.append(holder);
        continue;
      }
      button.addEventListener("click", () => { closeMenus(); act(); });
      menu.append(button);
    }
  }

  function openContextMenu(x, y, items) {
    const menu = $("context-menu");
    menu.textContent = "";
    fillMenu(menu, items);
    closeMenus();
    menu.hidden = false;
    menu.style.left = `${Math.min(x, window.innerWidth - menu.offsetWidth - 4)}px`;
    menu.style.top = `${Math.min(y, window.innerHeight - menu.offsetHeight - 4)}px`;
    menu.classList.toggle("opens-left", x + menu.offsetWidth * 2 > window.innerWidth);
  }

  // A GTK-style message dialog, modal to owner (a window, or null for the desktop). message is the bold primary
  // text, detail the line under it. buttons: [label, value] pairs, the last one the default. Resolves to the value of
  // the button pressed (the input's text for a true value when there is an input), or null when closed or cancelled
  // with Esc. A window that already has a dialog open gets that dialog back instead of a second one. defaultButton:
  // the index of the button Enter presses (the last one unless given), as GTK's default response. withInput: resolve
  // to { choice, text } for a dialog with a field and several ways to accept it, or null when cancelled.
  function askDialog({ title, message, detail, input, owner = null, single = false, buttons = [["Cancel", null], ["OK", true]],
    defaultButton = buttons.length - 1, withInput = false }) {
    if (owner?.dialog && windows.has(owner.dialog.id)) {
      focusWindow(owner.dialog);
      return Promise.resolve(null);
    }
    // single: a desktop-level dialog (Run) asked for again comes back to the front instead of opening twice. Others,
    // such as error messages, may stack.
    const same = single && [...windows.values()].find((w) => w.isDialog && !w.owner && w.title === title);
    if (same) {
      focusWindow(same);
      return Promise.resolve(null);
    }
    return new Promise((resolve) => {
      const body = document.createElement("div");
      body.className = "window-body dialog";
      const p = document.createElement("p");
      p.className = "dialog-primary";
      p.textContent = message;
      body.append(p);
      if (detail) {
        const more = document.createElement("p");
        more.textContent = detail;
        body.append(more);
      }
      let field = null;
      if (input !== undefined) {
        field = document.createElement("input");
        field.value = input;
        field.spellcheck = false;
        body.append(field);
      }
      const row = document.createElement("div");
      row.className = "dialog-buttons";
      body.append(row);
      let answered = false;
      const win = createWindow({ title, iconName: "preferences-system", body, width: 460, height: 200, dialog: true, owner,
        onClose: () => { if (!answered) resolve(null); } });
      win.el.style.height = "auto";
      const finish = (value) => {
        answered = true;
        closeWindow(win);
        if (withInput) resolve(value === null ? null : { choice: value, text: field.value });
        else resolve(value === true && field ? field.value : value);
      };
      win.cancel = () => finish(null);
      buttons.forEach(([label, value], i) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = label;
        if (i !== defaultButton) button.className = "secondary";
        button.addEventListener("click", () => finish(value));
        row.append(button);
      });
      const enter = () => finish(buttons[defaultButton][1]);
      if (field) {
        win.onFocus = () => field.focus();
        field.focus();
        field.select();
        // The key is used up here: the dialog closes and the focus returns to its owner while the key is still
        // being handled, and an editor there would otherwise receive the Enter as a new line.
        field.addEventListener("keydown", (event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          enter();
        });
      } else {
        const preferred = row.children[defaultButton];
        win.onFocus = () => preferred.focus();
        preferred.focus();
      }
    });
  }

  // Terminals, after QTerminal: a window holds one or more tabs, and a tab holds one terminal or several split views
  // of it. Each terminal is a pseudo-terminal in the machine, carried by the multiplexer. The tab bar shows only with
  // two or more tabs (Kali's qterminal.ini HideTabBarWithOneTab=true).
  let nextId = 1;
  function nextTerminalId() {
    for (let tries = 0; tries < 250; tries++) {
      const id = nextId;
      nextId = nextId % 250 + 1;
      // Ids are handed out in turn, never the lowest free one, so a late frame for a closed terminal cannot reach
      // the next one opened.
      if (!terminals.has(id) && spare?.id !== id) return id;
    }
    return null;
  }

  // One shell is kept started ahead of need, and a new plain terminal takes it over. In this machine zsh needs two to
  // four seconds to reach its prompt (measured: Kali's .zshrc loading its completion and its syntax highlighter on an
  // emulated processor), and far longer the first time after power on, while those files download; until then a new
  // window sat empty. On a real Kali the prompt is there with the window. What the waiting shell prints is kept and
  // shown when it is taken.
  const SPARE_COLS = 80;
  const SPARE_ROWS = 24;
  let spare = null;
  let spareTimer = null;
  function startSpare() {
    clearTimeout(spareTimer);
    if (spare || !loaded || rebooting || stopping) return;
    const id = nextTerminalId();
    if (id === null) return;
    spare = { id, output: [], read: shellReads() };
    mux.open(id, SPARE_COLS, SPARE_ROWS, "spare");
  }

  // The files a shell reads as it starts, and the machine's name, which its prompt shows. The spare read them when it
  // was made: once one has changed (an alias added to .zshrc, hostnamectl set-hostname), a terminal given the spare
  // would not show the change, so the spare is let go and that terminal starts a shell of its own.
  const SHELL_READS = [`${HOME}/.zshrc`, `${HOME}/.zshenv`, `${HOME}/.zprofile`, `${HOME}/.profile`, `${HOME}/.zlogin`, "/etc/hostname", "/etc/profile",
    "/etc/zsh/zshrc", "/etc/zsh/zshenv", "/etc/zsh/zprofile", "/etc/zsh/zlogin"];
  const shellReads = () => SHELL_READS.map((path) => {
    const inode = lookUp(path)?.inode;
    return inode ? `${inode.mtime}:${inode.size}` : "-";
  }).join(" ");

  function takeSpare() {
    if (spare && spare.read !== shellReads()) {
      renewSpare();
      return null;
    }
    const taken = spare;
    spare = null;
    // The next one starts once the terminal that took this one has drawn.
    clearTimeout(spareTimer);
    spareTimer = setTimeout(startSpare, 1000);
    return taken;
  }

  // A shell reads the history file when it starts and writes it when it ends. The spare started before the shell that
  // just ended wrote its commands, so it is replaced: the next terminal then has them, as on Kali.
  function renewSpare() {
    if (spare) mux.close(spare.id);
    spare = null;
    clearTimeout(spareTimer);
    spareTimer = setTimeout(startSpare, 1500);
  }

  // QTerminal's search highlights: every match, and the current one in the selection colour.
  const FIND_DECORATIONS = {
    matchBackground: "#5c4a1f", matchBorder: "#fea44c", matchOverviewRuler: "#fea44c",
    activeMatchBackground: "#3d4a66", activeMatchBorder: "#367bf0", activeMatchColorOverviewRuler: "#367bf0",
  };

  // splitOf: an open terminal to split, direction "row" (Left-Right) or "column" (Top-Bottom); into: a terminal
  // window to add a tab to. With neither, a new window opens.
  function openTerminal({ kind = "shell", command = "", folder = "", into = null, splitOf = null, direction = "row" } = {}) {
    if (!loaded) return null;
    // A plain shell in the home folder takes the one kept ready; the other kinds start their own.
    const ready = kind === "shell" && !folder && !command ? takeSpare() : null;
    const id = ready ? ready.id : nextTerminalId();
    if (id === null) { notify("Too many terminals are open."); return null; }
    markChanged();
    const holder = splitOf ? splitOf.holder : into || createTerminalWindow(kind);
    const pane = document.createElement("div");
    pane.className = "terminal-pane";
    const screen = document.createElement("div");
    screen.className = "terminal-screen";
    pane.append(screen);
    const term = new Terminal({
      fontFamily: '"Fira Code", "Kali Prompt Symbol", "DejaVu Sans Mono", Consolas, monospace',
      fontSize: FONT_SIZE,
      cursorBlink: true,
      // QTerminal in Kali keeps unlimited history (HistoryLimited=false); this is a generous bound instead.
      scrollback: 100000,
      allowTransparency: true,
      // The search add-on's highlights use xterm.js's decoration API, which xterm.js marks as proposed.
      allowProposedApi: true,
      theme: TERMINAL_THEME,
    });
    const search = typeof SearchAddon === "object" ? new SearchAddon.SearchAddon() : null;
    if (search) term.loadAddon(search);
    const entry = { id, term, pane, screen, search, holder, group: null, title: kind === "root" ? "root@kali: ~" : "kali@kali: ~", cols: 80, rows: 24 };
    entry.findbar = createFindbar(entry);
    pane.append(entry.findbar);
    if (splitOf) {
      entry.group = splitOf.group;
      // The terminal being split and the new one share a box laid out in the chosen direction.
      const split = document.createElement("div");
      split.className = `terminal-split is-${direction}`;
      splitOf.pane.replaceWith(split);
      split.append(splitOf.pane, pane);
      entry.group.terms.push(entry);
    } else {
      const group = { holder, terms: [entry], active: entry, box: document.createElement("div"), button: document.createElement("button") };
      group.box.className = "terminal-group";
      group.box.append(pane);
      group.button.type = "button";
      group.button.textContent = entry.title;
      group.button.addEventListener("click", () => selectGroup(group));
      holder.tabBar.append(group.button);
      holder.panes.append(group.box);
      holder.groups.push(group);
      entry.group = group;
    }
    terminals.set(id, entry);
    term.open(screen);
    term.onData((data) => { markChanged(); mux.write(id, data); });
    term.onTitleChange((title) => {
      entry.title = title;
      if (entry.group.active === entry) showTitle(entry.group);
    });
    term.onSelectionChange(() => { if (term.hasSelection()) lastSelection = term.getSelection(); });
    term.attachCustomKeyEventHandler((event) => terminalKeys(entry, event));
    term.textarea?.addEventListener("focus", () => {
      if (entry.group.active === entry) return;
      entry.group.active = entry;
      showTitle(entry.group);
    });
    // Middle-click pastes the last selection, as X's primary selection does.
    pane.addEventListener("mousedown", (event) => { if (event.button === 1) event.preventDefault(); });
    pane.addEventListener("auxclick", (event) => {
      if (event.button !== 1) return;
      event.preventDefault();
      if (lastSelection) term.paste(lastSelection);
    });
    pane.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      event.stopPropagation();
      openContextMenu(event.clientX, event.clientY, [
        ["Copy Selection", () => copySelection(term)],
        ["Paste Clipboard", () => pasteClipboard(term)],
        ["Paste Selection", () => { if (lastSelection) term.paste(lastSelection); }],
        "-",
        ["Zoom in", () => zoom(entry, 1)],
        ["Zoom out", () => zoom(entry, -1)],
        ["Zoom reset", () => zoom(entry, 0)],
        "-",
        ["Clear Active Terminal", () => term.clear()],
        "-",
        ["Split View Top-Bottom", () => openTerminal({ splitOf: entry, direction: "column" })],
        ["Split View Left-Right", () => openTerminal({ splitOf: entry, direction: "row" })],
        ["Close Subterminal", () => closeTerminal(entry), null, entry.group.terms.length > 1],
      ]);
    });
    entry.group.active = entry;
    selectGroup(entry.group, true);
    if (ready) {
      for (const bytes of ready.output) term.write(bytes);
      // Always sent, whatever the size: it is also what tells the machine that the shell kept ready has a window
      // now, and may have the processor at a normal priority.
      mux.resize(id, entry.cols, entry.rows);
    } else {
      mux.open(id, entry.cols, entry.rows, kind, folder, command);
    }
    return entry;
  }

  function createTerminalWindow(kind) {
    const body = document.createElement("div");
    body.className = "window-body terminal-body";
    const tabBar = document.createElement("div");
    tabBar.className = "terminal-tabs";
    tabBar.hidden = true;
    const panes = document.createElement("div");
    panes.className = "terminal-panes";
    body.append(tabBar, panes);
    const holder = { groups: [], activeGroup: null, tabBar, panes, win: null };
    const active = () => holder.activeGroup?.active;
    // The Tab entries in Actions follow the tabs that exist when the menu opens.
    const goTo = () => holder.groups.slice(0, 10).map((group, i) => [`Tab ${i + 1}`, `Alt+${(i + 1) % 10}`, () => selectGroup(group)]);
    const menubar = buildMenubar([
      ["Session", [
        ["New Tab", "", () => openTerminal({ into: holder })],
        ["Close Tab", "", () => closeGroup(holder.activeGroup)],
        ["New Window", "", () => openTerminal()],
        "-",
        ["Quit", "", () => closeWindow(holder.win)],
      ]],
      ["Actions", () => [
        ["Clear Active Terminal", "", () => active().term.clear()],
        "-",
        ...goTo(),
        "-",
        ["Split View Top-Bottom", "Ctrl+Shift+D", () => openTerminal({ splitOf: active(), direction: "column" })],
        ["Split View Left-Right", "Ctrl+Shift+R", () => openTerminal({ splitOf: active(), direction: "row" })],
        { label: "Close Subterminal", shortcut: "Ctrl+Shift+E", act: () => { if (active().group.terms.length > 1) closeTerminal(active()); },
          enabled: active().group.terms.length > 1 },
        "-",
        ["Find...", "Ctrl+Shift+F", () => toggleFind(active())],
      ]],
      ["Edit", [
        ["Copy Selection", "Ctrl+Shift+C", () => copySelection(active().term)],
        ["Paste Clipboard", "Ctrl+Shift+V", () => pasteClipboard(active().term)],
        ["Paste Selection", "Shift+Ins", () => { if (lastSelection) active().term.paste(lastSelection); }],
        "-",
        ["Zoom in", "Ctrl++", () => zoom(active(), 1)],
        ["Zoom out", "Ctrl+-", () => zoom(active(), -1)],
        ["Zoom reset", "Ctrl+0", () => zoom(active(), 0)],
      ]],
      ["View", [["Fullscreen", "F11", () => holder.win.toggleFullscreen()]]],
      // qterminal.ui's Help menu: "&About..." and "About &Qt...". Kali's Qt is 6.11.2 (pkg.kali.org, qt6-base).
      // mainwindow.cpp's About: "QTerminal <version>" (2.4.0 in kali-rolling, pkg.kali.org), then its text and links.
      ["Help", [["About...", "", () => showAbout(holder.win, "About", "QTerminal 2.4.0",
        "A lightweight and powerful multiplatform terminal emulator",
        "Copyright (C) 2013-2025\nLXQt Project\n\nDevelopment: https://github.com/lxqt/qterminal")],
        ["About Qt...", "", () => showAbout(holder.win, "About Qt", "About Qt", "This program uses Qt version 6.11.2.",
          "Qt is a C++ toolkit for cross-platform application development.\n\nCopyright (C) The Qt Company Ltd. and other contributors.")]]],
    ]);
    holder.win = createWindow({
      title: kind === "root" ? "root@kali: ~" : "kali@kali: ~",
      iconName: kind === "root" ? "root-terminal" : "utilities-terminal",
      body,
      menubar,
      width: 640,
      height: 480,
      className: "terminal-window",
      onFocus: () => active()?.term.focus(),
      onClose: (fromBox) => {
        for (const group of holder.groups) {
          for (const entry of group.terms) {
            terminals.delete(entry.id);
            if (!fromBox) mux.close(entry.id);
            entry.term.dispose();
          }
        }
        holder.groups = [];
        renewSpare();
      },
      onResize: () => fitGroup(holder.activeGroup),
    });
    return holder;
  }

  // QTerminal's search bar (qtermwidget SearchBar.ui): one per terminal, under that terminal's screen, so in a split it
  // opens under the active side only. Close, "Find:", the text, previous and next, and an options button whose menu
  // holds Match case (on by default), Regular expression and Highlight all matches. Typing searches from the
  // selection's start; a search that finds nothing turns the text field red and clears the selection.
  function createFindbar(entry) {
    const bar = document.createElement("div");
    bar.className = "findbar terminal-find";
    bar.hidden = true;
    bar.innerHTML = `<button type="button" class="find-icon" data-find="close" aria-label="Close">${svgUse("close")}</button>`
      + `<label>Find:<input type="text" spellcheck="false" aria-label="Find"></label>`
      + `<button type="button" class="find-icon" data-find="prev" aria-label="Find previous">${svgUse("back")}</button>`
      + `<button type="button" class="find-icon" data-find="next" aria-label="Find next">${svgUse("forward")}</button>`
      + `<span class="find-options"><button type="button" class="find-icon" data-find="options" aria-label="Options" aria-haspopup="true"><img src="${icon("preferences-system")}" alt=""></button>`
      + `<span class="menu find-menu" hidden>`
      + `<button type="button" role="menuitemcheckbox" data-option="case" aria-checked="true">Match case</button>`
      + `<button type="button" role="menuitemcheckbox" data-option="regex" aria-checked="false">Regular expression</button>`
      + `<button type="button" role="menuitemcheckbox" data-option="all" aria-checked="false">Highlight all matches</button></span></span>`;
    const input = bar.querySelector("input");
    const menu = bar.querySelector(".find-menu");
    const option = (name) => bar.querySelector(`[data-option="${name}"]`).getAttribute("aria-checked") === "true";
    // Without Highlight all matches, the match is shown only as the terminal's selection.
    const options = (incremental) => ({
      caseSensitive: option("case"),
      regex: option("regex"),
      incremental,
      ...(option("all") ? { decorations: FIND_DECORATIONS } : {}),
    });
    const find = (backwards, incremental = false) => {
      input.classList.remove("is-missing");
      if (!entry.search) return;
      if (!input.value) { entry.search.clearDecorations(); return; }
      let found = false;
      try {
        found = backwards ? entry.search.findPrevious(input.value, options(false)) : entry.search.findNext(input.value, options(incremental));
      } catch {
        // An unfinished regular expression while it is being typed: nothing to find yet.
      }
      if (!found) {
        input.classList.add("is-missing");
        entry.term.clearSelection();
      }
    };
    bar.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (!button) return;
      if (button.dataset.option) {
        button.setAttribute("aria-checked", String(!option(button.dataset.option)));
        menu.hidden = true;
        entry.search?.clearDecorations();
        find(false, true);
        return;
      }
      const which = button.dataset.find;
      if (which === "options") { event.stopPropagation(); menu.hidden = !menu.hidden; return; }
      menu.hidden = true;
      if (which === "close") toggleFind(entry, false);
      else if (which === "next") find(false);
      else if (which === "prev") find(true);
    });
    input.addEventListener("input", () => find(false, true));
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") { event.preventDefault(); find(event.shiftKey); }
      if (event.key === "Escape") { event.stopPropagation(); toggleFind(entry, false); }
    });
    return bar;
  }

  // Ctrl+Shift+F and Find... show the bar, or hide it when it is showing, as QTerminal's toggleShowSearchBar does.
  function toggleFind(entry, show = entry?.findbar.hidden) {
    if (!entry) return;
    const bar = entry.findbar;
    bar.hidden = !show;
    bar.querySelector(".find-menu").hidden = true;
    if (show) {
      const input = bar.querySelector("input");
      input.focus();
      input.select();
    } else {
      entry.search?.clearDecorations();
      entry.term.focus();
    }
    requestAnimationFrame(() => fitTerminal(entry));
  }

  function showTitle(group) {
    const title = group.active.title;
    group.button.textContent = title;
    group.button.title = title;
    if (group.holder.activeGroup === group) group.holder.win.setTitle(title);
  }

  function selectGroup(group, opening = false) {
    const holder = group.holder;
    holder.activeGroup = group;
    for (const other of holder.groups) {
      other.box.hidden = other !== group;
      other.button.classList.toggle("is-active", other === group);
    }
    holder.tabBar.hidden = holder.groups.length < 2;
    showTitle(group);
    fitGroup(group, opening);
    group.active.term.focus();
  }

  function closeGroup(group) {
    if (!group) return;
    for (const entry of [...group.terms]) closeTerminal(entry);
  }

  // fromBox: the shell already ended (exit), so the machine needs no word.
  function closeTerminal(entry, fromBox = false) {
    if (!entry || !terminals.has(entry.id)) return;
    const { holder, group } = entry;
    const lastInWindow = holder.groups.length === 1 && group.terms.length === 1;
    if (lastInWindow) {
      closeWindow(holder.win, fromBox);
      return;
    }
    terminals.delete(entry.id);
    if (!fromBox) mux.close(entry.id);
    entry.term.dispose();
    renewSpare();
    group.terms = group.terms.filter((t) => t !== entry);
    // A split left with one side unwraps, so the other side takes the whole space.
    const split = entry.pane.parentElement;
    entry.pane.remove();
    if (split?.classList.contains("terminal-split") && split.children.length === 1) split.replaceWith(split.firstElementChild);
    if (group.terms.length) {
      if (group.active === entry) group.active = group.terms[group.terms.length - 1];
      if (holder.activeGroup === group) selectGroup(group);
      return;
    }
    holder.groups = holder.groups.filter((g) => g !== group);
    group.button.remove();
    group.box.remove();
    if (holder.activeGroup === group) selectGroup(holder.groups[holder.groups.length - 1]);
    else {
      holder.tabBar.hidden = holder.groups.length < 2;
      // The tab bar going away gives the terminal that row back.
      requestAnimationFrame(() => fitGroup(holder.activeGroup));
    }
  }

  // QTerminal's keys (Kali's qterminal.ini) that a browser lets a page have. Ctrl+Shift+T, N and W belong to the
  // browser and never arrive.
  function terminalKeys(entry, event) {
    if (event.type !== "keydown") return true;
    const take = (act) => { event.preventDefault(); act(); return false; };
    if (event.ctrlKey && event.shiftKey && !event.altKey) {
      if (event.code === "KeyC") return take(() => copySelection(entry.term));
      // Not taken: the browser's own paste (Ctrl+Shift+V pastes plain text) reaches xterm.js's paste handler with no
      // clipboard permission prompt; xterm.js only has to leave the key alone.
      if (event.code === "KeyV") return false;
      if (event.code === "KeyF") return take(() => toggleFind(entry));
      if (event.code === "KeyD") return take(() => openTerminal({ splitOf: entry, direction: "column" }));
      if (event.code === "KeyR") return take(() => openTerminal({ splitOf: entry, direction: "row" }));
      if (event.code === "KeyE") return take(() => { if (entry.group.terms.length > 1) closeTerminal(entry); });
    }
    if (event.altKey && !event.ctrlKey && !event.shiftKey && /^Digit\d$/.test(event.code)) {
      const n = (Number(event.code.slice(5)) + 9) % 10;
      const group = entry.holder.groups[n];
      return take(() => { if (group) selectGroup(group); });
    }
    if (event.key === "F11" && !event.ctrlKey && !event.altKey) return take(() => entry.holder.win.toggleFullscreen());
    if (event.shiftKey && event.code === "Insert") return take(() => { if (lastSelection) entry.term.paste(lastSelection); });
    if (event.ctrlKey && !event.altKey && (event.key === "+" || event.key === "=")) return take(() => zoom(entry, 1));
    if (event.ctrlKey && !event.altKey && event.key === "-") return take(() => zoom(entry, -1));
    if (event.ctrlKey && !event.altKey && event.key === "0") return take(() => zoom(entry, 0));
    return true;
  }

  function fitGroup(group, opening = false) {
    if (!group) return;
    for (const entry of group.terms) fitTerminal(entry, opening && entry === group.active);
  }

  // Fits the terminal's columns and rows to its pane and tells the machine, which signals the program inside.
  function fitTerminal(entry, opening = false) {
    if (!entry || entry.group.box.hidden) return;
    const screen = entry.term.element?.querySelector(".xterm-screen");
    if (!screen) return;
    const box = screen.getBoundingClientRect();
    const cellW = box.width / entry.term.cols;
    const cellH = box.height / entry.term.rows;
    if (!cellW || !cellH) return;
    const cols = Math.max(20, Math.floor((entry.screen.clientWidth - 10) / cellW));
    const rows = Math.max(5, Math.floor((entry.screen.clientHeight - 10) / cellH));
    if (cols === entry.cols && rows === entry.rows && !opening) return;
    entry.cols = cols;
    entry.rows = rows;
    entry.term.resize(cols, rows);
    if (!opening) mux.resize(entry.id, cols, rows);
  }

  // An application's About box: name, one line on what it is, and its copyright.
  function showAbout(owner, title, name, summary, copyright) {
    askDialog({ title, message: name, detail: `${summary}\n\n${copyright}`, owner, buttons: [["Close", null]] });
  }

  function copySelection(term) {
    const text = term.getSelection();
    if (text && navigator.clipboard) navigator.clipboard.writeText(text).catch(() => notify("The browser did not allow copying."));
  }

  // term.paste wraps multi-line text in bracketed paste, so zsh does not run each line as it arrives.
  function pasteClipboard(term) {
    if (!navigator.clipboard || !navigator.clipboard.readText) {
      notify("This browser does not allow pasting from the menu.");
      return;
    }
    navigator.clipboard.readText().then((text) => term.paste(text)).catch(() => notify("The browser did not allow pasting."));
  }

  function zoom(entry, step) {
    const size = step === 0 ? FONT_SIZE : Math.min(28, Math.max(8, entry.term.options.fontSize + step));
    entry.term.options.fontSize = size;
    requestAnimationFrame(() => fitTerminal(entry));
  }

  // File manager, after Thunar: reads the machine's own filesystem through v86's 9p server, after asking the
  // machine to write out what programs just wrote; changes go through the machine as kali.
  const S_IFMT = 0xf000;
  const S_IFDIR = 0x4000;
  const S_IFLNK = 0xa000;
  const joinPath = (dir, name) => (dir === "/" ? `/${name}` : `${dir}/${name}`);
  const parentOf = (path) => path.slice(0, path.lastIndexOf("/")) || "/";
  const FOLDER_ICONS = { Desktop: "user-desktop", Documents: "folder-documents", Downloads: "folder-download", Music: "folder-music",
    Pictures: "folder-pictures", Public: "folder-publicshare", Templates: "folder-templates", Videos: "folder-videos" };

  function normalise(path) {
    const parts = [];
    for (const part of path.split("/")) {
      if (!part || part === ".") continue;
      if (part === "..") parts.pop();
      else parts.push(part);
    }
    return `/${parts.join("/")}`;
  }

  // A path typed by the visitor: "~" is home, and a bare name is taken relative to the given folder.
  function resolveUserPath(text, folder) {
    const t = text.trim();
    if (t === "~" || t.startsWith("~/")) return normalise(HOME + t.slice(1));
    return normalise(t.startsWith("/") ? t : joinPath(folder, t));
  }

  // Some of the machine's folders are not in v86's filesystem at all: /tmp, /run and /dev/shm are kept in the
  // machine's memory, and /proc, /sys and /dev are the kernel's. The page learns what such a folder holds by asking
  // the machine (kali-term-mux LIST) each time one is shown, and keeps the answer here, beside what it reads out of
  // v86 itself, so the file manager and the editor work there as anywhere. Read from v86 alone, those folders show
  // empty, and a file in /tmp opens as a new, empty document whose save replaces the real file.
  const MEMORY_ROOTS = ["/tmp", "/run", "/dev", "/proc", "/sys"];
  const inMemory = (path) => MEMORY_ROOTS.some((top) => path === top || path.startsWith(`${top}/`));
  // path -> { mode, size, mtime, atime, uid, gid, symlink, targetMode, names, denied }. names: what a folder holds,
  // once the machine has listed it; denied: the machine's reason when it would not.
  const memoryNodes = new Map();
  const GONE_REASONS = ["No such file or directory", "Not a directory"];
  function forgetMemory(path) {
    for (const known of [...memoryNodes.keys()]) if (known === path || known.startsWith(`${path}/`)) memoryNodes.delete(known);
  }
  // Asks the machine about a path in one of those folders: the path itself and, for a folder, what is in it. Returns
  // the machine's reason when the path cannot be looked at (it is gone, or a folder above it is closed to the user),
  // and an empty string otherwise.
  async function learn(path, asRoot = false) {
    // The folders above it first, where they have not been asked about: whether the user may reach a path is read
    // from every folder on the way to it (kaliMay), and a path typed or opened from a terminal can be several deep.
    const above = parentOf(path);
    if (inMemory(above) && !memoryNodes.get(above)?.names) {
      const reason = await learn(above, asRoot);
      if (reason) return reason;
    }
    const answer = await mux.list(path, asRoot);
    if (answer.error) {
      // Only the machine's word that the path is gone removes it here. A request that got no answer says nothing
      // about the folder, and must not empty it on screen.
      if (GONE_REASONS.includes(answer.error)) forgetMemory(path);
      return answer.error;
    }
    // targetMode: for a link, what it leads to in the end (null when it leads nowhere), as the machine resolved it.
    const node = ([, mode, size, mtime, uid, gid, target, targetMode]) => ({ mode, size, mtime, atime: mtime, uid, gid, symlink: target || "", targetMode: targetMode ?? null });
    const names = answer.entries.map((entry) => entry[0]);
    for (const gone of memoryNodes.get(path)?.names || []) if (!names.includes(gone)) forgetMemory(joinPath(path, gone));
    memoryNodes.set(path, { ...node(answer.self), names, denied: answer.denied || "" });
    for (const entry of answer.entries) {
      const child = joinPath(path, entry[0]);
      // A folder inside keeps what was learned of its own contents on an earlier visit.
      memoryNodes.set(child, { ...node(entry), names: memoryNodes.get(child)?.names, denied: memoryNodes.get(child)?.denied || "" });
    }
    return "";
  }

  // What is at a path (already normalised), a last link not followed: v86's inode, or what the machine said of a
  // path it keeps in memory. Each of those folders is mounted over a folder of the same name in v86's filesystem,
  // which stands for it until the machine has been asked.
  function nodeOf(path) {
    if (inMemory(path)) {
      const known = memoryNodes.get(path);
      if (known || !MEMORY_ROOTS.includes(path)) return known || null;
    }
    const found = emulator.fs9p.SearchPath(path);
    return found.id === -1 ? null : emulator.fs9p.GetInode(found.id);
  }
  // Follows a path's links as lookUp does, asking the machine about each step it keeps in memory that the page has
  // not been told of (/etc/mtab leads to /proc/mounts, /sys/class/net/eth0 into /sys/devices). After it, lookUp
  // answers for the path. Used before a path is opened, not for every item in a listing: a folder in /sys holds
  // hundreds of links.
  // Returns the machine's reason when a step could not be looked at (refused, or no answer), and an empty string
  // otherwise. The folders above the place it ends at are settled as well, since one of them may itself be a link
  // (/sys/class/net/eth0/statistics), and whether the user may reach a path is read from each of them.
  async function settle(path, asRoot = false, depthLeft = 4) {
    let current = normalise(path);
    for (let depth = 0; depth < 8; depth++) {
      if (inMemory(current) && !nodeOf(current)) {
        const reason = await learn(current, asRoot);
        if (reason) return reason;
      }
      const inode = nodeOf(current);
      if (!inode || (inode.mode & S_IFMT) !== S_IFLNK) break;
      current = normalise(inode.symlink.startsWith("/") ? inode.symlink : joinPath(parentOf(current), inode.symlink));
    }
    for (let above = parentOf(current); depthLeft > 0 && above !== "/" && inMemory(above); above = parentOf(above)) {
      if (!lookUp(above)) {
        const reason = await settle(above, asRoot, depthLeft - 1);
        if (reason) return reason;
      }
    }
    return "";
  }
  // Whether something is at a path, asked of the machine where the page has not been told: a folder in the
  // machine's memory that was never shown here says nothing about what it holds, and "not there" read from that
  // would let a save replace a file without a word.
  async function existsNow(path, asRoot = false) {
    const wanted = normalise(path);
    if (inMemory(wanted)) {
      await settle(parentOf(wanted), asRoot);
      const folder = lookUp(parentOf(wanted));
      if (folder && inMemory(folder.path)) await learn(folder.path, asRoot);
    } else {
      // On the disk: what the machine has not written out yet (a file made in a terminal a moment ago) is written
      // first, so that it is seen.
      await mux.sync(1500);
    }
    return exists(wanted);
  }
  const namesIn = (path) => (inMemory(path) ? memoryNodes.get(path)?.names : emulator.fs9p.read_dir(path)) || [];

  // Follows symbolic links (Kali's /bin points at usr/bin) to the inode they name, at most eight deep.
  function lookUp(path) {
    let current = normalise(path);
    for (let depth = 0; depth < 8; depth++) {
      const inode = nodeOf(current);
      if (!inode) return null;
      if ((inode.mode & S_IFMT) !== S_IFLNK) return { path: current, inode };
      const target = inode.symlink;
      current = normalise(target.startsWith("/") ? target : joinPath(parentOf(current), target));
    }
    return null;
  }

  function fileIcon(dir, name, isDir, inode) {
    if (isDir) return dir === HOME && FOLDER_ICONS[name] ? FOLDER_ICONS[name] : "folder";
    if (/\.(sh|py|rb|pl|zsh)$/.test(name)) return "text-x-script";
    if (inode && inode.mode & 0o111) return "application-x-executable";
    return "text-x-generic";
  }

  const exists = (path) => nodeOf(normalise(path)) !== null;

  // The page reads the machine's files straight out of v86's filesystem, which asks nobody's leave, so the desktop's
  // own programs ask what the kernel would have: may kali read this file, may kali list this folder. Without it the
  // editor showed /etc/shadow and the file manager opened /root. (Changes go through the machine, which checks them
  // itself.) kali is uid 1000 in the groups kali and sudo, as kali-src/Dockerfile makes it. need: 4 to read, 1 to
  // pass through a folder, 5 to list one. The owner's bits apply to the owner, the group's to a member, and
  // everyone's to the rest, in that order and no other, as the kernel takes them.
  const KALI_UID = 1000;
  const KALI_GIDS = new Set([1000, 27]);
  function kaliMay(path, need) {
    const found = lookUp(path);
    if (!found) return false;
    const allows = (inode, bits) => {
      const shift = inode.uid === KALI_UID ? 6 : KALI_GIDS.has(inode.gid) ? 3 : 0;
      return ((inode.mode >> shift) & bits) === bits;
    };
    // Every folder on the way must let kali through.
    for (let dir = parentOf(found.path); ; dir = parentOf(dir)) {
      const inode = lookUp(dir)?.inode;
      if (!inode || !allows(inode, 1)) return false;
      if (dir === "/") break;
    }
    // A folder in the machine's memory that the machine itself would not list.
    if (need === 5 && found.inode.denied) return false;
    return allows(found.inode, need);
  }

  // asRoot: listed for a program root started (root's Mousepad choosing a file), which may list anything.
  function listDir(path, showHidden, asRoot = false) {
    if (!asRoot && !kaliMay(path, 5)) return [];
    const names = namesIn(path);
    return names
      .filter((name) => showHidden || !name.startsWith("."))
      .map((name) => {
        const full = joinPath(path, name);
        const target = lookUp(full);
        // A link in the machine's memory whose target the page has not asked about is drawn by the kind the machine
        // gave for it.
        const led = target ? target.inode.mode : nodeOf(full)?.targetMode;
        const isDir = Boolean(led && (led & S_IFMT) === S_IFDIR);
        return { name, path: full, isDir, size: target ? target.inode.size : 0, icon: fileIcon(path, name, isDir, target?.inode) };
      })
      .sort((a, b) => (a.isDir === b.isDir ? a.name.localeCompare(b.name) : a.isDir ? -1 : 1));
  }

  // GTK's bookmarks, which Thunar shows under Places and in its Bookmarks menu: one "file:///path" a line, with an
  // optional name after a space. xdg-user-dirs-gtk writes them for the XDG folders.
  const BOOKMARKS = `${HOME}/.config/gtk-3.0/bookmarks`;
  const bookmarkLine = (path) => `file://${path.split("/").map(encodeURIComponent).join("/")}`;
  async function readBookmarks() {
    const found = lookUp(BOOKMARKS);
    const bytes = found ? await emulator.read_file(found.path).catch(() => null) : null;
    if (!bytes) return [];
    return decoder.decode(bytes).split("\n").map((line) => line.trim()).filter((line) => line.startsWith("file:///")).map((line) => {
      const space = line.indexOf(" ");
      const uri = space === -1 ? line : line.slice(0, space);
      let path;
      try { path = normalise(decodeURIComponent(uri.slice(7))); } catch { return null; }
      return { path, name: space === -1 ? path.split("/").pop() || "/" : line.slice(space + 1), line };
    }).filter(Boolean);
  }

  // Root's file manager (sudo thunar, or thunar in a Root Terminal) has root's home and root's own Trash.
  const ROOT_HOME = "/root";
  const ROOT_TRASH = `${ROOT_HOME}/.local/share/Trash/files`;
  const isTrash = (path) => path === TRASH || path === ROOT_TRASH;
  // Where each item in a Trash came from, by its name there, from the .trashinfo files beside it.
  async function trashOriginsOf(trash) {
    const origins = new Map();
    const infoDir = joinPath(parentOf(trash), "info");
    for (const name of namesIn(infoDir)) {
      if (!name.endsWith(".trashinfo")) continue;
      const bytes = await emulator.read_file(`${infoDir}/${name}`).catch(() => null);
      const origin = bytes && decoder.decode(bytes).match(/^Path=(.*)$/m);
      if (origin) origins.set(name.slice(0, -".trashinfo".length), origin[1]);
    }
    return origins;
  }
  const folderTitle = (path) => (isTrash(path) ? "Trash" : path === HOME ? "kali" : path === "/" ? "File System" : path.split("/").pop());
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const DRAG_TYPE = "application/x-kali-paths";
  // Folders an open file manager does not watch for changes.
  const UNWATCHED = ["/proc", "/sys"];

  // GTK's selection rectangle: a drag that starts on empty space draws it and selects what it touches. starts says
  // whether a press may begin one, items gives the elements that can be selected, choose takes those touched.
  // The click the browser sends when the button comes up would clear the selection again: it finds bandedAt set.
  let bandedAt = 0;
  const justBanded = () => Date.now() - bandedAt < 50;
  function rubberBand(surface, { starts, items, begin, choose }) {
    surface.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || !starts(event)) return;
      // The view may scroll while the rectangle is drawn, so its start is kept as a place in the content.
      const from = { x: event.clientX, y: event.clientY + surface.scrollTop };
      let at = { x: event.clientX, y: event.clientY };
      let band = null;
      let scrolling = null;
      // No text on the page is selected by this drag.
      document.body.classList.add("is-banding");
      const draw = () => {
        const view = surface.getBoundingClientRect();
        // The pointer is held to the view: what lies past its edge is reached by scrolling, never selected unseen.
        const x = Math.min(view.right, Math.max(view.left, at.x));
        const y = Math.min(view.bottom, Math.max(view.top, at.y));
        const startY = from.y - surface.scrollTop;
        const box = { left: Math.min(from.x, x), right: Math.max(from.x, x), top: Math.min(startY, y), bottom: Math.max(startY, y) };
        const top = Math.max(box.top, view.top);
        Object.assign(band.style, { left: `${box.left}px`, top: `${top}px`, width: `${box.right - box.left}px`,
          height: `${Math.max(0, Math.min(box.bottom, view.bottom) - top)}px` });
        choose(items().filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.left < box.right && r.right > box.left && r.top < box.bottom && r.bottom > box.top;
        }));
      };
      const up = () => {
        document.removeEventListener("pointermove", move, true);
        document.removeEventListener("pointerup", up, true);
        document.removeEventListener("pointercancel", up, true);
        document.body.classList.remove("is-banding");
        clearInterval(scrolling);
        if (!band) return;
        band.remove();
        bandedAt = Date.now();
      };
      const move = (e) => {
        // A release the page never heard of (let go outside the window): the drag is over.
        if (e.buttons === 0) { up(); return; }
        at = { x: e.clientX, y: e.clientY };
        if (!band) {
          if (Math.hypot(e.clientX - event.clientX, e.clientY - event.clientY) < 5) return;
          band = document.createElement("div");
          band.className = "rubber-band";
          $("desktop").append(band);
          // With Ctrl held the rectangle adds to the selection and takes from it, as GTK's does.
          begin(event.ctrlKey);
          // With the pointer past the top or the bottom of the view, the view scrolls under it, as GTK's icon view
          // scrolls on a timer while its rectangle is held at an edge.
          scrolling = setInterval(() => {
            const view = surface.getBoundingClientRect();
            const step = at.y < view.top ? -20 : at.y > view.bottom ? 20 : 0;
            if (!step) return;
            const before = surface.scrollTop;
            surface.scrollTop += step;
            if (surface.scrollTop !== before) draw();
          }, 30);
        }
        draw();
      };
      document.addEventListener("pointermove", move, true);
      document.addEventListener("pointerup", up, true);
      document.addEventListener("pointercancel", up, true);
    });
  }

  // Open file manager views and the desktop redraw after any change, as Thunar and xfdesktop watch their folders.
  const fileViews = new Set();
  // Cut or copied files waiting for Paste: { cut, paths }.
  let fileClipboard = null;

  function refreshFiles() {
    for (const view of fileViews) view.render();
    renderDesktopFiles();
  }

  // Runs a file operation as kali, or as root when the window that asked is root's file manager (owner.asRoot); a
  // failure opens an error dialog with the machine's reason, as Thunar's does. flags: "replace" to overwrite.
  async function fileOperation(op, first, second, failure, flags = "", owner = null) {
    markChanged();
    const answer = await mux.fileOp(op, first, second, [flags, owner?.asRoot ? "root" : ""].filter(Boolean).join(" "));
    if (answer) askDialog({ title: "Error", message: `${failure}.`, detail: answer, buttons: [["Close", null]] });
    return !answer;
  }

  // Thunar names a copy made in the same folder "name (copy 1).ext", counting up past names already taken.
  function copyName(folder, name) {
    const dot = name.lastIndexOf(".");
    const [stem, ext] = dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ""];
    for (let n = 1; ; n++) {
      const candidate = `${stem} (copy ${n})${ext}`;
      if (!exists(joinPath(folder, candidate))) return candidate;
    }
  }

  async function transfer(paths, folder, move, owner = null) {
    await mux.sync(1500);
    for (const source of paths) {
      const name = source.split("/").pop();
      const sameFolder = parentOf(source) === folder;
      if (move && sameFolder) continue;
      if (source === folder) continue;
      let target = joinPath(folder, sameFolder ? copyName(folder, name) : name);
      let flags = "";
      if (!sameFolder && exists(target)) {
        const choice = await askDialog({ owner, title: "Confirm to replace files", message: `This folder already contains a file named "${name}".`,
          detail: "Do you want to replace the existing file?", buttons: [["Cancel", "cancel"], ["Skip", "skip"], ["Replace", "replace"]] });
        if (choice === "skip") continue;
        if (choice !== "replace") break;
        flags = "replace";
      }
      target = normalise(target);
      await fileOperation(move ? "move" : "copy", source, target, `Failed to ${move ? "move" : "copy"} "${name}"`, flags, owner);
    }
    refreshFiles();
  }

  function paste(folder, owner) {
    if (!fileClipboard) return;
    const { cut, paths } = fileClipboard;
    if (cut) fileClipboard = null;
    if (!isTrash(folder)) {
      transfer(paths, folder, cut, owner);
    } else if (cut) {
      // Trashed, not moved: a plain move leaves no .trashinfo, and without one Restore cannot put the file back.
      trashItems(paths.filter((path) => !isTrash(parentOf(path))), owner);
    } else {
      // Nothing can be written to trash:///, so Thunar's copy fails there with this reason.
      const what = paths.length === 1 ? `"${paths[0].split("/").pop()}"` : `${paths.length} files`;
      askDialog({ owner, title: "Error", message: `Failed to copy ${what}.`, detail: "Operation not supported", buttons: [["Close", null]] });
    }
  }

  async function trashItems(paths, owner = null) {
    for (const path of paths) await fileOperation("trash", path, "", `Failed to move "${path.split("/").pop()}" to the Trash`, "", owner);
    refreshFiles();
  }

  async function deleteItems(paths, owner) {
    const message = paths.length === 1
      ? `Are you sure that you want to permanently delete "${paths[0].split("/").pop()}"?`
      : `Are you sure that you want to permanently delete the selected ${paths.length} files?`;
    const ok = await askDialog({ owner, title: "Delete", message, detail: "If you delete a file, it is permanently lost.",
      buttons: [["Cancel", null], ["Delete", true]] });
    if (!ok) return;
    for (const path of paths) await fileOperation("delete", path, "", `Failed to delete "${path.split("/").pop()}"`, "", owner);
    refreshFiles();
  }

  async function restoreItems(paths, owner = null) {
    for (const path of paths) await fileOperation("restore", path, "", `Failed to restore "${path.split("/").pop()}"`, "", owner);
    refreshFiles();
  }

  async function emptyTrash(owner = null) {
    const ok = await askDialog({ owner, title: "Empty Trash", message: "Remove all files and folders from the Trash?",
      detail: "If you choose to empty the Trash, all items in it will be permanently lost. Please note that you can also delete them separately.",
      buttons: [["Cancel", null], ["Empty Trash", true]] });
    if (!ok) return;
    await fileOperation("emptytrash", "", "", "Failed to empty the Trash", "", owner);
    refreshFiles();
  }

  async function renameItem(path, owner) {
    const name = path.split("/").pop();
    const typed = await askDialog({ owner, title: `Rename "${name}"`, message: "Enter the new name:", input: name, buttons: [["Cancel", null], ["Rename", true]] });
    const fresh = typed?.trim();
    if (!fresh || fresh === name) return;
    if (fresh.includes("/")) {
      askDialog({ owner, title: "Error", message: `Failed to rename "${name}".`, detail: "A file name cannot contain \"/\".", buttons: [["Close", null]] });
      return;
    }
    await fileOperation("rename", path, joinPath(parentOf(path), fresh), `Failed to rename "${name}"`, "", owner);
    refreshFiles();
  }

  async function createItem(folder, op, title, fallback, owner, template = "") {
    const typed = await askDialog({ owner, title, message: "Enter the new name:", input: fallback, buttons: [["Cancel", null], ["Create", true]] });
    const name = typed?.trim();
    if (!name) return;
    const target = joinPath(folder, name);
    if (template) await fileOperation("copy", template, target, `Failed to create "${name}"`, "", owner);
    else await fileOperation(op, target, "", `Failed to create "${name}"`, "", owner);
    refreshFiles();
  }

  // Create Document lists ~/Templates as Thunar does, with Empty File after them.
  function documentMenu(folder, owner) {
    const templates = listDir(`${HOME}/Templates`, false).filter((e) => !e.isDir);
    const items = templates.length
      ? templates.map((t) => [t.name, () => createItem(folder, "touch", "New Document", t.name, owner, t.path), t.icon])
      : [["No templates installed", () => {}, null, false]];
    return [...items, "-", ["Empty File", () => createItem(folder, "touch", "New Empty File", "New Empty File", owner), "text-x-generic"]];
  }

  const permissionText = (mode) => {
    const kind = (mode & S_IFMT) === S_IFDIR ? "d" : (mode & S_IFMT) === S_IFLNK ? "l" : "-";
    return kind + [6, 3, 0].map((shift) => {
      const bits = (mode >> shift) & 7;
      return `${bits & 4 ? "r" : "-"}${bits & 2 ? "w" : "-"}${bits & 1 ? "x" : "-"}`;
    }).join("");
  };
  const KINDS = { txt: "plain text document", sh: "shell script", py: "Python script", html: "HTML document", md: "Markdown document",
    gz: "Gzip archive", zip: "Zip archive", tar: "Tar archive", png: "PNG image", jpg: "JPEG image", json: "JSON document", conf: "plain text document" };
  // A file's type in words, as shared-mime-info describes it, guessed from its name and mode.
  const fileKind = (name, inode, isDir) => {
    if (isDir) return "folder";
    const ext = name.includes(".") ? name.split(".").pop().toLowerCase() : "";
    return KINDS[ext] || (inode && inode.mode & 0o111 ? "executable" : "document");
  };
  const userName = (uid) => ({ 0: "root", 1000: "kali", 65534: "nobody" }[uid] ?? String(uid));

  // How many items a folder holds, for whoever is looking, or null when that cannot be known: a folder kali may not
  // list, or one in the machine's memory that has not been opened yet.
  function itemCount(folder, asRoot = false) {
    if (inMemory(folder)) return memoryNodes.get(folder)?.names?.length ?? null;
    return asRoot || kaliMay(folder, 5) ? namesIn(folder).length : null;
  }

  // Rows of [label, value] as a list of labels with their values, for a properties window.
  function labelledList(rows) {
    const list = document.createElement("dl");
    for (const [label, value] of rows) {
      const dt = document.createElement("dt");
      dt.textContent = label;
      const dd = document.createElement("dd");
      dd.textContent = value;
      list.append(dt, dd);
    }
    return list;
  }

  async function showProperties(path, owner) {
    await mux.sync(1500);
    const asRoot = Boolean(owner?.asRoot);
    if (inMemory(normalise(path))) await learn(normalise(path), asRoot);
    const own = nodeOf(normalise(path));
    if (!own) return;
    const target = lookUp(path);
    const inode = target ? target.inode : own;
    const name = path === "/" ? "File System" : path.split("/").pop();
    const isDir = (inode.mode & S_IFMT) === S_IFDIR;
    const kind = (own.mode & S_IFMT) === S_IFLNK ? `link to ${isDir ? "folder" : "file"}` : fileKind(name, inode, isDir);
    const date = (seconds) => new Date(seconds * 1000).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
    const rows = [["Name:", name], ["Kind:", kind]];
    if ((own.mode & S_IFMT) === S_IFLNK) rows.push(["Link Target:", own.symlink]);
    rows.push(["Location:", parentOf(path)]);
    const holds = isDir ? itemCount(target ? target.path : path, asRoot) : null;
    rows.push(["Size:", !isDir ? formatSizeLong(inode.size) : holds === null ? "unknown" : plural(holds, "item", "items")]);
    rows.push(["Modified:", date(inode.mtime)], ["Accessed:", date(inode.atime)]);
    rows.push(["Owner:", userName(inode.uid)], ["Group:", userName(inode.gid)], ["Permissions:", permissionText(inode.mode)]);
    const body = document.createElement("div");
    body.className = "window-body properties";
    const list = labelledList(rows);
    const row = document.createElement("div");
    row.className = "dialog-buttons";
    row.innerHTML = `<button type="button">Close</button>`;
    body.append(list, row);
    const win = createWindow({ title: `${name} - Properties`, iconName: "preferences-system", body, width: 420, height: 380, dialog: true, owner });
    win.el.style.height = "auto";
    win.cancel = () => closeWindow(win);
    row.querySelector("button").addEventListener("click", () => closeWindow(win));
    row.querySelector("button").focus();
  }

  // Dragging files: onto a folder or the Trash moves them (Ctrl copies), as Thunar does on one filesystem.
  function dragPaths(event) {
    try { return JSON.parse(event.dataTransfer.getData(DRAG_TYPE) || "[]"); } catch { return []; }
  }

  function acceptDrop(element, folderOf, owner = () => null, accepts = () => true) {
    element.addEventListener("dragover", (event) => {
      if (!event.dataTransfer.types.includes(DRAG_TYPE) || !accepts(event)) return;
      event.preventDefault();
      event.stopPropagation();
      event.dataTransfer.dropEffect = event.ctrlKey ? "copy" : "move";
      element.classList.add("is-drop-target");
    });
    element.addEventListener("dragleave", () => element.classList.remove("is-drop-target"));
    element.addEventListener("drop", (event) => {
      element.classList.remove("is-drop-target");
      if (!accepts(event)) return;
      const paths = dragPaths(event);
      if (!paths.length) return;
      event.preventDefault();
      event.stopPropagation();
      const folder = folderOf();
      if (isTrash(folder)) trashItems(paths.filter((p) => !isTrash(parentOf(p))), owner());
      else transfer(paths, folder, !event.ctrlKey, owner());
    });
  }

  // The menus for a set of selected files, shared by the file manager and the desktop.
  function itemMenuItems(paths, { open, openAll, owner, inTrash }) {
    const single = paths.length === 1 ? paths[0] : null;
    const singleDir = single && lookUp(single) && (lookUp(single).inode.mode & S_IFMT) === S_IFDIR;
    if (inTrash) {
      return [
        ["Restore", () => restoreItems(paths, owner)],
        ["Delete", () => deleteItems(paths, owner)],
        "-",
        ["Properties...", () => showProperties(single, owner), null, Boolean(single)],
      ];
    }
    const items = [];
    if (single) items.push(["Open", () => open(single)]);
    else items.push(["Open", openAll || (() => { for (const path of paths) open(path); })]);
    if (singleDir) items.push(["Open Terminal Here", () => openTerminal(owner?.asRoot ? { kind: "root", folder: single } : { folder: single }), "utilities-terminal"]);
    items.push("-",
      ["Cut", () => { fileClipboard = { cut: true, paths }; }],
      ["Copy", () => { fileClipboard = { cut: false, paths }; }]);
    if (singleDir) items.push(["Paste Into Folder", () => paste(single, owner), null, Boolean(fileClipboard)]);
    // Delete is left out while the Trash works, as Thunar does (misc-show-delete-action); Shift+Delete still deletes.
    items.push("-",
      ["Move to Trash", () => trashItems(paths, owner), "user-trash"],
      "-",
      ["Rename...", () => renameItem(single, owner), null, Boolean(single)],
      "-",
      ["Properties...", () => showProperties(single, owner), null, Boolean(single)]);
    return items;
  }

  const openPath = (path) => {
    const found = lookUp(path);
    if (found && (found.inode.mode & S_IFMT) === S_IFDIR) openFiles(found.path);
    else openEditor(path);
  };

  // Thunar's search stops adding results at this many, so a search from / stays quick.
  const SEARCH_RESULTS = 1000;
  // Thunar's settings belong to the program, not to a window: every file manager window shares them. Defaults from
  // thunar-preferences.c: icon view, sorted by name with folders first, statusbar, menubar and side pane shown, the
  // path as buttons (Kali's thunar.xml), hidden files not shown.
  const thunarPrefs = { view: "icon", zoom: { icon: 3, list: 1, compact: 1 }, sortBy: "name", descending: false, showHidden: false,
    statusbar: true, menubar: true, sidePane: true, textLocation: false };
  const ZOOM_SIZES = [16, 24, 32, 48, 64, 96, 128];
  const setThunarPref = (name, value) => {
    thunarPrefs[name] = value;
    for (const view of fileViews) view.applyPrefs();
  };

  // Thunar's Select by Pattern: "?" is one character and "*" any run of them; without either, the pattern matches
  // anywhere in a name.
  function patternTest(pattern, caseSensitive) {
    const wild = /[*?]/.test(pattern);
    const source = pattern.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".");
    return new RegExp(wild ? `^${source}$` : source, caseSensitive ? "" : "i");
  }

  // Thunar's date style "simple" (the default): Today, Yesterday, the weekday within a week, else the locale's date.
  function simpleDate(seconds) {
    const then = new Date(seconds * 1000);
    const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(then).setHours(0, 0, 0, 0)) / 86400000);
    if (days === 0) return "Today";
    if (days === 1) return "Yesterday";
    if (days > 1 && days < 7) return then.toLocaleDateString("en-US", { weekday: "long" });
    return then.toLocaleDateString("en-US", { month: "2-digit", day: "2-digit", year: "numeric" });
  }

  // asRoot: a file manager root started (sudo thunar, or thunar typed in a Root Terminal). It lists and changes files
  // as root, with root's home and Trash, opens files in root's Mousepad, and carries Thunar's warning across the top.
  function openFiles(startPath = null, { asRoot = false } = {}) {
    const home = asRoot ? ROOT_HOME : HOME;
    const trash = asRoot ? ROOT_TRASH : TRASH;
    if (!startPath) startPath = home;
    const root = document.createElement("div");
    root.className = "window-body files";
    root.innerHTML = `<div class="files-toolbar">
        <button type="button" data-go="back" aria-label="Back">${svgUse("back")}</button>
        <button type="button" data-go="forward" aria-label="Forward">${svgUse("forward")}</button>
        <button type="button" data-go="up" aria-label="Open the parent folder">${svgUse("up")}</button>
        <button type="button" data-go="home" aria-label="Go to the home folder">${svgUse("home")}</button>
        <div class="files-pathbar">
          <div class="files-crumbs"></div>
          <input class="files-location" type="text" spellcheck="false" aria-label="Location" hidden>
          <input class="files-search" type="search" spellcheck="false" placeholder="Search for files..." aria-label="Search for files" hidden>
          <button type="button" class="files-edit" data-go="edit" aria-label="Toggle location bar">${svgUse("edit")}</button>
        </div>
        <button type="button" data-go="search" aria-label="Search for files">${svgUse("find")}</button>
      </div>
      ${asRoot ? '<div class="root-warning">Warning: you are using the root account. You may harm your system.</div>' : ""}
      <div class="files-main"><div class="files-places"></div><div class="files-view">
        <div class="files-trash-bar" hidden><button type="button" data-trash="restore">Restore Selected Items</button><button type="button" data-trash="empty">Empty Trash</button></div>
        <div class="files-grid" role="listbox" aria-multiselectable="true" tabindex="0"></div></div></div>
      <div class="files-status"></div>`;
    const main = root.querySelector(".files-main");
    const places = root.querySelector(".files-places");
    const grid = root.querySelector(".files-grid");
    const crumbs = root.querySelector(".files-crumbs");
    const location = root.querySelector(".files-location");
    const searchBox = root.querySelector(".files-search");
    // Thunar 4.20's search: names under the folder in view that contain the words typed, at any depth.
    let searchTerm = "";
    // GTK's path bar treats the home folder as the start of the path when inside it; the arrow before it shows the
    // folders above, until the next folder is opened.
    let showAbove = false;
    const status = root.querySelector(".files-status");
    const history = [];
    let index = -1;
    let entries = [];
    // Every item in the folder, hidden ones included: Thunar's statusbar counts them all (thunar-io-jobs.c passes all
    // of the folder's files to thunar_util_get_statusbar_text), whether or not the view shows them.
    let everything = [];
    let selected = new Set();
    // anchor: where a Shift range starts; cursor: the item the arrow keys move from, which a Shift range extends.
    let anchor = -1;
    let cursor = -1;
    let bookmarks = [];
    let origins = new Map();
    let renderToken = 0;
    const terminalHere = (folder) => openTerminal(asRoot ? { kind: "root", folder } : { folder });
    const current = () => history[index];
    const selection = () => entries.filter((e) => selected.has(e.path)).map((e) => e.path);
    const inTrash = () => current() === trash;
    let win = null;
    const showPrefs = () => {
      menubar.hidden = !thunarPrefs.menubar;
      status.hidden = !thunarPrefs.statusbar;
      places.hidden = !thunarPrefs.sidePane;
      main.classList.toggle("is-without-side", !thunarPrefs.sidePane);
      closeLocation();
    };
    const view = {
      render: () => render(current()),
      applyPrefs: () => { showPrefs(); render(current()); },
    };

    // Thunar's side pane (thunar-shortcuts-model.c): Places (the home folder under its name, Desktop, Trash, then the
    // GTK bookmarks), then Devices.
    function drawPlaces() {
      places.textContent = "";
      const sections = [
        ["Places", [[asRoot ? "root" : "kali", home, "user-home"], ...(exists(`${home}/Desktop`) ? [["Desktop", `${home}/Desktop`, "user-desktop"]] : []), ["Trash", trash, "user-trash"],
          ...bookmarks.map((b) => [b.name, b.path, parentOf(b.path) === home && FOLDER_ICONS[b.path.split("/").pop()] || "folder"])]],
        ["Devices", [["File System", "/", "drive-harddisk"]]],
      ];
      for (const [heading, items] of sections) {
        const h = document.createElement("h3");
        h.textContent = heading;
        places.append(h);
        for (const [label, path, iconName] of items) {
          const button = document.createElement("button");
          button.type = "button";
          button.dataset.path = path;
          button.innerHTML = `<img src="${icon(iconName)}" alt="">`;
          button.append(document.createTextNode(label));
          button.classList.toggle("is-current", path === current());
          button.addEventListener("click", () => go(path));
          button.addEventListener("contextmenu", (event) => {
            event.preventDefault();
            event.stopPropagation();
            const items = [["Open", () => go(path)], ["Open in New Window", () => openFiles(path, { asRoot })]];
            if (path === trash) items.push("-", ["Empty Trash", () => emptyTrash(win)]);
            const mark = bookmarks.find((b) => b.path === path);
            if (mark) items.push("-", ["Remove Shortcut", () => removeBookmark(mark)]);
            openContextMenu(event.clientX, event.clientY, items);
          });
          acceptDrop(button, () => path, () => win);
          places.append(button);
        }
      }
    }

    // The bookmarks are kali's (~/.config/gtk-3.0/bookmarks); root has none of its own here.
    async function loadBookmarks() {
      bookmarks = asRoot ? [] : await readBookmarks();
      drawPlaces();
    }

    async function writeBookmarks(lines) {
      const text = lines.length ? `${lines.join("\n")}\n` : "";
      for (const folder of [`${home}/.config`, `${home}/.config/gtk-3.0`]) {
        if (!exists(folder)) await fileOperation("mkdir", folder, "", "Failed to add the bookmark");
      }
      markChanged();
      const message = await mux.writeFile(BOOKMARKS, encoder.encode(text));
      if (message) askDialog({ owner: win, title: "Error", message: "Failed to add the bookmark.", detail: message, buttons: [["Close", null]] });
      await mux.sync(1500);
      for (const other of fileViews) await other.loadBookmarks();
    }
    // Bookmarks > Add Bookmark (Ctrl+D): the folder in view, or the folder selected, at the end of the list.
    const addBookmark = () => {
      const chosen = selection();
      const target = chosen.length === 1 && lookUp(chosen[0]) && (lookUp(chosen[0]).inode.mode & S_IFMT) === S_IFDIR ? chosen[0] : current();
      if (target === trash || bookmarks.some((b) => b.path === target)) return;
      writeBookmarks([...bookmarks.map((b) => b.line), bookmarkLine(target)]);
    };
    const removeBookmark = (mark) => writeBookmarks(bookmarks.filter((b) => b !== mark).map((b) => b.line));
    view.loadBookmarks = loadBookmarks;

    function drawCrumbs(path) {
      crumbs.textContent = "";
      const parts = path === "/" ? [] : path.slice(1).split("/");
      // The Trash is its own location (trash:///) in Thunar, not the folder that holds it.
      let stops = path === trash ? [["Trash", trash]] : [["File System", "/"], ...parts.map((part, i) => [part, `/${parts.slice(0, i + 1).join("/")}`])];
      const underHome = path === home || path.startsWith(`${home}/`);
      if (underHome && !showAbove) {
        stops = stops.filter(([, target]) => target === home || target.startsWith(`${home}/`));
        const more = document.createElement("button");
        more.type = "button";
        more.className = "files-crumbs-more";
        more.setAttribute("aria-label", "Show the folders above");
        more.innerHTML = svgUse("pan-start");
        more.addEventListener("click", () => { showAbove = true; drawCrumbs(current()); });
        crumbs.append(more);
      }
      for (const [label, target] of stops) {
        const button = document.createElement("button");
        button.type = "button";
        if (target === home) button.innerHTML = svgUse("home");
        button.append(document.createTextNode(label));
        button.classList.toggle("is-current", target === path);
        button.addEventListener("click", () => go(target));
        crumbs.append(button);
      }
    }

    // Thunar's statusbar (thunar-standard-view.c, thunar-util.c), its parts joined by "  |  ". Nothing selected:
    // "3 folders  |  2 files: 1.2 KiB (1,234 bytes)  |  Free space: 255.9 GiB". One item: its name, size and type.
    // Several: "Selection: " and their counts and size.
    function counts(list) {
      const folders = list.filter((e) => e.isDir).length;
      const files = list.filter((e) => !e.isDir);
      const parts = [];
      if (folders) parts.push(plural(folders, "folder", "folders"));
      if (files.length) parts.push(`${plural(files.length, "file", "files")}: ${formatSizeLong(files.reduce((sum, e) => sum + e.size, 0))}`);
      return parts.length ? parts.join("  |  ") : "0 items";
    }
    function showStatus() {
      const chosen = entries.filter((e) => selected.has(e.path));
      if (chosen.length === 1) {
        const e = chosen[0];
        const parts = [`"${e.name}"`];
        if (!e.isDir || e.isLink) parts.push(formatSizeLong(e.size));
        parts.push(e.kind);
        if (inTrash() && e.origin) parts.push(`Original Path: ${e.origin}`);
        status.textContent = parts.join("  |  ");
      } else if (chosen.length > 1) {
        status.textContent = `Selection: ${counts(chosen)}`;
      } else {
        const fs = emulator.fs9p;
        status.textContent = `${counts(everything)}  |  Free space: ${formatSize(Math.max(0, fs.total_size - fs.used_size))}`;
      }
    }

    // Thunar's bar across the top of the Trash (thunar-window.c): Restore Selected Items, which needs a selection,
    // and Empty Trash.
    const trashBar = root.querySelector(".files-trash-bar");
    trashBar.querySelector('[data-trash="restore"]').addEventListener("click", () => restoreItems(selection(), win));
    trashBar.querySelector('[data-trash="empty"]').addEventListener("click", () => emptyTrash(win));

    function drawSelection() {
      for (const item of grid.querySelectorAll("[data-path]")) item.classList.toggle("is-selected", selected.has(item.dataset.path));
      trashBar.hidden = !inTrash();
      trashBar.querySelector('[data-trash="restore"]').disabled = selected.size === 0;
      trashBar.querySelector('[data-trash="empty"]').disabled = everything.length === 0;
      showStatus();
    }

    // What the folder in view holds, as one text: when it differs from what was drawn, the view is drawn again, as
    // Thunar's folder monitor redraws for a file made or removed by another program.
    let shown = "";
    const snapshot = (path) => `${exists(path)}\n${namesIn(path).map((name) => {
      const node = nodeOf(joinPath(path, name));
      return node ? `${name} ${node.mode} ${node.size} ${node.mtime}` : name;
    }).join("\n")}`;
    view.follow = async () => {
      const path = current();
      // Not /proc or /sys: the kernel makes their contents up as they are read and tells nobody of a change, so
      // Thunar's monitor hears nothing there either, and a listing of /proc differs each time by the lister itself.
      if (!path || !win || !windows.has(win.id) || UNWATCHED.some((top) => path === top || path.startsWith(`${top}/`))) return;
      if (inMemory(path)) {
        const reason = await learn(path, asRoot);
        // A request that failed says nothing about the folder: the view stays as it is.
        if (reason && !GONE_REASONS.includes(reason)) return;
      }
      if (current() === path && snapshot(path) !== shown) render(path);
    };
    // A file named when the file manager was started (thunar notes.txt): its folder opens with the file selected.
    let selectAtStart = null;

    function select(i, event = {}) {
      const path = entries[i]?.path;
      if (!path) return;
      if (event.shiftKey && anchor >= 0) {
        const [from, to] = [Math.min(anchor, i), Math.max(anchor, i)];
        if (!event.ctrlKey) selected = new Set();
        for (let n = from; n <= to; n++) selected.add(entries[n].path);
      } else if (event.ctrlKey) {
        if (selected.has(path)) selected.delete(path); else selected.add(path);
        anchor = i;
      } else {
        selected = new Set([path]);
        anchor = i;
      }
      cursor = i;
      drawSelection();
      grid.querySelector(`[data-index="${i}"]`)?.focus();
    }

    // What one entry needs beyond its name: its type for the statusbar and List View, its date, and in the Trash the
    // place it came from (from its .trashinfo).
    function describe(entry) {
      const own = nodeOf(entry.path);
      const target = lookUp(entry.path);
      entry.isLink = (own.mode & S_IFMT) === S_IFLNK;
      entry.kind = entry.isLink ? `link to ${own.symlink}` : fileKind(entry.name, target?.inode, entry.isDir);
      entry.mtime = (target?.inode || own).mtime;
      if (inTrash()) entry.origin = origins.get(entry.name) || "";
      return entry;
    }

    const SORTERS = {
      name: (a, b) => a.name.localeCompare(b.name),
      size: (a, b) => a.size - b.size || a.name.localeCompare(b.name),
      type: (a, b) => a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name),
      date: (a, b) => a.mtime - b.mtime || a.name.localeCompare(b.name),
    };

    // Only the newest render draws: an older one still reading the Trash must not replace the folder chosen since.
    async function render(path) {
      const token = ++renderToken;
      await mux.sync(1500);
      if (!win || !windows.has(win.id) || token !== renderToken) return;
      // A folder the machine keeps in memory is asked for afresh each time it is shown.
      if (inMemory(path)) {
        const reason = await learn(path, asRoot);
        if (!windows.has(win.id) || token !== renderToken) return;
        // No answer from the machine is not an empty or a removed folder: what is on screen stays.
        if (reason && !GONE_REASONS.includes(reason) && shown) return;
      }
      if (!exists(path) && path !== trash) {
        // The folder was removed (from a terminal, say): show its nearest parent that still exists.
        let up = path;
        while (up !== "/" && !exists(up)) up = parentOf(up);
        history[index] = up;
        path = up;
      }
      if (path === trash) origins = await trashOriginsOf(trash);
      if (token !== renderToken) return;
      shown = snapshot(path);
      if (selectAtStart) {
        selected = new Set([selectAtStart]);
        selectAtStart = null;
      }
      win.setTitle(`${folderTitle(path)} - Thunar`);
      if (thunarPrefs.textLocation && document.activeElement !== location) location.value = path;
      drawCrumbs(path);
      for (const button of places.querySelectorAll("button")) button.classList.toggle("is-current", button.dataset.path === path);
      root.querySelector('[data-go="back"]').disabled = index <= 0;
      root.querySelector('[data-go="forward"]').disabled = index >= history.length - 1;
      root.querySelector('[data-go="up"]').disabled = path === "/";
      const hadFocus = grid.contains(document.activeElement);
      // The cursor and the anchor are kept by the items they stand on, so a redraw that adds or removes a file
      // leaves them where they were.
      const [cursorPath, anchorPath] = [entries[cursor]?.path, entries[anchor]?.path];
      // A redraw of the same folder leaves the view where it was scrolled to; another folder starts at its top.
      const scrolledTo = grid.dataset.shows === path ? grid.scrollTop : 0;
      grid.dataset.shows = path;
      grid.textContent = "";
      grid.className = `files-grid is-${thunarPrefs.view}`;
      const size = ZOOM_SIZES[thunarPrefs.zoom[thunarPrefs.view]];
      grid.style.setProperty("--icon", `${size}px`);
      // Folders first (misc-folders-first), each group in the order chosen in View > Arrange Items.
      const order = (a, b) => (thunarPrefs.descending ? -1 : 1) * SORTERS[thunarPrefs.sortBy](a, b);
      // An item that went between the listing and this look (another window asked about the folder since) is left out.
      entries = (searchTerm ? searchUnder(path, searchTerm) : exists(path) ? listDir(path, thunarPrefs.showHidden, asRoot) : [])
        .filter((entry) => nodeOf(entry.path)).map(describe)
        .sort((a, b) => (a.isDir === b.isDir ? order(a, b) : a.isDir ? -1 : 1));
      // While searching, the statusbar counts what was found.
      everything = thunarPrefs.showHidden || searchTerm ? entries : exists(path) ? listDir(path, true, asRoot) : [];
      selected = new Set([...selected].filter((p) => entries.some((e) => e.path === p)));
      cursor = entries.findIndex((e) => e.path === cursorPath);
      anchor = entries.findIndex((e) => e.path === anchorPath);
      if (thunarPrefs.view === "list") {
        const head = document.createElement("div");
        head.className = "files-head";
        for (const [label, key] of [["Name", "name"], ["Size", "size"], ["Type", "type"], ["Date Modified", "date"]]) {
          const button = document.createElement("button");
          button.type = "button";
          button.textContent = label;
          if (thunarPrefs.sortBy === key) button.dataset.sort = thunarPrefs.descending ? "down" : "up";
          // A click on a column heading sorts by it, a second click turns the order round, as GTK's tree view does.
          button.addEventListener("click", () => {
            if (thunarPrefs.sortBy === key) setThunarPref("descending", !thunarPrefs.descending);
            else { thunarPrefs.descending = false; setThunarPref("sortBy", key); }
          });
          head.append(button);
        }
        grid.append(head);
      }
      entries.forEach((entry, i) => {
        const item = document.createElement("button");
        item.type = "button";
        item.setAttribute("role", "option");
        item.dataset.path = entry.path;
        item.dataset.index = String(i);
        item.draggable = true;
        item.innerHTML = `<img src="${icon(entry.icon)}" alt="">`;
        const label = document.createElement("span");
        label.className = "files-name";
        label.textContent = entry.name;
        item.append(label);
        if (thunarPrefs.view === "list") {
          const holds = entry.isDir && !entry.isLink ? itemCount(entry.path, asRoot) : null;
          for (const text of [entry.isDir && !entry.isLink ? (holds === null ? "" : plural(holds, "item", "items")) : formatSize(entry.size),
            entry.kind, simpleDate(entry.mtime)]) {
            const cell = document.createElement("span");
            cell.textContent = text;
            item.append(cell);
          }
        }
        item.classList.toggle("is-cut", Boolean(fileClipboard?.cut && fileClipboard.paths.includes(entry.path)));
        item.addEventListener("click", (event) => { event.stopPropagation(); select(i, event); });
        item.addEventListener("dblclick", () => open(entry.path));
        item.addEventListener("contextmenu", (event) => {
          event.preventDefault();
          event.stopPropagation();
          if (!selected.has(entry.path)) select(i);
          openContextMenu(event.clientX, event.clientY, itemMenuItems(selection(), { open, openAll: openSelection, owner: win, inTrash: inTrash() }));
        });
        item.addEventListener("dragstart", (event) => {
          if (!selected.has(entry.path)) select(i);
          event.dataTransfer.setData(DRAG_TYPE, JSON.stringify(selection()));
          event.dataTransfer.effectAllowed = "copyMove";
        });
        if (entry.isDir) acceptDrop(item, () => entry.path, () => win);
        grid.append(item);
      });
      drawSelection();
      grid.scrollTop = scrolledTo;
      if (hadFocus) (grid.querySelector(`[data-index="${cursor}"]`) || grid).focus();
    }

    async function open(path) {
      // A link is followed first, through the machine's memory where it leads there.
      await settle(path, asRoot);
      const found = lookUp(path);
      if (found && (found.inode.mode & S_IFMT) === S_IFDIR) go(found.path);
      else openEditor(path, { asRoot });
    }

    // File > Open and Ctrl+O. One item opens as a double click does. Several: every one of them, each folder in a
    // window of its own and each file in the editor.
    async function openSelection() {
      const chosen = selection();
      if (chosen.length === 1) return open(chosen[0]);
      for (const path of chosen) {
        await settle(path, asRoot);
        const found = lookUp(path);
        if (found && (found.inode.mode & S_IFMT) === S_IFDIR) openFiles(found.path, { asRoot });
        else openEditor(path, { asRoot });
      }
    }

    // Returns false when the folder could not be opened (the reason is on screen by then).
    function go(path, record = true) {
      const wanted = normalise(path);
      // A path in the machine's memory that has not been asked about (typed into the location, or named on a command
      // line): the machine is asked, and this comes back with its answer.
      if (!lookUp(wanted) && (inMemory(wanted) || nodeOf(wanted)) && !asking.has(wanted)) {
        asking.set(wanted, "");
        settle(wanted, asRoot).then((reason) => {
          asking.set(wanted, reason);
          go(path, record);
          asking.delete(wanted);
          if (!history.length) startAbove();
        });
        return true;
      }
      const found = lookUp(path);
      // Started on a file: Thunar opens the folder that holds it and selects the file (thunar-application.c).
      if (found && (found.inode.mode & S_IFMT) !== S_IFDIR && !history.length && wanted !== "/") {
        selectAtStart = wanted;
        return go(parentOf(wanted), record);
      }
      if (!found || (found.inode.mode & S_IFMT) !== S_IFDIR) {
        // The machine's own reason when it gave one (refused, or no answer): only "not there" is a folder that
        // does not exist.
        const reason = asking.get(wanted);
        askDialog({ owner: win, title: "Error", message: `Failed to open "${path}".`,
          detail: reason && !GONE_REASONS.includes(reason) ? reason : "The folder does not exist.", buttons: [["Close", null]] });
        return false;
      }
      // A folder the user may not list, as Thunar reports one (thunar-window.c, with GLib's own words for the reason).
      if (found.path !== trash && !asRoot && !kaliMay(found.path, 5)) {
        askDialog({ owner: win, title: "Error", message: `Failed to open directory "${found.path.split("/").pop() || "/"}".`,
          detail: `Error opening directory “${found.path}”: Permission denied`, buttons: [["Close", null]] });
        return false;
      }
      if (record) {
        history.splice(index + 1);
        history.push(found.path);
        index = history.length - 1;
      }
      selected = new Set();
      anchor = -1;
      cursor = -1;
      showAbove = false;
      if (searchTerm) endSearch(false);
      render(found.path);
      return true;
    }
    // Paths in the machine's memory being asked about for go().
    const asking = new Map();
    // A start folder that could not be opened has its error on screen; the window shows the nearest folder above it
    // that can be, so it is never a file manager with no folder at all.
    function startAbove() {
      let above = parentOf(normalise(startPath));
      while (above !== "/" && !((lookUp(above)?.inode.mode & S_IFMT) === S_IFDIR && (asRoot || kaliMay(above, 5)))) above = parentOf(above);
      go(above);
    }

    function searchUnder(folder, term) {
      const words = term.toLowerCase().split(/\s+/).filter(Boolean);
      const found = [];
      const walk = (dir, depth) => {
        if (found.length >= SEARCH_RESULTS || depth > 24 || ["/proc", "/sys", "/dev", "/run"].includes(dir)) return;
        for (const entry of listDir(dir, thunarPrefs.showHidden, asRoot)) {
          if (words.every((w) => entry.name.toLowerCase().includes(w))) found.push(entry);
          if (found.length >= SEARCH_RESULTS) return;
          const own = lookUp(entry.path);
          if (entry.isDir && own && (nodeOf(entry.path).mode & S_IFMT) === S_IFDIR) walk(entry.path, depth + 1);
        }
      };
      walk(folder, 0);
      return found;
    }
    function startSearch() {
      crumbs.hidden = true;
      location.hidden = true;
      searchBox.hidden = false;
      searchBox.focus();
      searchBox.select();
    }
    function endSearch(redraw = true) {
      searchTerm = "";
      searchBox.value = "";
      searchBox.hidden = true;
      closeLocation();
      if (redraw) render(current());
    }
    searchBox.addEventListener("input", () => { searchTerm = searchBox.value.trim(); render(current()); });
    searchBox.addEventListener("keydown", (event) => {
      if (event.key === "Escape") { event.stopPropagation(); endSearch(); grid.focus(); }
      if (event.key === "Enter") { event.preventDefault(); grid.focus(); }
    });

    const back = () => { if (index > 0) { index -= 1; selected = new Set(); render(history[index]); } };
    const forward = () => { if (index < history.length - 1) { index += 1; selected = new Set(); render(history[index]); } };
    const up = () => { if (current() !== "/") go(parentOf(current())); };
    const selectAll = () => { selected = new Set(entries.map((e) => e.path)); drawSelection(); };
    const unselectAll = () => { selected = new Set(); drawSelection(); };
    const invertSelection = () => { selected = new Set(entries.map((e) => e.path).filter((p) => !selected.has(p))); drawSelection(); };
    const removeSelected = (permanently) => {
      const paths = selection();
      if (!paths.length) return;
      if (permanently || inTrash()) deleteItems(paths, win);
      else trashItems(paths, win);
    };
    const cut = () => { if (selection().length) { fileClipboard = { cut: true, paths: selection() }; render(current()); } };
    const copy = () => { if (selection().length) fileClipboard = { cut: false, paths: selection() }; };
    const selectedFolder = () => {
      const chosen = selection();
      const found = chosen.length === 1 ? lookUp(chosen[0]) : null;
      return found && (found.inode.mode & S_IFMT) === S_IFDIR ? chosen[0] : null;
    };
    // Edit > Duplicate copies into the same folder as "name (copy 1)"; Make Link makes "link to name" beside it.
    const duplicateSelected = () => transfer(selection(), current(), false, win);
    const linkSelected = async () => {
      await mux.sync(1500);
      for (const source of selection()) {
        const name = source.split("/").pop();
        let candidate = `link to ${name}`;
        for (let n = 2; exists(joinPath(current(), candidate)); n++) candidate = `link ${n} to ${name}`;
        await fileOperation("link", source, joinPath(current(), candidate), `Failed to link "${name}"`, "", win);
      }
      refreshFiles();
    };
    // Edit > Select by Pattern (Ctrl+S), as thunar-standard-view.c: a pattern, Case sensitive, and Select.
    const selectByPattern = async () => {
      const box = document.createElement("div");
      box.className = "window-body dialog replace";
      box.innerHTML = `<div class="replace-row"><span>Pattern:</span><input data-field="pattern" spellcheck="false" value="*"></div>
        <label><input type="checkbox" data-option="case">Case sensitive</label>
        <div class="dialog-buttons"><button type="button" class="secondary" data-act="cancel">Cancel</button><button type="button" data-act="select">Select</button></div>`;
      const dialog = createWindow({ title: "Select by Pattern", iconName: "system-file-manager", body: box, width: 290, height: 150, dialog: true, owner: win });
      dialog.el.style.height = "auto";
      dialog.cancel = () => closeWindow(dialog);
      const field = box.querySelector("input[data-field]");
      const choose = () => {
        const test = patternTest(field.value, box.querySelector('[data-option="case"]').checked);
        closeWindow(dialog);
        selected = new Set(entries.filter((e) => test.test(e.name)).map((e) => e.path));
        drawSelection();
      };
      box.querySelector('[data-act="cancel"]').addEventListener("click", () => closeWindow(dialog));
      box.querySelector('[data-act="select"]').addEventListener("click", choose);
      field.addEventListener("keydown", (event) => { if (event.key === "Enter") { event.preventDefault(); choose(); } });
      dialog.onFocus = () => field.focus();
      field.focus();
      field.select();
    };
    const zoom = (step) => {
      const levels = { ...thunarPrefs.zoom };
      levels[thunarPrefs.view] = step === 0 ? { icon: 3, list: 1, compact: 1 }[thunarPrefs.view]
        : Math.min(ZOOM_SIZES.length - 1, Math.max(0, levels[thunarPrefs.view] + step));
      setThunarPref("zoom", levels);
    };
    const closeAllThunar = () => { for (const other of [...fileViews]) closeWindow(other.win); };

    // Ctrl+L, or View > Location Selector > Text Style: the path as text, Enter to go, Esc to put the buttons back.
    function editLocation() {
      crumbs.hidden = true;
      location.hidden = false;
      location.value = current();
      location.focus();
      location.select();
    }
    function closeLocation() {
      if (thunarPrefs.textLocation) {
        location.hidden = false;
        crumbs.hidden = true;
        location.value = current() || "";
        return;
      }
      location.hidden = true;
      crumbs.hidden = false;
    }
    location.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        const target = resolveUserPath(location.value, current());
        closeLocation();
        grid.focus();
        // A file's path opens the file; anything else is a folder to go to, or go()'s error.
        settle(target, asRoot).then(() => {
          const found = lookUp(target);
          if (found && (found.inode.mode & S_IFMT) !== S_IFDIR) openEditor(target, { asRoot });
          else go(target);
        });
      }
      if (event.key === "Escape") { event.stopPropagation(); closeLocation(); grid.focus(); }
    });
    location.addEventListener("blur", closeLocation);

    root.querySelector(".files-toolbar").addEventListener("click", (event) => {
      const button = event.target.closest("button[data-go]");
      if (!button) return;
      if (button.dataset.go === "back") back();
      if (button.dataset.go === "forward") forward();
      if (button.dataset.go === "up") up();
      if (button.dataset.go === "home") go(home);
      if (button.dataset.go === "edit") { if (location.hidden) editLocation(); else { closeLocation(); grid.focus(); } }
      if (button.dataset.go === "search") { if (searchBox.hidden) startSearch(); else { endSearch(); grid.focus(); } }
    });
    grid.addEventListener("click", (event) => {
      if (event.target === grid && !justBanded()) unselectAll();
    });
    // What was selected when a rectangle was begun with Ctrl held: the rectangle toggles against it.
    let bandBase = new Set();
    rubberBand(grid, {
      // Empty space in the view, not its scrollbar.
      starts: (event) => event.target === grid && event.offsetX < grid.clientWidth,
      items: () => [...grid.querySelectorAll("[data-path]")],
      begin: (adding) => { bandBase = adding ? new Set(selected) : new Set(); },
      choose: (touched) => {
        selected = new Set(bandBase);
        for (const item of touched) {
          if (bandBase.has(item.dataset.path)) selected.delete(item.dataset.path);
          else selected.add(item.dataset.path);
        }
        drawSelection();
      },
    });
    grid.addEventListener("contextmenu", (event) => {
      if (event.target.closest("[data-path]")) return;
      event.preventDefault();
      event.stopPropagation();
      unselectAll();
      const folder = current();
      if (inTrash()) {
        openContextMenu(event.clientX, event.clientY, [["Empty Trash", () => emptyTrash(win), null, entries.length > 0]]);
        return;
      }
      openContextMenu(event.clientX, event.clientY, [
        ["Create Folder...", () => createItem(folder, "mkdir", "New Folder", "New Folder", win), "folder"],
        ["Create Document", documentMenu(folder, win), "text-x-generic"],
        "-",
        ["Open Terminal Here", () => terminalHere(folder), "utilities-terminal"],
        "-",
        ["Paste", () => paste(folder, win), null, Boolean(fileClipboard)],
        "-",
        ["Select all Files", selectAll],
        "-",
        ["Arrange Items", [
          ["By Name", () => setThunarPref("sortBy", "name")], ["By Size", () => setThunarPref("sortBy", "size")],
          ["By Type", () => setThunarPref("sortBy", "type")], ["By Modification Date", () => setThunarPref("sortBy", "date")],
          "-", ["Ascending", () => setThunarPref("descending", false)], ["Descending", () => setThunarPref("descending", true)],
        ]],
        "-",
        ["Properties...", () => showProperties(folder, win)],
      ]);
    });
    acceptDrop(grid, () => current(), () => win);

    // Thunar's keys (its accelerator table, Kali's accels.scm for F4) that a browser lets a page have.
    root.addEventListener("keydown", (event) => {
      if (event.target === location) return;
      // Enter and Space on a side pane place, a path button or a column heading press that button.
      if ((event.key === "Enter" || event.key === " ") && event.target.closest(".files-places, .files-toolbar, .files-head")) return;
      const key = event.key;
      const ctrl = event.ctrlKey && !event.altKey;
      const take = (act) => { event.preventDefault(); event.stopPropagation(); act(); };
      const code = event.code;
      if (ctrl && event.shiftKey) {
        if (code === "KeyN") take(() => createItem(current(), "mkdir", "New Folder", "New Folder", win));
        else if (code === "KeyI") take(invertSelection);
        else if (code === "KeyO") take(() => { if (selectedFolder()) openFiles(selectedFolder(), { asRoot }); });
        else if (code === "KeyW") take(closeAllThunar);
        return;
      }
      if (ctrl && code === "KeyH") take(() => setThunarPref("showHidden", !thunarPrefs.showHidden));
      else if (ctrl && code === "KeyA") take(selectAll);
      else if (ctrl && code === "KeyC") take(copy);
      else if (ctrl && code === "KeyX") take(cut);
      else if (ctrl && code === "KeyV") take(() => paste(current(), win));
      else if (ctrl && code === "KeyL") take(editLocation);
      else if (ctrl && code === "KeyR") take(() => render(current()));
      else if (ctrl && code === "KeyS") take(selectByPattern);
      else if (ctrl && code === "KeyD") take(addBookmark);
      else if (ctrl && code === "KeyB") take(() => setThunarPref("sidePane", !thunarPrefs.sidePane));
      else if (ctrl && code === "KeyM") take(() => setThunarPref("menubar", !thunarPrefs.menubar));
      else if (ctrl && code === "KeyO") take(openSelection);
      else if (ctrl && code === "KeyQ") take(() => closeWindow(win));
      else if (ctrl && (key === "+" || key === "=")) take(() => zoom(1));
      else if (ctrl && key === "-") take(() => zoom(-1));
      else if (ctrl && code === "Digit0") take(() => zoom(0));
      else if (ctrl && ["Digit1", "Digit2", "Digit3"].includes(code)) take(() => setThunarPref("view", { Digit1: "icon", Digit2: "list", Digit3: "compact" }[code]));
      else if (key === "Escape" && selected.size) take(unselectAll);
      else if (key === "Delete") take(() => removeSelected(event.shiftKey));
      // Thunar's rename returns at once in the Trash (thunar_action_manager_action_rename, Thunar 4.20).
      else if (key === "F2") take(() => { if (selection().length === 1 && !inTrash()) renameItem(selection()[0], win); });
      else if (key === "F4") take(() => terminalHere(current()));
      else if (key === "F5") take(() => render(current()));
      else if (key === "F9") take(() => setThunarPref("sidePane", !thunarPrefs.sidePane));
      else if (event.altKey && key === "Enter") take(() => showProperties(selection()[0] || current(), win));
      else if (event.altKey && key === "ArrowUp") take(up);
      else if (event.altKey && key === "ArrowLeft") take(back);
      else if (event.altKey && key === "ArrowRight") take(forward);
      else if (event.altKey && key === "Home") take(() => go(home));
      else if (key === "Backspace") take(back);
      else if (key === "Enter" && selection().length === 1) take(() => open(selection()[0]));
      else if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(key) && entries.length) {
        take(() => {
          const first = grid.querySelector("[data-index]");
          const columns = thunarPrefs.view === "list" ? 1 : Math.max(1, Math.floor(grid.clientWidth / (first ? first.offsetWidth + 4 : 100)));
          const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }[key];
          const from = cursor >= 0 ? cursor : -step;
          select(Math.min(entries.length - 1, Math.max(0, from + step)), { shiftKey: event.shiftKey });
        });
      }
    });

    // Thunar 4.20's menus (thunar-window.c and thunar-standard-view.c), with the items this machine can carry out.
    const pref = (name) => thunarPrefs[name];
    const menubar = buildMenubar([
      ["File", () => [
        ["New Window", "Ctrl+N", () => openFiles(current(), { asRoot })],
        "-",
        ["Create Folder...", "Shift+Ctrl+N", () => createItem(current(), "mkdir", "New Folder", "New Folder", win)],
        { label: "Create Document", sub: documentMenu(current(), win).map((item) => (item === "-" ? item
          : { label: item[0], act: item[1], enabled: item[3] !== false })) },
        "-",
        ...(selection().length ? [
          ["Open", "Ctrl+O", openSelection],
          { label: "Open in new Window", shortcut: "Shift+Ctrl+O", act: () => openFiles(selectedFolder(), { asRoot }), enabled: Boolean(selectedFolder()) },
          "-",
        ] : []),
        ...(inTrash() ? [{ label: "Empty Trash", act: () => emptyTrash(win), enabled: entries.length > 0 }, "-"] : []),
        ["Open Terminal Here", "F4", () => terminalHere(current())],
        "-",
        ["Properties...", "Alt+Return", () => showProperties(selection()[0] || current(), win)],
        "-",
        ["Close All Windows", "Shift+Ctrl+W", closeAllThunar],
        ["Close Window", "Ctrl+Q", () => closeWindow(win)],
      ]],
      ["Edit", () => [
        // Cut and Paste stay on in the Trash, where Thunar counts the folder as writable; Duplicate, Make Link and
        // Rename test for the Trash by name and go grey.
        { label: "Cut", shortcut: "Ctrl+X", act: cut, enabled: selection().length > 0 },
        { label: "Copy", shortcut: "Ctrl+C", act: copy, enabled: selection().length > 0 },
        ...(selectedFolder() ? [{ label: "Paste Into Folder", act: () => paste(selectedFolder(), win), enabled: Boolean(fileClipboard) }] : []),
        { label: "Paste", shortcut: "Ctrl+V", act: () => paste(current(), win), enabled: Boolean(fileClipboard) },
        "-",
        { label: "Move to Trash", act: () => removeSelected(false), enabled: selection().length > 0 && !inTrash() },
        "-",
        ["Select all Files", "Ctrl+A", selectAll],
        ["Select by Pattern...", "Ctrl+S", selectByPattern],
        ["Invert Selection", "Shift+Ctrl+I", invertSelection],
        { label: "Unselect all Files", shortcut: "Escape", act: unselectAll, enabled: selection().length > 0 },
        "-",
        { label: "Duplicate", act: duplicateSelected, enabled: selection().length > 0 && !inTrash() },
        { label: selection().length > 1 ? "Make Links" : "Make Link", act: linkSelected, enabled: selection().length > 0 && !inTrash() },
        { label: "Rename...", shortcut: "F2", act: () => renameItem(selection()[0], win), enabled: selection().length === 1 && !inTrash() },
        ...(inTrash() && selection().length ? ["-", ["Restore", "", () => restoreItems(selection(), win)]] : []),
      ]],
      ["View", () => [
        ["Reload", "Ctrl+R", () => render(current())],
        "-",
        { label: "Location Selector", sub: [
          { label: "Buttons Style", checked: !pref("textLocation"), act: () => setThunarPref("textLocation", false) },
          { label: "Text Style", checked: pref("textLocation"), act: () => setThunarPref("textLocation", true) },
        ] },
        { label: "Side Pane", sub: [
          { label: "Shortcuts", shortcut: "Ctrl+B", checked: pref("sidePane"), act: () => setThunarPref("sidePane", !pref("sidePane")) },
        ] },
        { label: "Statusbar", checked: pref("statusbar"), act: () => setThunarPref("statusbar", !pref("statusbar")) },
        { label: "Menubar", shortcut: "Ctrl+M", checked: pref("menubar"), act: () => setThunarPref("menubar", !pref("menubar")) },
        "-",
        { label: "Show Hidden Files", shortcut: "Ctrl+H", checked: pref("showHidden"), act: () => setThunarPref("showHidden", !pref("showHidden")) },
        "-",
        { label: "Arrange Items", sub: [
          ...[["By Name", "name"], ["By Size", "size"], ["By Type", "type"], ["By Modification Date", "date"]]
            .map(([label, key]) => ({ label, radio: true, checked: pref("sortBy") === key, act: () => setThunarPref("sortBy", key) })),
          "-",
          { label: "Ascending", radio: true, checked: !pref("descending"), act: () => setThunarPref("descending", false) },
          { label: "Descending", radio: true, checked: pref("descending"), act: () => setThunarPref("descending", true) },
        ] },
        "-",
        ["Zoom In", "Ctrl++", () => zoom(1)],
        ["Zoom Out", "Ctrl+-", () => zoom(-1)],
        ["Normal Size", "Ctrl+0", () => zoom(0)],
        "-",
        ...[["Icon View", "Ctrl+1", "icon"], ["List View", "Ctrl+2", "list"], ["Compact View", "Ctrl+3", "compact"]]
          .map(([label, shortcut, key]) => ({ label, shortcut, radio: true, checked: pref("view") === key, act: () => setThunarPref("view", key) })),
      ]],
      ["Go", () => [
        { label: "Open Parent", shortcut: "Alt+Up", act: up, enabled: current() !== "/" },
        { label: "Back", shortcut: "Alt+Left", act: back, enabled: index > 0 },
        { label: "Forward", shortcut: "Alt+Right", act: forward, enabled: index < history.length - 1 },
        "-",
        ["Home", "Alt+Home", () => go(home)],
        ["Desktop", "", () => go(`${home}/Desktop`)],
        ["Trash", "", () => go(trash)],
        ["Templates", "", () => go(`${home}/Templates`)],
        "-",
        ["File System", "", () => go("/")],
        "-",
        ["Open Location...", "Ctrl+L", editLocation],
      ]],
      ["Bookmarks", () => [
        { label: "Add Bookmark", shortcut: "Ctrl+D", act: addBookmark, enabled: !inTrash() && !asRoot },
        "-",
        ...bookmarks.map((b) => [b.name, "", () => go(b.path)]),
      ]],
      ["Help", [["About", "", () => showAbout(win, "About Thunar", "Thunar", "Thunar is a fast and easy to use file manager for the Xfce Desktop.",
        "Copyright (C) The Xfce development team")]]],
    ]);
    win = createWindow({ title: "Thunar", iconName: "system-file-manager", body: root, menubar, width: 820, height: 540,
      onFocus: () => { if (!root.contains(document.activeElement)) grid.focus(); },
      onClose: () => { fileViews.delete(view); } });
    view.win = win;
    win.asRoot = asRoot;
    fileViews.add(view);
    showPrefs();
    drawPlaces();
    loadBookmarks();
    if (!go(startPath)) startAbove();
    grid.focus();
  }
  // GLib's g_format_size in IEC units, as Thunar and GTK show sizes: "1 byte", "512 bytes", "3.4 KiB", "20.1 GiB".
  function formatSize(bytes) {
    if (bytes < 1024) return bytes === 1 ? "1 byte" : `${bytes} bytes`;
    const units = ["KiB", "MiB", "GiB", "TiB"];
    let value = bytes / 1024;
    let unit = 0;
    while (value >= 1024 && unit < units.length - 1) {
      value /= 1024;
      unit++;
    }
    return `${value.toFixed(1)} ${units[unit]}`;
  }
  // The long form, with the exact count as well: "3.4 KiB (3,456 bytes)".
  const formatSizeLong = (bytes) => (bytes < 1024 ? formatSize(bytes) : `${formatSize(bytes)} (${bytes.toLocaleString("en-US")} bytes)`);

  // The desktop shows ~/Desktop's contents after the Trash, File System and Home icons, as xfdesktop does.
  let desktopSelection = new Set();
  const clearIconSelection = () => {
    for (const other of document.querySelectorAll(".icon.is-selected")) other.classList.remove("is-selected");
  };
  async function renderDesktopFiles() {
    if (!loaded || !emulator || $("desktop").hidden) return;
    const holder = $("desktop-files");
    const folder = `${HOME}/Desktop`;
    if (!exists(folder)) { holder.textContent = ""; return; }
    const entries = listDir(folder, false);
    const key = JSON.stringify(entries.map((e) => [e.name, e.icon]));
    desktopSelection = new Set([...desktopSelection].filter((p) => entries.some((e) => e.path === p)));
    if (holder.dataset.key !== key) {
      holder.dataset.key = key;
      holder.textContent = "";
      for (const entry of entries) {
        const item = document.createElement("button");
        item.type = "button";
        item.className = "icon";
        item.dataset.path = entry.path;
        item.draggable = true;
        item.innerHTML = `<img src="${icon(entry.icon)}" alt="">`;
        const label = document.createElement("span");
        label.textContent = entry.name;
        item.append(label);
        item.addEventListener("click", (event) => {
          event.stopPropagation();
          if (!event.ctrlKey) {
            clearIconSelection();
            desktopSelection = new Set();
          }
          desktopSelection.add(entry.path);
          item.classList.add("is-selected");
        });
        item.addEventListener("dblclick", () => openPath(entry.path));
        item.addEventListener("keydown", (event) => {
          if (event.key === "Enter") { event.preventDefault(); openPath(entry.path); }
          if (event.key === "Delete") event.shiftKey ? deleteItems([...desktopSelection], null) : trashItems([...desktopSelection]);
          if (event.key === "F2") renameItem(entry.path, null);
        });
        item.addEventListener("contextmenu", (event) => {
          event.preventDefault();
          event.stopPropagation();
          if (!desktopSelection.has(entry.path)) {
            desktopSelection = new Set([entry.path]);
            clearIconSelection();
            item.classList.add("is-selected");
          }
          openContextMenu(event.clientX, event.clientY, itemMenuItems([...desktopSelection], { open: openPath, owner: null, inTrash: false }));
        });
        item.addEventListener("dragstart", (event) => {
          if (!desktopSelection.has(entry.path)) desktopSelection = new Set([entry.path]);
          event.dataTransfer.setData(DRAG_TYPE, JSON.stringify([...desktopSelection]));
          event.dataTransfer.effectAllowed = "copyMove";
        });
        if (entry.isDir) acceptDrop(item, () => entry.path);
        holder.append(item);
      }
    }
    for (const item of holder.querySelectorAll("[data-path]")) item.classList.toggle("is-selected", desktopSelection.has(item.dataset.path));
  }

  // Text editor, after Mousepad 0.7.0: opens and saves the machine's files as the kali user (or root, for "sudo
  // mousepad"). A file is written back in the encoding and byte-order mark it was read with. Line endings follow
  // mousepad-file.c: the first one in the file sets the mode; in Unix (LF) mode the text is kept as it is, stray
  // carriage returns included, and in DOS (CR LF) or Mac (CR) mode every line is written with that ending.
  const LATIN1 = new TextDecoder("iso-8859-1");
  const LATIN1_BYTES = new Map(Array.from({ length: 256 }, (_, b) => [LATIN1.decode(new Uint8Array([b])), b]));
  // A browser text box turns every carriage return into a new line, so a stray one in a Unix-mode file is held as
  // this sign (U+240D, the symbol for CR) while it is open, and written back as the carriage return it was.
  const STRAY_CR = "␍";
  const ENDINGS = { lf: "\n", crlf: "\r\n", cr: "\r" };
  // How a document that was not read from a file is written.
  const plainFormat = () => ({ encoding: "UTF-8", ending: "lf", bom: false, strayCr: false });
  function encodeText(text, { encoding, ending, bom, strayCr }) {
    let withEndings = ending === "lf" ? text : text.replace(/\n/g, ENDINGS[ending]);
    if (strayCr) withEndings = withEndings.replaceAll(STRAY_CR, "\r");
    let bytes;
    if (encoding === "UTF-8") {
      bytes = encoder.encode(withEndings);
    } else {
      bytes = new Uint8Array(withEndings.length);
      for (let i = 0; i < withEndings.length; i++) {
        const b = LATIN1_BYTES.get(withEndings[i]);
        if (b === undefined) return null;
        bytes[i] = b;
      }
    }
    if (!bom) return bytes;
    const out = new Uint8Array(bytes.length + 3);
    out.set([0xef, 0xbb, 0xbf]);
    out.set(bytes, 3);
    return out;
  }

  // GTK's file chooser, as Mousepad opens it for Open and Save As: places on the left, the folder's files with size
  // and date, a path bar, and for saving a Name field. Resolves to the chosen path, or null.
  function chooseFile({ owner, mode, folder = HOME, name = "", asRoot = false }) {
    return new Promise((resolve) => {
      const saving = mode === "save";
      const body = document.createElement("div");
      body.className = "window-body chooser";
      body.innerHTML = `${saving ? `<label class="chooser-name">Name: <input type="text" spellcheck="false"></label>` : ""}
        <div class="chooser-path"></div>
        <div class="chooser-main"><div class="chooser-places"></div>
          <div class="chooser-list"><table class="chooser-files"><thead><tr><th>Name</th><th>Size</th><th>Modified</th></tr></thead><tbody></tbody></table></div></div>
        <div class="dialog-buttons"><button type="button" class="secondary" data-act="cancel">Cancel</button>
          <button type="button" data-act="ok">${saving ? "Save" : "Open"}</button></div>`;
      const nameField = body.querySelector(".chooser-name input");
      const rows = body.querySelector("tbody");
      let here = exists(folder) ? folder : HOME;
      let picked = null;
      let answered = false;
      const win = createWindow({ title: saving ? "Save As" : "Open File", iconName: "system-file-manager", body, width: 760, height: 480,
        dialog: true, owner, onClose: () => { if (!answered) resolve(null); } });
      const finish = (value) => {
        answered = true;
        closeWindow(win);
        resolve(value);
      };
      win.cancel = () => finish(null);
      // The places are those of whoever the editor runs as; root's home has none of the usual folders.
      const home = asRoot ? ROOT_HOME : HOME;
      const places = [["Home", home, "user-home"], ["Desktop", `${home}/Desktop`, "user-desktop"], ["Documents", `${home}/Documents`, "folder-documents"],
        ["Downloads", `${home}/Downloads`, "folder-download"], ["Music", `${home}/Music`, "folder-music"], ["Pictures", `${home}/Pictures`, "folder-pictures"],
        ["Videos", `${home}/Videos`, "folder-videos"], ["Other Locations", "/", "drive-harddisk"]].filter(([, path]) => exists(path));
      for (const [label, path, iconName] of places) {
        const button = document.createElement("button");
        button.type = "button";
        button.innerHTML = `<img src="${icon(iconName)}" alt="">`;
        button.append(document.createTextNode(label));
        button.addEventListener("click", () => show(path));
        body.querySelector(".chooser-places").append(button);
      }
      const choose = () => {
        if (saving) {
          const typed = nameField.value.trim();
          if (typed) finish(resolveUserPath(typed, here));
        } else if (picked) {
          finish(picked);
        }
      };
      async function show(path) {
        // A link is followed to the folder it leads to, and a folder the machine keeps in memory is asked for
        // before it is listed.
        await settle(path, asRoot);
        const led = lookUp(path);
        if (led && (led.inode.mode & S_IFMT) === S_IFDIR) path = led.path;
        if (inMemory(path)) await learn(path, asRoot);
        if (!windows.has(win.id)) return;
        here = path;
        picked = null;
        const bar = body.querySelector(".chooser-path");
        bar.textContent = "";
        const parts = path === "/" ? [] : path.slice(1).split("/");
        [["/", "/"], ...parts.map((p, i) => [p, `/${parts.slice(0, i + 1).join("/")}`])].forEach(([label, target]) => {
          const button = document.createElement("button");
          button.type = "button";
          button.textContent = label;
          button.classList.toggle("is-current", target === path);
          button.addEventListener("click", () => show(target));
          bar.append(button);
        });
        rows.textContent = "";
        // A folder the user may not list: GTK's chooser shows it empty and says why in a dialog of its own
        // (gtkfilechooserwidget.c), where an empty list alone would read as an empty folder.
        if (!asRoot && !kaliMay(path, 5)) {
          askDialog({ owner: win, title: "Error", message: `Could not read the contents of ${path.split("/").pop() || "/"}`,
            detail: `Error opening directory “${path}”: Permission denied`, buttons: [["Close", null]] });
        }
        for (const entry of listDir(path, false, asRoot)) {
          const row = document.createElement("tr");
          const found = lookUp(entry.path);
          const modified = found ? new Date(found.inode.mtime * 1000) : null;
          row.innerHTML = `<td><img src="${icon(entry.icon)}" alt=""><span></span></td><td>${entry.isDir ? "" : formatSize(entry.size)}</td>`
            + `<td>${modified ? timeText(modified) : ""}</td>`;
          row.querySelector("span").textContent = entry.name;
          row.tabIndex = -1;
          row.addEventListener("click", () => {
            for (const other of rows.querySelectorAll(".is-selected")) other.classList.remove("is-selected");
            row.classList.add("is-selected");
            picked = entry.isDir ? null : entry.path;
            if (saving && !entry.isDir) nameField.value = entry.name;
          });
          row.addEventListener("dblclick", () => {
            if (entry.isDir) show(entry.path);
            else if (saving) { nameField.value = entry.name; choose(); }
            else finish(entry.path);
          });
          rows.append(row);
        }
      }
      body.querySelector('[data-act="cancel"]').addEventListener("click", () => finish(null));
      body.querySelector('[data-act="ok"]').addEventListener("click", choose);
      if (nameField) {
        nameField.value = name;
        nameField.addEventListener("keydown", (event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          choose();
        });
        win.onFocus = () => nameField.focus();
        nameField.focus();
        // GTK selects the name without its extension, ready to type over.
        nameField.setSelectionRange(0, name.includes(".") ? name.lastIndexOf(".") : name.length);
      } else {
        win.onFocus = () => rows.querySelector("tr")?.focus();
      }
      body.addEventListener("keydown", (event) => {
        if (event.key === "Enter" && !saving && picked) { event.preventDefault(); choose(); }
      });
      show(here);
    });
  }

  // Mousepad's settings belong to the application, not to a window (gsettings), so every editor window shares these.
  // The defaults are Mousepad's: no word wrap, no auto indent, tabs 8 wide, menubar shown, statusbar hidden.
  const editorPrefs = { wrap: false, autoIndent: false, tabSize: 8, spaces: false, menubar: true, statusbar: false, incremental: false };
  // The search options, shared by the search bars and Find and Replace as Mousepad's search settings are.
  const editorSearch = { matchCase: false, word: false, regex: false, up: false, wrap: true, replaceAll: false, replaceIn: "Document" };
  const editorWindows = new Set();
  let untitled = 0;

  // A path as Mousepad's title and tab tooltip show it: the home folder as "~", except for root, which sees it whole.
  const displayPath = (path, asRoot) => (!asRoot && (path === HOME || path.startsWith(`${HOME}/`)) ? `~${path.slice(HOME.length)}` : path);
  const docName = (doc) => (doc.path ? doc.path.split("/").pop() : `Untitled ${doc.untitledNo}`);
  // lastIndexOf clamps a negative start to 0, which would find a new line at 0 for a cursor at 0.
  const lineStart = (text, at) => (at <= 0 ? 0 : text.lastIndexOf("\n", at - 1) + 1);
  const lineEnd = (text, at) => { const n = text.indexOf("\n", at); return n === -1 ? text.length : n; };
  // A column as Mousepad counts it (mousepad_util_get_real_line_offset): from 0, a tab reaching the next tab stop.
  const nextColumn = (column, ch) => (ch === "\t" ? column + editorPrefs.tabSize - (column % editorPrefs.tabSize) : column + 1);
  const realColumn = (text, at) => {
    let column = 0;
    for (let i = lineStart(text, at); i < at; i++) column = nextColumn(column, text[i]);
    return column;
  };

  function searchPattern(term) {
    if (!term) return null;
    let source = editorSearch.regex ? term : term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (editorSearch.word) source = `\\b${source}\\b`;
    try { return new RegExp(source, editorSearch.matchCase ? "gm" : "gim"); } catch { return null; }
  }
  const findAll = (text, term) => {
    const re = searchPattern(term);
    return re ? [...text.matchAll(re)].filter((m) => m[0].length) : [];
  };
  // Mousepad's hits label: "2 of 5 matches" when the selection is a match, else "5 matches" ("0 matches" for none).
  function hitsText(area, matches) {
    const n = matches.length;
    const word = n === 1 ? "match" : "matches";
    const current = matches.findIndex((m) => m.index === area.selectionStart && m.index + m[0].length === area.selectionEnd);
    return current >= 0 ? `${current + 1} of ${n} ${word}` : `${n} ${word}`;
  }
  function showMatch(area, match) {
    area.setSelectionRange(match.index, match.index + match[0].length);
    // A text box scrolls to its caret only while it has the focus, so the match is brought into view by hand.
    const linesBefore = area.value.slice(0, match.index).split("\n").length - 1;
    area.scrollTop = Math.max(0, linesBefore * parseFloat(getComputedStyle(area).lineHeight) - area.clientHeight / 2);
  }
  // The next match after the selection (or before it, going up), wrapping round to the other end when wrap is on.
  function nextMatch(area, term, up, wrap = true) {
    const matches = findAll(area.value, term);
    if (!matches.length) return null;
    if (up) return [...matches].reverse().find((m) => m.index < area.selectionStart) || (wrap ? matches[matches.length - 1] : null);
    return matches.find((m) => m.index >= area.selectionEnd) || (wrap ? matches[0] : null);
  }

  // Replaces start to end with text as one undoable step, then selects selStart to selEnd.
  function replaceText(area, start, end, text, selStart = start + text.length, selEnd = selStart) {
    area.focus();
    area.setSelectionRange(start, end);
    if (text) document.execCommand("insertText", false, text);
    else if (start !== end) document.execCommand("delete");
    area.setSelectionRange(selStart, selEnd);
    area.dispatchEvent(new Event("select"));
  }

  // Whether a file changed since the editor last read or wrote it. v86's filesystem changes a file's modified time only
  // when the machine sets it (setattr), not when a program writes to it, so the time alone never shows an edit made in a
  // terminal. Every write and size change is counted per file instead, and a file's stamp is which file it is (a
  // replaced file is a new one), its count, its size and its time.
  const fileWrites = new WeakMap();
  const fileSerials = new WeakMap();
  let nextFileSerial = 0;
  // v86 makes its filesystem once the machine's files are loaded, so this runs from machineLoaded, once per filesystem.
  function watchFileWrites(fs) {
    if (!fs || fs.kaliWatched) return;
    fs.kaliWatched = true;
    for (const name of ["Write", "ChangeSize"]) {
      const original = fs[name];
      fs[name] = function (id, ...rest) {
        const inode = this.inodes[id];
        if (inode) fileWrites.set(inode, (fileWrites.get(inode) || 0) + 1);
        return original.call(this, id, ...rest);
      };
    }
  }
  function fileStamp(path) {
    const found = lookUp(path);
    // A file in the machine's memory has no stamp: the page hears of it only when it asks, so it cannot tell a
    // change made elsewhere, and the editor does not watch it.
    if (!found || inMemory(found.path)) return null;
    const inode = found.inode;
    if (!fileSerials.has(inode)) fileSerials.set(inode, ++nextFileSerial);
    return `${fileSerials.get(inode)}:${fileWrites.get(inode) || 0}:${inode.size}:${inode.mtime}`;
  }

  // Reads a file for the editor: { path, text, format, stamp }, or null once the visitor has been told why not.
  // asRoot: read for root's Mousepad, which may read anything; kali's reads only what kali may.
  async function readTextFile(path, create, asRoot = false) {
    await mux.sync(1500);
    await settle(path, asRoot);
    const found = lookUp(path);
    const name = path.split("/").pop();
    const fail = (detail) => {
      askDialog({ title: "Error", message: `Failed to open "${name}".`, detail, buttons: [["Close", null]] });
      return null;
    };
    const format = plainFormat();
    // In the machine's memory itself, or a link that leads there (/etc/mtab to /proc/mounts): the machine opens the
    // path as given and follows the link itself.
    const inMachine = inMemory(normalise(path)) || Boolean(found && inMemory(found.path));
    let bytes;
    if (inMachine) {
      // The machine reads it, as the user the editor runs as, and its own word decides what the file is.
      const answer = await mux.readFile(normalise(path), asRoot);
      if (answer.error === "No such file or directory" && create) return { path: normalise(path), text: "", format, stamp: null };
      if (answer.error) return fail(answer.error);
      bytes = answer.bytes;
    } else {
      if (!found) return create ? { path, text: "", format, stamp: null } : fail("No such file or directory");
      if ((found.inode.mode & S_IFMT) === S_IFDIR) return fail("Is a directory");
      if (!asRoot && !kaliMay(found.path, 4)) return fail("Permission denied");
      // v86 hands back nothing for a file with nothing in it, the same as for a file it cannot find, so an empty
      // file is not read at all: it opens as an empty document.
      bytes = found.inode.size === 0 ? new Uint8Array(0) : await emulator.read_file(found.path).catch(() => null);
      if (!bytes) return fail("The file could not be read.");
    }
    if (bytes.includes(0)) return fail("The file is not a text file.");
    let content = bytes;
    if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
      format.bom = true;
      content = bytes.subarray(3);
    }
    let text;
    try {
      text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(content);
    } catch {
      // Not valid UTF-8: read as ISO-8859-1, where every byte is one character, so a save writes the same bytes back.
      format.encoding = "ISO-8859-1";
      text = LATIN1.decode(content);
      notify(`"${name}" is not valid UTF-8, so it was opened as ISO-8859-1.`);
    }
    const first = text.search(/[\r\n]/);
    if (first >= 0 && text[first] === "\r") format.ending = text[first + 1] === "\n" ? "crlf" : "cr";
    if (format.ending !== "lf") {
      text = text.replace(/\r\n?/g, "\n");
    } else if (text.includes("\r")) {
      format.strayCr = true;
      text = text.replaceAll("\r", STRAY_CR);
    }
    return inMachine ? { path: normalise(path), text, format, stamp: null } : { path: found.path, text, format, stamp: fileStamp(found.path) };
  }

  // kali's Mousepad and root's are separate programs, so each finds only its own open files.
  function findOpenDocument(path, asRoot) {
    const target = lookUp(path)?.path || path;
    for (const ed of [...editorWindows].filter((e) => e.asRoot === asRoot)) {
      const doc = ed.docs.find((d) => d.path === target);
      if (doc) return doc;
    }
    return null;
  }

  // The editor window used last, for files opened from outside (Mousepad's "open in tab" default). Root's Mousepad
  // is a separate program, so its windows never take kali's files and the other way round.
  function lastEditorWindow(asRoot) {
    const mine = [...editorWindows].filter((ed) => ed.asRoot === asRoot && windows.has(ed.win.id));
    mine.sort((a, b) => Number(b.win.el.style.zIndex) - Number(a.win.el.style.zIndex));
    return mine[0] || null;
  }

  // Opens a file in Mousepad, as "mousepad FILE" does: a file already open anywhere comes to the front; otherwise it
  // opens as a tab in the last editor window, or in a new window when there is none. With no file, a new window
  // opens with an empty document. create: a path that does not exist yet opens as a new document that will be saved
  // there, as "mousepad new.txt" does. asRoot: opened by root ("sudo mousepad"), so saves go through as root.
  async function openEditor(path = null, { create = false, asRoot = false, into = null, newWindow = !path } = {}) {
    if (path) {
      const open = findOpenDocument(path, asRoot);
      if (open) {
        selectDocument(open);
        focusWindow(open.ed.win);
        return;
      }
    }
    const loaded = path ? await readTextFile(path, create, asRoot) : { path: null, text: "", format: plainFormat(), stamp: null };
    if (!loaded) return;
    const ed = (into && windows.has(into.win.id) ? into : null) || (newWindow ? null : lastEditorWindow(asRoot)) || createEditorWindow(asRoot);
    addDocument(ed, loaded);
    focusWindow(ed.win);
  }

  function createEditorWindow(asRoot) {
    const ed = { docs: [], active: null, asRoot, win: null, replace: null };
    const body = document.createElement("div");
    body.className = "window-body editor-body";
    if (asRoot) {
      // Mousepad's warning when it runs as root (mousepad-window.c), white on red across the top of the window.
      const banner = document.createElement("div");
      banner.className = "editor-root";
      banner.textContent = "Warning: you are using the root account. You may harm your system.";
      body.append(banner);
    }
    ed.tabBar = document.createElement("div");
    ed.tabBar.className = "editor-tabs";
    ed.tabBar.hidden = true;
    ed.docsBox = document.createElement("div");
    ed.docsBox.className = "editor-docs";
    ed.searchbar = createEditorSearchbar(ed);
    ed.statusbar = document.createElement("div");
    ed.statusbar.className = "editor-status";
    ed.statusbar.hidden = !editorPrefs.statusbar;
    body.append(ed.tabBar, ed.docsBox, ed.searchbar, ed.statusbar);
    const menubar = buildEditorMenubar(ed);
    menubar.hidden = !editorPrefs.menubar;
    ed.menubar = menubar;
    ed.win = createWindow({ title: "Mousepad", iconName: "text-x-generic", body, menubar, width: 720, height: 480,
      onFocus: () => {
        if (ed.searchbar.hidden || !body.contains(document.activeElement)) ed.active?.area.focus();
        checkOnDisk(ed);
      },
      beforeClose: () => askToCloseDocuments(ed.docs),
      onClose: () => {
        editorWindows.delete(ed);
        if (ed.replace) closeWindow(ed.replace.win);
      } });
    editorWindows.add(ed);
    body.addEventListener("keydown", (event) => editorKeys(ed, event));
    return ed;
  }

  function addDocument(ed, loaded) {
    // An untouched empty Untitled tab gives its place to a file opened, as Mousepad does.
    const blank = loaded.path && ed.active && !ed.active.path && !ed.active.dirty && !ed.active.area.value ? ed.active : null;
    const area = document.createElement("textarea");
    area.className = "editor";
    area.spellcheck = false;
    area.value = loaded.text;
    area.classList.toggle("is-wrapped", editorPrefs.wrap);
    area.style.tabSize = String(editorPrefs.tabSize);
    const tab = document.createElement("div");
    tab.className = "editor-tab";
    tab.innerHTML = `<button type="button" class="editor-tab-label"></button><button type="button" class="editor-tab-close" title="Close this tab">${svgUse("close")}</button>`;
    const doc = { ed, path: loaded.path, untitledNo: loaded.path ? 0 : ++untitled, format: loaded.format, stamp: loaded.stamp,
      seenStamp: loaded.stamp, dirty: false, area, tab };
    tab.querySelector(".editor-tab-label").addEventListener("click", () => selectDocument(doc));
    tab.querySelector(".editor-tab-close").addEventListener("click", (event) => { event.stopPropagation(); closeDocument(doc); });
    doc.history = freshHistory(area);
    area.addEventListener("input", (event) => { noteChange(doc, event.inputType); markDirty(doc); });
    // The browser's own undo is never used: it cannot be asked what it holds, and it is lost whenever the page sets
    // the text. Its requests are answered from the editor's history.
    area.addEventListener("beforeinput", (event) => {
      if (event.inputType !== "historyUndo" && event.inputType !== "historyRedo") return;
      event.preventDefault();
      stepHistory(doc, event.inputType === "historyUndo" ? "undo" : "redo");
    });
    for (const type of ["keyup", "click", "select"]) {
      area.addEventListener(type, () => {
        // Where the cursor stood before the next change, for Undo to put it back there.
        if (area.value === doc.history.last.value) Object.assign(doc.history.last, { start: area.selectionStart, end: area.selectionEnd });
        if (doc.ed.active === doc) showPosition(doc.ed);
      });
    }
    area.addEventListener("keydown", (event) => areaKeys(doc, event));
    ed.docs.push(doc);
    ed.docsBox.append(area);
    ed.tabBar.append(tab);
    if (blank) removeDocument(blank);
    showDocumentName(doc);
    selectDocument(doc);
    return doc;
  }

  function showDocumentName(doc) {
    const label = doc.tab.querySelector(".editor-tab-label");
    label.textContent = docName(doc);
    const fullName = doc.path ? displayPath(doc.path, doc.ed.asRoot) : docName(doc);
    label.title = fullName;
    doc.tab.classList.toggle("is-modified", doc.dirty);
    if (doc.ed.active === doc) doc.ed.win.setTitle(`${doc.dirty ? "*" : ""}${fullName} - Mousepad`);
  }

  // The editor's history of a document's text, for Undo and Redo: the states to go back to, the states undone, and
  // the text as it stands. A textarea's own history cannot be asked what it holds, so Edit > Undo could not be greyed
  // when it had nothing to do, and the browser joins keystrokes into steps of its own choosing.
  const HISTORY_CHARS = 20 * 1024 * 1024;
  const freshHistory = (area) => ({ undo: [], redo: [], last: { value: area.value, start: 0, end: 0 }, kind: "", at: 0 });
  // Called after every change to the text, the page's own included. Characters typed one after another are one step,
  // and so are characters deleted one after another, as GtkSourceView joins them; a pause or any other change
  // starts the next.
  function noteChange(doc, kind = "") {
    const h = doc.history;
    const area = doc.area;
    if (area.value === h.last.value) return;
    // A run is single characters only: the page's own changes arrive as "insertText" too (a conversion of the
    // selection, a paste from the menu), and each of those is a step of its own, never part of the typing before it.
    const single = Math.abs(area.value.length - h.last.value.length) === 1;
    const run = single && (kind === "insertText" || kind === "deleteContentBackward") ? kind : "";
    if (!(run && run === h.kind && Date.now() - h.at < 1000 && h.undo.length)) {
      h.undo.push(h.last);
      // Whole texts are kept, so the oldest go once they add up to more than a browser tab should hold for this.
      let held = h.undo.reduce((sum, state) => sum + state.value.length, 0);
      while (held > HISTORY_CHARS && h.undo.length > 1) held -= h.undo.shift().value.length;
    }
    h.redo = [];
    h.kind = run;
    h.at = Date.now();
    h.last = { value: area.value, start: area.selectionStart, end: area.selectionEnd };
  }
  function stepHistory(doc, which) {
    const h = doc.history;
    const [from, to] = which === "undo" ? [h.undo, h.redo] : [h.redo, h.undo];
    if (!from.length) return;
    to.push(h.last);
    h.last = from.pop();
    h.kind = "";
    doc.area.value = h.last.value;
    doc.area.setSelectionRange(h.last.start, h.last.end);
    markDirty(doc);
    if (doc.ed.active === doc) showPosition(doc.ed);
  }

  function markDirty(doc) {
    if (doc.dirty) return;
    doc.dirty = true;
    showDocumentName(doc);
  }

  function selectDocument(doc) {
    const ed = doc.ed;
    ed.active = doc;
    for (const other of ed.docs) {
      other.area.hidden = other !== doc;
      other.tab.classList.toggle("is-active", other === doc);
    }
    ed.tabBar.hidden = ed.docs.length < 2;
    showDocumentName(doc);
    showPosition(ed);
    ed.updateHits();
    if (ed.win && ed.win.el.classList.contains("is-active")) {
      doc.area.focus();
      checkOnDisk(ed);
    }
  }

  function removeDocument(doc) {
    const ed = doc.ed;
    const at = ed.docs.indexOf(doc);
    ed.docs.splice(at, 1);
    doc.area.remove();
    doc.tab.remove();
    if (!ed.docs.length) {
      closeWindow(ed.win);
      return;
    }
    if (ed.active === doc) selectDocument(ed.docs[Math.min(at, ed.docs.length - 1)]);
    else ed.tabBar.hidden = ed.docs.length < 2;
  }

  // Closing a document with unsaved text asks first, in Mousepad's words (mousepad_dialogs_save_changes).
  async function askToClose(doc) {
    if (!doc.dirty) return true;
    selectDocument(doc);
    focusWindow(doc.ed.win);
    const choice = await askDialog({ owner: doc.ed.win, title: "Save Changes", message: "Do you want to save the changes before closing?",
      detail: "If you don't save the document, all the changes will be lost.",
      buttons: [["Cancel", null], ["Don't Save", "discard"], ["Save", "save"]] });
    if (choice === "discard") return true;
    if (choice === "save") return saveDocument(doc);
    return false;
  }

  async function askToCloseDocuments(docs) {
    for (const doc of [...docs]) if (!(await askToClose(doc))) return false;
    return true;
  }

  async function closeDocument(doc) {
    if (doc && (await askToClose(doc))) removeDocument(doc);
  }

  // Quit ends this Mousepad, every window of it, asking about unsaved documents first.
  async function quitEditors(asRoot) {
    for (const ed of [...editorWindows].filter((e) => e.asRoot === asRoot)) {
      if (!(await askToCloseDocuments(ed.docs))) return;
      closeWindow(ed.win);
    }
  }

  // Detach Tab: the document moves to a window of its own.
  function detachDocument(doc) {
    const from = doc.ed;
    if (from.docs.length < 2) return;
    const to = createEditorWindow(from.asRoot);
    from.docs.splice(from.docs.indexOf(doc), 1);
    doc.ed = to;
    to.docs.push(doc);
    to.docsBox.append(doc.area);
    to.tabBar.append(doc.tab);
    selectDocument(from.docs[0]);
    selectDocument(doc);
    focusWindow(to.win);
  }

  async function saveTo(doc, target) {
    const win = doc.ed.win;
    markChanged();
    const bytes = encodeText(doc.area.value, doc.format);
    if (!bytes) {
      askDialog({ owner: win, title: "Error", message: `Failed to save "${target.split("/").pop()}".`,
        detail: `The text has characters ${doc.format.encoding} cannot hold.`, buttons: [["Close", null]] });
      return false;
    }
    // Saving over the same file asks first if something else changed it since it was opened or saved
    // (mousepad_dialogs_externally_modified, for a save).
    if (target === doc.path && doc.stamp !== null) {
      await mux.sync(1500);
      const now = lookUp(target);
      if (now && fileStamp(target) !== doc.stamp) {
        const choice = await askDialog({ owner: win, title: "Externally Modified",
          message: "The document has been externally modified. Do you want to continue saving?",
          detail: "If you save the document, all of the external changes will be lost.",
          buttons: [["Cancel", null], ["Save As", "saveas"], ["Save", "save"]], defaultButton: 0 });
        if (choice === "saveas") return saveDocumentAs(doc);
        if (choice !== "save") return false;
      }
    }
    // While the save is on its way the file changes on disk because of it: checkOnDisk leaves the document alone, and
    // text typed meanwhile keeps the document marked unsaved.
    const sent = doc.area.value;
    doc.saving = true;
    let message;
    try {
      message = await mux.writeFile(target, bytes, { asRoot: doc.ed.asRoot });
      if (!message) {
        await mux.sync(1500);
        doc.stamp = fileStamp(target);
        doc.seenStamp = doc.stamp;
      }
    } finally {
      doc.saving = false;
    }
    if (message) {
      askDialog({ owner: win, title: "Error", message: `Failed to save "${target.split("/").pop()}".`, detail: message, buttons: [["Close", null]] });
      return false;
    }
    doc.path = target;
    doc.dirty = doc.area.value !== sent;
    showDocumentName(doc);
    refreshFiles();
    return true;
  }

  async function saveDocumentAs(doc) {
    await mux.sync(1500);
    const folder = doc.path ? parentOf(doc.path) : HOME;
    const target = await chooseFile({ owner: doc.ed.win, mode: "save", folder, name: doc.path ? docName(doc) : `${docName(doc)}.txt`, asRoot: doc.ed.asRoot });
    if (!target) return false;
    // As GTK's file chooser: an existing file other than this one is replaced only when the visitor says so.
    if (target !== doc.path && await existsNow(target, doc.ed.asRoot)) {
      const replace = await askDialog({ owner: doc.ed.win, title: "Save As", message: `A file named "${target.split("/").pop()}" already exists. Do you want to replace it?`,
        detail: `The file already exists in "${parentOf(target)}". Replacing it will overwrite its contents.`,
        buttons: [["Cancel", null], ["Replace", true]] });
      if (!replace) return false;
    }
    return saveTo(doc, target);
  }

  const saveDocument = (doc) => (doc.path ? saveTo(doc, doc.path) : saveDocumentAs(doc));

  async function saveAllDocuments(ed) {
    for (const doc of [...ed.docs]) {
      if (!doc.dirty) continue;
      selectDocument(doc);
      if (!(await saveDocument(doc))) return;
    }
  }

  // Reads the file again, keeping the cursor on the same line.
  async function reloadDocument(doc) {
    const loaded = await readTextFile(doc.path, false, doc.ed.asRoot);
    if (!loaded) return;
    const line = doc.area.value.slice(0, doc.area.selectionStart).split("\n").length - 1;
    doc.area.value = loaded.text;
    // The file as it is on the disk now: there is nothing before it to go back to.
    doc.history = freshHistory(doc.area);
    const at = loaded.text.split("\n").slice(0, line).reduce((sum, l) => sum + l.length + 1, 0);
    doc.area.setSelectionRange(Math.min(at, loaded.text.length), Math.min(at, loaded.text.length));
    Object.assign(doc, { format: loaded.format, stamp: loaded.stamp, seenStamp: loaded.stamp, dirty: false });
    showDocumentName(doc);
    showPosition(doc.ed);
  }

  // File > Reload (F5): unsaved text is only thrown away when the visitor says so (mousepad_dialogs_revert).
  async function reloadAsking(doc) {
    if (!doc.path) return;
    if (doc.dirty) {
      const choice = await askDialog({ owner: doc.ed.win, title: "Save Changes", message: "Do you want to save your changes before reloading?",
        detail: "If you revert the file, all unsaved changes will be lost.",
        buttons: [["Cancel", null], ["Save As", "saveas"], ["Revert", "revert"]], defaultButton: 0 });
      if (choice === "saveas") { saveDocumentAs(doc); return; }
      if (choice !== "revert") return;
    }
    reloadDocument(doc);
  }

  // Mousepad watches each open file: when the file changes on disk, the shown document asks whether to load it again
  // (an unchanged document offers Reload, one with unsaved text offers Revert). A document in the background asks
  // when it is next shown. Each change on disk is asked about once.
  async function checkOnDisk(ed) {
    const doc = ed.active;
    if (!doc?.path || doc.stamp === null || doc.saving || ed.checking || ed.win.dialog) return;
    ed.checking = true;
    try {
      await mux.sync(1500);
      const found = lookUp(doc.path);
      const stamp = fileStamp(doc.path);
      if (!found || stamp === doc.seenStamp || ed.active !== doc) return;
      // A save that started, or a dialog that opened, during the wait: the change is asked about on a later look.
      if (doc.saving || ed.win.dialog) return;
      doc.seenStamp = stamp;
      const choice = await askDialog({ owner: ed.win, title: "Externally Modified",
        message: "The document has been externally modified. Do you want to reload it from disk?",
        detail: doc.dirty ? "You have unsaved changes. If you revert the file, they will be lost." : undefined,
        buttons: [["Cancel", null], doc.dirty ? ["Revert", true] : ["Reload", true]], defaultButton: 0 });
      if (choice) await reloadDocument(doc);
    } finally {
      ed.checking = false;
    }
  }

  // Mousepad's statusbar, when shown (View > Statusbar): "Line: 3 Column: 12", and " Selection: 5" while text is
  // selected. Lines count from 1 and columns from 0, a tab reaching the next tab stop.
  function showPosition(ed) {
    const area = ed.active?.area;
    if (!area || ed.statusbar.hidden) return;
    const text = area.value;
    const line = text.slice(0, area.selectionStart).split("\n").length;
    const selected = area.selectionEnd - area.selectionStart;
    ed.statusbar.textContent = `Line: ${line} Column: ${realColumn(text, area.selectionStart)}${selected > 0 ? ` Selection: ${selected}` : ""}`;
  }

  // Mousepad's search bar (mousepad-search-bar.c), at the foot of the window: close, the search text with its up
  // and down buttons, Match case, Match whole word, Regular expression, and the hits label. Typing counts the
  // matches; with Search > Incremental Search on, it also selects the first one from the cursor.
  function createEditorSearchbar(ed) {
    const bar = document.createElement("div");
    bar.className = "findbar editor-search";
    bar.hidden = true;
    bar.innerHTML = `<button type="button" class="find-icon" data-find="close" aria-label="Close">${svgUse("close")}</button>`
      + `<span class="search-linked"><input type="text" spellcheck="false" aria-label="Search">`
      + `<button type="button" class="find-icon" data-find="prev" aria-label="Find previous">${svgUse("up")}</button>`
      + `<button type="button" class="find-icon" data-find="next" aria-label="Find next">${svgUse("down")}</button></span>`
      + `<label><input type="checkbox" data-option="matchCase">Match case</label>`
      + `<label><input type="checkbox" data-option="word">Match whole word</label>`
      + `<label><input type="checkbox" data-option="regex">Regular expression</label>`
      + `<span class="search-hits"></span>`;
    const input = bar.querySelector('input[type="text"]');
    const hits = bar.querySelector(".search-hits");
    ed.updateHits = () => {
      const area = ed.active?.area;
      if (bar.hidden || !area || !input.value) { hits.textContent = ""; input.classList.remove("is-missing"); return; }
      const matches = findAll(area.value, input.value);
      hits.textContent = hitsText(area, matches);
      input.classList.toggle("is-missing", !matches.length);
    };
    ed.search = (up) => {
      const area = ed.active?.area;
      if (!area || !input.value) return;
      const match = nextMatch(area, input.value, up);
      if (match) showMatch(area, match);
      else area.setSelectionRange(area.selectionStart, area.selectionStart);
      ed.updateHits();
      showPosition(ed);
    };
    ed.openSearch = () => {
      for (const box of bar.querySelectorAll("[data-option]")) box.checked = editorSearch[box.dataset.option];
      bar.hidden = false;
      const area = ed.active.area;
      const selected = area.value.slice(area.selectionStart, area.selectionEnd);
      if (selected && !selected.includes("\n")) input.value = selected;
      input.focus();
      input.select();
      ed.updateHits();
    };
    ed.closeSearch = () => {
      bar.hidden = true;
      ed.active?.area.focus();
    };
    bar.addEventListener("click", (event) => {
      const which = event.target.closest("button")?.dataset.find;
      if (which === "close") ed.closeSearch();
      else if (which === "next") ed.search(false);
      else if (which === "prev") ed.search(true);
    });
    bar.addEventListener("change", (event) => {
      const option = event.target.dataset.option;
      if (!option) return;
      editorSearch[option] = event.target.checked;
      ed.updateHits();
    });
    input.addEventListener("input", () => {
      const area = ed.active?.area;
      if (area && editorPrefs.incremental && input.value) {
        // From the start of the selection, so the text typed so far stays selected as it grows.
        area.setSelectionRange(area.selectionStart, area.selectionStart);
        const match = nextMatch(area, input.value, false);
        if (match) showMatch(area, match);
      }
      ed.updateHits();
    });
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") { event.preventDefault(); ed.search(event.shiftKey); }
      if (event.key === "Escape") { event.stopPropagation(); ed.closeSearch(); }
    });
    return bar;
  }

  // Find and Replace (mousepad-replace-dialog.c): a window of its own that leaves the editor usable.
  function openReplaceDialog(ed) {
    if (ed.replace && windows.has(ed.replace.win.id)) { focusWindow(ed.replace.win); return; }
    const box = document.createElement("div");
    box.className = "window-body dialog replace";
    box.innerHTML = `<div class="replace-row"><span>Search for:</span><input data-field="find" spellcheck="false"></div>
      <div class="replace-row"><span>Replace with:</span><input data-field="with" spellcheck="false"></div>
      <div class="replace-row"><span>Search direction:</span><select data-option="direction"><option value="up">Up</option><option value="down">Down</option></select>
        <label><input type="checkbox" data-option="wrap">Wrap around</label></div>
      <label><input type="checkbox" data-option="matchCase">Match case</label>
      <label><input type="checkbox" data-option="word">Match whole word</label>
      <label><input type="checkbox" data-option="regex">Regular expression</label>
      <div class="replace-row"><label><input type="checkbox" data-option="replaceAll">Replace all in:</label>
        <select data-option="replaceIn"><option>Selection</option><option>Document</option><option>All Documents</option></select>
        <span class="replace-hits"></span></div>
      <div class="dialog-buttons"><button type="button" data-act="find">Find</button>
        <button type="button" class="secondary" data-act="replace">Replace</button><button type="button" class="secondary" data-act="close">Close</button></div>`;
    const win = createWindow({ title: "Find and Replace", iconName: "text-x-generic", body: box, width: 430, height: 300, dialog: true, owner: ed.win, modal: false,
      onClose: () => { ed.replace = null; } });
    win.el.style.height = "auto";
    win.cancel = () => closeWindow(win);
    ed.replace = { win };
    const field = (name) => box.querySelector(`[data-field="${name}"]`);
    const control = (name) => box.querySelector(`[data-option="${name}"]`);
    const hits = box.querySelector(".replace-hits");
    const findButton = box.querySelector('[data-act="find"]');
    const replaceButton = box.querySelector('[data-act="replace"]');
    control("direction").value = editorSearch.up ? "up" : "down";
    control("wrap").checked = editorSearch.wrap;
    for (const name of ["matchCase", "word", "regex", "replaceAll"]) control(name).checked = editorSearch[name];
    control("replaceIn").value = editorSearch.replaceIn;
    const area = () => ed.active?.area;
    const refresh = () => {
      const empty = !field("find").value;
      findButton.disabled = empty;
      replaceButton.disabled = empty;
      replaceButton.textContent = editorSearch.replaceAll ? "Replace All" : "Replace";
      control("replaceIn").disabled = !editorSearch.replaceAll;
      const text = area();
      if (empty || !text) { hits.textContent = ""; field("find").classList.remove("is-missing"); return; }
      const matches = findAll(text.value, field("find").value);
      hits.textContent = hitsText(text, matches);
      field("find").classList.toggle("is-missing", !matches.length);
    };
    const find = () => {
      const text = area();
      if (!text || !field("find").value) return;
      const match = nextMatch(text, field("find").value, editorSearch.up, editorSearch.wrap);
      if (match) showMatch(text, match);
      showPosition(ed);
      refresh();
    };
    // A plain text search puts "Replace with" in as typed. Handed over as a string, String.replace would read $$, $& and
    // $1 in it as patterns of its own, so it is handed over as a function, whose result is taken as it is.
    const replacement = () => {
      const typed = field("with").value;
      return editorSearch.regex ? typed : () => typed;
    };
    // The shown document changes through the text box's own editing, so Undo takes it back; a document in a background
    // tab is hidden, cannot take the focus that editing needs, and has its text set directly.
    const replaceIn = (doc, from, to) => {
      const re = searchPattern(field("find").value);
      if (!re) return;
      const target = doc.area;
      const part = target.value.slice(from, to);
      const replaced = part.replace(re, replacement());
      if (replaced === part) return;
      if (doc === ed.active) {
        replaceText(target, from, to, replaced, from, from + replaced.length);
      } else {
        target.value = target.value.slice(0, from) + replaced + target.value.slice(to);
        noteChange(doc);
        markDirty(doc);
      }
    };
    const replace = () => {
      const text = area();
      if (!text || !field("find").value) return;
      if (editorSearch.replaceAll) {
        if (editorSearch.replaceIn === "All Documents") {
          for (const doc of ed.docs) replaceIn(doc, 0, doc.area.value.length);
        } else if (editorSearch.replaceIn === "Selection") {
          replaceIn(ed.active, text.selectionStart, text.selectionEnd);
        } else {
          replaceIn(ed.active, 0, text.value.length);
        }
        refresh();
        // Editing moved the keyboard into the document; it goes back to the dialog, whose window is still in front.
        field("find").focus();
        return;
      }
      // Replace: the selection is replaced when it is a match, then the next match is found.
      const re = searchPattern(field("find").value);
      const selected = text.value.slice(text.selectionStart, text.selectionEnd);
      const whole = re && new RegExp(`^(?:${re.source})$`, re.flags.replace("g", ""));
      // No pattern (a regular expression that does not parse) is no match, as it is for Find.
      if (selected && whole?.test(selected)) {
        const start = text.selectionStart;
        const replaced = selected.replace(whole, replacement());
        replaceText(text, start, text.selectionEnd, replaced, start + replaced.length);
      }
      find();
      field("find").focus();
    };
    box.addEventListener("input", refresh);
    box.addEventListener("change", (event) => {
      const option = event.target.dataset.option;
      if (option === "direction") editorSearch.up = event.target.value === "up";
      else if (option === "replaceIn") editorSearch.replaceIn = event.target.value;
      else if (option) editorSearch[option] = event.target.checked;
      for (const other of editorWindows) other.updateHits();
      refresh();
    });
    findButton.addEventListener("click", find);
    replaceButton.addEventListener("click", replace);
    box.querySelector('[data-act="close"]').addEventListener("click", () => closeWindow(win));
    for (const input of box.querySelectorAll("input[data-field]")) {
      input.addEventListener("keydown", (event) => { if (event.key === "Enter") { event.preventDefault(); find(); } });
    }
    const text = area();
    const selected = text ? text.value.slice(text.selectionStart, text.selectionEnd) : "";
    if (selected && !selected.includes("\n")) field("find").value = selected;
    win.onFocus = () => field("find").focus();
    field("find").focus();
    field("find").select();
    refresh();
  }

  // Go To (mousepad_dialogs_go_to): a line number (negative counts from the end) and a column, then Jump to.
  function openGoTo(ed) {
    const area = ed.active.area;
    const text = area.value;
    const lines = text.split("\n");
    const box = document.createElement("div");
    box.className = "window-body dialog replace";
    box.innerHTML = `<div class="replace-row"><span>Line number:</span><input type="number" data-field="line" step="1"></div>
      <div class="replace-row"><span>Column number:</span><input type="number" data-field="column" step="1" min="0"></div>
      <div class="dialog-buttons"><button type="button" class="secondary" data-act="cancel">Cancel</button><button type="button" data-act="jump">Jump to</button></div>`;
    const win = createWindow({ title: "Go To", iconName: "text-x-generic", body: box, width: 320, height: 160, dialog: true, owner: ed.win });
    win.el.style.height = "auto";
    win.cancel = () => closeWindow(win);
    const lineField = box.querySelector('[data-field="line"]');
    const columnField = box.querySelector('[data-field="column"]');
    const lineIndex = () => {
      const n = Number.parseInt(lineField.value, 10) || 1;
      return Math.min(lines.length - 1, Math.max(0, n > 0 ? n - 1 : n + lines.length));
    };
    const lineLength = (i) => realColumn(`${lines[i]}\n`, lines[i].length);
    lineField.min = String(-lines.length);
    lineField.max = String(lines.length);
    lineField.value = String(text.slice(0, area.selectionStart).split("\n").length);
    columnField.value = String(realColumn(text, area.selectionStart));
    columnField.max = String(lineLength(lineIndex()));
    lineField.addEventListener("input", () => {
      columnField.max = String(lineLength(lineIndex()));
      if (Number(columnField.value) > Number(columnField.max)) columnField.value = columnField.max;
    });
    const jump = () => {
      const i = lineIndex();
      const start = lines.slice(0, i).reduce((sum, l) => sum + l.length + 1, 0);
      const want = Math.max(0, Number.parseInt(columnField.value, 10) || 0);
      let at = start;
      while (at < start + lines[i].length && realColumn(text, at) < want) at++;
      closeWindow(win);
      area.focus();
      area.setSelectionRange(at, at);
      showMatch(area, { index: at, 0: "" });
      showPosition(ed);
    };
    box.querySelector('[data-act="cancel"]').addEventListener("click", () => closeWindow(win));
    box.querySelector('[data-act="jump"]').addEventListener("click", jump);
    box.addEventListener("keydown", (event) => { if (event.key === "Enter") { event.preventDefault(); jump(); } });
    win.onFocus = () => lineField.focus();
    lineField.focus();
    lineField.select();
  }

  // The lines the selection covers (the cursor's line when nothing is selected), as GtkSourceView takes them: a
  // selection that ends at the start of a line leaves that line out.
  function selectedLines(area) {
    const text = area.value;
    const s = area.selectionStart;
    const e = area.selectionEnd;
    const from = lineStart(text, s);
    const to = e > s && text[e - 1] === "\n" ? e - 1 : lineEnd(text, e);
    return { from, to, lines: text.slice(from, to).split("\n") };
  }

  // Indent (Tab on a selection of lines, Edit > Increase Indent) and unindent (Shift+Tab, Decrease Indent), as
  // GtkSourceView does: a tab (or a tab's width of spaces with Insert Spaces) before every line that is not empty;
  // unindent takes up to one tab's width of tabs and spaces from the start of each line.
  function indentLines(doc, unindent) {
    const area = doc.area;
    const { from, to, lines } = selectedLines(area);
    const unit = editorPrefs.spaces ? " ".repeat(editorPrefs.tabSize) : "\t";
    const changed = lines.map((line) => {
      if (!unindent) return line ? unit + line : line;
      let column = 0;
      let i = 0;
      while (i < line.length && column < editorPrefs.tabSize && (line[i] === " " || line[i] === "\t")) {
        column = nextColumn(column, line[i]);
        i++;
      }
      return line.slice(i);
    }).join("\n");
    const before = area.value.slice(from, to);
    if (changed === before) return;
    if (area.selectionStart === area.selectionEnd) {
      // No selection: the cursor keeps its place in the text of its line.
      const caret = Math.max(from, area.selectionStart + changed.length - before.length);
      replaceText(area, from, to, changed, caret);
    } else {
      replaceText(area, from, to, changed, from, from + changed.length);
    }
  }

  // Edit > Convert, Move, Duplicate and Delete Line. Each change is one undoable step.
  function convertSelection(doc, change) {
    const area = doc.area;
    const s = area.selectionStart;
    const e = area.selectionEnd;
    if (s === e) return;
    const out = change(area.value.slice(s, e));
    replaceText(area, s, e, out, s, s + out.length);
  }
  // Tabs to Spaces, Leading Spaces to Tabs and Strip Trailing Spaces work on the selected lines, or the whole
  // document when nothing is selected.
  function convertLines(doc, change) {
    const area = doc.area;
    const whole = area.selectionStart === area.selectionEnd;
    const { from, to } = whole ? { from: 0, to: area.value.length } : selectedLines(area);
    const before = area.value.slice(from, to);
    const out = before.split("\n").map(change).join("\n");
    if (out !== before) replaceText(area, from, to, out, whole ? Math.min(area.selectionStart, from + out.length) : from, whole ? undefined : from + out.length);
  }
  const tabsToSpaces = (line) => {
    let out = "";
    for (const ch of line) out += ch === "\t" ? " ".repeat(editorPrefs.tabSize - (out.length % editorPrefs.tabSize)) : ch;
    return out;
  };
  const leadingSpacesToTabs = (line) => {
    const lead = line.match(/^[ \t]*/)[0];
    const width = tabsToSpaces(lead).length;
    return "\t".repeat(Math.floor(width / editorPrefs.tabSize)) + " ".repeat(width % editorPrefs.tabSize) + line.slice(lead.length);
  };
  const titleCase = (text) => text.toLowerCase().replace(/(^|[^\p{L}\p{N}'])(\p{L})/gu, (_, gap, letter) => gap + letter.toUpperCase());
  const oppositeCase = (text) => [...text].map((c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join("");

  function moveLines(doc, up) {
    const area = doc.area;
    const text = area.value;
    const { from, to } = selectedLines(area);
    if (up ? from === 0 : to >= text.length) return;
    const block = text.slice(from, to);
    if (up) {
      const prevFrom = lineStart(text, from - 1);
      const prev = text.slice(prevFrom, from - 1);
      replaceText(area, prevFrom, to, `${block}\n${prev}`, prevFrom, prevFrom + block.length);
    } else {
      const nextTo = lineEnd(text, to + 1);
      const next = text.slice(to + 1, nextTo);
      const at = from + next.length + 1;
      replaceText(area, from, nextTo, `${next}\n${block}`, at, at + block.length);
    }
  }

  function duplicate(doc) {
    const area = doc.area;
    const s = area.selectionStart;
    const e = area.selectionEnd;
    if (s !== e) {
      const part = area.value.slice(s, e);
      replaceText(area, e, e, part, e, e + part.length);
      return;
    }
    const from = lineStart(area.value, s);
    const to = lineEnd(area.value, s);
    const line = area.value.slice(from, to);
    replaceText(area, to, to, `\n${line}`, s + line.length + 1);
  }

  function deleteLines(doc) {
    const area = doc.area;
    const text = area.value;
    const { from, to } = selectedLines(area);
    const end = to < text.length ? to + 1 : to;
    const start = end === to && from > 0 ? from - 1 : from;
    replaceText(area, start, end, "", start);
  }

  function setEditorPref(name, value) {
    editorPrefs[name] = value;
    for (const ed of editorWindows) {
      ed.menubar.hidden = !editorPrefs.menubar;
      ed.statusbar.hidden = !editorPrefs.statusbar;
      for (const doc of ed.docs) {
        doc.area.classList.toggle("is-wrapped", editorPrefs.wrap);
        doc.area.style.tabSize = String(editorPrefs.tabSize);
      }
      showPosition(ed);
    }
  }

  function buildEditorMenubar(ed) {
    const doc = () => ed.active;
    const selected = () => Boolean(doc() && doc().area.selectionStart !== doc().area.selectionEnd);
    const edit = (cmd) => () => { doc().area.focus(); document.execCommand(cmd); };
    const setFormat = (key, value) => {
      if (doc().format[key] === value) return;
      doc().format[key] = value;
      markDirty(doc());
    };
    const step = (by) => {
      const at = ed.docs.indexOf(doc()) + by;
      if (ed.docs[at]) selectDocument(ed.docs[at]);
    };
    return buildMenubar([
      ["File", () => [
        ["New", "Ctrl+N", () => openEditor(null, { asRoot: ed.asRoot, into: ed, newWindow: false })],
        ["New Window", "Ctrl+Shift+N", () => openEditor(null, { asRoot: ed.asRoot })],
        "-",
        ["Open...", "Ctrl+O", () => openFromChooser(ed)],
        "-",
        ["Save", "Ctrl+S", () => saveDocument(doc())],
        ["Save As...", "Ctrl+Shift+S", () => saveDocumentAs(doc())],
        ["Save All", "", () => saveAllDocuments(ed)],
        { label: "Reload", shortcut: "F5", act: () => reloadAsking(doc()), enabled: Boolean(doc()?.path) },
        "-",
        { label: "Detach Tab", shortcut: "Ctrl+D", act: () => detachDocument(doc()), enabled: ed.docs.length > 1 },
        "-",
        ["Close Tab", "Ctrl+W", () => closeDocument(doc())],
        ["Close Window", "Ctrl+Shift+W", () => requestClose(ed.win)],
        ["Quit", "Ctrl+Q", () => quitEditors(ed.asRoot)],
      ]],
      ["Edit", () => [
        { label: "Undo", shortcut: "Ctrl+Z", act: () => { doc().area.focus(); stepHistory(doc(), "undo"); }, enabled: doc().history.undo.length > 0 },
        { label: "Redo", shortcut: "Ctrl+Y", act: () => { doc().area.focus(); stepHistory(doc(), "redo"); }, enabled: doc().history.redo.length > 0 },
        "-",
        { label: "Cut", shortcut: "Ctrl+X", act: edit("cut"), enabled: selected() },
        { label: "Copy", shortcut: "Ctrl+C", act: edit("copy"), enabled: selected() },
        ["Paste", "Ctrl+V", () => navigator.clipboard?.readText()
          .then((t) => { doc().area.focus(); document.execCommand("insertText", false, t); })
          .catch(() => notify("The browser did not allow pasting."))],
        { label: "Delete Selection", shortcut: "Delete", act: edit("delete"), enabled: selected() },
        ["Delete Line", "Ctrl+Shift+Delete", () => deleteLines(doc())],
        "-",
        ["Select All", "Ctrl+A", () => { doc().area.focus(); doc().area.select(); }],
        "-",
        { label: "Convert", sub: [
          { label: "To Lowercase", act: () => convertSelection(doc(), (t) => t.toLowerCase()), enabled: selected() },
          { label: "To Uppercase", act: () => convertSelection(doc(), (t) => t.toUpperCase()), enabled: selected() },
          { label: "To Title Case", act: () => convertSelection(doc(), titleCase), enabled: selected() },
          { label: "To Opposite Case", shortcut: "Ctrl+Alt+U", act: () => convertSelection(doc(), oppositeCase), enabled: selected() },
          "-",
          ["Tabs to Spaces", "", () => convertLines(doc(), tabsToSpaces)],
          ["Leading Spaces to Tabs", "", () => convertLines(doc(), leadingSpacesToTabs)],
          "-",
          ["Strip Trailing Spaces", "", () => convertLines(doc(), (line) => line.replace(/[ \t]+$/, ""))],
        ] },
        { label: "Move", sub: [
          ["One Line Up", "Alt+Up", () => moveLines(doc(), true)],
          ["One Line Down", "Alt+Down", () => moveLines(doc(), false)],
        ] },
        ["Duplicate Line / Selection", "", () => duplicate(doc())],
        ["Increase Indent", "Ctrl+I", () => indentLines(doc(), false)],
        ["Decrease Indent", "Ctrl+U", () => indentLines(doc(), true)],
      ]],
      ["Search", () => [
        ["Find", "Ctrl+F", () => ed.openSearch()],
        ["Find Next", "Ctrl+G", () => ed.search(false)],
        ["Find Previous", "Ctrl+Shift+G", () => ed.search(true)],
        ["Find and Replace...", "Ctrl+R", () => openReplaceDialog(ed)],
        "-",
        { label: "Incremental Search", checked: editorPrefs.incremental, act: () => setEditorPref("incremental", !editorPrefs.incremental) },
        "-",
        ["Go to...", "Ctrl+L", () => openGoTo(ed)],
      ]],
      ["View", () => [
        { label: "Menubar", shortcut: "Ctrl+M", checked: editorPrefs.menubar, act: () => setEditorPref("menubar", !editorPrefs.menubar) },
        { label: "Statusbar", checked: editorPrefs.statusbar, act: () => setEditorPref("statusbar", !editorPrefs.statusbar) },
        "-",
        { label: "Fullscreen", shortcut: "F11", checked: Boolean(ed.win.fullscreen), act: () => ed.win.toggleFullscreen() },
      ]],
      ["Document", () => [
        { label: "Word Wrap", checked: editorPrefs.wrap, act: () => setEditorPref("wrap", !editorPrefs.wrap) },
        { label: "Auto Indent", checked: editorPrefs.autoIndent, act: () => setEditorPref("autoIndent", !editorPrefs.autoIndent) },
        { label: "Tab Size", sub: [
          ...[2, 3, 4, 8].map((n) => ({ label: String(n), radio: true, checked: editorPrefs.tabSize === n, act: () => setEditorPref("tabSize", n) })),
          "-",
          { label: "Insert Spaces", checked: editorPrefs.spaces, act: () => setEditorPref("spaces", !editorPrefs.spaces) },
        ] },
        "-",
        { label: "Line Ending", sub: [
          { label: "Unix (LF)", radio: true, checked: doc().format.ending === "lf", act: () => setFormat("ending", "lf") },
          { label: "Mac (CR)", radio: true, checked: doc().format.ending === "cr", act: () => setFormat("ending", "cr") },
          { label: "DOS / Windows (CR LF)", radio: true, checked: doc().format.ending === "crlf", act: () => setFormat("ending", "crlf") },
        ] },
        "-",
        { label: "Write Unicode BOM", checked: doc().format.bom, act: () => setFormat("bom", !doc().format.bom), enabled: doc().format.encoding === "UTF-8" },
        "-",
        { label: "Previous Tab", shortcut: "Ctrl+Page Up", act: () => step(-1), enabled: ed.docs.indexOf(doc()) > 0 },
        { label: "Next Tab", shortcut: "Ctrl+Page Down", act: () => step(1), enabled: ed.docs.indexOf(doc()) < ed.docs.length - 1 },
        "-",
        ...ed.docs.map((d, i) => ({ label: docName(d), shortcut: i < 9 ? `Alt+${i + 1}` : "", radio: true, checked: d === doc(), act: () => selectDocument(d) })),
      ]],
      ["Help", [["About", "", () => showAbout(ed.win, "About Mousepad", "Mousepad", "Mousepad is a simple text editor for the Xfce desktop environment",
        "Copyright © 2005-2026 - the Mousepad developers")]]],
    ]);
  }

  async function openFromChooser(ed) {
    await mux.sync(1500);
    const doc = ed.active;
    const target = await chooseFile({ owner: ed.win, mode: "open", folder: doc?.path ? parentOf(doc.path) : HOME, asRoot: ed.asRoot });
    if (target) openEditor(target, { asRoot: ed.asRoot, into: ed });
  }

  // Mousepad's keys (its accelerator table) that a browser lets a page have. Ctrl+N, Ctrl+W, Ctrl+Q and the
  // Ctrl+Page keys stay with the browser outside fullscreen; the menus do the same things.
  function editorKeys(ed, event) {
    if (event.defaultPrevented) return;
    const key = event.key;
    const take = (act) => { event.preventDefault(); event.stopPropagation(); act(); };
    const doc = ed.active;
    if (!doc) return;
    if (key === "F5" && !event.ctrlKey) return take(() => reloadAsking(doc));
    if (key === "F11") return take(() => ed.win.toggleFullscreen());
    if (key === "Escape" && !ed.searchbar.hidden) return take(() => ed.closeSearch());
    // On a Mac, Option with a digit or an arrow types or moves in the text, so Mousepad's Alt keys are left to it there.
    if (!IS_MAC && event.altKey && !event.ctrlKey && /^Digit[1-9]$/.test(event.code)) {
      const target = ed.docs[Number(event.code.slice(5)) - 1];
      return take(() => { if (target) selectDocument(target); });
    }
    if (!IS_MAC && event.altKey && !event.ctrlKey && (key === "ArrowUp" || key === "ArrowDown") && event.target === doc.area) {
      return take(() => moveLines(doc, key === "ArrowUp"));
    }
    if (!event.ctrlKey) return;
    if (event.altKey) {
      // AltGr arrives as Ctrl+Alt, and AltGr+U types a character on some layouts.
      if (event.code === "KeyU" && !event.getModifierState("AltGraph")) take(() => convertSelection(doc, oppositeCase));
      return;
    }
    const code = event.code;
    if (key === "PageUp" || key === "PageDown") {
      const at = ed.docs.indexOf(doc) + (key === "PageUp" ? -1 : 1);
      return take(() => { if (ed.docs[at]) selectDocument(ed.docs[at]); });
    }
    if (event.shiftKey) {
      if (code === "KeyN") take(() => openEditor(null, { asRoot: ed.asRoot }));
      else if (code === "KeyS") take(() => saveDocumentAs(doc));
      else if (code === "KeyW") take(() => requestClose(ed.win));
      else if (code === "KeyG") take(() => ed.search(true));
      else if (key === "Delete") take(() => deleteLines(doc));
      return;
    }
    if (code === "KeyN") take(() => openEditor(null, { asRoot: ed.asRoot, into: ed, newWindow: false }));
    else if (code === "KeyO") take(() => openFromChooser(ed));
    else if (code === "KeyS") take(() => saveDocument(doc));
    else if (code === "KeyW") take(() => closeDocument(doc));
    else if (code === "KeyQ") take(() => quitEditors(ed.asRoot));
    else if (code === "KeyD") take(() => detachDocument(doc));
    else if (code === "KeyF") take(() => ed.openSearch());
    else if (code === "KeyG") take(() => ed.search(false));
    else if (code === "KeyR") take(() => openReplaceDialog(ed));
    else if (code === "KeyL") take(() => openGoTo(ed));
    else if (code === "KeyM") take(() => setEditorPref("menubar", !editorPrefs.menubar));
    else if (code === "KeyI") take(() => indentLines(doc, false));
    else if (code === "KeyU") take(() => indentLines(doc, true));
  }

  // Keys inside the text: Tab and Shift+Tab as GtkSourceView takes them, and Enter with Auto Indent on.
  function areaKeys(doc, event) {
    const area = doc.area;
    // Mousepad's Ctrl+Z and Ctrl+Y (and GTK's Ctrl+Shift+Z), from the editor's own history.
    if (event.ctrlKey && !event.altKey && !event.metaKey && (event.code === "KeyZ" || event.code === "KeyY")) {
      event.preventDefault();
      stepHistory(doc, event.code === "KeyZ" && !event.shiftKey ? "undo" : "redo");
      return;
    }
    if (event.key === "Tab" && !event.ctrlKey && !event.altKey && !event.metaKey) {
      event.preventDefault();
      const text = area.value;
      const s = area.selectionStart;
      const e = area.selectionEnd;
      const wholeLine = e > s && s === lineStart(text, s) && e === lineEnd(text, s);
      if (event.shiftKey) indentLines(doc, true);
      else if (text.slice(s, e).includes("\n") || wholeLine) indentLines(doc, false);
      else if (editorPrefs.spaces) replaceText(area, s, e, " ".repeat(editorPrefs.tabSize - (realColumn(text, s) % editorPrefs.tabSize)));
      else replaceText(area, s, e, "\t");
      return;
    }
    if (event.key === "Enter" && editorPrefs.autoIndent && !event.isComposing && !event.ctrlKey && !event.altKey && !event.shiftKey) {
      event.preventDefault();
      const lead = area.value.slice(lineStart(area.value, area.selectionStart), area.selectionStart).match(/^[ \t]*/)[0];
      replaceText(area, area.selectionStart, area.selectionEnd, `\n${lead}`);
    }
  }

  // Applications menu, with the category names and placements of kali-menu's categories.yaml (2025.2 and later),
  // holding the tools this machine has. Tools open a terminal that shows their help, as kali-menu's exec-in-shell does.
  const run = (command) => () => openTerminal({ kind: "run", command });
  // Kali's web links (url is the page each opens) go to the default web browser through exo-open. This machine has no
  // web browser, so they fail as the panel's Web Browser launcher does, instead of opening a tab outside the machine.
  const link = (url) => () => launchWebBrowser(url);
  const APPS = [
    { name: "Terminal Emulator", icon: "utilities-terminal", cats: ["Favorites", "Usual Applications"], act: () => openTerminal() },
    { name: "Root Terminal Emulator", icon: "root-terminal", cats: ["Favorites", "Usual Applications"], act: () => openRootTerminal() },
    { name: "File Manager", icon: "system-file-manager", cats: ["Favorites", "Usual Applications"], act: () => openFiles() },
    { name: "Text Editor", icon: "text-x-generic", cats: ["Favorites", "Usual Applications"], act: () => openEditor() },
    { name: "Web Browser", icon: "web-browser", cats: ["Favorites"], act: () => launchWebBrowser() },
    { name: "Kali Linux", icon: "web-browser", cats: ["Favorites"], act: link("https://www.kali.org/") },
    { name: "Kali Tools", icon: "web-browser", cats: ["Favorites"], act: link("https://www.kali.org/tools/") },
    { name: "Kali Docs", icon: "web-browser", cats: ["Favorites"], act: link("https://www.kali.org/docs/") },
    { name: "Kali Bugs", icon: "web-browser", cats: ["Favorites"], act: link("https://bugs.kali.org/") },
    { name: "OffSec Training", icon: "web-browser", cats: ["Favorites"], act: link("https://www.offsec.com/") },
    { name: "Exploit-DB", icon: "web-browser", cats: ["Favorites"], act: link("https://www.exploit-db.com/") },
    { name: "VulnHub", icon: "web-browser", cats: ["Favorites"], act: link("https://www.vulnhub.com/") },
    { name: "dirb", icon: "utilities-terminal", cats: ["01 - Reconnaissance"], act: run("dirb") },
    { name: "ffuf", icon: "utilities-terminal", cats: ["01 - Reconnaissance"], act: run("ffuf -h") },
    { name: "gobuster", icon: "utilities-terminal", cats: ["01 - Reconnaissance"], act: run("gobuster -h") },
    { name: "nmap", icon: "utilities-terminal", cats: ["01 - Reconnaissance", "09 - Discovery"], act: run("nmap -h") },
    { name: "whatweb", icon: "utilities-terminal", cats: ["01 - Reconnaissance"], act: run("whatweb -h") },
    { name: "nikto", icon: "utilities-terminal", cats: ["01 - Reconnaissance"], act: run("nikto --Help") },
    { name: "wfuzz", icon: "utilities-terminal", cats: ["01 - Reconnaissance"], act: run("wfuzz -h") },
    { name: "tcpdump", icon: "utilities-terminal", cats: ["09 - Discovery"], act: run("tcpdump -h") },
    { name: "enum4linux", icon: "utilities-terminal", cats: ["09 - Discovery"], act: run("enum4linux -h") },
    { name: "netdiscover", icon: "utilities-terminal", cats: ["09 - Discovery"], act: run("netdiscover -h") },
    { name: "smbclient", icon: "utilities-terminal", cats: ["09 - Discovery", "12 - Command and Control"], act: run("smbclient") },
    { name: "sqlmap", icon: "utilities-terminal", cats: ["03 - Initial Access"], act: run("sqlmap -h") },
    { name: "hydra", icon: "utilities-terminal", cats: ["08 - Credential Access"], act: run("hydra -h") },
    { name: "john", icon: "utilities-terminal", cats: ["08 - Credential Access"], act: run("john") },
    { name: "ncat", icon: "utilities-terminal", cats: ["12 - Command and Control"], act: run("ncat -h") },
    { name: "netcat", icon: "utilities-terminal", cats: ["12 - Command and Control", "13 - Exfiltration"], act: run("nc -h") },
  ];
  const CATEGORIES = [
    ["Favorites", "cat-other"], ["Recently Used", "cat-utilities"], ["All Applications", "cat-all"], ["Usual Applications", "cat-utilities"],
    ["01 - Reconnaissance", "cat-internet"], ["03 - Initial Access", "cat-development"], ["08 - Credential Access", "cat-system"],
    ["09 - Discovery", "cat-internet"], ["12 - Command and Control", "cat-development"], ["13 - Exfiltration", "cat-system"],
  ];
  let currentCategory = "Favorites";

  function recentlyUsed() {
    try { return JSON.parse(localStorage.getItem("kali-box-recent") || "[]"); } catch { return []; }
  }

  function remember(name) {
    const list = [name, ...recentlyUsed().filter((n) => n !== name)].slice(0, 10);
    try { localStorage.setItem("kali-box-recent", JSON.stringify(list)); } catch { /* recent apps are a convenience */ }
  }

  function renderMenu() {
    const query = $("menu-search").value.trim().toLowerCase();
    const cats = $("menu-categories");
    cats.textContent = "";
    for (const [cat, catIcon] of CATEGORIES) {
      const li = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.innerHTML = `<img src="${icon(catIcon)}" alt="">`;
      button.append(document.createTextNode(cat));
      button.classList.toggle("is-current", !query && cat === currentCategory);
      const pick = () => {
        if (currentCategory === cat && !$("menu-search").value) return;
        currentCategory = cat;
        $("menu-search").value = "";
        renderMenu();
      };
      // Kali's whisker menu switches category on hover (hover-switch-category=true).
      button.addEventListener("mouseenter", pick);
      button.addEventListener("click", (event) => { event.stopPropagation(); pick(); });
      li.append(button);
      cats.append(li);
    }
    const apps = $("menu-apps");
    apps.textContent = "";
    let shown;
    if (query) shown = APPS.filter((app) => app.name.toLowerCase().includes(query));
    else if (currentCategory === "Recently Used") shown = recentlyUsed().map((n) => APPS.find((a) => a.name === n)).filter(Boolean);
    else if (currentCategory === "All Applications") shown = [...APPS].sort((a, b) => a.name.localeCompare(b.name));
    else shown = APPS.filter((app) => app.cats.includes(currentCategory));
    for (const app of shown) {
      const li = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.innerHTML = `<img src="${icon(app.icon)}" alt="">`;
      button.append(document.createTextNode(app.name));
      button.addEventListener("click", () => {
        closeMenus();
        remember(app.name);
        app.act();
      });
      li.append(button);
      apps.append(li);
    }
  }

  // The panel's Directory Menu (xfce4-panel directorymenu.c) on the home folder: Open Folder, Open in Terminal,
  // Create Folder..., Create Text Document..., then each subfolder as a submenu with the same four at its top. Its
  // file pattern is empty, so files are not listed, and hidden folders are left out.
  function directoryMenuItems(folder) {
    const subfolders = exists(folder) ? listDir(folder, false).filter((e) => e.isDir) : [];
    return [
      ["Open Folder", () => openFiles(folder), "folder-open"],
      ["Open in Terminal", () => openTerminal({ folder }), "utilities-terminal"],
      ["Create Folder...", () => createFromDirectoryMenu(folder, true), "folder-new"],
      ["Create Text Document...", () => createFromDirectoryMenu(folder, false), "document-new"],
      ...(subfolders.length ? ["-", ...subfolders.map((e) => [e.name, { lazy: () => directoryMenuItems(e.path) }, e.icon])] : []),
    ];
  }

  async function createFromDirectoryMenu(folder, isFolder) {
    const answer = await askDialog({ title: isFolder ? "Create New Folder" : "Create New Text Document", message: "Enter the new name:",
      input: "", withInput: true, buttons: [["Cancel", null], ["Create", "create"], ["Create & Open", "open"]], defaultButton: 1 });
    const name = answer?.text.trim();
    if (!answer?.choice || !name) return;
    const target = joinPath(folder, name);
    if (!(await fileOperation(isFolder ? "mkdir" : "touch", target, "", `Failed to create "${name}"`))) return;
    refreshFiles();
    if (answer.choice !== "open") return;
    if (isFolder) openFiles(target);
    else openEditor(target);
  }

  function renderPlaces() {
    const menu = $("places-menu");
    menu.textContent = "";
    fillMenu(menu, directoryMenuItems(HOME));
  }

  // The Authenticate dialogs open for requests from inside the machine, by request id.
  const polkitDialogs = new Map();
  // mate-polkit's Authenticate dialog (polkitmateauthenticationdialog.c), the agent Kali's Xfce desktop runs: the
  // action's message, the line on privileges, and kali's password. action: polkit's name for what is asked, shown
  // with its vendor under Details. A wrong password shakes the dialog, says so in bold and clears the field for
  // another try; after the third the agent gives up and the request is refused (polkitmateauthenticator.c). Cancel
  // tells the command it was refused.
  // onPassword gets what was typed (the dialog waits, greyed, for retry or done); onClosed runs when the dialog goes,
  // with false when it was cancelled.
  const POLKIT_TRIES = 3;
  const polkitVendor = (action) => (action.startsWith("org.kali.") ? "Kali Linux" : action.startsWith("org.freedesktop.") ? "The systemd Project" : "");
  function polkitWindow(message, action, onPassword, onClosed) {
    const body = document.createElement("div");
    body.className = "window-body dialog polkit";
    body.innerHTML = `<img src="${icon("dialog-password")}" alt="">
      <div><p class="dialog-primary"></p>
        <p>An application is attempting to perform an action that requires privileges. Authentication is required to perform this action.</p>
        <label class="polkit-password">Password: <input type="password" autocomplete="off"></label>
        <p class="polkit-info" role="alert" hidden>Your authentication attempt was unsuccessful. Please try again.</p>
        <details class="polkit-details"><summary>Details</summary><dl><dt>Action:</dt><dd data-detail="action"></dd><dt>Vendor:</dt><dd data-detail="vendor"></dd></dl></details></div>
      <div class="dialog-buttons"><button type="button" class="secondary" data-act="cancel">Cancel</button><button type="button" data-act="ok">Authenticate</button></div>`;
    body.querySelector(".dialog-primary").textContent = message;
    body.querySelector('[data-detail="action"]').textContent = action;
    body.querySelector('[data-detail="vendor"]').textContent = polkitVendor(action);
    let tries = 0;
    const field = body.querySelector("input");
    const ok = body.querySelector('[data-act="ok"]');
    let answered = false;
    const win = createWindow({ title: "Authenticate", iconName: "dialog-password", body, width: 480, height: 230, dialog: true,
      onClose: () => onClosed(answered) });
    win.el.style.height = "auto";
    const cancel = () => closeWindow(win);
    win.cancel = cancel;
    const busy = (on) => { field.disabled = on; ok.disabled = on; };
    const submit = () => {
      if (field.disabled) return;
      busy(true);
      onPassword(field.value);
    };
    const dialog = {
      win,
      retry: () => {
        tries += 1;
        if (tries >= POLKIT_TRIES) {
          // The agent gives up: the dialog goes, and whoever asked hears the request was refused.
          closeWindow(win);
          return;
        }
        busy(false);
        field.value = "";
        body.querySelector(".polkit-info").hidden = false;
        win.el.classList.remove("is-shaking");
        void win.el.offsetWidth;
        win.el.classList.add("is-shaking");
        field.focus();
      },
      done: () => {
        answered = true;
        closeWindow(win);
      },
    };
    body.querySelector('[data-act="cancel"]').addEventListener("click", cancel);
    ok.addEventListener("click", submit);
    field.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      submit();
    });
    win.onFocus = () => field.focus();
    field.focus();
    return dialog;
  }

  // A request from inside the machine (kali-term-mux's polkit socket): the machine checks the password and runs the command.
  function showPolkitDialog(id, message, action = "") {
    polkitDialogs.set(id, polkitWindow(message, action, (password) => mux.polkitAnswer(id, password), (answered) => {
      polkitDialogs.delete(id);
      if (!answered) mux.polkitAnswer(id, null);
    }));
  }

  // Kali's Root Terminal is "pkexec x-terminal-emulator" (kali-menu's root-terminal.desktop). pkexec asks polkit, whose
  // agent shows the same dialog with kali-menu's message for that action (org.kali.pkexec.x-terminal-emulator), and
  // the terminal then opens as root. The action is auth_admin, so every start asks again. The password is checked by
  // the machine, as the login's is; Cancel opens nothing, as pkexec starts nothing when the request is dismissed.
  let rootTerminalAsking = null;
  function openRootTerminal() {
    if (!loaded) return;
    if (rootTerminalAsking && windows.has(rootTerminalAsking.win.id)) { focusWindow(rootTerminalAsking.win); return; }
    const dialog = polkitWindow("Authentication is required to run x-terminal-emulator as root", "org.kali.pkexec.x-terminal-emulator", async (password) => {
      const problem = await mux.checkPassword("kali", password);
      if (!windows.has(dialog.win.id)) return;
      if (problem) dialog.retry();
      else dialog.done();
    }, (answered) => {
      rootTerminalAsking = null;
      if (answered) openTerminal({ kind: "root" });
    });
    rootTerminalAsking = dialog;
  }

  // The Web Browser launcher runs exo-open --launch WebBrowser, which on Kali starts x-www-browser through
  // kali-themes' default-browser helper. This machine has no browser, so the helper fails and xfce4-mime-helper
  // shows its error, as on any Kali install without one.
  let browserErrorHidden = false;
  function launchWebBrowser() {
    if (browserErrorHidden) return;
    const body = document.createElement("div");
    body.className = "window-body dialog";
    body.innerHTML = `<p class="dialog-primary">Failed to execute default Web Browser.</p><p>Input/output error.</p>
      <label class="dialog-check"><input type="checkbox">Do not show this message again</label>
      <div class="dialog-buttons"><button type="button">Close</button></div>`;
    const win = createWindow({ title: "", iconName: "dialog-error", body, width: 400, height: 180, dialog: true });
    win.el.style.height = "auto";
    const close = () => {
      browserErrorHidden = body.querySelector("input").checked;
      closeWindow(win);
    };
    win.cancel = close;
    body.querySelector("button").addEventListener("click", close);
    win.onFocus = () => body.querySelector("button").focus();
    body.querySelector("button").focus();
  }

  // The terminal launcher holds Kali's Terminal Emulator and Root Terminal Emulator, under the names their desktop
  // files give them (PowerShell's entry is not installed here).
  // Its arrow lists them, and the one chosen moves to the front of the launcher (move-first).
  const terminalLauncher = [
    { name: "Terminal Emulator", icon: "utilities-terminal", act: () => openTerminal() },
    { name: "Root Terminal Emulator", icon: "root-terminal", act: () => openRootTerminal() },
  ];
  function showTerminalLauncher() {
    const first = terminalLauncher[0];
    const button = document.querySelector('[data-open="terminal"]');
    button.title = first.name;
    button.querySelector("img").src = icon(first.icon);
  }
  function launchTerminal(item) {
    terminalLauncher.splice(terminalLauncher.indexOf(item), 1);
    terminalLauncher.unshift(item);
    showTerminalLauncher();
    item.act();
  }

  // xfce4-notifyd's panel plugin (notification-plugin-log.c): a bold "Do not disturb" beside a switch, the log of
  // notifications (newest first) or "No notifications", then Clear log, Mark all read and Notification settings….
  // The settings dialog (xfce4-notifyd-config) is not part of this desktop, so that item is greyed out.
  const noticeLog = [];
  let doNotDisturb = false;
  function openNotificationMenu(event) {
    const items = [
      ["Do not disturb", () => {
        doNotDisturb = !doNotDisturb;
        $("notification-button").querySelector("img").src = icon(doNotDisturb ? "notification-disabled-symbolic" : "notification-symbolic");
      }],
      "-",
      ...(noticeLog.length ? noticeLog.slice(-10).reverse().map((text) => [text, () => {}, null, false]) : [["No notifications", () => {}, null, false]]),
      "-",
      ["Clear log", () => { noticeLog.length = 0; }, null, noticeLog.length > 0],
      ["Mark all read", () => {}, null, false],
      ["Notification settings…", () => {}, null, false],
    ];
    const menu = openTrayMenu(event, items);
    if (!menu) return;
    const toggle = menu.querySelector("button");
    toggle.classList.add("menu-switch-item");
    toggle.append(switchKnob(doNotDisturb));
  }

  // A GTK switch, as it sits at the right of a menu item.
  function switchKnob(on) {
    const knob = document.createElement("span");
    knob.className = `menu-switch${on ? " is-on" : ""}`;
    return knob;
  }

  // A panel plugin's menu opens under its button, and a second click on the button closes it. Returns the menu, or
  // null when this click closed it. kind tells a button's two menus apart (the network icon's left and right).
  let trayMenuOf = null;
  function openTrayMenu(event, items, kind = "") {
    event.preventDefault();
    event.stopPropagation();
    const button = event.currentTarget;
    const mine = `${button.id}:${kind}`;
    if (!$("context-menu").hidden && trayMenuOf === mine) {
      closeMenus();
      focusTopWindow();
      return null;
    }
    const box = button.getBoundingClientRect();
    openContextMenu(box.left, box.bottom + 2, items);
    trayMenuOf = mine;
    return $("context-menu");
  }

  // The network icon is nm-applet's, in the panel's status tray. NetworkManager does not run in this machine (kali-init
  // gives eth0 its address at boot), so the applet's two menus are drawn here over what the machine really has. Its
  // layout and words are network-manager-applet's (applet.c, applet-device-ethernet.c, applet-dialogs.c). Disconnect,
  // connecting again and Enable Networking take eth0 down and up inside the machine (kali-term-mux LINK), so ip, ping
  // and nmap there see it; Connection Information shows the card's own values. What would open nm-connection-editor
  // is greyed out: it is not installed here.
  const WIRED = "Wired connection 1";
  let wiredUp = true;
  let networkingEnabled = true;
  let networkNotices = true;
  let linkChanging = false;
  function showNetworkState() {
    const button = $("network-button");
    button.querySelector("img").src = icon(wiredUp ? "network-wired-symbolic" : "nm-no-connection");
    button.title = wiredUp ? `Ethernet network connection “${WIRED}” active` : networkingEnabled ? "No network connection" : "Networking disabled";
  }

  // Resolves to whether eth0 is now as asked. A machine that refuses or does not answer leaves the icon as it was
  // and says why, in the applet's own error dialog. announce: whether the applet would notify of this change.
  async function setWired(up, announce = true) {
    if (linkChanging || !loaded) return false;
    linkChanging = true;
    const problem = await mux.setLink(up);
    linkChanging = false;
    if (problem) {
      askDialog({ title: up ? "Connection failure" : "Disconnect failure", message: up ? "Connection activation failed" : "Device disconnect failed",
        detail: problem, buttons: [["Close", null]] });
      return false;
    }
    wiredUp = up;
    markChanged();
    showNetworkState();
    if (networkNotices && announce) {
      // applet.c names the connection when it knows it; "the ethernet network" is only its fallback.
      if (up) notify(`You are now connected to “${WIRED}”.`, { summary: "Connection Established" });
      else notify("The network connection has been disconnected.", { summary: "Disconnected" });
    }
    return true;
  }

  // At every start the wired connection comes up, as NetworkManager brings it up at boot: a machine saved while it
  // was disconnected would otherwise come back with a card the icon says is connected.
  function connectAtStart() {
    wiredUp = true;
    networkingEnabled = true;
    showNetworkState();
    // Only the machine's own refusal changes the icon. Silence says nothing about the card (the machine may be busy
    // with its first files), and a machine as built boots with it up.
    mux.setLink(true, 120000).then((problem) => {
      if (!problem || problem === "The machine did not answer.") return;
      wiredUp = false;
      showNetworkState();
    });
  }

  function openNetworkMenu(event) {
    let items;
    if (!networkingEnabled) {
      items = [["Networking disabled", () => {}, null, false]];
    } else {
      items = [["Ethernet Network", () => {}, null, false]];
      if (wiredUp) items.push([WIRED, () => {}], ["Disconnect", () => setWired(false)]);
      else items.push(["disconnected", () => {}, null, false], ["Available", () => {}, null, false], [WIRED, () => setWired(true)]);
      items.push("-", ["VPN Connections", [["Add a VPN connection…", () => {}, null, false]]]);
    }
    const menu = openTrayMenu(event, items);
    if (!menu) return;
    // The active connection is in bold, and the "Available" line is the applet's labelled separator.
    for (const button of menu.querySelectorAll(":scope > button")) {
      if (button.textContent === WIRED && wiredUp) button.classList.add("menu-active-item");
      if (button.textContent === "Available") button.classList.add("menu-label");
    }
  }

  function openNetworkOptions(event) {
    openTrayMenu(event, [
      // Switching networking off puts NetworkManager to sleep, which the applet does not announce; switching it
      // on brings the connection up, which it does.
      [`${tick(networkingEnabled)}Enable Networking`, async () => {
        const enable = !networkingEnabled;
        if (await setWired(enable, enable)) {
          networkingEnabled = enable;
          showNetworkState();
        }
      }],
      [`${tick(networkNotices)}Enable Notifications`, () => { networkNotices = !networkNotices; }],
      "-",
      ["Connection Information", showConnectionInformation],
      ["Edit Connections…", () => {}, null, false],
      "-",
      ["About", () => showAbout(null, "About NetworkManager Applet", "NetworkManager Applet 1.36.0",
        "Notification area applet for managing your network devices and connections.",
        "Copyright © 2004-2017 Red Hat, Inc.\nCopyright © 2005-2008 Novell, Inc.\nand many other community contributors and translators")],
    ], "options");
  }

  // nm-applet's Connection Information (applet-dialogs.c): General, IPv4 and IPv6 for the active connection. The
  // values are the machine's own: the hardware address is the emulated card's, the rest is what kali-init and the
  // page's network give eth0. With no active connection the applet says so instead.
  function showConnectionInformation() {
    if (!wiredUp) {
      askDialog({ title: "Connection Information", message: "Error displaying connection information:", detail: "No valid active connections found!",
        buttons: [["Close", null]] });
      return;
    }
    const existing = [...windows.values()].find((w) => w.kind === "connection-information");
    if (existing) { focusWindow(existing); return; }
    const mac = emulator?.v86?.cpu?.devices?.net?.mac;
    const general = [["Interface", "Ethernet (eth0)"]];
    if (mac && mac.length === 6) general.push(["Hardware Address", [...mac].map((b) => b.toString(16).padStart(2, "0").toUpperCase()).join(":")]);
    general.push(["Driver", "ne2k-pci"], ["Speed", "Unknown"], ["Security", "None"]);
    const ipv4 = [["IP Address", "10.0.2.15"], ["Broadcast Address", "10.0.2.255"], ["Subnet Mask", "255.255.255.0"], ["Default Route", "10.0.2.2"]];
    if (manifest.network === "fetch") ipv4.push(["Primary DNS", "10.0.2.2"]);
    const groups = [["General", general], ["IPv4", ipv4]];
    if (mac && mac.length === 6) {
      // The kernel gives the card a link-local IPv6 address made from its hardware address (EUI-64: the second-lowest
      // bit of the first byte flipped, ff:fe in the middle), and that is the one IPv6 address the machine has.
      const eui = [mac[0] ^ 2, mac[1], mac[2], 0xff, 0xfe, mac[3], mac[4], mac[5]];
      const words = [0, 2, 4, 6].map((i) => ((eui[i] << 8) | eui[i + 1]).toString(16));
      groups.push(["IPv6", [["IP Address", `fe80::${words.join(":")}/64`]]]);
    }
    const body = document.createElement("div");
    body.className = "window-body properties connection-information";
    // One notebook page per active connection, its tab named after the connection.
    const tab = document.createElement("p");
    tab.className = "connection-tab";
    tab.textContent = WIRED;
    body.append(tab);
    for (const [title, rows] of groups) {
      const group = document.createElement("h3");
      group.textContent = title;
      body.append(group, labelledList(rows));
    }
    const row = document.createElement("div");
    row.className = "dialog-buttons";
    row.innerHTML = `<button type="button">Close</button>`;
    body.append(row);
    const win = createWindow({ title: "Connection Information", iconName: "preferences-system-network", body, width: 420, height: 440, dialog: true });
    win.kind = "connection-information";
    win.el.style.height = "auto";
    win.cancel = () => closeWindow(win);
    row.querySelector("button").addEventListener("click", () => closeWindow(win));
    win.onFocus = () => row.querySelector("button").focus();
    row.querySelector("button").focus();
  }

  // The volume icon is xfce4-pulseaudio-plugin's. This machine has no sound card, which leaves PulseAudio with its
  // "Dummy Output", so the level and the mute are the plugin's own display and change nothing else, as on a Kali
  // with no card. Its menu (pulseaudio-menu.c): the output's slider with a switch that is on while sound is on, then
  // Audio mixer..., which runs pavucontrol; that is not installed here, and the plugin reports the failure itself.
  // The slider goes to 153%, the plugin's default limit; the wheel over the icon moves it 5% and a middle click mutes.
  const VOLUME_MAX = 153;
  const VOLUME_STEP = 5;
  let volume = 100;
  let muted = false;
  function volumeIcon() {
    const level = muted || volume <= 0 ? "muted" : volume <= 30 ? "low" : volume <= 70 ? "medium" : "high";
    return icon(`audio-volume-${level}-symbolic`);
  }
  function showVolume() {
    const button = $("volume-button");
    button.querySelector("img").src = volumeIcon();
    button.title = `Volume ${volume}%${muted ? " (muted)" : ""}\nDummy Output`;
  }
  function setVolume(level) {
    volume = Math.min(VOLUME_MAX, Math.max(0, Math.round(level)));
    showVolume();
  }
  function openVolumeMenu(event) {
    const menu = openTrayMenu(event, [["Audio mixer...", () => askDialog({ title: "Error", message: 'Failed to execute command "pavucontrol".',
      detail: "Failed to execute child process “pavucontrol” (No such file or directory)", buttons: [["Close", null]] })]]);
    if (!menu) return;
    const row = document.createElement("div");
    row.className = "menu-scale";
    const image = document.createElement("img");
    image.alt = "";
    const slider = document.createElement("input");
    Object.assign(slider, { type: "range", min: "0", max: String(VOLUME_MAX), step: "1", value: String(volume) });
    slider.setAttribute("aria-label", "Volume");
    const knob = switchKnob(!muted);
    knob.setAttribute("role", "switch");
    knob.setAttribute("aria-label", "Sound");
    knob.tabIndex = 0;
    const draw = () => {
      image.src = volumeIcon();
      knob.classList.toggle("is-on", !muted);
      knob.setAttribute("aria-checked", String(!muted));
      slider.value = String(volume);
    };
    slider.addEventListener("input", () => { setVolume(Number(slider.value)); draw(); });
    row.addEventListener("wheel", (wheel) => { wheel.preventDefault(); setVolume(volume - Math.sign(wheel.deltaY) * VOLUME_STEP); draw(); }, { passive: false });
    const toggle = () => { muted = !muted; showVolume(); draw(); };
    knob.addEventListener("click", toggle);
    knob.addEventListener("keydown", (key) => { if (key.key === " " || key.key === "Enter") { key.preventDefault(); toggle(); } });
    row.append(image, slider, knob);
    menu.prepend(row, document.createElement("hr"));
    draw();
  }

  // xfce4-power-manager's panel plugin (power-manager-button.c). With no battery and no backlight its menu is
  // Presentation mode, with a switch, and Settings.... The settings program is not part of this desktop, so that item
  // is greyed out, as Notification settings… is.
  let presentationMode = false;
  function openPowerMenu(event) {
    const menu = openTrayMenu(event, [
      ["Presentation mode", () => { presentationMode = !presentationMode; }],
      "-",
      ["Settings...", () => {}, null, false],
    ]);
    if (!menu) return;
    menu.querySelector("button").append(switchKnob(presentationMode));
  }

  // The panel clock's calendar: Sunday first, as GTK's calendar is for en_US, with month arrows.
  let calendarOffset = 0;
  function renderCalendar() {
    const today = new Date();
    const shown = new Date(today.getFullYear(), today.getMonth() + calendarOffset, 1);
    const days = new Date(shown.getFullYear(), shown.getMonth() + 1, 0).getDate();
    const offset = shown.getDay();
    const isThisMonth = calendarOffset === 0;
    let cells = "";
    for (let i = 0; i < offset; i++) cells += "<td></td>";
    for (let d = 1; d <= days; d++) {
      cells += `<td class="${isThisMonth && d === today.getDate() ? "is-today" : ""}">${d}</td>`;
      if ((offset + d) % 7 === 0) cells += "</tr><tr>";
    }
    const monthName = shown.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    $("calendar").innerHTML = `<h3><button type="button" data-month="-1" aria-label="Previous month">${svgUse("back")}</button><span>${monthName}</span>`
      + `<button type="button" data-month="1" aria-label="Next month">${svgUse("forward")}</button></h3>`
      + `<table><thead><tr><th>Su</th><th>Mo</th><th>Tu</th><th>We</th><th>Th</th><th>Fr</th><th>Sa</th></tr></thead><tbody><tr>${cells}</tr></tbody></table>`;
  }
  $("calendar").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-month]");
    if (!button) return;
    event.stopPropagation();
    calendarOffset += Number(button.dataset.month);
    renderCalendar();
  });

  const POPUPS = [["menu", "menu-button"], ["places-menu", "places-button"], ["calendar", "clock"]];

  // Returns whether anything was open, so a keyboard close can hand focus back to the window underneath.
  function closeMenus() {
    let wasOpen = !$("context-menu").hidden;
    trayMenuOf = null;
    for (const [menuId, buttonId] of POPUPS) {
      if (!$(menuId).hidden) wasOpen = true;
      $(menuId).hidden = true;
      $(buttonId).setAttribute("aria-expanded", "false");
    }
    $("context-menu").hidden = true;
    for (const holder of document.querySelectorAll(".menubar > div")) {
      if (holder.classList.contains("is-open")) wasOpen = true;
      holder.classList.remove("is-open");
      holder.querySelector("ul").hidden = true;
    }
    for (const menu of document.querySelectorAll(".find-menu:not([hidden])")) {
      menu.hidden = true;
      wasOpen = true;
    }
    return wasOpen;
  }

  function togglePopup(menuId, buttonId) {
    const open = $(menuId).hidden;
    closeMenus();
    if (!open) { focusTopWindow(); return; }
    if (menuId === "menu") {
      $("menu-search").value = "";
      currentCategory = "Favorites";
      renderMenu();
    }
    if (menuId === "places-menu") renderPlaces();
    if (menuId === "calendar") { calendarOffset = 0; renderCalendar(); }
    $(menuId).hidden = false;
    $(buttonId).setAttribute("aria-expanded", "true");
    if (menuId === "menu") $("menu-search").focus();
  }

  // One save at a time: a save asked for during another (power off during an automatic save) waits for it.
  async function save() {
    // Mid-restart the machine is between kernels; the save made just before the restart stands.
    if (!emulator || !manifest || !loaded || rebooting) return false;
    if (!saving) saving = writeMachine().finally(() => { saving = null; });
    return saving;
  }

  let persistAsked = false;
  // Why the last save failed, for the screens that replace the desktop (power card, restart) and so hide its notices.
  let lastSaveError = "";
  async function writeMachine() {
    const counted = changes;
    try {
      // What programs wrote but the kernel still holds goes to the files first, so the saved files are whole.
      await mux.sync(1500);
      const state = await emulator.save_state();
      const blob = await gzip(state);
      await writeSaved({ version: manifest.version, savedAt: Date.now(), blob });
      if (earlierToDrop) {
        const version = earlierToDrop;
        earlierToDrop = null;
        await dropEarlier(version).catch(() => {});
      }
      if (!persistAsked && navigator.storage && navigator.storage.persist) {
        persistAsked = true;
        navigator.storage.persist().catch(() => {});
      }
      savedChanges = counted;
      return true;
    } catch (error) {
      lastSaveError = error && error.name === "QuotaExceededError" ? "Could not save: the browser is out of space." : "Could not save: this browser blocked storage.";
      notify(lastSaveError, { critical: true });
      return false;
    }
  }

  function closeAllWindows() {
    for (const win of [...windows.values()]) closeWindow(win);
    terminals.clear();
    // Every shell in the machine ends, the one kept ready with them; the next session starts its own.
    mux.closeAll();
    spare = null;
    clearTimeout(spareTimer);
  }

  // Leaving the session from the panel asks each window first, as xfce4-session asks running programs: an editor with
  // unsaved text can cancel the logout. Power commands typed in a terminal end programs without asking, as on Kali.
  async function closeAllWindowsAsking() {
    for (const win of [...windows.values()]) {
      if (!windows.has(win.id) || !win.beforeClose) continue;
      if (!(await win.beforeClose())) return false;
    }
    closeAllWindows();
    return true;
  }

  // The panel's Log Out button opens xfce4-session's logout dialog (xfsm-logout-dialog.c): "Log out kali", a row of Log Out, Restart and Shut Down, and
  // Cancel. Suspend, Hibernate and Switch User show only where the system can do them, and this machine cannot.
  function askLogOut() {
    const existing = [...windows.values()].find((w) => w.kind === "logout");
    if (existing) { focusWindow(existing); return Promise.resolve(null); }
    return new Promise((resolve) => {
      const body = document.createElement("div");
      body.className = "window-body dialog logout";
      body.innerHTML = `<p class="logout-title">Log out kali</p><hr>
        <div class="logout-row">
          <button type="button" data-choice="logout"><img src="${icon("system-log-out")}" alt=""><span>Log Out</span></button>
          <button type="button" data-choice="restart">${svgUse("restart")}<span>Restart</span></button>
          <button type="button" data-choice="shutdown">${svgUse("power")}<span>Shut Down</span></button>
        </div>
        <div class="dialog-buttons"><button type="button" class="secondary" data-choice="">Cancel</button></div>`;
      let answered = false;
      const win = createWindow({ title: "Log Out", iconName: "system-log-out", body, width: 420, height: 230, dialog: true,
        onClose: () => { if (!answered) resolve(null); } });
      win.kind = "logout";
      win.el.style.height = "auto";
      const finish = (value) => { answered = true; closeWindow(win); resolve(value || null); };
      win.cancel = () => finish(null);
      body.addEventListener("click", (event) => {
        const button = event.target.closest("button[data-choice]");
        if (button) finish(button.dataset.choice);
      });
      win.onFocus = () => body.querySelector('[data-choice="logout"]').focus();
      body.querySelector('[data-choice="logout"]').focus();
    });
  }

  async function logOut() {
    const choice = await askLogOut();
    if (!choice || !(await closeAllWindowsAsking())) return;
    if (choice === "logout") showLogin(false);
    else if (choice === "restart") rebootMachine();
    else shutDown();
  }

  // poweroff, shutdown or systemctl poweroff inside the machine: the session ends at once and the screen goes black,
  // as a VM's does, then the machine is saved and is off. Saving takes seconds (more on a slow computer); with the
  // desktop still up meanwhile, Shut Down looked as if it had done nothing.
  async function shutDown() {
    if (stopping) return;
    stopping = true;
    closeAllWindows();
    show("halt");
    const saved = await save();
    stopping = false;
    clearInterval(cpuTimer);
    cpuTimer = null;
    loaded = false;
    await destroyMachine(emulator);
    emulator = null;
    show("power");
    $("power-button").disabled = false;
    setStatus(saved ? "" : `${lastSaveError} The changes made since the last save are lost.`, !saved);
    showResetIfSaved();
  }

  // reboot inside the machine (or Restart on the panel or greeter): save what is there, then the machine really
  // restarts (kexec in kali-term-mux) while GRUB shows; the login comes back when the restarted machine reports ready.
  async function rebootMachine() {
    if (rebooting || stopping) return;
    stopping = true;
    // As with Shut Down: black at once, then the save, then GRUB.
    closeAllWindows();
    show("halt");
    if (!(await save())) notifyLater(`${lastSaveError} The changes made before the restart may be lost.`);
    stopping = false;
    rebooting = true;
    showGrub();
    clearTimeout(bootTimer);
    bootTimer = setTimeout(() => { if (rebooting) bootFailed("The machine did not restart."); }, BOOT_STALL_MS * 2);
    mux.reboot();
  }

  // Reset sits on the power card, outside the machine, as a VM manager's controls sit outside the guest. It asks first.
  async function showResetIfSaved() {
    let saved = null;
    try { saved = await readSaved(); } catch { /* storage blocked: nothing to reset */ }
    $("power-reset").hidden = !saved;
  }
  $("reset-button").addEventListener("click", () => {
    $("reset-button").hidden = true;
    $("reset-confirm").hidden = false;
  });
  $("reset-no").addEventListener("click", () => {
    $("reset-confirm").hidden = true;
    $("reset-button").hidden = false;
  });
  $("reset-yes").addEventListener("click", async () => {
    try {
      await deleteSaved();
      setStatus("The saved machine was deleted. Power on starts a fresh one.");
    } catch {
      setStatus("The saved machine could not be deleted: this browser blocked storage.", true);
    }
    $("power-reset").hidden = true;
    $("reset-confirm").hidden = true;
    $("reset-button").hidden = false;
  });

  // xfce4-appfinder (Alt+F3): every application, filtered as you type; Enter or a double-click starts one, and text
  // that matches none runs as a command.
  function openAppFinder() {
    const existing = [...windows.values()].find((w) => w.kind === "appfinder");
    if (existing) { focusWindow(existing); return; }
    const body = document.createElement("div");
    body.className = "window-body appfinder";
    body.innerHTML = `<input type="search" placeholder="Application or command" aria-label="Application or command"><ul></ul>`;
    const input = body.querySelector("input");
    const list = body.querySelector("ul");
    const win = createWindow({ title: "Application Finder", iconName: "view-app-grid", body, width: 420, height: 460 });
    win.kind = "appfinder";
    const launch = (app) => { closeWindow(win); remember(app.name); app.act(); };
    const draw = () => {
      const query = input.value.trim().toLowerCase();
      list.textContent = "";
      const apps = APPS.filter((a) => a.name.toLowerCase().includes(query)).sort((a, b) => a.name.localeCompare(b.name));
      apps.forEach((app, i) => {
        const li = document.createElement("li");
        const button = document.createElement("button");
        button.type = "button";
        button.classList.toggle("is-selected", i === 0);
        button.innerHTML = `<img src="${icon(app.icon)}" alt="">`;
        button.append(document.createTextNode(app.name));
        button.addEventListener("dblclick", () => launch(app));
        button.addEventListener("keydown", (event) => { if (event.key === "Enter") { event.preventDefault(); launch(app); } });
        li.append(button);
        list.append(li);
      });
      return apps;
    };
    input.addEventListener("input", draw);
    input.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      const first = draw()[0];
      const command = input.value.trim();
      if (first) launch(first);
      else if (command) { closeWindow(win); openTerminal({ kind: "run", command }); }
    });
    win.onFocus = () => input.focus();
    draw();
    input.focus();
  }

  // xfrun4 (Alt+F2): the programs this desktop has open in their windows; anything else runs in a terminal.
  async function runProgram() {
    const typed = await askDialog({ title: "Application Finder", message: "Run a program:", input: "", single: true, buttons: [["Close", null], ["Launch", true]] });
    const command = typed?.trim();
    if (!command) return;
    const [program, ...rest] = command.split(/\s+/);
    const argument = rest.join(" ");
    // exo-open --launch WebBrowser is what the Web Browser launcher runs, so it ends the same way.
    if (program === "exo-open" && argument.includes("--launch WebBrowser")) launchWebBrowser();
    else if (["qterminal", "x-terminal-emulator", "xfce4-terminal", "exo-open"].includes(program) && !argument.includes("--launch FileManager")) openTerminal();
    else if (program === "thunar" || argument.includes("--launch FileManager")) openFiles(argument && program === "thunar" ? resolveUserPath(argument, HOME) : HOME);
    else if (program === "mousepad") openEditor(argument ? resolveUserPath(argument, HOME) : null);
    else openTerminal({ kind: "run", command });
  }

  const activeWindow = () => [...windows.values()].find((w) => w.el.classList.contains("is-active") && !w.el.hidden) || null;

  function moveToWorkspace(win, number) {
    if (!win || win.isDialog || number < 1 || number > 4) return;
    win.workspace = number;
    if (win.dialog) win.dialog.workspace = number;
    switchWorkspace(number);
    focusWindow(win);
  }

  // xfwm4's tiling: half the screen on one side.
  function tile(win, side) {
    if (!win || win.isDialog) return;
    const a = desktopArea();
    if (!win.maximised) win.restore = placeOf(win.el);
    win.maximised = false;
    win.el.classList.remove("is-maximized");
    Object.assign(win.el.style, { left: side === "left" ? "0px" : `${Math.floor(a.width / 2)}px`, top: `${a.top}px`,
      width: `${Math.ceil(a.width / 2)}px`, height: `${a.height}px` });
    win.onResize?.();
  }

  const actions = {
    terminal: () => launchTerminal(terminalLauncher[0]),
    browser: launchWebBrowser,
    rootterminal: openRootTerminal,
    editor: () => openEditor(),
    files: () => openFiles(),
    trash: () => openFiles(TRASH),
    root: () => openFiles("/"),
    home: () => openFiles(HOME),
    logout: logOut,
    lock: () => showLogin(true),
    showdesktop: showDesktop,
    run: runProgram,
  };

  // Xfce's default shortcuts in Kali (kali-themes xfce4-keyboard-shortcuts.xml), where a browser lets the page have
  // them. AltGr arrives as Ctrl+Alt, so AltGr+L typing "ł" on a Polish layout must not lock the screen.
  document.addEventListener("keydown", (event) => {
    if ($("desktop").hidden) return;
    const k = event.code;
    const ctrlAlt = event.ctrlKey && event.altKey && !event.getModifierState("AltGraph");
    // On a Mac the Meta key is Command, which the visitor uses for the browser and for text (Cmd+Left, Cmd+R), so it
    // is never taken as the Super key there.
    const superKey = !IS_MAC && event.metaKey && !event.ctrlKey && !event.altKey;
    const win = activeWindow();
    let act = null;
    if (ctrlAlt && event.shiftKey && k === "KeyT") act = actions.rootterminal;
    // Kali binds these to the terminal emulator itself, not to the panel launcher, whose first item can change.
    else if ((ctrlAlt || superKey) && k === "KeyT") act = () => openTerminal();
    else if ((ctrlAlt && k === "KeyF") || (superKey && (k === "KeyE" || k === "KeyF"))) act = actions.files;
    else if ((event.altKey && !event.ctrlKey && k === "F1") || (event.ctrlKey && !event.altKey && !event.shiftKey && k === "Escape")) {
      act = () => togglePopup("menu", "menu-button");
    } else if ((event.altKey && !event.ctrlKey && k === "F2") || (superKey && k === "KeyR")) act = actions.run;
    else if (event.altKey && !event.ctrlKey && k === "F3") act = openAppFinder;
    else if ((superKey && k === "KeyD") || (ctrlAlt && k === "KeyD")) act = showDesktop;
    else if ((ctrlAlt && k === "KeyL") || (superKey && k === "KeyL")) act = actions.lock;
    else if (ctrlAlt && k === "Delete") act = actions.logout;
    else if (ctrlAlt && !event.shiftKey && /^Digit[1-4]$/.test(k)) act = () => switchWorkspace(Number(k.slice(5)));
    else if (ctrlAlt && !event.shiftKey && k === "ArrowLeft") act = () => switchWorkspace(Math.max(1, workspace - 1));
    else if (ctrlAlt && !event.shiftKey && k === "ArrowRight") act = () => switchWorkspace(Math.min(4, workspace + 1));
    else if (ctrlAlt && k === "Home") act = () => moveToWorkspace(win, workspace - 1);
    else if (ctrlAlt && k === "End") act = () => moveToWorkspace(win, workspace + 1);
    else if (event.altKey && !event.ctrlKey && k === "F11" && win && !win.isDialog) act = () => win.toggleFullscreen();
    // xfwm4's popup_menu_key: the window menu at the window's top left corner. It is the way to Leave Fullscreen
    // with the title bar and the panel out of sight.
    else if (event.altKey && !event.ctrlKey && k === "Space" && win) act = () => openWindowMenu(win, Math.max(0, win.el.offsetLeft), Math.max(0, win.el.offsetTop) + (win.fullscreen ? 0 : 28));
    else if (superKey && k === "ArrowUp" && win && !win.isDialog) act = () => { if (!win.maximised) win.toggleMax(); };
    else if (superKey && k === "ArrowDown" && win && !win.isDialog) act = () => minimise(win);
    else if (superKey && k === "ArrowLeft") act = () => tile(win, "left");
    else if (superKey && k === "ArrowRight") act = () => tile(win, "right");
    else if (k === "Escape") {
      // An Esc that closes a menu ends there, as it does on a desktop, where the open menu has the keyboard. Left to
      // go on, it reached the terminal in front as well, and the shell took the next letter typed as an Esc
      // combination: "clear" arrived as "lear".
      if (closeMenus()) {
        event.preventDefault();
        event.stopPropagation();
        focusTopWindow();
        return;
      }
      // Esc cancels a dialog, as in GTK.
      if (win?.isDialog && win.cancel) act = win.cancel;
    }
    if (!act) return;
    event.preventDefault();
    event.stopPropagation();
    act();
  }, true);

  // The greeter's indicator menus (lightdm-gtk-greeter.conf in Kali: ~host;~spacer;~session;~layout;~a11y;~clock;~power).
  function greeterMenu(button, items) {
    const rect = button.getBoundingClientRect();
    const menu = $("greeter-menu");
    menu.textContent = "";
    fillMenu(menu, items);
    menu.hidden = false;
    menu.style.left = `${Math.min(rect.left, window.innerWidth - menu.offsetWidth - 4)}px`;
    menu.style.top = `${rect.bottom + 2}px`;
  }
  async function greeterPower(action) {
    $("greeter-menu").hidden = true;
    const restart = action === "restart";
    const ok = await greeterConfirm(restart ? "Restart" : "Shut Down",
      `Are you sure you want to close all programs and ${restart ? "restart" : "shut down"} the computer?`);
    if (!ok) return;
    if (restart) rebootMachine();
    else shutDown();
  }
  // The greeter's power prompt sits on the login screen itself (lightdm-gtk-greeter show_power_prompt).
  function greeterConfirm(title, text) {
    return new Promise((resolve) => {
      const box = $("greeter-prompt");
      box.querySelector("h2").textContent = title;
      box.querySelector("p").textContent = text;
      box.querySelector("[data-answer=yes]").textContent = title;
      box.hidden = false;
      $("login-form").hidden = true;
      const answer = (value) => {
        box.hidden = true;
        $("login-form").hidden = false;
        box.onclick = null;
        resolve(value);
        if (!value) $("login-pass").focus();
      };
      box.onclick = (event) => {
        const which = event.target.closest("[data-answer]")?.dataset.answer;
        if (which) answer(which === "yes");
      };
      box.querySelector("[data-answer=yes]").focus();
    });
  }
  $("greeter-session").addEventListener("click", (event) => {
    event.stopPropagation();
    greeterMenu(event.currentTarget, [["Xfce Session", () => { $("greeter-menu").hidden = true; }, null]]);
  });
  $("greeter-a11y").addEventListener("click", (event) => {
    event.stopPropagation();
    const toggle = (cls) => () => { $("login").classList.toggle(cls); $("greeter-menu").hidden = true; };
    greeterMenu(event.currentTarget, [
      [`${tick($("login").classList.contains("is-large"))}Large Font`, toggle("is-large")],
      [`${tick($("login").classList.contains("is-contrast"))}High Contrast`, toggle("is-contrast")],
      ["On Screen Keyboard", () => {}, null, false],
    ]);
  });
  $("greeter-power").addEventListener("click", (event) => {
    event.stopPropagation();
    greeterMenu(event.currentTarget, [
      ["Suspend", () => {}, null, false],
      ["Hibernate", () => {}, null, false],
      ["Restart...", () => greeterPower("restart")],
      ["Shut Down...", () => greeterPower("shutdown")],
    ]);
  });
  $("login").addEventListener("click", (event) => { if (!event.target.closest("#greeter-menu")) $("greeter-menu").hidden = true; });

  $("power-button").addEventListener("click", powerOn);
  $("boot-retry").addEventListener("click", () => restartMachine(false));
  // Start fresh deletes the saved machine, so the first press says so and only a second press does it.
  $("boot-fresh").addEventListener("click", () => {
    if ($("boot-fresh-note").hidden) {
      $("boot-fresh-note").hidden = false;
      return;
    }
    $("boot-fresh-note").hidden = true;
    restartMachine(true);
  });
  $("login-form").addEventListener("submit", logIn);
  $("login-cancel").addEventListener("click", cancelLogin);
  $("menu-button").addEventListener("click", (event) => { event.stopPropagation(); togglePopup("menu", "menu-button"); });
  $("places-button").addEventListener("click", (event) => { event.stopPropagation(); togglePopup("places-menu", "places-button"); });
  $("terminal-arrow").addEventListener("click", (event) => {
    openTrayMenu(event, terminalLauncher.map((item) => [item.name, () => launchTerminal(item), item.icon]));
  });
  $("notification-button").addEventListener("click", openNotificationMenu);
  $("network-button").addEventListener("click", openNetworkMenu);
  $("network-button").addEventListener("contextmenu", openNetworkOptions);
  $("volume-button").addEventListener("click", openVolumeMenu);
  $("volume-button").addEventListener("wheel", (event) => { event.preventDefault(); setVolume(volume - Math.sign(event.deltaY) * VOLUME_STEP); }, { passive: false });
  $("volume-button").addEventListener("auxclick", (event) => {
    if (event.button !== 1) return;
    event.preventDefault();
    muted = !muted;
    showVolume();
  });
  $("power-manager-button").addEventListener("click", openPowerMenu);
  showNetworkState();
  showVolume();
  $("clock").addEventListener("click", (event) => { event.stopPropagation(); togglePopup("calendar", "clock"); });
  $("menu-search").addEventListener("input", renderMenu);
  $("menu-search").addEventListener("keydown", (event) => { if (event.key === "Enter") { event.preventDefault(); $("menu-apps").querySelector("button")?.click(); } });
  // A click on the panel, on a menu's item or on a menubar does not take the keyboard: on a desktop neither the panel
  // nor an open menu holds the window's keyboard focus, so what is typed next still goes to the window in front. The
  // browser would give the clicked button the focus instead, and then typing after a panel menu reached nothing, and
  // the first space typed pressed the panel button again. Stopping the press's default keeps the focus where it was;
  // the click still happens, with any mouse button (the network icon's other menu is on the right one). Fields
  // inside menus (the menu's search, the volume slider) take the focus as usual.
  document.addEventListener("mousedown", (event) => {
    if (event.target.closest(".panel button, .menu button, .menubar button")) event.preventDefault();
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".menu, .menubar")) closeMenus();
    if (!event.target.closest(".icon") && !justBanded()) {
      clearIconSelection();
      desktopSelection = new Set();
    }
  });
  let desktopBandBase = [];
  rubberBand($("desktop"), {
    starts: (event) => !event.target.closest(".window, .panel, .menu, .icon, .notices"),
    items: () => [...document.querySelectorAll("#desktop .icon")],
    begin: (adding) => { desktopBandBase = adding ? [...document.querySelectorAll("#desktop .icon.is-selected")] : []; },
    choose: (touched) => {
      const chosen = [];
      for (const one of document.querySelectorAll("#desktop .icon")) {
        const on = desktopBandBase.includes(one) !== touched.includes(one);
        one.classList.toggle("is-selected", on);
        if (on) chosen.push(one);
      }
      desktopSelection = new Set(chosen.map((one) => one.dataset.path).filter(Boolean));
    },
  });
  $("workspaces").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-workspace]");
    if (button) switchWorkspace(Number(button.dataset.workspace));
  });
  $("desktop").addEventListener("click", (event) => {
    const button = event.target.closest("button[data-open]");
    if (!button) return;
    closeMenus();
    actions[button.dataset.open]();
  });
  // The desktop's own right-click menu; text fields keep the browser's, so copy and paste still work there.
  $("desktop").addEventListener("contextmenu", (event) => {
    if (event.target.closest("textarea, input")) return;
    event.preventDefault();
    if (event.target.closest(".window, .panel, .menu, .icon")) return;
    const folder = `${HOME}/Desktop`;
    openContextMenu(event.clientX, event.clientY, [
      ["Open in New Window", () => openFiles(folder), "system-file-manager"],
      "-",
      ["Create Folder...", () => createItem(folder, "mkdir", "New Folder", "New Folder", null), "folder"],
      ["Create Document", documentMenu(folder, null), "text-x-generic"],
      "-",
      ["Open Terminal Here", () => openTerminal({ folder }), "utilities-terminal"],
      "-",
      ["Paste", () => paste(folder, null), null, Boolean(fileClipboard)],
    ]);
  });
  for (const desktopIcon of document.querySelectorAll(".icon[data-dblopen]")) {
    const folder = { trash: TRASH, root: "/", home: HOME }[desktopIcon.dataset.dblopen];
    desktopIcon.addEventListener("click", () => {
      clearIconSelection();
      desktopIcon.classList.add("is-selected");
    });
    desktopIcon.addEventListener("dblclick", () => actions[desktopIcon.dataset.dblopen]());
    desktopIcon.addEventListener("keydown", (event) => { if (event.key === "Enter") { event.preventDefault(); actions[desktopIcon.dataset.dblopen](); } });
    desktopIcon.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const items = [["Open", () => actions[desktopIcon.dataset.dblopen]()], ["Open in New Window", () => openFiles(folder)]];
      if (folder === TRASH) items.push("-", ["Empty Trash", () => emptyTrash(null)]);
      else items.push("-", ["Properties...", () => showProperties(folder, null)]);
      openContextMenu(event.clientX, event.clientY, items);
    });
    acceptDrop(desktopIcon, () => folder);
  }
  acceptDrop($("desktop"), () => `${HOME}/Desktop`, () => null, (event) => !event.target.closest(".window, .panel, .menu"));
  // Files made from a terminal appear on the desktop too, as xfdesktop's folder monitor shows them, and the editor in
  // front asks about its file when something else changed it, as Mousepad's file monitor does.
  setInterval(async () => {
    if (!loaded || rebooting || $("desktop").hidden) return;
    await mux.sync(1500);
    renderDesktopFiles();
    for (const ed of editorWindows) if (ed.win.el.classList.contains("is-active")) checkOnDisk(ed);
  }, 5000);
  // An open file manager follows its folder more closely: a file made in a terminal beside it shows within a moment,
  // as Thunar's folder monitor shows it. Only while one is open and in view, and one pass at a time.
  let followingFolders = false;
  let draggingFiles = false;
  document.addEventListener("dragstart", () => { draggingFiles = true; }, true);
  for (const type of ["dragend", "drop"]) document.addEventListener(type, () => { draggingFiles = false; }, true);
  setInterval(async () => {
    if (followingFolders || !loaded || rebooting || $("desktop").hidden || document.hidden) return;
    // A redraw would take the item under an open menu or under a drag away from it.
    if (!$("context-menu").hidden || draggingFiles || document.body.classList.contains("is-moving-window")) return;
    const open = [...fileViews].filter((view) => !view.win.minimised && view.win.workspace === workspace);
    if (!open.length) return;
    followingFolders = true;
    try {
      await mux.sync(1500);
      for (const view of open) await view.follow();
    } finally {
      followingFolders = false;
    }
  }, 1500);

  tickClocks();
  // Every second, so the minute turns over when the real one does.
  setInterval(tickClocks, 1000);
  loadManifest()
    .then(async (loadedManifest) => {
      manifest = loadedManifest;
      showResetIfSaved();
      // A machine saved from an earlier build cannot run on this one: the visitor hears it before powering on.
      let saved = null;
      try { saved = await readSaved(); } catch { /* storage blocked: nothing saved */ }
      if (saved && saved.version !== loadedManifest.version) {
        setStatus("This machine was updated since your last visit. Power on starts the new machine with the files from your home folder; other changes are not kept.");
      }
      // What a first visit downloads at power-on, measured by the build; files read later come on demand.
      $("power-size").textContent = `About ${mib(loadedManifest.downloadBytes || loadedManifest.stateBytes)} to download`;
      $("power-size").hidden = false;
      // Said before power on, and only while it is true: with the network switched off nothing leaves the machine.
      $("power-network").hidden = loadedManifest.network !== "fetch";
    })
    .catch(() => setStatus("Part of the machine could not be downloaded. Reload the page to try again.", true));
})();

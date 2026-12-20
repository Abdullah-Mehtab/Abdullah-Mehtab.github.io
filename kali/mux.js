// ABOUTME: The page's end of the terminal multiplexer (kali-src/rootfs/usr/local/sbin/kali-term-mux): frames
// ABOUTME: keystrokes, window sizes and requests onto serial line 0 and hands each terminal its own output.
(() => {
  // Frames: 0xA5, type, id, length (2 bytes, big-endian), check, payload; check = (type + id + length bytes + 0x5A) & 0xFF.
  const MAGIC = 0xa5;
  const TYPE = {
    OPEN: 1, DATA: 2, RESIZE: 3, CLOSE: 4, CLOSE_ALL: 5, READY: 6, SYNC: 7, ZONE: 8, EXITED: 9, SYNCED: 10,
    WRITE: 11, WROTE: 12, WRITE_END: 13, AUTH: 14, FILEOP: 15, AUTHED: 16, FILEDONE: 17, POWER: 18, REBOOT: 19,
    WRITE_ACK: 20, OPEN_APP: 21, POLKIT_ASK: 22, POLKIT_ANSWER: 23, POLKIT_RETRY: 24, POLKIT_DONE: 25, REFRESH: 26,
    NETWORK: 27, LINK: 28, LINKED: 29, READ: 30, FILE: 31, LIST: 32, LISTED: 33,
  };
  const CHUNK = 2048;
  // A save keeps at most this many frames unacknowledged. v86's serial port takes whatever is sent at once, but the
  // kernel's tty buffer behind it drops bytes when the reader falls behind, so the page waits for the box instead.
  const WINDOW = 8;
  // A half frame is dropped only after the guest itself has run this many instructions with no byte arriving. Wall
  // time alone is not enough: while the page's own thread is busy (a save copying the machine) the guest is paused.
  const STALE_INSTRUCTIONS = 20000000;
  const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  // CRC-32 as Python's zlib.crc32 computes it.
  function crc32(bytes) {
    let c = 0xffffffff;
    for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const check = (type, id, length) => (type + id + (length >> 8) + (length & 0xff) + 0x5a) & 0xff;

  class TerminalMux {
    // handlers: { data(id, bytes), exited(id), ready(), power(word), open(kind, path, extra), polkit(id, message, action),
    // polkitRetry(id), polkitDone(id) }. now() (wall milliseconds) and progress() (guest instructions run) are
    // injectable for tests.
    constructor(emulator, handlers, now = () => Date.now(), progress = () => emulator.get_instruction_counter()) {
      this.emulator = emulator;
      this.handlers = handlers;
      this.now = now;
      this.progress = progress;
      this.header = [];
      this.payload = null;
      this.need = 0;
      this.lastByte = 0;
      this.lastProgress = 0;
      this.nextRequest = 1;
      this.waiters = new Map();
      this.acks = new Map();
      // Answers that are data (FILE, LISTED) and may span many frames: key -> { need, parts, got, take }.
      this.streams = new Map();
      emulator.add_listener("serial0-output-byte", (byte) => this.receive(byte));
    }

    send(type, id, payload = new Uint8Array(0)) {
      const bytes = typeof payload === "string" ? encoder.encode(payload) : payload;
      for (let start = 0; start === 0 || start < bytes.length; start += CHUNK) {
        const part = bytes.subarray(start, start + CHUNK);
        const frame = new Uint8Array(6 + part.length);
        frame.set([MAGIC, type, id, part.length >> 8, part.length & 0xff, check(type, id, part.length)]);
        frame.set(part, 6);
        this.emulator.serial_send_bytes(0, frame);
      }
    }

    // kind: "shell", "root" or "run"; folder: where the shell starts (empty for home); command: for "run".
    // kind "spare": a shell started ahead of need at the lowest priority; the machine gives it a normal one at the
    // first resize or key sent to it, so the page always resizes a spare when a terminal takes it.
    open(id, cols, rows, kind = "shell", folder = "", command = "") {
      this.send(TYPE.OPEN, id, `${cols} ${rows} ${kind}\n${folder}\n${command}`);
    }

    write(id, data) { this.send(TYPE.DATA, id, data); }
    resize(id, cols, rows) { this.send(TYPE.RESIZE, id, `${cols} ${rows}`); }
    close(id) { this.send(TYPE.CLOSE, id); }
    closeAll() { this.send(TYPE.CLOSE_ALL, 0); }
    setZone(zone) { this.send(TYPE.ZONE, 0, zone); }
    // "fetch" when the page attached v86's fetch network, "off" when not; the box sets its nameserver and proxy to match.
    setNetwork(kind) { this.send(TYPE.NETWORK, 0, kind); }
    // The network card itself, as the applet's Disconnect and its way back do it: up gives eth0 its address and route,
    // down takes them. Resolves to an empty string, or the reason it failed.
    setLink(up, timeoutMs = 20000) {
      return this.request(TYPE.LINK, TYPE.LINKED, up ? "up" : "down", timeoutMs);
    }

    reboot() { this.send(TYPE.REBOOT, 0); }
    // The answer to a polkit request (POLKIT_ASK): the password typed, or null when the dialog was cancelled.
    polkitAnswer(id, password) { this.send(TYPE.POLKIT_ANSWER, id, password === null ? "cancel" : `password\n${password}`); }

    takeId() {
      const id = this.nextRequest;
      this.nextRequest = this.nextRequest % 250 + 1;
      return id;
    }

    // Requests that the box answers. Each resolves to the box's answer: an empty string for success, or the reason
    // it failed. A box that does not answer in time resolves to a failure too, never to success.
    request(type, replyType, payload, timeoutMs) {
      const id = this.takeId();
      return new Promise((resolve) => {
        const key = `${replyType}:${id}`;
        const timer = setTimeout(() => { this.waiters.delete(key); resolve("The machine did not answer."); }, timeoutMs);
        this.waiters.set(key, (text) => { clearTimeout(timer); this.waiters.delete(key); resolve(text); });
        this.send(type, id, payload);
      });
    }

    sync(timeoutMs = 5000) {
      return this.request(TYPE.SYNC, TYPE.SYNCED, "", timeoutMs).then((text) => text === "");
    }

    // Has the machine write out what it holds and forget its cached copies of files, after the page changed files
    // under it.
    refresh(timeoutMs = 15000) {
      return this.request(TYPE.REFRESH, TYPE.SYNCED, "", timeoutMs).then((text) => text === "");
    }

    // A file goes as WRITE frames of at most CHUNK bytes, each acknowledged by the box, and then WRITE_END with the
    // length and CRC-32 of everything sent, so the box saves it as one piece or refuses it. stallMs is how long the box
    // may go without acknowledging or answering, so a large file gets as long as it needs.
    // asRoot saves as root (an editor that "sudo mousepad" opened); otherwise the box saves as kali.
    writeFile(path, bytes, { asRoot = false, stallMs = 20000 } = {}) {
      const head = encoder.encode(`${path}\n`);
      const payload = new Uint8Array(head.length + bytes.length);
      payload.set(head);
      payload.set(bytes, head.length);
      const id = this.takeId();
      const frames = Math.ceil(payload.length / CHUNK);
      const key = `${TYPE.WROTE}:${id}`;
      return new Promise((resolve) => {
        let sent = 0;
        let acked = 0;
        let timer = null;
        const finish = (text) => {
          clearTimeout(timer);
          this.acks.delete(id);
          this.waiters.delete(key);
          resolve(text);
        };
        const arm = () => {
          clearTimeout(timer);
          timer = setTimeout(() => finish("The machine did not answer."), stallMs);
        };
        const pump = () => {
          while (sent < frames && sent - acked < WINDOW) {
            this.send(TYPE.WRITE, id, payload.subarray(sent * CHUNK, (sent + 1) * CHUNK));
            sent += 1;
          }
          if (acked === frames) this.send(TYPE.WRITE_END, id, `${payload.length} ${crc32(payload).toString(16)}${asRoot ? " root" : ""}`);
        };
        this.acks.set(id, () => { acked += 1; arm(); pump(); });
        this.waiters.set(key, finish);
        arm();
        pump();
      });
    }

    // su waits a few seconds after a wrong password (pam_faildelay), and a first run may still be reading its files.
    checkPassword(user, password) {
      return this.request(TYPE.AUTH, TYPE.AUTHED, `${user}\n${password}`, 60000);
    }

    // A request the box answers with data: "ok <length>" and a newline, then that many bytes over as many frames as
    // they take, or "error <reason>". Resolves to { bytes } or { error }; a box that goes quiet for stallMs between
    // frames is an error too, never an empty answer.
    requestData(type, replyType, payload, stallMs = 20000) {
      const id = this.takeId();
      const key = `${replyType}:${id}`;
      return new Promise((resolve) => {
        let timer = null;
        const finish = (answer) => { clearTimeout(timer); this.streams.delete(key); resolve(answer); };
        const arm = () => { clearTimeout(timer); timer = setTimeout(() => finish({ error: "The machine did not answer." }), stallMs); };
        const stream = { need: null, parts: [], got: 0 };
        stream.take = (bytes) => {
          arm();
          let part = bytes;
          if (stream.need === null) {
            const end = bytes.indexOf(10);
            const head = decoder.decode(end === -1 ? bytes : bytes.subarray(0, end));
            if (!head.startsWith("ok ")) { finish({ error: head.startsWith("error ") ? head.slice(6) || "error" : "The machine's answer could not be read." }); return; }
            stream.need = Number(head.slice(3));
            if (!Number.isInteger(stream.need) || stream.need < 0 || end === -1) { finish({ error: "The machine's answer could not be read." }); return; }
            part = bytes.subarray(end + 1);
          }
          stream.parts.push(part);
          stream.got += part.length;
          if (stream.got < stream.need) return;
          const whole = new Uint8Array(stream.got);
          let at = 0;
          for (const piece of stream.parts) { whole.set(piece, at); at += piece.length; }
          finish(stream.got === stream.need ? { bytes: whole } : { error: "The machine's answer could not be read." });
        };
        this.streams.set(key, stream);
        arm();
        this.send(type, id, payload);
      });
    }

    // A file's bytes, read by the box as kali, or as root for a program root started. For files the page cannot
    // read out of v86's filesystem itself: those in /tmp, /run, /dev, /proc and /sys, which live in the box's memory.
    readFile(path, asRoot = false) {
      return this.requestData(TYPE.READ, TYPE.FILE, `${path}\n${asRoot ? "root" : ""}`);
    }

    // What a folder holds, asked of the box: { self, entries }, each [name, mode, size, modified, uid, gid, link
    // target or null], or { error }.
    async list(path, asRoot = false) {
      const answer = await this.requestData(TYPE.LIST, TYPE.LISTED, `${path}\n${asRoot ? "root" : ""}`);
      if (answer.error) return answer;
      try {
        const listing = JSON.parse(decoder.decode(answer.bytes));
        if (!Array.isArray(listing.self) || !Array.isArray(listing.entries)) throw new Error("shape");
        return listing;
      } catch {
        return { error: "The machine's answer could not be read." };
      }
    }

    // op: mkdir, touch, rename (from, to), copy, move and link (from, to), trash, restore, emptytrash or delete. flags: words,
    // "replace" to overwrite and "root" to do it as root (root's file manager), with root's own Trash.
    fileOp(op, first, second = "", flags = "") {
      return this.request(TYPE.FILEOP, TYPE.FILEDONE, `${op}\n${first}\n${second}\n${flags}`, 120000);
    }

    receive(byte) {
      const now = this.now();
      const progress = this.progress();
      // A frame left half-sent (a machine saved mid-frame, or a multiplexer that restarted) is dropped after a second
      // of silence that the guest also lived through.
      if ((this.payload || this.header.length) && now - this.lastByte > 1000 && progress - this.lastProgress > STALE_INSTRUCTIONS) {
        this.header = [];
        this.payload = null;
      }
      this.lastByte = now;
      this.lastProgress = progress;
      if (this.payload) {
        this.payload[this.payload.length - this.need] = byte;
        if (--this.need === 0) this.deliver();
        return;
      }
      if (this.header.length === 0 && byte !== MAGIC) return;
      this.header.push(byte);
      if (this.header.length < 6) return;
      const [, type, id, hi, lo, sum] = this.header;
      const length = (hi << 8) | lo;
      if (sum !== check(type, id, length)) {
        // Not a frame after all: look for the next marker within what was read.
        const rest = this.header.slice(1);
        this.header = [];
        for (const b of rest) this.receive(b);
        return;
      }
      this.payload = new Uint8Array(length);
      this.need = length;
      if (length === 0) this.deliver();
    }

    deliver() {
      const [, type, id] = this.header;
      const payload = this.payload;
      this.header = [];
      this.payload = null;
      if (type === TYPE.DATA) this.handlers.data?.(id, payload);
      else if (type === TYPE.EXITED) this.handlers.exited?.(id);
      else if (type === TYPE.READY) this.handlers.ready?.();
      else if (type === TYPE.POWER) this.handlers.power?.(decoder.decode(payload));
      else if (type === TYPE.WRITE_ACK) this.acks.get(id)?.();
      else if (type === TYPE.OPEN_APP) this.handlers.open?.(...decoder.decode(payload).split("\n"));
      // The message, then the action's name on a second line.
      else if (type === TYPE.POLKIT_ASK) this.handlers.polkit?.(id, ...decoder.decode(payload).split("\n"));
      else if (type === TYPE.FILE || type === TYPE.LISTED) this.streams.get(`${type}:${id}`)?.take(payload);
      else if (type === TYPE.POLKIT_RETRY) this.handlers.polkitRetry?.(id);
      else if (type === TYPE.POLKIT_DONE) this.handlers.polkitDone?.(id);
      else this.waiters.get(`${type}:${id}`)?.(decoder.decode(payload));
    }
  }

  if (typeof window !== "undefined") window.TerminalMux = TerminalMux;
  if (typeof module !== "undefined") module.exports = { TerminalMux, TYPE, check, crc32 };
})();

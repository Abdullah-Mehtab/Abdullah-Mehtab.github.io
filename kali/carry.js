// ABOUTME: Reads the visitor's own files (/home/kali and /root) out of a machine saved by an earlier build, so a
// ABOUTME: machine update starts the new build with them instead of losing them. kali.js writes them into the new machine.
(function () {
  "use strict";

  // v86 0.5.473's saved state (src/state.js): a 16-byte header (magic, format version 6, total length, info length),
  // the info as JSON, then the binary buffers it names, each 4-byte aligned. The 9p filesystem is the Virtio9p
  // device's slot 9 inside CPU slot 45, as FS.prototype.get_state lays it out: [0] the inodes, [2] the file contents
  // the machine wrote, as [inode id, buffer]. A file it never wrote has no contents there, only the name of its
  // file under machine/flat/ (status 2, "on storage").
  const MAGIC = 0x86768676;
  const STATE_VERSION = 6;
  const S_IFMT = 0xf000;
  const S_IFDIR = 0x4000;
  const S_IFREG = 0x8000;
  const S_IFLNK = 0xa000;
  const STATUS_ON_STORAGE = 2;

  // Returns the entries under each root, folders before what they hold: { path, kind, mode, uid, gid, atime, mtime }
  // with kind "dir", "link" (target), "file" (bytes, a copy) or "stored" (hash, size: a file from the build the
  // machine never changed). Returns null when the state is not one this reader knows, so the caller fails closed.
  function savedFiles(state, roots = ["/home/kali", "/root"]) {
    if (!(state instanceof Uint8Array) || state.length < 16) return null;
    const head = new DataView(state.buffer, state.byteOffset, 16);
    if (head.getUint32(0, true) !== MAGIC || head.getInt32(4, true) !== STATE_VERSION) return null;
    const infoLength = head.getInt32(12, true);
    let info;
    try {
      info = JSON.parse(new TextDecoder().decode(state.subarray(16, 16 + infoLength)));
    } catch {
      return null;
    }
    const fs = info?.state?.[45]?.[9];
    if (!Array.isArray(fs) || !Array.isArray(fs[0]) || !Array.isArray(fs[2]) || !Array.isArray(info.buffer_infos)) return null;
    const inodes = fs[0];
    const blocks = (16 + infoLength + 3) & ~3;
    const contents = new Map(fs[2].map(([id, ref]) => [Number(id), ref]));
    const bytesOf = (ref, size) => {
      const where = info.buffer_infos[ref?.buffer_id];
      if (!where) throw new Error("missing buffer");
      return state.slice(blocks + where.offset, blocks + where.offset + Math.min(size, where.length));
    };
    const childOf = (id, name) => inodes[id]?.[1]?.find?.((pair) => pair[0] === name)?.[1];
    const entries = [];
    const walk = (id, path) => {
      for (const [name, child] of inodes[id][1]) {
        if (name === "." || name === "..") continue;
        const inode = inodes[child];
        if (!Array.isArray(inode)) continue;
        const [mode, detail, , status, size, uid, gid, , , atime, mtime] = inode;
        const entry = { path: `${path}/${name}`, mode, uid, gid, atime, mtime };
        const type = mode & S_IFMT;
        if (type === S_IFDIR) {
          entries.push({ ...entry, kind: "dir" });
          walk(child, entry.path);
        } else if (type === S_IFLNK) {
          entries.push({ ...entry, kind: "link", target: detail });
        } else if (type === S_IFREG) {
          if (contents.has(child)) entries.push({ ...entry, kind: "file", bytes: bytesOf(contents.get(child), size) });
          else if (status === STATUS_ON_STORAGE) entries.push({ ...entry, kind: "stored", hash: detail, size });
          else entries.push({ ...entry, kind: "file", bytes: new Uint8Array(0) });
        }
        // Sockets, devices and FIFOs belong to programs that are not running any more; they are left behind.
      }
    };
    try {
      for (const root of roots) {
        let id = 0;
        for (const part of root.split("/").filter(Boolean)) id = id === undefined ? undefined : childOf(id, part);
        if (id !== undefined && ((inodes[id]?.[0] ?? 0) & S_IFMT) === S_IFDIR) walk(id, root);
      }
    } catch {
      return null;
    }
    return entries;
  }

  const api = { savedFiles };
  if (typeof module !== "undefined") module.exports = api;
  else window.KaliCarry = api;
})();

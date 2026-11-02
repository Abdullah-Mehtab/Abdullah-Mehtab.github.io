// ABOUTME: The /kali box's network rules on the page: DNS over HTTPS, and ports and pings to other hosts asked of the visitor's
// ABOUTME: browser, in place of v86's invented answers (every port 80 open, every other port closed, every ping and ARP answered).
//
// A page cannot send raw packets. What it can do is ask the browser to connect to https://host:port and see whether an
// answer came back, which tells "open, speaks HTTPS" apart from everything else. So for any host other than the gateway:
//   - TCP: a SYN gets a SYN-ACK only when the browser reached https://host:port; otherwise no reply, which nmap calls
//     "filtered" (something stopped its probe: here the browser did). Closed ports, open ports running something other
//     than HTTPS, and ports the browser refuses outright cannot be told apart, so none of them is called open or closed.
//   - ping: a reply when the host sent anything back to the browser on 443 or 80, after that request's time. This is
//     web reachability, not ICMP: a host that drops ICMP but serves the web replies, one with no web server does not.
//   - ARP: only the gateway answers, as the one other machine on the box's network.
//   - DNS: answered here over DNS-over-HTTPS (Cloudflare, then Google if that fails), for the gateway or any public
//     server; a server on a private address gets no answer, as it would not on a VM's NAT network.
// The gateway (10.0.2.2) is otherwise left to v86: its port 80 is the fetch proxy, which is true.
// The browser needs the host's name for HTTPS (certificates name hosts, not addresses), so names are learned from the
// box's own DNS answers. An address the box never looked up is probed by address, and most HTTPS servers' certificates
// do not name their address, so scanning by address alone finds fewer open ports than scanning by name.
// Every request the page makes leaves without a Referer, so a scanned host's logs do not name this site.
(function () {
  "use strict";

  const PROBE_MS = 8000;
  const PROBES_AT_ONCE = 32;
  const RESULT_MS = 60000;
  const RESULTS_KEPT = 4096;
  const PINGS_PER_HOST = 4;
  const REFUSED_MIN_MS = 10;
  // A scan of every port queues tens of thousands of probes; past these, the oldest names and the newest probes go.
  const NAMES_KEPT = 4096;
  const WAITING_KEPT = 4096;
  const DOH_SERVERS = ["https://cloudflare-dns.com/dns-query", "https://dns.google/dns-query"];
  const DOH_MS = 5000;

  // Addresses no public host has: private, shared, loopback, link-local, documentation, benchmark and multicast or
  // reserved. Nothing outside the gateway answers on them, and the browser must not be sent to the visitor's own network.
  const ipNumber = (b, at) => ((b[at] << 24) | (b[at + 1] << 16) | (b[at + 2] << 8) | b[at + 3]) >>> 0;
  const ipText = (b, at) => `${b[at]}.${b[at + 1]}.${b[at + 2]}.${b[at + 3]}`;
  const NOWHERE = [
    [0, 0, 0, 0, 8], [10, 0, 0, 0, 8], [100, 64, 0, 0, 10], [127, 0, 0, 0, 8], [169, 254, 0, 0, 16], [172, 16, 0, 0, 12],
    [192, 0, 0, 0, 24], [192, 0, 2, 0, 24], [192, 168, 0, 0, 16], [198, 18, 0, 0, 15], [198, 51, 100, 0, 24],
    [203, 0, 113, 0, 24], [224, 0, 0, 0, 3],
  ].map(([a, b, c, d, bits]) => [ipNumber([a, b, c, d], 0), bits]);
  const isNowhere = (n) => NOWHERE.some(([base, bits]) => ((n ^ base) >>> (32 - bits)) === 0);

  function checksum(bytes, start, end, initial = 0) {
    let sum = initial;
    for (let i = start; i < end; i += 2) sum += (bytes[i] << 8) | (i + 1 < end ? bytes[i + 1] : 0);
    while (sum >>> 16) sum = (sum & 0xffff) + (sum >>> 16);
    return ~sum & 0xffff;
  }

  // An Ethernet frame with an IPv4 packet from `src` to `dst` (4-byte arrays) carrying `payload`.
  function ipFrame(macTo, macFrom, src, dst, proto, payload) {
    const f = new Uint8Array(34 + payload.length);
    f.set(macTo, 0);
    f.set(macFrom, 6);
    f[12] = 0x08;
    f[14] = 0x45;
    f[16] = (20 + payload.length) >> 8;
    f[17] = (20 + payload.length) & 0xff;
    f[18] = (Math.random() * 256) | 0;
    f[19] = (Math.random() * 256) | 0;
    f[20] = 0x40; // don't fragment
    f[22] = 64;
    f[23] = proto;
    f.set(src, 26);
    f.set(dst, 30);
    const sum = checksum(f, 14, 34);
    f[24] = sum >> 8;
    f[25] = sum & 0xff;
    f.set(payload, 34);
    return f;
  }

  function tcpSegment(src, dst, sport, dport, seq, ack, flags, options = []) {
    const length = 20 + options.length;
    const t = new Uint8Array(length);
    const v = new DataView(t.buffer);
    v.setUint16(0, sport);
    v.setUint16(2, dport);
    v.setUint32(4, seq >>> 0);
    v.setUint32(8, ack >>> 0);
    t[12] = (length / 4) << 4;
    t[13] = flags;
    v.setUint16(14, 64240);
    t.set(options, 20);
    const pseudo = new Uint8Array(12);
    pseudo.set(src, 0);
    pseudo.set(dst, 4);
    pseudo[9] = 6;
    pseudo[10] = length >> 8;
    pseudo[11] = length & 0xff;
    const sum = checksum(t, 0, length, ~checksum(pseudo, 0, 12) & 0xffff);
    v.setUint16(16, sum);
    return t;
  }

  // The question name and the IPv4 addresses in a DNS answer, or null.
  function dnsAnswers(b, at, end) {
    const name = (pos, depth = 0) => {
      const labels = [];
      while (pos < end && depth < 10) {
        const len = b[pos];
        if (len === 0) return [labels.join("."), pos + 1];
        if ((len & 0xc0) === 0xc0) return [[...labels, name(((len & 0x3f) << 8 | b[pos + 1]) + at, depth + 1)[0]].filter(Boolean).join("."), pos + 2];
        labels.push(String.fromCharCode(...b.subarray(pos + 1, pos + 1 + len)));
        pos += 1 + len;
      }
      return ["", end];
    };
    if (end - at < 12 || !(b[at + 2] & 0x80)) return null;
    const questions = b[at + 4] << 8 | b[at + 5];
    const answers = b[at + 6] << 8 | b[at + 7];
    if (questions !== 1) return null;
    let [question, pos] = name(at + 12);
    pos += 4;
    const addresses = [];
    for (let i = 0; i < answers && pos < end; i++) {
      pos = name(pos)[1];
      const type = b[pos] << 8 | b[pos + 1];
      const length = b[pos + 8] << 8 | b[pos + 9];
      if (type === 1 && length === 4) addresses.push(ipText(b, pos + 10));
      pos += 10 + length;
    }
    return { question: question.toLowerCase(), addresses };
  }

  // "open" when https://host:port answered; "refused" when the far host sent something back that was not HTTPS (a
  // reset, or another protocol), so the host is up but the port's state is unknown; "silent" when nothing came back.
  // Chrome rejects a no-cors fetch whose redirect mode is not "follow", so redirects are followed.
  function browserProbe(host, port) {
    const url = port === 443 ? `https://${host}/` : `https://${host}:${port}/`;
    const started = performance.now();
    return fetch(url, { mode: "no-cors", method: "HEAD", cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(PROBE_MS) })
      .then(() => "open", (error) => {
        if (error && (error.name === "TimeoutError" || error.name === "AbortError")) return "silent";
        // The browser refuses some requests itself, with no network at all: ports on its blocked list, or when it is
        // offline. Those fail within a millisecond or two; a failure that took a round trip came from the far host.
        return performance.now() - started >= REFUSED_MIN_MS && navigator.onLine !== false ? "refused" : "silent";
      });
  }

  // The DNS answer for a query (the DNS message as bytes), or null when no server answered. GET with the query in the
  // address is a request the browser sends without asking the server first (no CORS preflight).
  async function dohQuery(query) {
    const encoded = btoa(String.fromCharCode(...query)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    for (const server of DOH_SERVERS) {
      try {
        const response = await fetch(`${server}?dns=${encoded}`, { headers: { accept: "application/dns-message" },
          credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(DOH_MS) });
        if (response.ok) return new Uint8Array(await response.arrayBuffer());
      } catch {
        // The next server.
      }
    }
    return null;
  }

  function udpDatagram(src, dst, sport, dport, payload) {
    const length = 8 + payload.length;
    const u = new Uint8Array(length);
    const v = new DataView(u.buffer);
    v.setUint16(0, sport);
    v.setUint16(2, dport);
    v.setUint16(4, length);
    u.set(payload, 8);
    const pseudo = new Uint8Array(12);
    pseudo.set(src, 0);
    pseudo.set(dst, 4);
    pseudo[9] = 17;
    pseudo[10] = length >> 8;
    pseudo[11] = length & 0xff;
    v.setUint16(6, checksum(u, 0, length, ~checksum(pseudo, 0, 12) & 0xffff) || 0xffff);
    return u;
  }

  // Addresses v86's fetch network would reach on the visitor's own machine or network: "localhost" (v86 sends
  // http://<port>.external/ there) and private or reserved addresses written as numbers.
  function isLocalUrl(url) {
    let host;
    try { host = new URL(url).hostname.replace(/\.+$/, ""); } catch { return true; }
    // A name with no dot (router, a printer's name) is the visitor's own network's, as are .local, .lan and .home.arpa.
    if (!host.includes(".") || /\.(localhost|external|local|lan|internal|home\.arpa)$/.test(host) || host.startsWith("[")) return true;
    const parts = host.split(".");
    return parts.length === 4 && parts.every((p) => /^\d{1,3}$/.test(p)) && isNowhere(ipNumber(parts.map(Number), 0));
  }

  function attach(adapter, { probe = browserProbe, dns = dohQuery, now = () => Date.now() } = {}) {
    const deliver = adapter.send.bind(adapter);
    const toBox = adapter.receive.bind(adapter);
    const gateway = ipNumber(adapter.router_ip, 0);
    const names = new Map(); // address -> the name the box looked up
    const results = new Map(); // "address:port" -> { promise, at }
    let pruned = 0;
    const waiting = []; // probes over the limit, as functions that start them
    let running = 0;
    const pings = new Map(); // address -> pings being answered

    // Every web request the machine makes (kali-web-bridge, or a program at 10.0.2.2:80) goes through v86's fetch.
    // It leaves without a Referer or cookies, and never to the visitor's own machine or network.
    const fetchFor = adapter.fetch.bind(adapter);
    adapter.fetch = (url, options = {}) => isLocalUrl(url)
      ? Promise.reject(new TypeError("Failed to fetch"))
      : fetchFor(url, { ...options, credentials: "omit", referrerPolicy: "no-referrer" });

    const limited = (start) => new Promise((resolve) => {
      const go = () => {
        running++;
        let started;
        try { started = Promise.resolve(start()); } catch { started = Promise.resolve("silent"); }
        started.then(resolve, () => resolve("silent")).finally(() => {
          running--;
          if (waiting.length) waiting.shift()();
        });
      };
      if (running < PROBES_AT_ONCE) go();
      else if (waiting.length < WAITING_KEPT) waiting.push(go);
      else resolve("dropped");
    });
    // Only well-formed host names are kept: a DNS answer's name goes into a probe's URL, and a crafted one (such as
    // "127.0.0.1#.example") would otherwise point the probe somewhere else.
    const learn = (name, address) => {
      if (!/^[a-z0-9_]([a-z0-9_-]{0,62}\.)*[a-z0-9_-]{1,63}$/.test(name) || name.length > 253) return;
      names.delete(address);
      names.set(address, name);
      if (names.size > NAMES_KEPT) names.delete(names.keys().next().value);
    };
    const hostFor = (address) => names.get(address) || address;
    const portState = (address, port) => {
      const key = `${address}:${port}`;
      const known = results.get(key);
      if (known && now() - known.at < RESULT_MS) return known.promise;
      const promise = limited(() => probe(hostFor(address), port));
      // A full scan asks about tens of thousands of ports; answers past their time are dropped, at most once per
      // RESULT_MS so a fast scan does not walk the whole list for every port, and the page does not keep them all.
      if (results.size >= RESULTS_KEPT && now() - pruned >= RESULT_MS) {
        for (const [old, entry] of results) if (now() - entry.at >= RESULT_MS) results.delete(old);
        pruned = now();
      }
      results.set(key, { promise, at: now() });
      // A probe dropped for want of room was never asked, so it is not remembered: the next SYN asks again.
      promise.then((state) => { if (state === "dropped" && results.get(key)?.promise === promise) results.delete(key); });
      return promise;
    };

    // Whether the host answers at all, for ping: ports 443 and 80 at once, the first answer wins. By address, not name:
    // any answer will do (a certificate naming the host instead counts too), and the browser does not first try the
    // name's IPv6 addresses (seen taking four seconds, past nmap's wait). A refused port took two seconds on Windows,
    // so the port that is open usually answers first.
    const hostAnswers = (address) => new Promise((resolve) => {
      let left = 2;
      for (const port of [443, 80]) {
        limited(() => probe(address, port)).then((state) => {
          if (state === "open" || state === "refused") resolve(state);
          else if (--left === 0) resolve("silent");
        });
      }
    });

    // A DNS query from the box, answered over DNS-over-HTTPS from the server it asked; no answer when none came.
    const answerDns = (frame, at, macBox, src, dstBytes) => {
      const sport = frame[at] << 8 | frame[at + 1];
      const query = frame.slice(at + 8, 14 + (frame[16] << 8 | frame[17]));
      dns(query).then((answer) => {
        if (!answer || answer.length < 12) return;
        try {
          const found = dnsAnswers(answer, 0, answer.length);
          if (found) for (const address of found.addresses) learn(found.question, address);
        } catch {
          // An answer this cannot read still goes to the box; only the name is not learned.
        }
        toBox(ipFrame(macBox, adapter.router_mac, dstBytes, src, 17, udpDatagram(dstBytes, src, 53, sport, answer)));
      }, () => {});
    };

    adapter.send = (frame) => {
      const type = frame[12] << 8 | frame[13];
      if (type === 0x0806) {
        // ARP: v86 answers for any address on the network; only the gateway exists.
        if (ipNumber(frame, 38) === gateway) deliver(frame);
        return;
      }
      if (type !== 0x0800) return deliver(frame);
      const ihl = (frame[14] & 0x0f) * 4;
      const proto = frame[23];
      const dst = ipNumber(frame, 30);
      const address = ipText(frame, 30);
      const at = 14 + ihl;
      const macBox = frame.slice(6, 12);
      const src = frame.slice(26, 30);
      const dstBytes = frame.slice(30, 34);
      const udpPort = proto === 17 ? frame[at + 2] << 8 | frame[at + 3] : -1;
      if (udpPort === 53 && (dst === gateway || !isNowhere(dst))) return answerDns(frame, at, macBox, src, dstBytes);
      if (dst === gateway || dst === 0xffffffff) return deliver(frame);
      if (isNowhere(dst)) return;
      if (proto === 17) {
        // NTP gets the visitor's clock from v86, as a public time server would give the time; v86's UDP echo service
        // on port 8 would be an invented answer.
        if (udpPort !== 8) deliver(frame);
        return;
      }
      if (proto === 6) {
        const view = new DataView(frame.buffer, frame.byteOffset + at);
        const sport = view.getUint16(0);
        const dport = view.getUint16(2);
        const seq = view.getUint32(4);
        const ack = view.getUint32(8);
        const flags = frame[at + 13];
        const payload = (frame[16] << 8 | frame[17]) - ihl - (frame[at + 12] >> 4) * 4;
        if (flags & 0x04) return; // the box's own reset
        if ((flags & 0x12) === 0x02) {
          portState(address, dport).then((state) => {
            if (state !== "open") return;
            const mss = [2, 4, 0x05, 0xb4];
            const seg = tcpSegment(dstBytes, src, dport, sport, (Math.random() * 2 ** 32) >>> 0, seq + 1, 0x12, mss);
            toBox(ipFrame(macBox, adapter.router_mac, dstBytes, src, 6, seg));
          });
          return;
        }
        // Data or a close on a connection the browser cannot carry: refused, as a reset, so the program stops at once.
        if (payload > 0 || flags & 0x01) {
          const seg = tcpSegment(dstBytes, src, dport, sport, ack, seq + payload + (flags & 0x01), 0x14);
          toBox(ipFrame(macBox, adapter.router_mac, dstBytes, src, 6, seg));
        }
        return;
      }
      if (proto === 1 && frame[at] === 8) {
        const inFlight = pings.get(address) || 0;
        if (inFlight >= PINGS_PER_HOST) return;
        pings.set(address, inFlight + 1);
        const icmp = frame.slice(at, 14 + (frame[16] << 8 | frame[17]));
        hostAnswers(address).then((state) => {
          if ((pings.get(address) || 1) <= 1) pings.delete(address); else pings.set(address, pings.get(address) - 1);
          if (state === "silent") return;
          icmp[0] = 0;
          icmp[2] = icmp[3] = 0;
          const sum = checksum(icmp, 0, icmp.length);
          icmp[2] = sum >> 8;
          icmp[3] = sum & 0xff;
          toBox(ipFrame(macBox, adapter.router_mac, dstBytes, src, 1, icmp));
        });
      }
      // Anything else to another host gets no answer.
    };
  }

  window.KaliNetwork = { attach, checksum, dnsAnswers, isNowhere, isLocalUrl };
})();

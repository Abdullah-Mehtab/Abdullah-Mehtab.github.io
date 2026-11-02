// ABOUTME: Tests kali/network.js, which keeps the box's network truthful about other hosts, on hand-built packets: what
// ABOUTME: reaches v86, what the box hears back, and what the browser is asked. Part of npm test.
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const here = dirname(fileURLToPath(import.meta.url));
const fetchCalls = [];
// The browser's answer to the next probes: "resolve", or a rejection after `fetchMs` of the page's clock.
let fetchAnswer = "resolve";
let fetchMs = 0;
let clock = 1000;
const timeout = Object.assign(new Error("signal timed out"), { name: "TimeoutError" });
// DNS-over-HTTPS servers in the order the page asks them: true answers, false fails.
let dohUp = { "cloudflare-dns.com": true, "dns.google": true };
const dohCalls = [];
const sandbox = {
  window: {}, Uint8Array, DataView, Map, Math, Promise, String, Date, URL, TypeError, btoa,
  AbortSignal: { timeout: (ms) => ({ ms }) },
  performance: { now: () => clock },
  navigator: { onLine: true },
  fetch: (url, options) => {
    if (url.includes("/dns-query?dns=")) {
      const host = new URL(url).hostname;
      dohCalls.push({ host, url, options });
      if (!dohUp[host]) return Promise.reject(new TypeError("Failed to fetch"));
      const query = Buffer.from(new URL(url).searchParams.get("dns"), "base64url");
      return Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new Uint8Array([...query.subarray(0, 2), 0x81, 0x80, ...query.subarray(4)]).buffer) });
    }
    fetchCalls.push({ url, options });
    if (fetchAnswer === "resolve") return Promise.resolve({ type: "opaque" });
    clock += fetchMs;
    return Promise.reject(fetchAnswer === "timeout" ? timeout : new TypeError("Failed to fetch"));
  },
};
vm.runInNewContext(readFileSync(resolve(here, "../kali/network.js"), "utf8"), sandbox);
const { attach, checksum } = sandbox.window.KaliNetwork;

let failures = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok || !detail ? "" : `: ${detail}`}`);
  if (!ok) failures += 1;
}
const settle = () => new Promise((r) => setTimeout(r, 0));

const BOX_MAC = [0x52, 0x54, 0, 0x12, 0x34, 0x56];
const ROUTER_MAC = new Uint8Array([0x52, 0x54, 0, 1, 2, 3]);
const BOX = [10, 0, 2, 15];
const GATEWAY = [10, 0, 2, 2];

// RFC 1071 sum, written separately from the module's so a shared mistake cannot pass.
function sum16(bytes) {
  let s = 0;
  for (let i = 0; i < bytes.length; i += 2) s += (bytes[i] << 8) | (bytes[i + 1] ?? 0);
  while (s > 0xffff) s = (s & 0xffff) + (s >>> 16);
  return s;
}
function ipv4(dst, proto, payload, src = BOX) {
  const f = new Uint8Array(34 + payload.length);
  f.set([0x52, 0x54, 0, 1, 2, 3], 0);
  f.set(BOX_MAC, 6);
  f.set([0x08, 0x00, 0x45, 0, (20 + payload.length) >> 8, (20 + payload.length) & 0xff, 0, 1, 0x40, 0, 64, proto], 12);
  f.set(src, 26);
  f.set(dst, 30);
  f.set(payload, 34);
  return f;
}
function tcp(sport, dport, seq, flags, data = []) {
  const t = new Uint8Array(20 + data.length);
  const v = new DataView(t.buffer);
  v.setUint16(0, sport);
  v.setUint16(2, dport);
  v.setUint32(4, seq);
  v.setUint32(8, 777);
  t[12] = 5 << 4;
  t[13] = flags;
  t.set(data, 20);
  return t;
}
function arp(target) {
  const f = new Uint8Array(42);
  f.fill(0xff, 0, 6);
  f.set(BOX_MAC, 6);
  f.set([0x08, 0x06, 0, 1, 0x08, 0, 6, 4, 0, 1], 12);
  f.set(BOX_MAC, 22);
  f.set(BOX, 28);
  f.set(target, 38);
  return f;
}
function echo(id, seq, data) {
  const p = new Uint8Array(8 + data.length);
  p.set([8, 0, 0, 0, id >> 8, id & 0xff, seq >> 8, seq & 0xff]);
  p.set(data, 8);
  const s = ~sum16(p) & 0xffff;
  p[2] = s >> 8;
  p[3] = s & 0xff;
  return p;
}
function question(name) {
  const q = [];
  for (const label of name.split(".")) q.push(label.length, ...[...label].map((c) => c.charCodeAt(0)));
  return [...q, 0, 0, 1, 0, 1];
}
// A DNS query for name, and its answer -> address with the answer's name compressed to point at the question.
const dnsQuery = (name) => [0x12, 0x34, 0x01, 0x00, 0, 1, 0, 0, 0, 0, 0, 0, ...question(name)];
const dnsAnswer = (name, address) => new Uint8Array([0x12, 0x34, 0x81, 0x80, 0, 1, 0, 1, 0, 0, 0, 0, ...question(name),
  0xc0, 12, 0, 1, 0, 1, 0, 0, 0, 60, 0, 4, ...address]);
const udp = (sport, dport, payload) => [sport >> 8, sport & 0xff, dport >> 8, dport & 0xff, 0, 8 + payload.length, 0, 0, ...payload];

// dnsTable: name -> address the stand-in DNS-over-HTTPS server answers; names it lacks get no answer.
function harness(probeAnswer = "open", dnsTable = {}) {
  const delivered = [];
  const heard = [];
  const probes = [];
  const queries = [];
  const adapter = {
    router_ip: new Uint8Array(GATEWAY), router_mac: ROUTER_MAC,
    send(frame) { delivered.push(frame); },
    receive(frame) { heard.push(new Uint8Array(frame)); },
    fetch: (url, options) => Promise.resolve({ url, options }),
  };
  const probe = (host, port) => {
    probes.push(`${host}:${port}`);
    return typeof probeAnswer === "function" ? probeAnswer(host, port) : Promise.resolve(probeAnswer);
  };
  const dns = (query) => {
    queries.push(query);
    const name = Object.keys(dnsTable).find((n) => [...query].join() === dnsQuery(n).join());
    return Promise.resolve(name ? dnsAnswer(name, dnsTable[name]) : null);
  };
  attach(adapter, { probe, dns });
  return { adapter, delivered, heard, probes, queries };
}

// Checks a frame the box hears: IPv4 header sum, TCP or ICMP sum, addresses. Returns the transport header's offset.
function validFrame(f, src, dst) {
  const ipOk = sum16(f.subarray(14, 34)) === 0xffff;
  const sameAddresses = f.subarray(26, 30).join(".") === src.join(".") && f.subarray(30, 34).join(".") === dst.join(".");
  const macs = f.subarray(0, 6).join() === BOX_MAC.join() && f.subarray(6, 12).join() === [...ROUTER_MAC].join();
  const length = (f[16] << 8 | f[17]) - 20;
  let transportOk;
  if (f[23] === 6 || f[23] === 17) {
    const pseudo = new Uint8Array([...src, ...dst, 0, f[23], length >> 8, length & 0xff, ...f.subarray(34, 34 + length)]);
    transportOk = sum16(pseudo) === 0xffff;
  } else transportOk = sum16(f.subarray(34, 34 + length)) === 0xffff;
  return ipOk && sameAddresses && macs && transportOk;
}

check("checksum: the RFC 1071 example header", checksum(new Uint8Array([0x45, 0, 0, 0x73, 0, 0, 0x40, 0, 0x40, 0x11, 0, 0, 0xc0, 0xa8, 0, 1, 0xc0, 0xa8, 0, 0xc7]), 0, 20) === 0xb861);

{
  const h = harness();
  h.adapter.send(arp(GATEWAY));
  h.adapter.send(arp([10, 0, 2, 3]));
  h.adapter.send(arp([10, 0, 2, 99]));
  check("ARP: only the gateway's reaches v86 (v86 answers every address up to .99)", h.delivered.length === 1 && h.delivered[0][41] === 2);
}

{
  const h = harness();
  h.adapter.send(ipv4(GATEWAY, 6, tcp(40000, 22, 100, 0x02)));
  h.adapter.send(ipv4(GATEWAY, 1, echo(1, 1, [1, 2, 3])));
  h.adapter.send(ipv4([255, 255, 255, 255], 17, [0, 68, 0, 67, 0, 8, 0, 0]));
  check("the gateway's TCP and ping, and broadcasts, go to v86 untouched", h.delivered.length === 3 && h.probes.length === 0 && h.heard.length === 0);
}

{
  const h = harness("open", { "github.com": [140, 82, 112, 4] });
  h.adapter.send(ipv4(GATEWAY, 17, udp(40000, 53, dnsQuery("github.com"))));
  await settle();
  const f = h.heard[0];
  check("DNS to the gateway is answered over DNS-over-HTTPS, not by v86", h.delivered.length === 0 && h.queries.length === 1 && h.heard.length === 1);
  check("the DNS answer comes from the server asked, port 53, to the asking port, with valid sums",
    f && f[23] === 17 && f[34] === 0 && f[35] === 53 && (f[36] << 8 | f[37]) === 40000 && validFrame(f, GATEWAY, BOX)
    && f.subarray(42).join() === dnsAnswer("github.com", [140, 82, 112, 4]).join());
  h.adapter.send(ipv4([8, 8, 8, 8], 17, udp(40001, 53, dnsQuery("github.com"))));
  await settle();
  check("DNS to a public server is answered too, from that server's address", h.heard.length === 2 && validFrame(h.heard[1], [8, 8, 8, 8], BOX));
  h.adapter.send(ipv4([192, 168, 1, 1], 17, udp(40002, 53, dnsQuery("github.com"))));
  h.adapter.send(ipv4([192, 168, 1, 1], 17, udp(40003, 123, [0x23])));
  h.adapter.send(ipv4(GATEWAY, 17, udp(40004, 53, dnsQuery("no-such.example"))));
  await settle();
  check("DNS or NTP to a private address, and a name no server answers: no answer at all", h.heard.length === 2 && h.delivered.length === 0 && h.queries.length === 3);
  h.adapter.send(ipv4([8, 8, 8, 8], 17, udp(40005, 8, [1])));
  h.adapter.send(ipv4([162, 159, 200, 1], 17, udp(40006, 123, [0x23])));
  check("v86's invented UDP echo on port 8 is dropped; NTP to a public server reaches v86", h.delivered.length === 1 && h.delivered[0][37] === 123);
}

{
  const h = harness();
  const ok = await h.adapter.fetch("https://api.github.com/zen", { method: "GET", credentials: "include" });
  check("the machine's web requests leave without a Referer or cookies", ok.options.referrerPolicy === "no-referrer" && ok.options.credentials === "omit" && ok.options.method === "GET");
  const blocked = [];
  for (const url of ["http://localhost:8080/", "http://8080.external/", "http://127.0.0.1/", "http://192.168.1.1/", "https://10.0.0.5/x", "http://[::1]/", "not a url"]) {
    await h.adapter.fetch(url).then(() => {}, () => blocked.push(url));
  }
  check("and never to the visitor's own machine or network (v86 sends <port>.external to localhost)", blocked.length === 7, blocked.join(" "));
  const local = [];
  for (const url of ["http://localhost./", "http://foo.localhost./", "http://router/", "http://printer.local/", "http://nas.lan/", "http://box.home.arpa/"]) {
    await h.adapter.fetch(url).then(() => {}, () => local.push(url));
  }
  check("names of the visitor's own network are refused too, trailing dot or not", local.length === 6, local.join(" "));
}

{
  // A DNS answer whose name would change the probe's URL is not learned; the address is probed as an address.
  const crafted = "127.0.0.1#.example";
  const h = harness("open", { [crafted]: [140, 82, 112, 9] });
  h.adapter.send(ipv4(GATEWAY, 17, udp(40000, 53, dnsQuery(crafted))));
  await settle();
  h.adapter.send(ipv4([140, 82, 112, 9], 6, tcp(40009, 443, 1, 0x02)));
  await settle();
  check("a crafted name from a DNS answer is not used in a probe", h.heard.length >= 1 && h.probes.join() === "140.82.112.9:443", h.probes.join());
}

{
  let calls = 0;
  const h = harness(() => { calls++; throw new Error("no AbortSignal.timeout in this browser"); });
  for (let port = 1; port <= 40; port++) h.adapter.send(ipv4([1, 1, 1, 1], 6, tcp(45000 + port, port, 1, 0x02)));
  for (let i = 0; i < 20; i++) await settle();
  check("a probe that throws at once frees its place, so later probes still run", calls === 40 && h.heard.length === 0, `${calls}`);
}

{
  const h = harness("open");
  const syn = ipv4([140, 82, 112, 3], 6, tcp(40001, 443, 5000, 0x02));
  h.adapter.send(syn);
  await settle();
  const f = h.heard[0];
  const v = f && new DataView(f.buffer, 34);
  check("open port: the box hears a SYN-ACK", h.heard.length === 1 && f[47] === 0x12, `${h.heard.length} frames`);
  check("open port: ports swapped and the SYN's sequence acknowledged", v && v.getUint16(0) === 443 && v.getUint16(2) === 40001 && v.getUint32(8) === 5001);
  check("open port: valid IPv4 and TCP sums, from the host to the box", f && validFrame(f, [140, 82, 112, 3], BOX));
  check("open port: the browser is asked about that address and port, and v86 sees nothing", h.probes.join() === "140.82.112.3:443" && h.delivered.length === 0);

  h.adapter.send(ipv4([140, 82, 112, 3], 6, tcp(40001, 443, 5001, 0x18, [0x16, 3, 1])));
  const r = h.heard[1];
  const rv = r && new DataView(r.buffer, 34);
  check("data on a connection the browser cannot carry is reset at once", r && r[47] === 0x14 && rv.getUint32(4) === 777 && rv.getUint32(8) === 5004 && validFrame(r, [140, 82, 112, 3], BOX));
  h.adapter.send(ipv4([140, 82, 112, 3], 6, tcp(40001, 443, 5001, 0x10)));
  h.adapter.send(ipv4([140, 82, 112, 3], 6, tcp(40001, 443, 5001, 0x04)));
  check("a bare ACK and the box's own reset get no answer", h.heard.length === 2);

  h.adapter.send(ipv4([140, 82, 112, 3], 6, tcp(40002, 443, 9000, 0x02)));
  await settle();
  check("a second SYN to the same port uses the remembered answer", h.probes.length === 1 && h.heard.length === 3);
}

{
  const h = harness("silent");
  h.adapter.send(ipv4([1, 1, 1, 1], 6, tcp(40003, 22, 1, 0x02)));
  h.adapter.send(ipv4([1, 1, 1, 1], 1, echo(7, 1, [9, 9])));
  await settle();
  check("no answer from the browser: no SYN-ACK, no reset, no ping reply", h.heard.length === 0 && h.delivered.length === 0 && h.probes.length === 3);
}

{
  const h = harness("open");
  for (const dst of [[192, 168, 1, 1], [10, 0, 2, 3], [127, 0, 0, 1], [203, 0, 113, 9], [172, 20, 0, 1], [100, 64, 0, 1], [169, 254, 1, 1], [224, 0, 0, 1]]) {
    h.adapter.send(ipv4(dst, 6, tcp(40004, 80, 1, 0x02)));
    h.adapter.send(ipv4(dst, 1, echo(1, 1, [])));
  }
  await settle();
  check("private, documentation and reserved addresses: nothing asked, nothing answered", h.probes.length === 0 && h.heard.length === 0 && h.delivered.length === 0);
}

{
  const h = harness("open", { "GitHub.com": [140, 82, 112, 4] });
  h.adapter.send(ipv4(GATEWAY, 17, udp(40000, 53, dnsQuery("GitHub.com"))));
  await settle();
  h.adapter.send(ipv4([140, 82, 112, 4], 6, tcp(40005, 8443, 1, 0x02)));
  await settle();
  check("a looked-up address is probed by its name, for its certificate", h.probes.join() === "github.com:8443", h.probes.join());
  h.adapter.send(ipv4([140, 82, 112, 4], 1, echo(1, 1, [])));
  await settle();
  check("a ping is probed by address, even for a looked-up name", h.probes[1] === "140.82.112.4:443", h.probes.join());
}

{
  const h = harness("open");
  const data = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  h.adapter.send(ipv4([1, 1, 1, 1], 1, echo(0x4242, 3, data)));
  await settle();
  const f = h.heard[0];
  check("ping: a reply only after the host answered the browser on 443 or 80", h.probes.join() === "1.1.1.1:443,1.1.1.1:80" && h.heard.length === 1);
  check("ping: an echo reply with the request's id, sequence and data, and valid sums",
    f && f[34] === 0 && f[38] === 0x42 && f[39] === 0x42 && f[41] === 3 && f.subarray(42).join() === data.join() && validFrame(f, [1, 1, 1, 1], BOX));
  h.adapter.send(ipv4([1, 1, 1, 1], 1, echo(0x4242, 4, data)));
  await settle();
  check("ping: each request asks the browser again, so its time is real", h.probes.length === 4 && h.heard.length === 2);
}

{
  const pending = [];
  const h = harness(() => new Promise((resolve) => pending.push(resolve)));
  for (let port = 1; port <= 40; port++) h.adapter.send(ipv4([1, 1, 1, 1], 6, tcp(41000 + port, port, 1, 0x02)));
  await settle();
  check("at most 32 probes at once; the rest wait", h.probes.length === 32, `${h.probes.length}`);
  pending.splice(0, 8).forEach((resolve) => resolve("silent"));
  await settle(); await settle();
  check("waiting probes start as others finish", h.probes.length === 40, `${h.probes.length}`);
  for (let i = 0; i < 6; i++) h.adapter.send(ipv4([9, 9, 9, 9], 1, echo(1, i, [])));
  for (let round = 0; round < 10; round++) {
    pending.splice(0).forEach((resolve) => resolve("silent"));
    await settle(); await settle();
  }
  check("ping: at most four requests to one host wait at once (two probes each)", h.probes.filter((p) => p.startsWith("9.9.9.9")).length === 8,
    `${h.probes.filter((p) => p.startsWith("9.9.9.9")).length}`);
}

{
  const h = { delivered: [], heard: [] };
  const adapter = { router_ip: new Uint8Array(GATEWAY), router_mac: ROUTER_MAC, send() {}, receive(f) { h.heard.push(f); }, fetch() {} };
  attach(adapter);
  fetchAnswer = "resolve";
  adapter.send(ipv4([1, 1, 1, 1], 6, tcp(42000, 8443, 1, 0x02)));
  adapter.send(ipv4([1, 0, 0, 1], 6, tcp(42001, 443, 1, 0x02)));
  await settle(); await settle();
  check("the browser probe asks for https://host:port/ (no port for 443), as no-cors HEAD without cookies",
    fetchCalls.map((c) => c.url).join() === "https://1.1.1.1:8443/,https://1.0.0.1/"
    && fetchCalls.every((c) => c.options.mode === "no-cors" && c.options.method === "HEAD" && c.options.credentials === "omit"));
  // Seen in Chrome 156: "Request mode is "no-cors" but the redirect mode is not "follow"", and every probe failed.
  check("the browser probe follows redirects, the only mode Chrome allows a no-cors fetch",
    fetchCalls.every((c) => c.options.redirect === undefined || c.options.redirect === "follow"));
  check("a probe the browser answered counts as open", h.heard.length === 2);

  // A refusal that took a round trip: the host is up (ping replies) but the port's state is unknown (no SYN-ACK).
  fetchAnswer = "reject";
  fetchMs = 40;
  adapter.send(ipv4([1, 1, 1, 2], 6, tcp(42002, 443, 1, 0x02)));
  adapter.send(ipv4([1, 1, 1, 3], 1, echo(5, 1, [1])));
  await settle(); await settle();
  check("a refusal after a round trip: no SYN-ACK, but the ping is answered", h.heard.length === 3 && h.heard[2][23] === 1);

  fetchMs = 1;
  adapter.send(ipv4([1, 1, 1, 4], 1, echo(5, 1, [1])));
  await settle(); await settle();
  check("a refusal within a millisecond is the browser's own: no ping reply", h.heard.length === 3);

  fetchMs = 40;
  sandbox.navigator.onLine = false;
  adapter.send(ipv4([1, 1, 1, 5], 1, echo(5, 1, [1])));
  await settle(); await settle();
  sandbox.navigator.onLine = true;
  check("while the browser is offline, failures prove nothing: no ping reply", h.heard.length === 3);

  fetchAnswer = "timeout";
  adapter.send(ipv4([1, 1, 1, 6], 1, echo(5, 1, [1])));
  await settle(); await settle();
  check("a probe that timed out gets no ping reply", h.heard.length === 3);
}

{
  const h = harness("refused");
  h.adapter.send(ipv4([45, 33, 32, 156], 6, tcp(43000, 22, 1, 0x02)));
  h.adapter.send(ipv4([45, 33, 32, 156], 1, echo(1, 1, [])));
  await settle();
  check("a host that refused: up for ping, no claim about its ports", h.heard.length === 1 && h.heard[0][23] === 1);
}

{
  const h = harness((host, port) => Promise.resolve(port === 80 ? "refused" : "silent"));
  h.adapter.send(ipv4([45, 33, 32, 157], 1, echo(1, 1, [])));
  await settle(); await settle();
  check("ping: an answer on port 80 alone is enough, and the reply is sent once", h.heard.length === 1);
}

{
  // Answers are remembered for a minute, through a scan large enough to make the page drop old ones.
  let time = 0;
  const probes = [];
  const adapter = { router_ip: new Uint8Array(GATEWAY), router_mac: ROUTER_MAC, send() {}, receive() {}, fetch() {} };
  attach(adapter, { probe: (host, port) => { probes.push(port); return Promise.resolve("silent"); }, now: () => time });
  adapter.send(ipv4([1, 1, 1, 1], 6, tcp(44000, 7, 1, 0x02)));
  time = 30000;
  adapter.send(ipv4([1, 1, 1, 1], 6, tcp(44001, 7, 1, 0x02)));
  check("a port asked again within a minute is not probed again", probes.length === 1);
  time = 61000;
  for (let port = 1000; port < 4500; port++) adapter.send(ipv4([1, 1, 1, 1], 6, tcp(44002, port, 1, 0x02)));
  adapter.send(ipv4([1, 1, 1, 1], 6, tcp(44003, 7, 1, 0x02)));
  // 32 probes run at a time, so the queue drains over many turns.
  for (let i = 0; i < 400 && probes.length < 3502; i++) await settle();
  check("after a minute it is probed again, also after a scan of 3500 ports", probes.filter((p) => p === 7).length === 2, `${probes.length} probes`);
}

{
  // A flood of SYNs while every probe hangs: 32 run, 4096 wait, the rest get no answer (nmap sends them again later).
  const started = [];
  const pending = [];
  const adapter = { router_ip: new Uint8Array(GATEWAY), router_mac: ROUTER_MAC, send() {}, receive() {}, fetch() {} };
  attach(adapter, { probe: (host, port) => { started.push(port); return new Promise((r) => pending.push(r)); } });
  for (let port = 1; port <= 5000; port++) adapter.send(ipv4([1, 1, 1, 1], 6, tcp(47000, port, 1, 0x02)));
  for (let round = 0; round < 300 && pending.length; round++) {
    pending.splice(0).forEach((r) => r("silent"));
    await settle(); await settle();
  }
  check("at most 32 running and 4096 waiting probes; the rest are dropped", started.length === 32 + 4096, `${started.length}`);
  adapter.send(ipv4([1, 1, 1, 1], 6, tcp(47001, 5000, 1, 0x02)));
  await settle();
  check("a dropped port is not remembered: nmap's next SYN asks the browser", started.includes(5000), `${started.length}`);
}

{
  // The page's own DNS-over-HTTPS: Cloudflare first, Google when Cloudflare fails, nothing when both fail.
  const heard = [];
  const adapter = { router_ip: new Uint8Array(GATEWAY), router_mac: ROUTER_MAC, send() {}, receive(f) { heard.push(f); }, fetch() {} };
  attach(adapter, { probe: () => Promise.resolve("silent") });
  const query = dnsQuery("pypi.org");
  adapter.send(ipv4(GATEWAY, 17, udp(46000, 53, query)));
  for (let i = 0; i < 5; i++) await settle();
  const sent = dohCalls[0];
  check("DNS goes to Cloudflare as a GET with the query in the address (no preflight), without a Referer",
    dohCalls.length === 1 && sent.host === "cloudflare-dns.com" && Buffer.from(new URL(sent.url).searchParams.get("dns"), "base64url").join() === query.join()
    && !/[+/=]/.test(new URL(sent.url).searchParams.get("dns")) && sent.options.referrerPolicy === "no-referrer" && heard.length === 1);
  dohUp = { "cloudflare-dns.com": false, "dns.google": true };
  adapter.send(ipv4(GATEWAY, 17, udp(46001, 53, query)));
  for (let i = 0; i < 5; i++) await settle();
  check("when Cloudflare fails, Google answers", dohCalls.slice(1).map((c) => c.host).join() === "cloudflare-dns.com,dns.google" && heard.length === 2);
  dohUp = { "cloudflare-dns.com": false, "dns.google": false };
  adapter.send(ipv4(GATEWAY, 17, udp(46002, 53, query)));
  for (let i = 0; i < 5; i++) await settle();
  check("when both fail, the box gets no answer and its resolver times out, as with any dead DNS server", heard.length === 2);
}

if (failures) {
  console.error(`${failures} network check(s) failed`);
  process.exit(1);
}
console.log("network checks passed");

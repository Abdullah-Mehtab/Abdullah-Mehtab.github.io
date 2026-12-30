// ABOUTME: What is written and drawn on things in the house: the plan with the way in, the letter, posters, screens, the endless list, the guest book.
// ABOUTME: Whatever is also on a page is read from that page, so changing the page changes the house.
import * as THREE from "../../../vendor/three/three.module.min.js";
import { turn } from "./warm.js";

const HAND = '"Gloria Hallelujah", "Segoe Print", cursive';
const MONO = '"IBM Plex Mono", Consolas, monospace';
const SANS = 'Archivo, "Segoe UI", sans-serif';
const [INK, PAPER, RED, BLUE, TEAL] = ["#22262d", "#efe8d8", "#b8392c", "#2f5486", "#3f7d82"];
// Drawn by the processor. On the graphics card each time one of these small pictures changes it would be copied there and back, which cost ten times as much as drawing the whole house (measured 2026-12-27).
const ON_PAPER = { willReadFrequently: true };
const text = (pen, words, x, y, font, colour = INK, align = "left") => { pen.font = font; pen.fillStyle = colour; pen.textAlign = align; pen.fillText(words, x, y); };
const line = (pen, points, colour, wide, dash = []) => { pen.strokeStyle = colour; pen.lineWidth = wide; pen.setLineDash(dash); pen.lineJoin = pen.lineCap = "round"; pen.beginPath(); points.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y))); pen.stroke(); pen.setLineDash([]); };
const fill = (pen, colour, w, h) => { pen.fillStyle = colour; pen.fillRect(0, 0, w, h); };
const some = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
function scribble(pen, x, y, w, colour, wide = 2, seed = 1) {
  const points = []; for (let i = 0; i <= w / 5; i++) points.push([x + i * 5, y + Math.sin(i * 1.9 + seed) * 5 * some(i + seed) - 3 * some(i * 3 + seed)]);
  line(pen, points, colour, wide);
}

// The way in, along the plan, in parts of its width and height.
const WAY = [[0.955, 0.9], [0.955, 0.72], [0.86, 0.72], [0.74, 0.72], [0.74, 0.55], [0.56, 0.55], [0.56, 0.34], [0.38, 0.34], [0.38, 0.2], [0.2, 0.2]];
// So much of it, corner by corner, in the dots of a plan so large.
function wayIn(drawn, w, h) {
  const points = WAY.map(([x, y]) => [x * w, y * h]), way = [points[0]]; let left = drawn * points.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - points[i][0], y - points[i][1]), 0);
  for (let i = 1; i < points.length && left > 0; i++) { const [[x0, y0], [x1, y1]] = [points[i - 1], points[i]], long = Math.hypot(x1 - x0, y1 - y0), k = Math.min(1, left / long); way.push([x0 + (x1 - x0) * k, y0 + (y1 - y0) * k]); left -= long; } return way;
}
// From so much of the way the note about the window is on the plan.
const NOTED = 0.985;
// What of the plan changes when the way gets from one length to another: left, top, width, height. Nothing when that is not a small part of it.
export function planChange(from, to) {
  if (from < 0 || (from > NOTED) !== (to > NOTED)) return null; const [w, h] = PICTURES.plan, [less, more] = [Math.min(from, to), Math.max(from, to)].map((d) => wayIn(d, w, h)), new_ = [less[less.length - 1], ...more.slice(less.length - 1)], [x, y] = [0, 1].map((k) => new_.map((p) => p[k])), ROUND = 14, left = Math.max(0, Math.floor(Math.min(...x) - ROUND)), top = Math.max(0, Math.floor(Math.min(...y) - ROUND));
  return [left, top, Math.min(w, Math.ceil(Math.max(...x) + ROUND)) - left, Math.min(h, Math.ceil(Math.max(...y) + ROUND)) - top];
}
function plan(pen, w, h, { drawn = 0 }) {
  fill(pen, "#ece5d3", w, h);
  for (let i = 0; i < w; i += 24) line(pen, [[i, 0], [i, h]], "rgba(47,84,134,.13)", 1); for (let i = 0; i < h; i += 24) line(pen, [[0, i], [w, i]], "rgba(47,84,134,.13)", 1);
  const at = (x, y) => [x * w, y * h]; const wall = (points, wide = 7) => line(pen, points.map((p) => at(...p)), BLUE, wide);
  wall([[0.08, 0.1], [0.9, 0.1], [0.9, 0.66]]); wall([[0.9, 0.78], [0.9, 0.92], [0.08, 0.92], [0.08, 0.1]]);
  wall([[0.3, 0.1], [0.3, 0.14]], 5); wall([[0.3, 0.26], [0.3, 0.46], [0.08, 0.46]], 5); wall([[0.48, 0.1], [0.48, 0.27]], 5); wall([[0.48, 0.41], [0.48, 0.46], [0.3, 0.46]], 5);
  wall([[0.66, 0.1], [0.66, 0.46], [0.62, 0.46]], 5); wall([[0.66, 0.64], [0.66, 0.92]], 5); wall([[0.3, 0.62], [0.3, 0.92]], 5); wall([[0.3, 0.62], [0.5, 0.62]], 5); wall([[0.62, 0.62], [0.66, 0.62]], 5);
  line(pen, [at(0.9, 0.665), at(0.9, 0.775)], "#7fa3cf", 4); // the window
  pen.strokeStyle = BLUE; pen.lineWidth = 3; pen.strokeRect(...at(0.125, 0.155), 0.09 * w, 0.1 * h); pen.beginPath(); pen.arc(...at(0.17, 0.205), 0.018 * w, 0, 7); pen.stroke();
  for (const [x, y] of [[0.12, 0.7], [0.12, 0.8], [0.4, 0.75], [0.52, 0.75], [0.74, 0.2]]) pen.strokeRect(...at(x, y), 0.08 * w, 0.055 * h);
  if (drawn > 0.001) { const way = wayIn(drawn, w, h); line(pen, way, RED, 6); pen.fillStyle = RED; pen.beginPath(); pen.arc(...way[way.length - 1], 10, 0, 7); pen.fill(); }
  if (drawn > NOTED) { pen.strokeStyle = RED; pen.lineWidth = 6; pen.beginPath(); pen.arc(...at(0.9, 0.72), 34, 0.3, 6.5); pen.stroke(); pen.fillStyle = "#ece5d3"; pen.fillRect(0.335 * w, 0.795 * h, 0.55 * w, 0.108 * h); text(pen, "lock this window", 0.875 * w, 0.875 * h, `44px ${HAND}`, RED, "right"); }
}

const paper = (pen, w, h) => fill(pen, PAPER, w, h);
const bars = (pen, x, y, w, rows, gap, colour = "rgba(34,38,45,.42)") => { pen.fillStyle = colour; for (let i = 0; i < rows; i++) pen.fillRect(x, y + i * gap, w * (i === rows - 1 ? 0.55 : 0.92 + 0.08 * some(i)), 4); };

// A sampler like the ones that say Home Sweet Home. Every letter is five by seven stitches.
const LETTERS = { M: "10001 11011 10101 10101 10001 10001 10001", Y: "10001 10001 01010 00100 00100 00100 00100", A: "01110 10001 10001 11111 10001 10001 10001", I: "111 010 010 010 010 010 111", N: "10001 11001 10101 10011 10001 10001 10001", O: "01110 10001 10001 10001 10001 10001 01110", T: "11111 00100 00100 00100 00100 00100 00100", V: "10001 10001 10001 10001 10001 01010 00100", S: "01111 10000 10000 01110 00001 00001 11110", E: "11111 10000 10000 11110 10000 10000 11111", "+": "0110110 1111111 1111111 0111110 0011100 0001000 0000000" };
function stitched(pen, w, h) {
  const step = 8, wide = Math.floor(w / step), cross = (x, y, colour) => { line(pen, [[x * step + 1.5, y * step + 1.5], [x * step + 6.5, y * step + 6.5]], colour, 2.6); line(pen, [[x * step + 6.5, y * step + 1.5], [x * step + 1.5, y * step + 6.5]], colour, 2.6); };
  fill(pen, "#eee5cf", w, h); for (let i = 0; i < w; i += step) line(pen, [[i, 0], [i, h]], "rgba(120,100,70,.10)", 1); for (let i = 0; i < h; i += step) line(pen, [[0, i], [w, i]], "rgba(120,100,70,.10)", 1);
  const row = (words, y, colour) => { const signs = [...words].map((c) => (c === " " ? null : LETTERS[c].split(" "))), long = signs.reduce((n, s) => n + (s ? s[0].length + 1 : 3), -1); let x = Math.round((wide - long) / 2); for (const s of signs) { if (s) s.forEach((bits, j) => [...bits].forEach((b, i) => { if (b === "1") cross(x + i, y + j, colour); })); x += s ? s[0].length + 1 : 3; } };
  row("MY MAIN", 6, BLUE); row("MOTIVATION", 16, BLUE); row("IS", 26, BLUE); row("+ MONEY +", 38, RED); for (let x = 3; x < wide - 3; x += 1) for (const y of [2, Math.floor(h / step) - 4]) if (x % 4 < 2) cross(x, y, TEAL);
}

const PICTURES = {
  stitch: [620, 440, stitched],
  plan: [720, 520, plan],
  letter: [330, 446, (pen, w, h) => {
    paper(pen, w, h); text(pen, "Permission to test", 30, 62, `700 28px ${SANS}`); bars(pen, 30, 92, w - 60, 5, 17); bars(pen, 30, 196, w - 60, 4, 17);
    scribble(pen, 34, 330, 120, BLUE, 3.4, 2); line(pen, [[30, 350], [160, 350]], INK, 1.5); text(pen, "signed", 30, 372, `16px ${SANS}`);
    pen.save(); pen.translate(244, 330); pen.rotate(-0.22); pen.strokeStyle = RED; pen.lineWidth = 5; pen.strokeRect(-62, -26, 124, 52); text(pen, "GRANTED", 0, 9, `700 24px ${SANS}`, RED, "center"); pen.restore();
  }],
  report: [330, 446, (pen, w, h) => { paper(pen, w, h); pen.fillStyle = "#2b4a78"; pen.fillRect(0, 0, w, 130); text(pen, "Report", 28, 80, `700 44px ${SANS}`, "#fff"); text(pen, "What was open,", 28, 184, `26px ${SANS}`); text(pen, "and how to close it.", 28, 218, `26px ${SANS}`); bars(pen, 28, 268, w - 56, 6, 19); }],
  cert1: [440, 310, (pen, w, h) => certificate(pen, w, h, ["Certified Associate", "Penetration Tester"])],
  cert2: [440, 310, (pen, w, h) => certificate(pen, w, h, ["Certified Web", "Security Expert"])],
  honour: [340, 250, (pen, w, h) => { fill(pen, "#f3ead3", w, h); pen.strokeStyle = "#a98238"; pen.lineWidth = 5; pen.strokeRect(14, 14, w - 28, h - 28); star(pen, w / 2, 76, 30, "#a98238"); text(pen, "Honor List", w / 2, 150, `700 36px ${SANS}`, INK, "center"); text(pen, "Abdullah Mehtab", w / 2, 190, `22px ${SANS}`, "#5a5140", "center"); }],
  poster1: [500, 700, (pen, w, h) => { // a world made of blocks
    const b = 50; fill(pen, "#8fb7c9", w, h); pen.fillStyle = "#f0d48a"; pen.fillRect(300, 100, 100, 100); pen.fillStyle = "#cfe0e4"; for (const [x, y, n] of [[50, 100, 3], [150, 200, 2]]) pen.fillRect(x, y, n * b, b);
    for (let x = 0; x < 10; x++) { const top = 8 + Math.round(1.6 * Math.sin(x * 0.75 + 0.6)); for (let y = top; y < 14; y++) { pen.fillStyle = y === top ? (some(x) > 0.5 ? "#6f9a55" : "#668f4e") : y < top + 2 ? ["#8a6242", "#7f5a3c"][(x + y) % 2] : ["#7c7f80", "#707374"][(x * 3 + y) % 2]; pen.fillRect(x * b, y * b, b, b); } }
    pen.fillStyle = "#5a4330"; pen.fillRect(350, 250, b, 150); pen.fillStyle = "#4d7a45"; pen.fillRect(300, 200, 150, 100); pen.fillRect(350, 150, 50, 50); }],
  poster2: [820, 560, (pen, w, h) => { // a road into the evening
    const sky = pen.createLinearGradient(0, 0, 0, 380); sky.addColorStop(0, "#33425f"); sky.addColorStop(0.6, "#b4615a"); sky.addColorStop(1, "#e9b476"); pen.fillStyle = sky; pen.fillRect(0, 0, w, h); pen.fillStyle = "#f4d79a"; pen.beginPath(); pen.arc(410, 330, 92, 0, 7); pen.fill();
    pen.fillStyle = "#3a2f45"; [[40, 90, 150], [140, 70, 210], [215, 110, 120], [520, 80, 190], [610, 60, 260], [680, 110, 150]].forEach(([x, bw, bh]) => pen.fillRect(x, 380 - bh, bw, bh)); pen.fillStyle = "#2a2433"; pen.fillRect(0, 378, w, h);
    pen.fillStyle = "#3c3646"; pen.beginPath(); pen.moveTo(380, 378); pen.lineTo(440, 378); pen.lineTo(640, h); pen.lineTo(180, h); pen.fill(); for (let i = 0; i < 4; i++) { pen.fillStyle = "#e9b476"; const y = 400 + i * i * 14 + i * 16; pen.fillRect(410 - 2 - i * 1.6, y, 4 + i * 3.2, 9 + i * 8); }
    for (const [x, s] of [[96, 1], [742, 1.15]]) { line(pen, [[x, 470], [x + 10 * s, 330 / s], [x + 26 * s, 190 / s]], "#1f1a26", 12); for (let k = 0; k < 7; k++) { const a = -2.9 + k * 0.45; line(pen, [[x + 26 * s, 190 / s], [x + 26 * s + Math.cos(a) * 55, 190 / s + Math.sin(a) * 40], [x + 26 * s + Math.cos(a) * 96, 190 / s + Math.sin(a) * 40 + 34]], "#1f1a26", 8); } }
    pen.fillStyle = "#a43f29"; pen.beginPath(); pen.roundRect(330, 470, 160, 46, 10); pen.fill(); pen.fillStyle = "#1d1a22"; pen.beginPath(); pen.roundRect(352, 446, 116, 34, 8); pen.fill(); pen.fillStyle = "#e84f3a"; pen.fillRect(338, 482, 26, 10); pen.fillRect(456, 482, 26, 10); pen.fillStyle = "#111"; pen.fillRect(340, 510, 30, 18); pen.fillRect(450, 510, 30, 18); }],
  poster3: [500, 700, (pen, w, h) => { // a temple in a storm
    fill(pen, "#26364a", w, h); pen.fillStyle = "#33485f"; pen.beginPath(); pen.arc(250, 260, 190, 0, 7); pen.fill(); line(pen, [[330, 40], [270, 170], [320, 180], [236, 330]], "#f0d48a", 12);
    pen.fillStyle = "#1b2431"; pen.beginPath(); pen.moveTo(0, 620); pen.lineTo(120, 520); pen.lineTo(390, 510); pen.lineTo(500, 600); pen.lineTo(500, 700); pen.lineTo(0, 700); pen.fill();
    pen.fillStyle = "#d8cbb0"; pen.beginPath(); pen.moveTo(90, 380); pen.lineTo(250, 306); pen.lineTo(410, 380); pen.fill(); pen.fillRect(100, 386, 300, 22); for (let i = 0; i < 6; i++) { pen.fillRect(112 + i * 50, 412, 24, 112); } pen.fillRect(92, 526, 316, 16); pen.fillRect(78, 544, 344, 18); }],
  sentinel: [600, 366, (pen, w, h, { t = 0 }) => {
    fill(pen, "#0c1620", w, h); for (let i = 1; i < 6; i++) line(pen, [[24, 60 + i * 44], [w - 24, 60 + i * 44]], "rgba(140,180,210,.14)", 1.5); text(pen, "home network", 24, 42, `600 24px ${MONO}`, "#8fb4cf");
    const rise = (i) => 26 + 46 * some(i + 3) + 22 * Math.sin(i * 0.8); const now = Math.floor(t * 1.2); for (let i = 0; i < 28; i++) { const k = i + now, bad = k % 17 === 9, high = bad ? 205 : rise(k); pen.fillStyle = bad ? "#e8574a" : "#4f86b8"; pen.fillRect(28 + i * 19.6, 326 - high, 12, high); if (bad) text(pen, "!", 34 + i * 19.6, 108, `700 34px ${SANS}`, "#e8574a", "center"); } }],
  fit: [576, 672, (pen, w, h) => {
    fill(pen, "#f1ecdd", w, h); for (let i = 0; i < w; i += 24) line(pen, [[i, 0], [i, h]], "rgba(63,125,130,.2)", i % 120 ? 1 : 2); for (let i = 0; i < h; i += 24) line(pen, [[0, i], [w, i]], "rgba(63,125,130,.2)", i % 120 ? 1 : 2);
    line(pen, [[72, 60], [72, 600], [530, 600]], INK, 4); pen.fillStyle = BLUE; for (let i = 0; i < 22; i++) { const x = 100 + i * 19, y = 560 - i * 19.5 + (some(i * 7) - 0.5) * 110; pen.beginPath(); pen.arc(x, y, 8, 0, 7); pen.fill(); } line(pen, [[84, 578], [520, 130]], RED, 6); }],
  nameplate: [540, 360, (pen, w, h) => { fill(pen, "#e9e4d8", w, h); for (let i = 0; i < 7; i++) line(pen, Array.from({ length: 12 }, (_, k) => [k * 50, 40 + i * 48 + 22 * Math.sin(k * 0.8 + i * 1.7)]), "rgba(90,96,104,.12)", 3 + (i % 3) * 3); pen.strokeStyle = "#3a3f45"; pen.lineWidth = 6; pen.strokeRect(18, 18, w - 36, h - 36); text(pen, "Abdullah", w / 2, 170, `700 82px ${SANS}`, "#22262d", "center"); text(pen, "Mehtab", w / 2, 262, `700 82px ${SANS}`, "#22262d", "center"); }],
  oldScreen: [512, 390, oldScreen],
  bookLeft: [468, 615, (pen, w, h) => { paper(pen, w, h); text(pen, "Guests", w / 2, 78, `46px ${HAND}`, INK, "center"); for (let i = 0; i < 9; i++) { line(pen, [[40, 146 + i * 50], [w - 40, 146 + i * 50]], "rgba(47,84,134,.3)", 2); if (i < 7) scribble(pen, 50 + 10 * some(i), 136 + i * 50, 120 + 200 * some(i * 5 + 2), [INK, BLUE, "#5a4a3a"][i % 3], 3.6, i * 3 + 1); } }],
  bookRight: [468, 615, (pen, w, h, { name = "", words = "" }) => {
    paper(pen, w, h); for (let i = 0; i < 10; i++) line(pen, [[40, 146 + i * 50], [w - 40, 146 + i * 50]], "rgba(47,84,134,.3)", 2);
    if (!name && !words) { text(pen, "Your turn.", w / 2, 78, `46px ${HAND}`, BLUE, "center"); return; }
    let size = 44; pen.font = `${size}px ${HAND}`; while (pen.measureText(name).width > w - 90 && size > 18) pen.font = `${(size -= 2)}px ${HAND}`; text(pen, name, 46, 84, `${size}px ${HAND}`, BLUE);
    pen.font = `28px ${HAND}`; let row = "", n = 0; const rows = []; for (const word of words.replace(/\s+/g, " ").split(" ")) { if (pen.measureText(row + word).width > w - 90 && row) { rows.push(row); row = ""; } row += word + " "; } rows.push(row); for (const r of rows.slice(-9)) text(pen, r, 46, 138 + 50 * n++, `28px ${HAND}`, INK); }]
};

function star(pen, x, y, r, colour) { pen.fillStyle = colour; pen.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.42 : r; pen.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } pen.fill(); }
function certificate(pen, w, h, title) {
  fill(pen, "#f6f1e4", w, h); pen.strokeStyle = "#2b4a78"; pen.lineWidth = 8; pen.strokeRect(16, 16, w - 32, h - 32); pen.lineWidth = 2; pen.strokeRect(28, 28, w - 56, h - 56);
  title.forEach((row, i) => text(pen, row, w / 2, 98 + i * 40, `700 34px ${SANS}`, INK, "center")); text(pen, "Abdullah Mehtab", w / 2, 196, `26px ${SANS}`, "#4a4f58", "center"); scribble(pen, 70, 252, 90, BLUE, 3, 4);
  pen.fillStyle = RED; pen.beginPath(); pen.arc(w - 90, 246, 24, 0, 7); pen.fill(); star(pen, w - 90, 246, 13, "#f6f1e4");
}

// The old PC. It starts when the visitor gets there and ends at the prompt of a Kali machine. on: how far it has started, 0 to 1. said: the lines above the
// prompt, { typed } or { out }. typed: what stands at the prompt. Hands back where the cursor blinks.
const START = ["Memory test: 262144K OK", "Primary disk: found", "", "Starting ..."], STARTED = 0.55;
// How many of the lines it says while it starts are there: none while it is off, one more than there are once it has started.
export const startLines = (on) => (on <= 0 ? 0 : on < STARTED ? 1 + Math.floor((on / STARTED) * START.length) : START.length + 1);
const [GLASS, LINE, WIDEST] = ["#0b1420", 38, 30];
// The K in a ring between a user and a machine in Kali's prompt. It is drawn, because no font of the page has it and the browser would search all of the system's for it: a sixth of a second of standstill on a slow machine.
const RING = "\u327f"; function ring(pen, x, y, colour) { pen.strokeStyle = colour; pen.lineWidth = 2; pen.beginPath(); pen.arc(x + 13, y - 9, 10.5, 0, 7); pen.stroke(); text(pen, "K", x + 13, y - 3.2, `700 16px ${SANS}`, colour, "center"); return 26; }
function run(pen, pieces, x, y, font) { for (const [words, colour] of pieces) for (const part of words.split(RING).flatMap((w, i) => (i ? [RING, w] : [w]))) if (part === RING) x += ring(pen, x, y, colour); else { text(pen, part, x, y, font, colour); x += pen.measureText(part).width; } return x; }
function oldScreen(pen, w, h, { on = 0, said = [], typed = "", blink = true }) {
  let cursor = null; fill(pen, on > 0 ? GLASS : "#0a0d11", w, h); if (on <= 0) return cursor; const mono = `600 27px ${MONO}`; pen.textBaseline = "alphabetic";
  if (on < STARTED) START.slice(0, startLines(on)).forEach((row, i) => text(pen, row, 24, 54 + i * LINE, mono, "#c9d6e2"));
  else {
    const [green, blue, white] = ["#4fbf9f", "#6fa4ff", "#eef3f8"], ask = (words) => { const rows = []; let left = words; do { rows.push(left.slice(0, WIDEST - 4)); left = left.slice(WIDEST - 4); } while (left); return [[["┌──(", green], [`kali${RING}kali`, blue], [")-[", green], ["~", white], ["]", green]], ...rows.map((row, i) => [[i ? "    " : "└─", green], [i ? "" : "$ ", blue], [row, white]])]; };
    const rows = [...said.flatMap((l) => (l.typed === undefined ? (l.out.match(new RegExp(`.{1,${WIDEST - 1}}(?= |$)|.{1,${WIDEST - 1}}`, "g")) || [""]).map((row) => [[row.trimStart(), "#c9d6e2"]]) : ask(l.typed))), ...ask(typed)].slice(-9); let end = 0; rows.forEach((row, i) => { end = run(pen, row, 24, 54 + i * LINE, mono); });
    cursor = [Math.floor(end) + 3, 32 + (rows.length - 1) * LINE, 15, 27]; if (blink) { pen.fillStyle = white; pen.fillRect(...cursor); }
  }
  const dim = pen.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, h * 0.95); dim.addColorStop(0, "rgba(0,0,0,0)"); dim.addColorStop(1, "rgba(0,0,0,.55)"); pen.fillStyle = dim; pen.fillRect(0, 0, w, h); return cursor;
}

// The list, word for word from its own page: the open items first, one crossed out here and there, over and over down the paper.
export async function readList() {
  const page = new DOMParser().parseFromString(await fetch(new URL("todo.html", document.baseURI)).then((r) => { if (!r.ok) throw new Error(`todo.html: ${r.status}`); return r.text(); }), "text/html");
  const items = [...page.querySelectorAll(".todo-column li")].map((li) => { const done = li.querySelector("del"); return { words: (done || li).textContent.trim().replace(/\.$/, ""), done: Boolean(done) }; });
  const open = items.filter((i) => !i.done), done = items.filter((i) => i.done), mixed = []; while (open.length || done.length) { mixed.push(...open.splice(0, 3)); if (done.length) mixed.push(done.shift()); }
  return mixed;
}
export async function paintList(items, long, wide = 0.5) {
  const w = 352, h = Math.round((w * long) / wide); const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h; const pen = canvas.getContext("2d", ON_PAPER);
  fill(pen, "#f2ecdd", w, h); text(pen, "Never-Ending", w / 2, 58, `38px ${HAND}`, RED, "center"); text(pen, "List", w / 2, 102, `38px ${HAND}`, RED, "center");
  let y = 156; for (let n = 0; y < h - 30; n++) {
    await turn(); pen.font = `22px ${HAND}`;
    const item = items[n % items.length], rows = []; let row = ""; for (const word of item.words.split(" ")) { if (pen.measureText(row + word).width > w - 82 && row) { rows.push(row.trim()); row = ""; } row += word + " "; } rows.push(row.trim());
    pen.strokeStyle = INK; pen.lineWidth = 2; pen.strokeRect(22, y - 17, 17, 17); if (item.done) line(pen, [[24, y - 9], [31, y - 2], [44, y - 24]], RED, 3.4);
    for (const r of rows) { text(pen, r, 54, y, `22px ${HAND}`, item.done ? "#8b8577" : INK); if (item.done) line(pen, [[52, y - 7], [58 + pen.measureText(r).width, y - 9]], "#8b8577", 2.4); y += 30; } y += 13;
  }
  return canvas;
}

// Draws a picture again. part: all of it that has changed, if that is known (left, top, width, height). Then only this much is drawn and goes to the graphics card: a whole picture is a megabyte or more, and at every step of a line on the plan that would be half
// of what a slow computer has time for (measured 2026-12-28).
function again(renderer, map, pen, draw, part) {
  const held = part && renderer.properties.get(map).__webglTexture; pen.setTransform(1, 0, 0, 1, 0, 0); if (!held) { draw(); map.needsUpdate = true; return; }
  const [x, y, w, h] = part, gl = renderer.getContext(); pen.save(); pen.beginPath(); pen.rect(x, y, w, h); pen.clip(); draw(); pen.restore();
  renderer.state.bindTexture(gl.TEXTURE_2D, held); for (const [name, value] of [[gl.UNPACK_FLIP_Y_WEBGL, true], [gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false], [gl.UNPACK_ALIGNMENT, 4]]) gl.pixelStorei(name, value);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, x, pen.canvas.height - y - h, gl.RGBA, gl.UNSIGNED_BYTE, pen.getImageData(x, y, w, h)); gl.generateMipmap(gl.TEXTURE_2D);
}

export async function pictures(parts, renderer) {
  const made = {}, finest = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const hang = (mesh, canvas) => { const map = new THREE.CanvasTexture(canvas); Object.assign(map, { colorSpace: THREE.SRGBColorSpace, anisotropy: finest, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); mesh.material.uniforms.uPicture.value = map; return map; };
  const shared = {};
  for (const mesh of Object.values(parts)) {
    const name = mesh.userData.paint; if (!name || !PICTURES[name]) continue;
    if (shared[name]) { mesh.material.uniforms.uPicture.value = shared[name].map; continue; } await turn();
    const [w, h, draw] = PICTURES[name]; const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h; const pen = canvas.getContext("2d", ON_PAPER); draw(pen, w, h, {});
    const map = hang(mesh, canvas); shared[name] = made[name] = { map, mark: null, again(state, part) { again(renderer, map, pen, () => { this.mark = draw(pen, w, h, state) || null; }, part); } };
  }
  return { ...made, hang };
}
export const fontsForHouse = () => Promise.all([`22px ${HAND}`, `600 27px ${MONO}`, `700 34px ${SANS}`, `26px ${SANS}`].map((font) => document.fonts.load(font, "Aa").catch(() => [])));

// ABOUTME: The whole program printed on one long sheet that is folded like a screen, line 1 to line 1,000 with their own numbers.
// ABOUTME: Each character is looked up as the paper is drawn, so all of it is one draw call and stays sharp from any distance.
import { THREE, addToShader, painted } from "../kit.js";
import { MONO, lightsPaper } from "./paper.js";

// --- the page ---

// A row is a line's number and 64 characters. A page is 48 rows, under a heading and a blank one.
const NUMBERS = 5;
const COLUMNS = 64;
const WIDE = NUMBERS + COLUMNS;
const HEADING = 2;
const ROWS = 48;
const DEEP = HEADING + ROWS;
// How large the type is, and what a character takes across and a row down.
export const EM = 1.04;
const ACROSS = EM * 0.6;
export const DOWN = EM * 1.2;
const LEFT = 1.9;
const TOP = 2.2;
export const PAGE_W = LEFT + WIDE * ACROSS + 1.7;
export const PAGE_H = TOP + DEEP * DOWN + 2.3;

// What a character belongs to: the code, a comment, or a name that the program can jump to.
const [CODE, QUIET, NAMED] = [0, 1, 2];
function kindsOf(text) {
  const kinds = new Array(text.length).fill(CODE);
  const name = /^\s*[A-Za-z_]\w*:/.exec(text);
  if (name) kinds.fill(NAMED, 0, name[0].length);
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "\"" && text[i - 1] !== "\\") quoted = !quoted;
    if (text[i] === "#" && !quoted) { kinds.fill(QUIET, i); break; }
  }
  return kinds;
}

// The program set in rows. A line that is too long goes on in the row below, four characters in from where it began.
export function typeset(source) {
  const lines = source.replace(/\n$/, "").split("\n");
  const rows = [];
  // The row that each line begins in, by its number.
  const begins = [];
  lines.forEach((line, i) => {
    const text = line.replace(/\t/g, "    ").trimEnd();
    const kinds = kindsOf(text);
    const indent = Math.min(text.search(/\S|$/) + 4, 20);
    begins[i + 1] = rows.length;
    let at = 0;
    do {
      const before = at === 0 ? 0 : indent;
      const room = COLUMNS - before;
      let end = at + room;
      if (end < text.length) {
        const space = text.lastIndexOf(" ", end);
        if (space > at + room / 2) end = space;
      }
      rows.push({
        number: at === 0 ? String(i + 1) : "",
        text: " ".repeat(before) + text.slice(at, end).trimEnd(),
        kinds: [...new Array(before).fill(CODE), ...kinds.slice(at, end)]
      });
      at = end;
      while (text[at] === " ") at++;
    } while (at < text.length);
  });
  return {
    rows,
    pages: Math.ceil(rows.length / ROWS),
    // The numbers of the lines that do something: not blank, not a comment, not a name to jump to, not one of the assembler's own words.
    steps: lines.map((line, i) => (/^(?!\w+:)[^#.]/.test(line.trim()) ? i + 1 : 0)).filter(Boolean),
    // Where a line of the program is printed: its row, the page that is on, and the characters that its words begin and end at.
    where(number) {
      const row = begins[number];
      const { text } = rows[row];
      return { row, page: Math.floor(row / ROWS), from: text.search(/\S/), to: text.length };
    },
    rowsFrom: (number) => rows.slice(begins[number])
  };
}

// --- what the shader reads ---

// The shape of every character that is used, painted once: how many dots each takes, and the room around it.
const CELL = { w: 48, h: 96, pad: 8 };
const PER_ROW = 16;
function shapesOf(characters, weight) {
  const [w, h] = [CELL.w + CELL.pad * 2, CELL.h + CELL.pad * 2];
  const shapes = painted(PER_ROW * w, Math.ceil(characters.length / PER_ROW) * h, (g, wide, tall) => {
    g.fillStyle = "#000";
    g.fillRect(0, 0, wide, tall);
    g.fillStyle = "#fff";
    g.font = `${weight} ${CELL.h / 1.2}px ${MONO}`;
    g.textAlign = "center";
    characters.forEach((character, i) => g.fillText(character, (i % PER_ROW) * w + w / 2, Math.floor(i / PER_ROW) * h + CELL.pad + CELL.h * 0.74));
  });
  shapes.flipY = false;
  shapes.anisotropy = 16;
  return shapes;
}

// The shapes, which of them stands at each place of each page, and how much ink there is there, for where they are too small to be told apart.
function lookUps(text, weight) {
  const heading = (page) => {
    const [left, right] = ["Linear Regression, MIPS assembly", `page ${page + 1}`];
    return left + right.padStart(COLUMNS - left.length);
  };
  // The characters in the order they turn up, which is the order their shapes are painted in. An empty place holds the first, the space.
  const order = new Map([[" ", 0]]);
  const tall = text.pages * DEEP;
  const cells = new Uint8Array(WIDE * tall * 2);
  // Twice as many rows: for each of the page's, one for the print and one for the gap under it.
  const grey = new Uint8Array(WIDE * tall * 2 * 2);
  const put = (row, column, words, kindAt) => [...words].forEach((character, i) => {
    if (!order.has(character)) order.set(character, order.size);
    const kind = kindAt(i);
    cells.set([order.get(character), kind], (row * WIDE + column + i) * 2);
    const ink = character === " " ? 0 : /[A-Za-z0-9#@$%&]/.test(character) ? 118 : 62;
    const tone = [128, 0, 255][kind];
    const print = row * 2 * WIDE + column + i;
    grey.set([ink, tone], print * 2);
    grey.set([ink * 0.16, tone], (print + WIDE) * 2);
  });
  for (let page = 0; page < text.pages; page++) {
    put(page * DEEP, NUMBERS, heading(page), () => QUIET);
    text.rows.slice(page * ROWS, (page + 1) * ROWS).forEach((row, i) => {
      put(page * DEEP + HEADING + i, 0, row.number.padStart(NUMBERS - 1), () => QUIET);
      put(page * DEEP + HEADING + i, NUMBERS, row.text, (k) => row.kinds[k]);
    });
  }
  const table = (data, height, smooth) => {
    const texture = new THREE.DataTexture(data, WIDE, height, THREE.RGFormat, THREE.UnsignedByteType);
    texture.magFilter = smooth ? THREE.LinearFilter : THREE.NearestFilter;
    texture.minFilter = smooth ? THREE.LinearMipmapLinearFilter : THREE.NearestFilter;
    texture.generateMipmaps = smooth;
    texture.anisotropy = smooth ? 8 : 1;
    texture.needsUpdate = true;
    return texture;
  };
  return { shapes: shapesOf([...order.keys()], weight), cells: table(cells, tall, false), grey: table(grey, tall * 2, true) };
}

// How many lines of the program can be marked, as with a highlighter.
const MARKS = 6;
const MEASURES = Object.entries({ PAGE_W, LEFT, TOP, ACROSS, DOWN, NUMBERS, WIDE, HEADING, ROWS, DEEP, PER_ROW, PAD: CELL.pad })
  .map(([name, value]) => `const float ${name} = ${value.toFixed(4)};`).join("\n");
const PRINTED_PAGE = `
${MEASURES}
const vec2 CELL = vec2(${CELL.w.toFixed(1)}, ${CELL.h.toFixed(1)});
uniform sampler2D uShapes;
uniform sampler2D uCells;
uniform sampler2D uGrey;
uniform vec4 uMarks[${MARKS}];
uniform vec4 uRunning;
uniform vec3 uPaper;
uniform vec3 uInk;
uniform vec3 uQuiet;
uniform vec3 uMark;
uniform vec3 uOnMark;
uniform vec3 uRunningBar;
uniform vec3 uEdge;
uniform float uBand;
varying float vPage;
varying vec2 vSheet;

// How much of this dot a bar over a line's words covers. A bar is the row it is in, where the words begin and end, and how much is drawn.
float barAt(vec4 bar, float row, float column) {
  if (abs(bar.x - row) > 0.25 || bar.w <= 0.0) return 0.0;
  float from = NUMBERS + bar.y - 0.8;
  return step(from, column) * step(column, mix(from, NUMBERS + bar.z + 0.8, min(bar.w, 1.0)));
}

vec3 printedPage() {
  // A whole number again: handed across the sheet it comes out a hair to either side of one, and every other dot was read a row too high.
  float page = floor(vPage + 0.5);
  vec2 grid = (vSheet - vec2(LEFT, TOP)) / vec2(ACROSS, DOWN);
  vec2 alongX = dFdx(grid);
  vec2 alongY = dFdy(grid);
  // How many dots of the screen a row is tall, and a character wide.
  float rowDots = 1.0 / max(length(vec2(alongX.y, alongY.y)), 1e-4);
  float wideDots = 1.0 / max(length(vec2(alongX.x, alongY.x)), 1e-4);
  // Three rows and three rows, as listing paper is banded.
  float inRows = step(HEADING, grid.y) * step(grid.y, DEEP);
  vec3 colour = uPaper * (1.0 + step(0.5, fract(floor((grid.y - HEADING) / 3.0) * 0.5)) * inRows * uBand * smoothstep(1.2, 3.5, rowDots));
  float tall = float(textureSize(uCells, 0).y);
  if (gl_FrontFacing) {
    vec2 place = floor(grid);
    float printed = step(0.0, grid.x) * step(grid.x, WIDE) * step(0.0, grid.y) * step(grid.y, DEEP);
    vec2 cell = texelFetch(uCells, ivec2(clamp(place.x, 0.0, WIDE - 1.0), page * DEEP + clamp(place.y, 0.0, DEEP - 1.0)), 0).rg * 255.0;
    vec2 atlas = vec2(textureSize(uShapes, 0));
    vec2 corner = vec2(mod(cell.x + 0.5, PER_ROW) - 0.5, floor((cell.x + 0.5) / PER_ROW)) * (CELL + PAD * 2.0) + PAD;
    float letter = textureGrad(uShapes, (corner + clamp(grid - place, 0.0, 1.0) * CELL) / atlas, alongX * CELL / atlas, alongY * CELL / atlas).r;
    vec2 soft = texture2D(uGrey, vec2(grid.x / WIDE, (page * DEEP + grid.y) / tall)).rg;
    float sharp = smoothstep(3.2, 5.6, rowDots) * smoothstep(0.7, 1.5, wideDots);
    float ink = mix(soft.r, letter, sharp) * printed;
    float kind = floor(cell.y + 0.5);
    vec3 pen = mix(
      soft.g < 0.5 ? mix(uQuiet, uInk, soft.g * 2.0) : mix(uInk, uMark, soft.g * 2.0 - 1.0),
      kind < 0.5 ? uInk : kind < 1.5 ? uQuiet : uMark,
      sharp
    );
    float row = page * ROWS + place.y - HEADING;
    colour = mix(colour, uRunningBar, barAt(uRunning, row, grid.x) * printed);
    for (int i = 0; i < ${MARKS}; i++) {
      float marked = barAt(uMarks[i], row, grid.x) * printed;
      colour = mix(colour, uMark, marked);
      pen = mix(pen, uOnMark, marked);
      ink = mix(ink, pow(ink, 0.6), marked);
    }
    colour = mix(colour, pen, ink);
  }
  // Every other fold comes towards the reader and the ones between go away, where less light gets in. The sheet begins without one.
  float toFold = mod(page, 2.0) < 0.5 ? vSheet.x : PAGE_W - vSheet.x;
  float outOfFold = page < 0.5 ? 1.0 : smoothstep(0.0, 13.0, toFold);
  colour *= mix(0.6, 1.0, outOfFold) * lightOnPaper() * (gl_FrontFacing ? 1.0 : 0.7);
  // The edge of the paper, along the top and down each fold that comes forward.
  vec2 oneDot = max(vec2(length(vec2(dFdx(vSheet.x), dFdy(vSheet.x))), length(vec2(dFdx(vSheet.y), dFdy(vSheet.y)))), vec2(1e-4));
  float top = 1.0 - smoothstep(0.6, 1.8, vSheet.y / oneDot.y);
  float fold = (1.0 - smoothstep(0.2, 1.2, (PAGE_W - toFold) / oneDot.x)) * 0.5;
  return mix(colour, uEdge, max(top, fold) * 0.75);
}
`;

// --- the sheet ---

// How far out from the foot of the sheet the ground is darker for it.
const FOOT = 26;

export function buildListing(text, palette, tones, light) {
  // Thin dark strokes are lost on pale paper, so there the type is heavier.
  const pictures = lookUps(text, palette.lightRoom ? 600 : 400);
  const { pages } = text;
  const nothing = () => new THREE.Vector4(-1, 0, 0, 0);
  const marks = Array.from({ length: MARKS }, nothing);
  const running = nothing();

  const shape = new THREE.PlaneGeometry(PAGE_W, PAGE_H);
  shape.setAttribute("aPage", new THREE.InstancedBufferAttribute(Float32Array.from({ length: pages }, (_, i) => i), 1));
  const paper = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  // Marked as lit already, or the engine would light it a second time.
  paper.userData.litFace = true;
  addToShader(paper, "listing", (shader) => {
    Object.assign(shader.uniforms, {
      uShapes: { value: pictures.shapes }, uCells: { value: pictures.cells }, uGrey: { value: pictures.grey },
      uMarks: { value: marks }, uRunning: { value: running },
      uPaper: { value: tones.page }, uInk: { value: tones.ink }, uQuiet: { value: tones.quiet }, uEdge: { value: tones.edge },
      uMark: { value: tones.mark }, uOnMark: { value: tones.onMark },
      uRunningBar: { value: tones.page.clone().lerp(tones.ink, palette.lightRoom ? 0.16 : 0.2) },
      uBand: { value: palette.lightRoom ? -0.05 : 0.22 }
    });
    shader.vertexShader = "attribute float aPage;\nvarying float vPage;\nvarying vec2 vSheet;\n" + shader.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
  vPage = aPage;
  vSheet = vec2(uv.x * ${PAGE_W.toFixed(4)}, (1.0 - uv.y) * ${PAGE_H.toFixed(4)});`);
    shader.fragmentShader = PRINTED_PAGE + shader.fragmentShader.replace("#include <opaque_fragment>", "outgoingLight = printedPage();\n#include <opaque_fragment>");
    // Last, because what it adds goes in front, and the page is drawn with it.
    lightsPaper(shader, light);
  });
  // The engine lets go of a material's own picture and knows nothing of these.
  paper.addEventListener("dispose", () => { for (const picture of Object.values(pictures)) picture.dispose(); });
  const wall = new THREE.InstancedMesh(shape, paper, pages);
  wall.frustumCulled = false;

  // Where the sheet meets the ground it keeps the light off it.
  const fall = painted(8, 64, (g, w, h) => {
    const down = g.createLinearGradient(0, 0, 0, h);
    const full = palette.lightRoom ? 0.34 : 0.8;
    for (const [at, share] of [[0, 1], [0.16, 0.62], [0.45, 0.22], [1, 0]]) down.addColorStop(at, `rgba(0, 0, 0, ${share * full})`);
    g.fillStyle = down;
    g.fillRect(0, 0, w, h);
  });
  const feet = new THREE.BufferAttribute(new Float32Array((pages + 1) * 6), 3);
  const footShape = new THREE.BufferGeometry()
    .setAttribute("position", feet)
    .setAttribute("uv", new THREE.Float32BufferAttribute(Array.from({ length: pages + 1 }, () => [0.5, 1, 0.5, 0]).flat(), 2));
  footShape.setIndex(Array.from({ length: pages }, (_, i) => [0, 1, 2, 2, 1, 3].map((corner) => i * 2 + corner)).flat());
  const shadow = new THREE.Mesh(footShape, new THREE.MeshBasicMaterial({ map: fall, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  shadow.frustumCulled = false;
  shadow.renderOrder = -0.5;

  const group = new THREE.Group();
  group.add(shadow, wall);
  const matrices = Array.from({ length: pages }, () => new THREE.Matrix4());
  const [x, y, z] = [new THREE.Vector3(), new THREE.Vector3(0, 1, 0), new THREE.Vector3()];
  const bar = (into, number, much) => {
    const { row, from, to } = text.where(number);
    into.set(row, from, to, much);
  };
  const marked = [];
  return {
    group,
    // Where a page stands: its middle, with x along its rows, y up and z out of the print.
    matrixOf: (page) => matrices[page],
    // Marks a line of the program as a highlighter would. `much`, from 0 to 1, is how far across its words the pen has gone.
    mark(number, much) {
      if (!marked.includes(number)) marked.push(number);
      const slot = marked.indexOf(number);
      if (slot >= MARKS) throw new Error(`listing: line ${number} is one more than the ${MARKS} that can be marked`);
      bar(marks[slot], number, much);
    },
    // Shows the line that is being run, with a quiet bar, and puts `dot` in the margin beside its number, a little off the paper. A page can
    // be turned so far from the reader that nothing of its print shows. The dot would still stand out past the page before it.
    run(number, dot, camera) {
      const { row, page } = text.where(number);
      bar(running, number, 1);
      dot.position.set(LEFT / 2 - PAGE_W / 2, PAGE_H / 2 - TOP - (HEADING + (row % ROWS) + 0.5) * DOWN, 0.6).applyMatrix4(matrices[page]);
      z.setFromMatrixColumn(matrices[page], 2);
      x.copy(camera.position).sub(dot.position).normalize();
      dot.visible = z.dot(x) > 0.1;
    },
    // Shows none.
    rest() { running.w = 0; },
    // Stands the sheet up. on(s, aside) is a place along the way it goes, and leans(page) how far a page is turned from that way: one to this
    // side of it and the next to the other, so the sheet as a whole keeps to it.
    stand(on, leans) {
      let [s, aside, side] = [0, (-PAGE_W * Math.sin(leans(0))) / 2, 1];
      let last = on(s, aside);
      const foot = (i, near, out) => {
        feet.setXYZ(i * 2, near.x, 0.06, near.z);
        feet.setXYZ(i * 2 + 1, out.x, 0.06, out.z);
      };
      foot(0, last, on(s, aside + FOOT));
      for (let page = 0; page < pages; page++) {
        const lean = leans(page);
        s += PAGE_W * Math.cos(lean);
        aside += side * PAGE_W * Math.sin(lean);
        side = -side;
        const next = on(s, aside);
        x.set(next.x - last.x, 0, next.z - last.z).normalize();
        z.set(-x.z, 0, x.x);
        matrices[page].makeBasis(x, y, z).setPosition((last.x + next.x) / 2, PAGE_H / 2, (last.z + next.z) / 2);
        wall.setMatrixAt(page, matrices[page]);
        foot(page + 1, next, on(s, aside + FOOT));
        last = next;
      }
      wall.instanceMatrix.needsUpdate = true;
      feet.needsUpdate = true;
    }
  };
}

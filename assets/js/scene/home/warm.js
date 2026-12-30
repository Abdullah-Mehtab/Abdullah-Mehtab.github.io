// ABOUTME: Gets shaders and pictures ready before they are needed, a few in every frame, so that the page never stands still while the graphics driver works on a batch.
// ABOUTME: Shaders are handed over first; once all are compiled each is asked for its values once, because that is when a driver does the rest.

// The next frame. A page in the background has none, so it does not wait for one for ever.
export const nextFrame = () => new Promise((go) => { const late = setTimeout(go, 120); requestAnimationFrame(() => { clearTimeout(late); setTimeout(go, 0); }); });

// Getting the house ready is long work in small pieces, on the page's thread and on the graphics card, and several of them go on at once. They share one purse: in every frame they may spend so much of the time the last one took (SHARE), at least
// LEAST and at most MOST thousandths of a second between them, and then the page moves on. Where frames are slow the pieces are long: with 8 ms in every frame, a computer that draws in software would need 195 frames and two minutes until the cat is there.
const [SHARE, LEAST, MOST] = [0.4, 6, 100]; let purse = LEAST, since = 0, last = 0, next = null;
// To be awaited between two pieces of such work.
export async function turn() {
  const now = performance.now(); purse -= now - since; since = now; if (purse > 0) return;
  next ??= nextFrame().then(() => { const now = performance.now(); purse = Math.min(MOST, Math.max(LEAST, (now - last) * SHARE)); since = last = now; next = null; }); await next;
}

let ready = new WeakSet(); const materialsOf = (things) => { const parts = new Map(); things.traverse((o) => { if (o.material && !parts.has(o.material)) parts.set(o.material, o); }); return parts; };
// The graphics card has lost everything: nothing is ready any more.
export const forget = () => { ready = new WeakSet(); };
// The shaders of these things. They may have no shape yet: a shader does not ask for it.
export async function shadersOf(renderer, camera, things, scene = null) {
  const programs = new Set(), gl = renderer.getContext();
  for (const [material, part] of materialsOf(things)) { renderer.compile(part, camera, scene); const program = renderer.properties.get(material).currentProgram; if (ready.has(program) || programs.has(program)) continue; programs.add(program); await turn(); }
  // The driver says when it has got one ready. One whose graphics card was taken away says nothing any more.
  while (!gl.isContextLost() && [...programs].some((program) => !program.isReady())) await new Promise((go) => setTimeout(go, 10));
  for (const program of programs) { ready.add(program); program.getUniforms(); await turn(); }
}
// The pictures on them: otherwise all of them travel to the graphics card in the one frame in which the house comes into view.
export async function picturesOf(renderer, things) {
  const pictures = new Set(); for (const { uniforms } of materialsOf(things).keys()) for (const { value } of Object.values(uniforms || {})) if (value?.isTexture && !value.isExternalTexture && !value.isRenderTargetTexture && !value.isDepthTexture && !ready.has(value)) pictures.add(value);
  for (const picture of pictures) { ready.add(picture); renderer.initTexture(picture); await turn(); }
}
export async function warm(renderer, camera, things, scene = null) { await shadersOf(renderer, camera, things, scene); await picturesOf(renderer, things); }

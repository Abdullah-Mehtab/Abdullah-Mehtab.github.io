// ABOUTME: Gets shaders and pictures ready before they are needed, one at a time with a frame between them, so that the page never stands still while the graphics driver works on a batch.
// ABOUTME: Each is handed over in a frame of its own; once all are compiled each is asked for its values once, in a frame of its own again, because that is when a driver does the rest.

// The next frame. A page in the background has none, so it does not wait for one for ever.
export const nextFrame = () => new Promise((go) => { const late = setTimeout(go, 120); requestAnimationFrame(() => { clearTimeout(late); setTimeout(go, 0); }); });

// For long work that is done in pieces: a pause whenever a piece has lasted a few thousandths of a second, so that the page goes on moving meanwhile. Each pause lets a frame through, and where frames are slow the next piece is as long as the
// pause was: at 8 ms a piece, a computer that draws in software drew 195 frames before the cat was there, for two minutes.
export function breather() {
  let since = performance.now(), piece = 8; return async () => { const now = performance.now(); if (now - since < piece) return; await new Promise((go) => setTimeout(go, 0)); since = performance.now(); piece = Math.min(100, Math.max(8, since - now)); };
}

const ready = new WeakSet();
export async function warm(renderer, camera, things, scene = null) {
  const parts = new Map(), programs = new Set(), compiled = []; things.traverse((o) => { if (o.material && !parts.has(o.material)) parts.set(o.material, o); });
  for (const [material, part] of parts) { compiled.push(renderer.compileAsync(part, camera, scene)); const program = renderer.properties.get(material).currentProgram; if (ready.has(program) || programs.has(program)) continue; programs.add(program); await nextFrame(); }
  await Promise.all(compiled); for (const program of programs) { ready.add(program); program.getUniforms(); await nextFrame(); }
  // The pictures too: otherwise all of them travel to the graphics card in the one frame in which the house comes into view.
  const pictures = new Set(); for (const { uniforms } of parts.keys()) for (const { value } of Object.values(uniforms || {})) if (value?.isTexture && !value.isRenderTargetTexture && !value.isDepthTexture && !ready.has(value)) pictures.add(value); for (const picture of pictures) { ready.add(picture); renderer.initTexture(picture); await nextFrame(); }
}

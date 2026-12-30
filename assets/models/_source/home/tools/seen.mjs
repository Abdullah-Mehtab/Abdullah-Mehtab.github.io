// ABOUTME: Finds every face of the house that a visitor can ever see, by drawing each in a colour of its own from all along the page's way, on a desktop and in the upright windows of phones and tablets, where the camera stands elsewhere.
// ABOUTME: Usage: node seen.mjs <folder with house.json, house.bin.gz, faces.bin> <seen.json>. The site has to be served with that house in it: SITE_URL says where, CHROME_PATH names the browser.
import puppeteer from 'puppeteer-core';
import { readFileSync, writeFileSync } from 'node:fs';
const [, , folder, out] = process.argv; const faces = new Uint32Array(readFileSync(`${folder}/faces.bin`).buffer.slice(0));
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH, headless: 'shell', args: [...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--ignore-gpu-blocklist', '--enable-gpu', '--hide-scrollbars'] });
try {
  const page = await browser.newPage(); page.on('pageerror', (e) => console.log('[thrown]', String(e).slice(0, 400))); const seen = new Set(); let drawn = 0;
  // The last one is a phone whose browser has put its own bars away: the picture is as high as with them and can open further down.
  for (const [width, height, picture] of [[1440, 810], [1100, 900], [2100, 900], [393, 664], [360, 546], [820, 1100], [1024, 1366], [393, 745, 434]]) {
    await page.setViewport({ width, height }); await page.goto((process.env.SITE_URL || 'http://localhost:4173') + '/?scene-debug&still', { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => document.body.classList.contains('home-built'), { timeout: 30000 });
    if (picture) await page.evaluate((high) => { document.body.style.setProperty('--picture', `${high}px`); window.homeHouse.measure(); }, picture);
    const list = await page.evaluate(async () => {
      const H = window.homeHouse, [THREE, { unpack, unpacked }] = await Promise.all(['vendor/three/three.module.min.js', 'js/scene/home/house.js'].map((path) => import(`/assets/${path}`))); H.stop(); const { low, table } = H.house, scale = table.span / 65535, at = [], ids = [];
      // The triangles in the order of the file: the page puts those of the standing house in another one.
      const { place, ids: corners } = await unpack(await unpacked(await (await fetch('/assets/models/home/house.bin.gz')).blob()), table.corners, table.triangles);
      for (const part of table.parts) { if (part.at) continue; for (let t = part.start; t < part.start + part.count; t += 3) { const id = t / 3 + 1; for (let k = 0; k < 3; k++) { const i = corners[t + k] * 3; at.push(place[i] * scale + low.x, place[i + 1] * scale + low.y, place[i + 2] * scale + low.z); ids.push(id & 255, (id >> 8) & 255, (id >> 16) & 255, 255); } } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3)); g.setAttribute('aId', new THREE.BufferAttribute(new Uint8Array(ids), 4, true)); const scene = new THREE.Scene();
      const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ toneMapped: false, vertexShader: 'attribute vec4 aId; flat varying vec4 vId; void main() { vId = aId; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'flat varying vec4 vId; void main() { gl_FragColor = vId; }' })); mesh.frustumCulled = false; scene.add(mesh);
      const box = document.querySelector('.home-canvas').getBoundingClientRect(), [w, h] = [box.width, box.height].map((v) => Math.floor(v * Math.min(2.5, 2300 / box.width))); const target = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); const px = new Uint8Array(w * h * 4); const found = new Uint8Array(table.triangles + 2); let n = 0;
      const clear = new THREE.Color(0, 0, 0); H.renderer.setClearColor(clear, 0);
      const shot = (s, x, y) => { H.at(s, x, y); H.renderer.setRenderTarget(target); H.renderer.clear(); H.renderer.render(scene, H.camera); H.renderer.readRenderTargetPixels(target, 0, 0, w, h, px); for (let i = 0; i < px.length; i += 4) { const id = px[i] | (px[i + 1] << 8) | (px[i + 2] << 16); if (id) found[id] = 1; } n++; };
      const S = H.stops(); S.forEach((s, i) => { for (const k of [0, 0.25, 0.5, 0.75, 1]) for (const [x, y] of [[0, 0], [-1, -1], [1, 1], [-1, 1], [1, -1]]) shot(s.from + (s.to - s.from) * k, x, y); if (S[i + 1]) for (let k = 0.06; k < 1; k += 0.06) shot(s.to + (S[i + 1].from - s.to) * k, Math.sin(k * 40), Math.cos(k * 31)); });
      return { n, seen: [...found.keys()].filter((i) => found[i]).map((i) => i - 1) };
    });
    drawn += list.n; for (const t of list.seen) seen.add(faces[t]); console.log(`${width}x${height}: ${list.n} pictures, ${seen.size} faces seen so far`);
  }
  writeFileSync(out, JSON.stringify([...seen])); console.log(`${drawn} pictures, ${seen.size} faces of ${new Set(faces).size} can be seen`);
} finally { await browser.close(); }

// ABOUTME: What is behind the house: the sky, its stars, and the roofs of the city with their lit windows.
import * as THREE from "../../../vendor/three/three.module.min.js";
import { SKY } from "./shading.js";

const some = (n) => { const s = Math.sin(n * 91.7 + 3.1) * 43758.5453; return s - Math.floor(s); };

export function nightSky(shared) {
  const group = new THREE.Group();
  const back = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)),
    new THREE.ShaderMaterial({ uniforms: shared, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: "void main() { gl_Position = vec4(position.xy, 1.0, 1.0); }", fragmentShader: `${SKY} void main() { gl_FragColor = vec4(skyAt(gl_FragCoord.xy), 1.0); }` }));
  back.frustumCulled = false; back.renderOrder = -10; group.add(back);

  // Stars: few, and still. The face is what the sky is for.
  const stars = [], size = []; for (let i = 0; i < 420; i++) { stars.push((some(i) - 0.5) * 210, 12 + some(i + 500) ** 0.8 * 78, -80); size.push(0.5 + some(i + 900) ** 6 * 2.2, some(i + 50) * 6.3); }
  const starry = new THREE.BufferGeometry(); starry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(stars), 3)); starry.setAttribute("aSize", new THREE.BufferAttribute(new Float32Array(size), 2));
  const starUniforms = { uTime: shared.uTime, uInk: { value: new THREE.Color("#fff") }, uLoud: { value: 0.6 }, uRatio: { value: 1 } };
  const starPoints = new THREE.Points(starry, new THREE.ShaderMaterial({ uniforms: starUniforms, transparent: true, depthWrite: false, toneMapped: false,
    vertexShader: "attribute vec2 aSize; uniform float uTime; uniform float uRatio; varying float vA; void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = (1.0 + aSize.x) * uRatio; vA = 0.35 + 0.4 * aSize.x + 0.2 * sin(uTime * 0.8 + aSize.y); }",
    fragmentShader: "uniform vec3 uInk; uniform float uLoud; varying float vA; void main() { float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(uInk, (1.0 - smoothstep(0.3, 0.5, r)) * min(vA, 1.0) * uLoud); }" }));
  starPoints.frustumCulled = false; starPoints.renderOrder = -9; group.add(starPoints);
  // Whoever roams with the cat (play/) looks up and round as well: stars of the same kind on every side. They are only made when somebody does.
  function starsAround() {
    const at = [], size = []; for (let i = 0; i < 900; i++) { const a = some(i + 2000) * 6.2832, up = 0.10 + 1.35 * some(i + 3000) ** 1.3; at.push(700 * Math.cos(up) * Math.cos(a), 700 * Math.sin(up), 700 * Math.cos(up) * Math.sin(a)); size.push(0.5 + some(i + 4000) ** 6 * 2.2, some(i + 5000) * 6.3); }
    const geometry = new THREE.BufferGeometry(); geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(at), 3)); geometry.setAttribute("aSize", new THREE.BufferAttribute(new Float32Array(size), 2)); const points = new THREE.Points(geometry, starPoints.material); points.frustumCulled = false; points.renderOrder = -9; return points;
  }

  // The city: three rows of flat roofs with tanks on them, a dome and its minarets further off. Fronts only, nobody walks round them.
  const place = [], tone = [], faces = [], lights = [], glint = [];
  const quad = (x0, y0, x1, y1, z, t) => { const n = place.length / 3; place.push(x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z); for (let i = 0; i < 4; i++) tone.push(t); faces.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  const houses = (z, from, to, low, high, near, seed, lamps) => {
    let x = from, i = seed; while (x < to) { i += 1; const w = 4 + some(i) * 5.5, h = low + some(i + 40) * (high - low); quad(x, -1, x + w, h, z, near);
      if (some(i + 11) > 0.35) { const tx = x + 0.6 + some(i + 12) * (w - 2.4); quad(tx, h, tx + 1.1, h + 1.2, z, near); } if (some(i + 21) > 0.55) quad(x + w * 0.55, h, x + w * 0.95, h + 1.9, z, near); if (some(i + 31) > 0.5) quad(x + w * 0.3, h, x + w * 0.3 + 0.05, h + 1.5, z, near * 0.7);
      for (let floor = 0; floor * 3 + 2.6 < h * 0.72; floor++) for (let c = 0; c < Math.floor(w / 1.7); c++) if (some(i * 7 + floor * 13 + c * 29) < lamps) { lights.push(x + 0.9 + c * 1.7, floor * 3 + 1.7, z + 0.1); glint.push(0.35 + 0.65 * some(i + c * 3 + floor), some(i * 3 + c) * 6.3); }
      x += w - 0.02; } };
  houses(-52, -130, 130, 8, 19, 0.30, 300, 0.26); houses(-34, -90, 90, 6, 14, 0.5, 1, 0.2);
  { const z = -33.5, x = -31, t = 0.5; quad(x - 6, 0, x + 6, 11, z, t); for (const s of [-1, 1]) { quad(x + s * 8 - 0.7, 0, x + s * 8 + 0.7, 21, z, t); quad(x + s * 8 - 1, 17.4, x + s * 8 + 1, 17.9, z, t); quad(x + s * 8 - 0.35, 21, x + s * 8 + 0.35, 23, z, t); }
    const n = place.length / 3; place.push(x, 11, z); tone.push(t); for (let k = 0; k <= 22; k++) { const a = Math.PI * (k / 22); place.push(x + Math.cos(a) * 4.6 * (1 + 0.1 * Math.sin(a * 2) ** 2), 11 + Math.sin(a) * 5.4 + (k === 11 ? 1.4 : 0), z); tone.push(t); if (k) faces.push(n, n + k, n + k + 1); } }
  houses(-15, -70, 70, 3.2, 7.6, 0.72, 60, 0.05);
  const city = new THREE.BufferGeometry(); city.setAttribute("position", new THREE.BufferAttribute(new Float32Array(place), 3)); city.setAttribute("aTone", new THREE.BufferAttribute(new Float32Array(tone), 1)); city.setIndex(faces);
  const cityUniforms = { ...shared, uCity: { value: new THREE.Color() } };
  const cityMesh = new THREE.Mesh(city, new THREE.ShaderMaterial({ uniforms: cityUniforms, toneMapped: false,
    vertexShader: "attribute float aTone; varying float vTone; void main() { vTone = aTone; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform vec3 uCity; varying float vTone; ${SKY} void main() { gl_FragColor = vec4(mix(skyAt(gl_FragCoord.xy), uCity, vTone), 1.0); }` }));
  cityMesh.frustumCulled = false; cityMesh.renderOrder = -8; group.add(cityMesh);
  const lamps = new THREE.BufferGeometry(); lamps.setAttribute("position", new THREE.BufferAttribute(new Float32Array(lights), 3)); lamps.setAttribute("aGlint", new THREE.BufferAttribute(new Float32Array(glint), 2));
  const lampUniforms = { uTime: shared.uTime, uHighAtOne: { value: 1000 }, uInk: { value: new THREE.Color("#ffd9a0") }, uLoud: { value: 1 } };
  const lampPoints = new THREE.Points(lamps, new THREE.ShaderMaterial({ uniforms: lampUniforms, transparent: true, depthWrite: false, toneMapped: false,
    vertexShader: "attribute vec2 aGlint; uniform float uTime; uniform float uHighAtOne; varying float vA; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = clamp(0.30 * uHighAtOne / -p.z, 1.4, 6.0); vA = aGlint.x * (0.86 + 0.14 * sin(uTime * 1.3 + aGlint.y)); }",
    fragmentShader: "uniform vec3 uInk; uniform float uLoud; varying float vA; void main() { float r = length(gl_PointCoord - 0.5); gl_FragColor = vec4(uInk, (1.0 - smoothstep(0.32, 0.5, r)) * vA * uLoud); }" }));
  lampPoints.frustumCulled = false; lampPoints.renderOrder = -7; group.add(lampPoints);
  // painted: the roofs, which are fronts only, their lamps, and the stars, which all hang on one wall behind them. They are there for the page alone.
  return { group, painted: [cityMesh, lampPoints, starPoints], starsAround, stars: starUniforms, city: cityUniforms, lamps: lampUniforms };
}

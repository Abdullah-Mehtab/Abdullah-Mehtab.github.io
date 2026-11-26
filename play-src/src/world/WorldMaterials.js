// ABOUTME: Defines reusable materials, procedural textures, and island geometry helpers.
// ABOUTME: Keeps the /play world stylized and cheap enough for static GitHub Pages.
import * as THREE from 'three';

export const WATER_Y = -0.55;
export const QUALITY_PROFILES = {
  low: { clouds: 5, water: 'low' },
  medium: { clouds: 9, water: 'medium' },
  high: { clouds: 12, water: 'high' }
};
export const QUALITY_ORDER = ['low', 'medium', 'high'];

export function createWorldMaterials() {
  const grassTexture = makeGrassTexture(1024);
  grassTexture.wrapS = THREE.RepeatWrapping;
  grassTexture.wrapT = THREE.RepeatWrapping;
  grassTexture.repeat.set(58, 58);
  grassTexture.magFilter = THREE.LinearFilter;
  grassTexture.minFilter = THREE.LinearMipmapLinearFilter;
  grassTexture.anisotropy = 12;

  const sandTexture = makeSandTexture(512);
  sandTexture.wrapS = THREE.RepeatWrapping;
  sandTexture.wrapT = THREE.RepeatWrapping;
  sandTexture.repeat.set(18, 18);
  sandTexture.anisotropy = 12;

  return {
    ground: new THREE.MeshStandardMaterial({
      color: 0x5f9f58,
      map: grassTexture,
      roughness: 0.96,
      metalness: 0.01,
      vertexColors: false,
      side: THREE.DoubleSide
    }),
    sand: new THREE.MeshStandardMaterial({ color: 0xe9bd8a, map: sandTexture, roughness: 0.98, metalness: 0.0 }),
    grassSandBlend: makeRadialBlendMaterial({
      inner: 136,
      outer: 151,
      colorA: 0x245b26,
      colorB: 0xe4ca91,
      opacity: 0.58,
      noise: 0.28
    }),
    wetSandBlend: makeRadialBlendMaterial({
      inner: 151,
      outer: 166,
      colorA: 0xcab37a,
      colorB: 0xa5e6dc,
      opacity: 0.34,
      noise: 0.24
    }),
    shoreWash: makeRadialBlendMaterial({
      inner: 158,
      outer: 190,
      colorA: 0xc5fff0,
      colorB: 0x2bb6c3,
      opacity: 0.28,
      noise: 0.38,
      animated: true
    }),
    shoreCliff: new THREE.MeshStandardMaterial({ color: 0x8f795c, roughness: 0.96, metalness: 0.0 }),
    foam: new THREE.MeshBasicMaterial({ color: 0xf1fff6, transparent: true, opacity: 0.26, depthWrite: false }),
    water: makeWaterMaterial()
  };
}

export function makeIslandGeometry(radius, segments = 144, scale = 1) {
  const shape = makeIslandShape(radius, segments, scale);
  const geometry = new THREE.ShapeGeometry(shape);
  const position = geometry.attributes.position;
  const colors = [];
  const deepGrass = new THREE.Color(0x2f703f);
  const meadow = new THREE.Color(0x76b962);
  const warmGrass = new THREE.Color(0xb2c766);
  const coast = new THREE.Color(0xd9b075);
  const temp = new THREE.Color();

  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i);
    const y = position.getY(i);
    const dist = Math.hypot(x, y) / (radius * scale);
    const noise = pseudoRandom(i * 13.71) * 0.18;
    const coastAmount = THREE.MathUtils.smoothstep(dist, 0.66, 1.0);
    temp.copy(deepGrass).lerp(meadow, Math.min(1, dist * 0.72 + noise));
    temp.lerp(warmGrass, Math.max(0, 0.5 - dist) * 0.34);
    temp.lerp(coast, coastAmount * 0.24);
    colors.push(temp.r, temp.g, temp.b);
  }

  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.rotateX(-Math.PI / 2);
  geometry.computeVertexNormals();
  return geometry;
}

export function makeIslandBandGeometry(radius, innerScale, outerScale, segments = 144) {
  const shape = makeIslandShape(radius, segments, outerScale);
  const hole = makeIslandPath(radius, segments, innerScale, true);
  shape.holes.push(hole);
  const geometry = new THREE.ShapeGeometry(shape);
  geometry.rotateX(-Math.PI / 2);
  geometry.computeVertexNormals();
  return geometry;
}

export function getIslandCoastPoints(radius, scale = 1, segments = 144) {
  const points = [];
  for (let i = 0; i < segments; i += 1) {
    const angle = (i / segments) * Math.PI * 2;
    const r = islandRadiusAt(angle, radius) * scale;
    points.push([Math.cos(angle) * r, Math.sin(angle) * r]);
  }
  return points;
}

export function getIslandBoundaryRadius(x, z, radius, scale = 1) {
  return islandRadiusAt(Math.atan2(z, x), radius) * scale;
}

export function getIslandBoundaryRatio(x, z, radius, scale = 1) {
  return Math.hypot(x, z) / Math.max(0.001, getIslandBoundaryRadius(x, z, radius, scale));
}

function makeIslandShape(radius, segments, scale) {
  const shape = new THREE.Shape();
  const points = getIslandCoastPoints(radius, scale, segments);
  points.forEach(([x, y], index) => {
    if (index === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();
  return shape;
}

function makeIslandPath(radius, segments, scale, reverse = false) {
  const points = getIslandCoastPoints(radius, scale, segments);
  const ordered = reverse ? points.reverse() : points;
  const path = new THREE.Path();
  ordered.forEach(([x, y], index) => {
    if (index === 0) path.moveTo(x, y);
    else path.lineTo(x, y);
  });
  path.closePath();
  return path;
}

function islandRadiusAt(angle, radius) {
  const long = Math.sin(angle * 3.0 + 0.4) * 0.052;
  const medium = Math.cos(angle * 5.0 - 0.8) * 0.038;
  const small = Math.sin(angle * 9.0 + 1.7) * 0.018;
  const northHeadland = Math.exp(-Math.pow(angleDistance(angle, Math.PI * 0.5), 2) / 0.28) * 0.09;
  const westBite = Math.exp(-Math.pow(angleDistance(angle, Math.PI * 0.96), 2) / 0.18) * -0.08;
  const southShelf = Math.exp(-Math.pow(angleDistance(angle, Math.PI * 1.48), 2) / 0.22) * 0.045;
  return radius * (0.92 + long + medium + small + northHeadland + westBite + southShelf);
}

function angleDistance(a, b) {
  return Math.atan2(Math.sin(a - b), Math.cos(a - b));
}

export function makeWaterMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      time: { value: 0 },
      deep: { value: new THREE.Color(0x188eb0) },
      shallow: { value: new THREE.Color(0x38d3d5) },
      horizon: { value: new THREE.Color(0xc4f4ff) },
      sun: { value: new THREE.Color(0xfff1b8) }
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorld;
      varying float vWave;
      uniform float time;
      void main() {
        vUv = uv;
        vec3 transformed = position;
        float waveA = sin(position.x * 0.04 + time * 0.72) * 0.22;
        float waveB = cos(position.y * 0.055 - time * 0.48) * 0.15;
        float chop = sin((position.x + position.y) * 0.12 + time * 1.2) * 0.035;
        float wave = waveA + waveB + chop;
        transformed.z += wave;
        vWave = wave;
        vWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      varying vec3 vWorld;
      varying float vWave;
      uniform vec3 deep;
      uniform vec3 shallow;
      uniform vec3 horizon;
      uniform vec3 sun;
      uniform float time;
      void main() {
        float radius = length(vWorld.xz);
        float shallowMix = 1.0 - smoothstep(142.0, 244.0, radius);
        float horizonMix = smoothstep(150.0, 380.0, radius);
        float longBands = sin(dot(vWorld.xz, vec2(0.028, 0.041)) + time * 0.55) * 0.5 + 0.5;
        float crossBands = sin(dot(vWorld.xz, vec2(-0.034, 0.026)) - time * 0.38) * 0.5 + 0.5;
        float fineBands = sin(dot(vWorld.xz, vec2(0.19, -0.16)) - time * 1.05) * 0.5 + 0.5;
        float sparkle = pow(max(0.0, fineBands * longBands), 10.0) * (1.0 - horizonMix * 0.72) * 0.22;
        float shoreBand = smoothstep(146.0, 158.0, radius) * (1.0 - smoothstep(166.0, 188.0, radius));
        float laceA = sin(dot(vWorld.xz, vec2(0.12, -0.08)) + time * 1.15) * 0.5 + 0.5;
        float laceB = sin(dot(vWorld.xz, vec2(-0.07, 0.15)) - time * 0.92) * 0.5 + 0.5;
        float shoreLace = shoreBand * smoothstep(0.48, 0.92, laceA * laceB + vWave * 0.35);
        vec3 color = mix(deep, shallow, clamp(shallowMix + vWave * 0.18, 0.0, 1.0));
        color += (longBands * 0.028 + crossBands * 0.018) * (1.0 - horizonMix * 0.42);
        color += sparkle * sun;
        color = mix(color, vec3(0.82, 1.0, 0.94), shoreLace * 0.34);
        color += shoreBand * vec3(0.02, 0.06, 0.055);
        color = mix(color, horizon, horizonMix * 0.82);
        color = mix(color, vec3(0.72, 0.94, 0.98), 0.08 + horizonMix * 0.16);
        float alpha = mix(0.9, 0.88, horizonMix) + shoreLace * 0.035;
        gl_FragColor = vec4(color, alpha);
      }
    `
  });
}

function makeRadialBlendMaterial({ inner, outer, colorA, colorB, opacity = 0.5, noise = 0.2, animated = false }) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      inner: { value: inner },
      outer: { value: outer },
      colorA: { value: new THREE.Color(colorA) },
      colorB: { value: new THREE.Color(colorB) },
      opacity: { value: opacity },
      noiseAmount: { value: noise },
      time: { value: 0 },
      animated: { value: animated ? 1 : 0 }
    },
    vertexShader: `
      varying vec3 vPos;
      varying vec2 vUv;
      void main() {
        vPos = position;
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vPos;
      varying vec2 vUv;
      uniform float inner;
      uniform float outer;
      uniform vec3 colorA;
      uniform vec3 colorB;
      uniform float opacity;
      uniform float noiseAmount;
      uniform float time;
      uniform int animated;
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
      }
      void main() {
        float radius = length(vPos.xz);
        float t = smoothstep(inner, outer, radius);
        float featherIn = smoothstep(inner, inner + (outer - inner) * 0.32, radius);
        float featherOut = 1.0 - smoothstep(outer - (outer - inner) * 0.34, outer, radius);
        float n = noise(vPos.xz * 0.075 + vec2(time * 0.045 * float(animated), -time * 0.025 * float(animated)));
        float brokenEdge = 1.0 + (n - 0.5) * noiseAmount;
        float alpha = featherIn * featherOut * opacity * brokenEdge;
        vec3 color = mix(colorA, colorB, clamp(t + (n - 0.5) * 0.18, 0.0, 1.0));
        gl_FragColor = vec4(color, clamp(alpha, 0.0, opacity));
      }
    `
  });
}

function makeSandTexture(size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, size, size);
  gradient.addColorStop(0, '#cab37a');
  gradient.addColorStop(0.45, '#efd6a2');
  gradient.addColorStop(1, '#a68658');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 9000; i += 1) {
    const x = pseudoRandom(i * 2.13) * size;
    const y = pseudoRandom(i * 3.79) * size;
    const r = 0.45 + pseudoRandom(i * 5.11) * 1.4;
    const light = pseudoRandom(i * 7.71);
    ctx.globalAlpha = 0.08 + pseudoRandom(i * 11.17) * 0.14;
    ctx.fillStyle = light > 0.54 ? '#fff0c5' : '#80633f';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 90; i += 1) {
    const x = pseudoRandom(i * 17.3) * size;
    const y = pseudoRandom(i * 19.9) * size;
    ctx.globalAlpha = 0.05;
    ctx.strokeStyle = '#7d5a35';
    ctx.lineWidth = 1 + pseudoRandom(i * 23.5) * 2;
    ctx.beginPath();
    ctx.ellipse(x, y, 14 + pseudoRandom(i * 29.1) * 38, 2 + pseudoRandom(i * 31.7) * 6, pseudoRandom(i * 37.1) * Math.PI, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  return new THREE.CanvasTexture(canvas);
}

function makeGrassTexture(size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, size, size);
  gradient.addColorStop(0, '#4f8f42');
  gradient.addColorStop(0.52, '#6eaa55');
  gradient.addColorStop(1, '#2e6d34');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 72; i += 1) {
    const x = pseudoRandom(i * 3.17) * size;
    const y = pseudoRandom(i * 7.43) * size;
    const width = 44 + pseudoRandom(i * 11.91) * 120;
    const height = 8 + pseudoRandom(i * 13.67) * 22;
    const rotation = -0.68 + pseudoRandom(i * 17.23) * 1.34;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.globalAlpha = 0.035 + pseudoRandom(i * 19.41) * 0.06;
    ctx.fillStyle = pseudoRandom(i * 23.19) > 0.5 ? '#a5d76e' : '#255c2d';
    ctx.fillRect(-width / 2, -height / 2, width, height);
    ctx.restore();
  }

  for (let i = 0; i < 24000; i += 1) {
    const x = pseudoRandom(i * 2.37) * size;
    const y = pseudoRandom(i * 5.81) * size;
    const length = 2 + pseudoRandom(i * 7.61) * 9;
    const angle = -Math.PI / 2 + (pseudoRandom(i * 11.43) - 0.5) * 0.9;
    const green = pseudoRandom(i * 13.17);
    ctx.globalAlpha = 0.06 + pseudoRandom(i * 17.77) * 0.16;
    ctx.strokeStyle = green > 0.68 ? '#9ad970' : green > 0.32 ? '#439346' : '#1d562a';
    ctx.lineWidth = 0.55 + pseudoRandom(i * 19.21) * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
    ctx.stroke();
  }

  for (let i = 0; i < 520; i += 1) {
    const x = pseudoRandom(i * 23.31) * size;
    const y = pseudoRandom(i * 31.27) * size;
    const r = 6 + pseudoRandom(i * 41.13) * 22;
    ctx.globalAlpha = 0.032 + pseudoRandom(i * 43.77) * 0.028;
    ctx.fillStyle = pseudoRandom(i * 47.4) > 0.55 ? '#b4df75' : '#1f4f2a';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.25 + pseudoRandom(i * 53.3) * 0.4), pseudoRandom(i * 59.7) * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  return new THREE.CanvasTexture(canvas);
}

export function pseudoRandom(seed) {
  return Math.sin(seed * 999.91) * 43758.5453 % 1 + (Math.sin(seed * 999.91) * 43758.5453 < 0 ? 1 : 0);
}

function stripe(value, center, halfWidth) {
  return 1 - smoothstep(halfWidth * 0.45, halfWidth, Math.abs(value - center));
}

function smoothstep(edge0, edge1, value) {
  const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

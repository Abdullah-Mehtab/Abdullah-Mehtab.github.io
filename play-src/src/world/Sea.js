// ABOUTME: Draws the sea as one sheet at sea level whose colour, clarity and foam come from how deep the terrain is under it.
// ABOUTME: Slows the car in the water and puts it back on the road once it is properly under.
import * as THREE from 'three';
import { EVENING } from './EveningLight.js';
import { TERRAIN_UV_GLSL } from './Island.js';

const SEA_SIZE = 2200;
// The car is driving in water once the ground under it is this far below sea level.
const WADING_DEPTH = 0.12;
// Deeper than this the car is under, and after a moment it is put back at the start.
const SUNK_DEPTH = 1.1;
const SECONDS_UNDER_BEFORE_RESPAWN = 0.9;

export class Sea {
  constructor(world) {
    this.world = world;
    this.secondsUnder = 0;
  }

  build() {
    const island = this.world.island;
    const heights = island.getHeightTexture();
    this.material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        time: { value: 0 },
        heights: { value: heights.texture },
        heightFloor: { value: heights.low },
        terrainData: { value: island.getDataTexture() },
        terrainSpan: { value: heights.span },
        terrainGrid: { value: heights.grid },
        seaLevel: { value: island.waterY },
        deep: { value: EVENING.seaDeep.clone() },
        shallow: { value: EVENING.seaShallow.clone() },
        farColour: { value: EVENING.seaHorizon.clone() },
        glint: { value: EVENING.seaGlint.clone() },
        foam: { value: EVENING.seaFoam.clone() },
        sunDirection: { value: EVENING.sunDirection.clone() },
        fogNear: { value: EVENING.fogNear },
        fogFar: { value: EVENING.fogFar }
      },
      vertexShader: `
        varying vec3 vWorld;
        void main() {
          vec4 world = modelMatrix * vec4(position, 1.0);
          vWorld = world.xyz;
          gl_Position = projectionMatrix * viewMatrix * world;
        }
      `,
      fragmentShader: `
        varying vec3 vWorld;
        uniform float time;
        uniform sampler2D heights;
        uniform float heightFloor;
        uniform sampler2D terrainData;
        uniform float terrainSpan;
        uniform float terrainGrid;
        uniform float seaLevel;
        uniform vec3 deep;
        uniform vec3 shallow;
        uniform vec3 farColour;
        uniform vec3 glint;
        uniform vec3 foam;
        uniform vec3 sunDirection;
        uniform float fogNear;
        uniform float fogFar;

        float hash(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
        }

${TERRAIN_UV_GLSL}
        float onTerrain(vec2 p) {
          vec2 inside = step(abs(p), vec2(terrainSpan * 0.5));
          return inside.x * inside.y;
        }

        // The ground's height under a point, in metres. Beyond the terrain lies the deepest sea floor.
        float groundAt(vec2 p) {
          return mix(heightFloor, texture2D(heights, terrainUv(p, terrainSpan, terrainGrid)).r, onTerrain(p));
        }

        // 1 over open sea, 0 over water the island encloses. The terrain's sand channel is 1 everywhere the sea
        // reaches and 0 inland, so inland water is known from the terrain alone.
        float openSea(vec2 p) {
          return mix(1.0, texture2D(terrainData, terrainUv(p, terrainSpan, terrainGrid)).r, onTerrain(p));
        }

        // One travelling wave: its height, and how much it tilts the surface along x and z.
        vec3 wave(vec2 p, vec2 direction, float wavelength, float speed, float height) {
          float k = 6.2831853 / wavelength;
          float phase = dot(p, direction) * k + time * speed;
          return vec3(sin(phase) * height, cos(phase) * height * k * direction);
        }

        void main() {
          vec2 p = vWorld.xz;
          float ground = groundAt(p);
          // Water the island encloses lies still: small waves, no surf rolling in, a fine line at its edge.
          float open = openSea(p);

          // Three sets of waves crossing each other. Their summed tilt is what lights the surface, so the sea
          // shows moving wave faces: lit where they lean towards the sun, shaded where they lean away.
          vec3 waves = wave(p, normalize(vec2(0.82, 0.57)), 21.0, 0.9, 0.11)
            + wave(p, normalize(vec2(-0.45, 0.89)), 12.5, 1.25, 0.06)
            + wave(p, normalize(vec2(0.2, -0.98)), 6.5, 1.7, 0.025);
          waves *= mix(0.2, 1.0, open);
          vec3 normal = normalize(vec3(-waves.y, 1.0, -waves.z));

          // The waterline rises and falls with the waves passing over it.
          float depth = seaLevel + waves.x * 0.5 - ground;
          // How far it is to the waterline, in metres, from the slope of the sea bed here. Foam is measured in
          // metres so it is the same width on a shallow beach as on a steep one.
          float cell = terrainSpan / (terrainGrid - 1.0);
          vec2 slope = vec2(groundAt(p + vec2(cell, 0.0)) - groundAt(p - vec2(cell, 0.0)), groundAt(p + vec2(0.0, cell)) - groundAt(p - vec2(0.0, cell))) / (2.0 * cell);
          float toShore = depth / max(length(slope), 0.03);

          float clear = 1.0 - smoothstep(0.0, 2.6, depth);
          vec3 colour = mix(deep, shallow, clear);
          vec3 sun = normalize(sunDirection);
          float facing = dot(normal, sun);
          colour *= 0.74 + smoothstep(-0.1, 0.75, facing) * 0.5;

          // The low sun glances off wave faces turned the right way. It fades with distance, where single waves
          // are smaller than a pixel and would only flicker.
          vec3 toEye = normalize(cameraPosition - vWorld);
          float distanceToEye = length(cameraPosition - vWorld);
          float shine = pow(max(dot(reflect(-sun, normal), toEye), 0.0), 90.0);
          colour += glint * shine * 0.9 * (1.0 - smoothstep(70.0, 260.0, distanceToEye));
          // A broad warm sheen on the side the sun is setting, steady at any distance.
          float inSunPath = pow(max(dot(normalize(-toEye.xz), normalize(sunDirection.xz)), 0.0), 5.0);
          colour += glint * inSunPath * 0.14;

          // Foam: a narrow line at the waterline, and thin lines every few metres that roll in and fade.
          float uneven = noise(p * 0.11) * 0.45;
          float roll = fract(toShore / 4.2 + uneven + time * 0.11);
          float rollLine = smoothstep(0.0, 0.03, roll) * (1.0 - smoothstep(0.03, 0.11, roll));
          float rollZone = smoothstep(0.6, 1.6, toShore) * (1.0 - smoothstep(7.0, 15.0, toShore));
          float edge = smoothstep(0.0, 0.12, toShore) * (1.0 - smoothstep(0.25, 0.75, toShore + (noise(p * 0.9) - 0.5) * 0.25));
          float foamAmount = clamp(edge * mix(0.4, 0.85, open) + rollLine * rollZone * 0.45 * open, 0.0, 1.0);
          colour = mix(colour, foam, foamAmount);

          colour = mix(colour, farColour, smoothstep(fogNear * 2.0, fogFar * 1.6, distanceToEye) * 0.7);

          // The sheet fades to nothing at the very edge, so the line where it cuts the sand never shows as steps.
          // A hand's depth of water already hides what is under it.
          float opacity = mix(0.6, 0.97, smoothstep(0.0, 0.55, depth));
          float alpha = smoothstep(0.0, 0.1, depth) * max(opacity, foamAmount);
          gl_FragColor = vec4(colour, alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(SEA_SIZE, SEA_SIZE), this.material);
    this.mesh.name = 'sea';
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.position.y = island.waterY + 0.07;
    this.mesh.renderOrder = 2;
    this.world.scene.add(this.mesh);
  }

  update(dt, elapsed, vehicle) {
    this.material.uniforms.time.value = elapsed;
    if (!vehicle?.body) return;
    const position = vehicle.position;
    const depth = this.world.island.depthAt(position.x, position.z);

    if (depth > WADING_DEPTH) {
      // Water drags on the car more the deeper it is: barely at the edge, firmly once the wheels are under.
      const damp = Math.pow(1 - Math.min(0.045, depth * 0.035), Math.min(2, dt * 60));
      const velocity = vehicle.body.linvel();
      vehicle.body.setLinvel({ x: velocity.x * damp, y: velocity.y, z: velocity.z * damp }, true);
    }

    this.secondsUnder = depth > SUNK_DEPTH ? this.secondsUnder + dt : 0;
    if (this.secondsUnder > SECONDS_UNDER_BEFORE_RESPAWN) {
      const pose = this.world.getRespawnPose('landing');
      vehicle.respawn(pose.position, pose.heading);
      vehicle.audio?.impact?.(0.65);
      this.secondsUnder = 0;
    }
  }
}

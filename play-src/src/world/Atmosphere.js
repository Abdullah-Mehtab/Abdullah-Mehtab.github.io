// ABOUTME: Adds the stylized sky, sun disk, and distant cloud motion for /play.
// ABOUTME: Uses cheap geometry and quality gates instead of expensive volumetric effects.
import * as THREE from 'three';
import { EVENING } from './EveningLight.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { WORLD_HALF_SIZE } from './worldData.js';
import { QUALITY_PROFILES, pseudoRandom } from './WorldMaterials.js';
const SKY_WISP_LIMITS = { low: 4, medium: 10, high: 16 };
const CLOUD_BANK_LIMITS = { low: 0, medium: 8, high: 12 };
const CLOUD_BANK_LOBES = 5;
const CLOUD_COLORS = {
  lit: new THREE.Color(0xffc9a8),
  warm: new THREE.Color(0xff9f8a),
  shade: new THREE.Color(0x7f6fc0)
};

export class Atmosphere {
  constructor(world) {
    this.world = world;
    this.clouds = [];
    this.sunDisk = null;
    this.sunGlows = [];
    this.horizonRibbons = [];
    this.skyWisps = [];
    this.cloudBanks = [];
    this.cloudBankMesh = null;
    this.cloudBankLimit = CLOUD_BANK_LIMITS.medium;
    this.skyWispLimit = SKY_WISP_LIMITS.medium;
    this.cloudShadowMesh = null;
    this.shadowDummy = new THREE.Object3D();
    this.wispDummy = new THREE.Object3D();
  }

  build() {
    this.createSkyDome();
    this.createHorizonRibbons();
    this.createClouds();
    this.createCloudBanks();
    this.createSkyWisps();
    this.createCloudShadows();
  }

  createSkyDome() {
    const geometry = new THREE.SphereGeometry(WORLD_HALF_SIZE * 3.2, 48, 24);
    const material = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        zenith: { value: EVENING.skyZenith.clone() },
        upper: { value: EVENING.skyUpper.clone() },
        horizon: { value: EVENING.skyHorizon.clone() },
        low: { value: EVENING.skyLow.clone() },
        sunDirection: { value: EVENING.sunDirection.clone() },
        sunGlow: { value: EVENING.sunDisk.clone() }
      },
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vWorldPosition;
        uniform vec3 zenith;
        uniform vec3 upper;
        uniform vec3 horizon;
        uniform vec3 low;
        uniform vec3 sunDirection;
        uniform vec3 sunGlow;
        void main() {
          vec3 direction = normalize(vWorldPosition);
          // Height above the horizon, 0 at the horizon and 1 straight up. Below the horizon stays the low colour.
          float h = max(direction.y, 0.0);
          vec3 color = mix(low, horizon, smoothstep(0.0, 0.07, h));
          color = mix(color, upper, smoothstep(0.05, 0.32, h));
          color = mix(color, zenith, smoothstep(0.26, 0.85, h));
          // The sky is warmer and brighter on the side the sun is setting.
          float towardSun = max(dot(direction, sunDirection), 0.0);
          color += sunGlow * (pow(towardSun, 5.0) * 0.32 + pow(towardSun, 48.0) * 0.5);
          gl_FragColor = vec4(color, 1.0);
        }
      `
    });
    const dome = new THREE.Mesh(geometry, material);
    dome.name = 'MedievalIslandSkyDome';
    this.world.scene.add(dome);

    const sunMaterial = new THREE.MeshBasicMaterial({
      color: EVENING.sunDisk,
      transparent: true,
      opacity: 0.78,
      depthWrite: false
    });
    this.sunDisk = new THREE.Mesh(new THREE.CircleGeometry(8.5, 48), sunMaterial);
    this.sunDisk.name = 'CinematicSunDisk';
    this.sunDisk.position.set(-184, 34, -158);
    this.sunDisk.lookAt(0, 15, 0);
    this.world.scene.add(this.sunDisk);

    const glowSpecs = [
      { radius: 16, color: 0xffc083, opacity: 0.13 },
      { radius: 28, color: 0xff8f67, opacity: 0.07 },
      { radius: 44, color: 0x9be7ff, opacity: 0.032 }
    ];
    for (let i = 0; i < glowSpecs.length; i += 1) {
      const spec = glowSpecs[i];
      const glow = new THREE.Mesh(
        new THREE.CircleGeometry(spec.radius, 48),
        new THREE.MeshBasicMaterial({
          color: spec.color,
          transparent: true,
          opacity: spec.opacity,
          depthWrite: false,
          side: THREE.DoubleSide
        })
      );
      glow.name = `CinematicSunGlow_${i}`;
      glow.position.copy(this.sunDisk.position);
      glow.position.multiplyScalar(0.998 - i * 0.002);
      glow.lookAt(0, 15, 0);
      this.world.scene.add(glow);
      this.sunGlows.push(glow);
    }
  }

  createHorizonRibbons() {
    const specs = [
      { radius: WORLD_HALF_SIZE * 1.22, height: 8.5, y: 1.8, color: 0xffd39a, opacity: 0.058 },
      { radius: WORLD_HALF_SIZE * 1.36, height: 13.5, y: 3.3, color: 0x9be7ff, opacity: 0.042 },
      { radius: WORLD_HALF_SIZE * 1.55, height: 19.0, y: 5.7, color: 0xffffff, opacity: 0.026 }
    ];
    for (let i = 0; i < specs.length; i += 1) {
      const spec = specs[i];
      const ribbon = new THREE.Mesh(
        new THREE.CylinderGeometry(spec.radius, spec.radius, spec.height, 160, 1, true),
        new THREE.MeshBasicMaterial({
          color: spec.color,
          transparent: true,
          opacity: spec.opacity,
          depthWrite: false,
          side: THREE.DoubleSide
        })
      );
      ribbon.name = `Atmosphere_Horizon_Ribbon_${i}`;
      ribbon.position.y = spec.y;
      ribbon.userData.baseOpacity = spec.opacity;
      this.world.scene.add(ribbon);
      this.horizonRibbons.push(ribbon);
    }
  }

  createClouds() {
    const maxClouds = QUALITY_PROFILES.high.clouds;
    for (let i = 0; i < maxClouds; i += 1) {
      const group = new THREE.Group();
      group.name = `Cloud_${i}`;
      const material = new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: false,
        depthWrite: false,
        depthTest: true
      });
      const lobes = 8 + (i % 4);
      const geometries = [];
      for (let j = 0; j < lobes; j += 1) {
        const lobeSeed = (i + 1) * 19.7 + j * 7.13;
        const lobeRadius = 2.9 + pseudoRandom(lobeSeed) * 1.25;
        const geometry = new THREE.IcosahedronGeometry(lobeRadius, 1);
        const lobeColor = new THREE.Color(j % 5 === 0 ? CLOUD_COLORS.warm : CLOUD_COLORS.lit);
        const colors = [];
        const position = geometry.attributes.position;
        for (let c = 0; c < position.count; c += 1) {
          const shade = THREE.MathUtils.clamp((-position.getY(c) / lobeRadius + 0.25) * 0.46, 0, 0.48);
          const vertexColor = lobeColor.clone().lerp(CLOUD_COLORS.shade, shade);
          colors.push(vertexColor.r, vertexColor.g, vertexColor.b);
        }
        geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        const center = j - (lobes - 1) * 0.5;
        const row = j % 3;
        const matrix = new THREE.Matrix4()
          .compose(
            new THREE.Vector3(
              center * 1.28 + (pseudoRandom(lobeSeed + 2.1) - 0.5) * 0.74,
              Math.sin(j * 1.23 + i) * 0.92 + row * 0.54,
              Math.cos(j * 1.91 + i * 0.3) * 2.05 + (row - 1) * 0.92
            ),
            new THREE.Quaternion().setFromEuler(
              new THREE.Euler(
                (pseudoRandom(lobeSeed + 3.7) - 0.5) * 0.18,
                (pseudoRandom(lobeSeed + 5.2) - 0.5) * 0.38,
                (pseudoRandom(lobeSeed + 8.4) - 0.5) * 0.16
              )
            ),
            new THREE.Vector3(
              1.75 + pseudoRandom(lobeSeed + 11.1) * 0.6,
              0.9 + pseudoRandom(lobeSeed + 13.9) * 0.28,
              1.18 + pseudoRandom(lobeSeed + 17.6) * 0.52
            )
          );
        geometry.applyMatrix4(matrix);
        geometries.push(geometry);
      }
      const merged = mergeGeometries(geometries, false);
      const mesh = new THREE.Mesh(merged, material);
      mesh.name = `Cloud_${i}_merged_lobes`;
      group.add(mesh);
      const angle = (i / maxClouds) * Math.PI * 2;
      const radius = 142 + (i % 5) * 24;
      group.position.set(Math.cos(angle) * radius, 58 + (i % 4) * 5.4, Math.sin(angle) * radius);
      group.rotation.set((i % 3 - 1) * 0.018, angle + (pseudoRandom(i * 4.9) - 0.5) * 0.24, (pseudoRandom(i * 7.1) - 0.5) * 0.035);
      group.scale.setScalar(0.86 + (i % 5) * 0.11);
      this.world.scene.add(group);
      this.clouds.push(group);
    }
    this.applyQuality();
  }

  createCloudBanks() {
    const capacity = CLOUD_BANK_LIMITS.high * CLOUD_BANK_LOBES;
    const geometry = new THREE.IcosahedronGeometry(1, 1);
    const material = new THREE.MeshBasicMaterial({
      color: 0xf8ffff,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    this.cloudBankMesh = new THREE.InstancedMesh(geometry, material, capacity);
    this.cloudBankMesh.name = 'Atmosphere_Horizon_Cloud_Banks';
    this.cloudBankMesh.frustumCulled = false;
    this.cloudBankMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.world.scene.add(this.cloudBankMesh);

    for (let i = 0; i < CLOUD_BANK_LIMITS.high; i += 1) {
      const angle = -Math.PI * 0.18 + (i / CLOUD_BANK_LIMITS.high) * Math.PI * 2 + (pseudoRandom(i * 4.11) - 0.5) * 0.18;
      this.cloudBanks.push({
        angle,
        radius: WORLD_HALF_SIZE * (1.02 + pseudoRandom(i * 7.23) * 0.32),
        y: 14 + pseudoRandom(i * 9.41) * 12,
        width: 22 + pseudoRandom(i * 11.17) * 24,
        height: 2.2 + pseudoRandom(i * 13.61) * 3.1,
        phase: i * 0.83,
        speed: 0.055 + pseudoRandom(i * 17.29) * 0.055,
        drift: 3.8 + pseudoRandom(i * 19.73) * 5.5
      });
    }
    this.writeCloudBanks(0);
  }

  writeCloudBanks(elapsed) {
    if (!this.cloudBankMesh) return;
    const visibleBanks = Math.min(this.cloudBankLimit, this.cloudBanks.length);
    let index = 0;
    for (let i = 0; i < visibleBanks; i += 1) {
      const bank = this.cloudBanks[i];
      const sway = Math.sin(elapsed * bank.speed + bank.phase);
      const angle = bank.angle + sway * 0.01;
      const baseX = Math.cos(angle) * (bank.radius + sway * bank.drift);
      const baseZ = Math.sin(angle) * (bank.radius + sway * bank.drift);
      const yaw = -angle - Math.PI * 0.5;
      for (let lobe = 0; lobe < CLOUD_BANK_LOBES; lobe += 1) {
        const centered = lobe - (CLOUD_BANK_LOBES - 1) * 0.5;
        const lobePhase = bank.phase + lobe * 0.67;
        const lateral = centered * bank.width * 0.32;
        const lift = Math.sin(elapsed * bank.speed * 1.3 + lobePhase) * 0.42 + (lobe % 2) * 0.65;
        this.wispDummy.position.set(
          baseX + Math.cos(angle + Math.PI * 0.5) * lateral,
          bank.y + lift,
          baseZ + Math.sin(angle + Math.PI * 0.5) * lateral
        );
        this.wispDummy.rotation.set(0, yaw, Math.sin(lobePhase) * 0.04);
        this.wispDummy.scale.set(
          bank.width * (0.24 + (lobe % 3) * 0.05),
          bank.height * (0.72 + pseudoRandom((i + 1) * (lobe + 3.7)) * 0.42),
          bank.width * (0.09 + (lobe % 2) * 0.035)
        );
        this.wispDummy.updateMatrix();
        this.cloudBankMesh.setMatrixAt(index++, this.wispDummy.matrix);
      }
    }
    for (; index < this.cloudBankMesh.instanceMatrix.count; index += 1) {
      this.wispDummy.position.set(0, -1000, 0);
      this.wispDummy.scale.set(0, 0, 0);
      this.wispDummy.updateMatrix();
      this.cloudBankMesh.setMatrixAt(index, this.wispDummy.matrix);
    }
    this.cloudBankMesh.count = visibleBanks * CLOUD_BANK_LOBES;
    this.cloudBankMesh.instanceMatrix.needsUpdate = true;
  }

  createSkyWisps() {
    const capacity = SKY_WISP_LIMITS.high;
    const geometry = new THREE.PlaneGeometry(1, 1);
    const material = new THREE.MeshBasicMaterial({
      color: 0xf2ffff,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    this.skyWispMesh = new THREE.InstancedMesh(geometry, material, capacity);
    this.skyWispMesh.name = 'Atmosphere_Horizon_Wisps';
    this.skyWispMesh.frustumCulled = false;
    this.world.scene.add(this.skyWispMesh);

    for (let i = 0; i < capacity; i += 1) {
      const startFrameAngles = [0.88, 1.18, 1.53, 1.86];
      const angle = i < startFrameAngles.length
        ? startFrameAngles[i] + (pseudoRandom(i * 2.31) - 0.5) * 0.08
        : -Math.PI * 0.12 + (i / capacity) * Math.PI * 2 + (pseudoRandom(i * 2.31) - 0.5) * 0.18;
      const radius = WORLD_HALF_SIZE * (1.1 + pseudoRandom(i * 3.67) * 0.55);
      const startFrameWisp = i < startFrameAngles.length;
      this.skyWisps.push({
        angle,
        radius,
        y: startFrameWisp ? 21 + i * 3.2 : 18 + pseudoRandom(i * 5.19) * 15,
        width: startFrameWisp ? 38 + pseudoRandom(i * 7.71) * 22 : 18 + pseudoRandom(i * 7.71) * 32,
        height: startFrameWisp ? 1.15 + pseudoRandom(i * 11.43) * 1.05 : 0.85 + pseudoRandom(i * 11.43) * 1.65,
        phase: i * 0.71,
        speed: 0.08 + pseudoRandom(i * 13.91) * 0.08,
        drift: 1.2 + pseudoRandom(i * 17.17) * 2.8
      });
    }
    this.writeSkyWisps(0);
  }

  writeSkyWisps(elapsed) {
    if (!this.skyWispMesh) return;
    const visible = Math.min(this.skyWispLimit, this.skyWisps.length);
    for (let i = 0; i < visible; i += 1) {
      const wisp = this.skyWisps[i];
      const sway = Math.sin(elapsed * wisp.speed + wisp.phase);
      const angle = wisp.angle + sway * 0.006;
      this.wispDummy.position.set(
        Math.cos(angle) * (wisp.radius + sway * wisp.drift),
        wisp.y + Math.cos(elapsed * wisp.speed * 0.7 + wisp.phase) * 0.22,
        Math.sin(angle) * (wisp.radius + sway * wisp.drift)
      );
      this.wispDummy.rotation.set(0, angle + Math.PI * 0.5, 0);
      this.wispDummy.scale.set(wisp.width * (0.92 + sway * 0.035), wisp.height, 1);
      this.wispDummy.updateMatrix();
      this.skyWispMesh.setMatrixAt(i, this.wispDummy.matrix);
    }
    for (let i = visible; i < this.skyWisps.length; i += 1) {
      this.wispDummy.position.set(0, -1000, 0);
      this.wispDummy.scale.set(0, 0, 0);
      this.wispDummy.updateMatrix();
      this.skyWispMesh.setMatrixAt(i, this.wispDummy.matrix);
    }
    this.skyWispMesh.count = visible;
    this.skyWispMesh.instanceMatrix.needsUpdate = true;
  }

  createCloudShadows() {
    const maxClouds = QUALITY_PROFILES.high.clouds;
    const geometry = new THREE.CircleGeometry(1, 24);
    const material = new THREE.MeshBasicMaterial({
      color: 0x14352d,
      transparent: true,
      opacity: 0.115,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    this.cloudShadowMesh = new THREE.InstancedMesh(geometry, material, maxClouds);
    this.cloudShadowMesh.name = 'Atmosphere_Cloud_Shadows';
    this.cloudShadowMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.world.scene.add(this.cloudShadowMesh);
    this.applyQuality();
    this.writeCloudShadows(0);
  }

  applyQuality() {
    const profile = this.world.getQualityProfile();
    for (let i = 0; i < this.clouds.length; i += 1) {
      this.clouds[i].visible = i < profile.clouds;
    }
    for (let i = 0; i < this.sunGlows.length; i += 1) {
      this.sunGlows[i].visible = this.world.landscapeQuality === 'low' ? i === 0 : true;
    }
    for (let i = 0; i < this.horizonRibbons.length; i += 1) {
      this.horizonRibbons[i].visible = this.world.landscapeQuality === 'low' ? i === 0 : true;
    }
    if (this.cloudShadowMesh) {
      this.cloudShadowMesh.count = profile.clouds;
      this.cloudShadowMesh.visible = this.world.landscapeQuality !== 'low' && profile.clouds > 0;
    }
    this.skyWispLimit = SKY_WISP_LIMITS[this.world.landscapeQuality] || SKY_WISP_LIMITS.medium;
    if (this.skyWispMesh) {
      this.skyWispMesh.count = this.skyWispLimit;
      this.skyWispMesh.visible = this.skyWispLimit > 0;
      this.skyWispMesh.instanceMatrix.needsUpdate = true;
    }
    const cloudBankLimit = CLOUD_BANK_LIMITS[this.world.landscapeQuality];
    this.cloudBankLimit = cloudBankLimit === undefined ? CLOUD_BANK_LIMITS.medium : cloudBankLimit;
    if (this.cloudBankMesh) {
      this.cloudBankMesh.visible = this.cloudBankLimit > 0;
      this.writeCloudBanks(0);
    }
  }

  update(dt, elapsed) {
    if (this.sunDisk) {
      this.sunDisk.material.opacity = 0.68 + Math.sin(elapsed * 0.18) * 0.06;
    }
    for (let i = 0; i < this.sunGlows.length; i += 1) {
      const glow = this.sunGlows[i];
      glow.material.opacity = (i === 0 ? 0.13 : i === 1 ? 0.07 : 0.032) + Math.sin(elapsed * 0.16 + i) * 0.01;
      glow.rotation.z += dt * (0.018 + i * 0.006);
    }
    for (let i = 0; i < this.horizonRibbons.length; i += 1) {
      const ribbon = this.horizonRibbons[i];
      ribbon.material.opacity = ribbon.userData.baseOpacity + Math.sin(elapsed * 0.18 + i * 0.7) * 0.007;
      ribbon.rotation.y += dt * (0.0015 + i * 0.0008);
    }
    for (let i = 0; i < this.clouds.length; i += 1) {
      const cloud = this.clouds[i];
      cloud.rotation.y += dt * (0.01 + i * 0.00035);
      cloud.position.x += Math.sin(elapsed * 0.035 + i) * dt * 0.1;
      cloud.position.z += Math.cos(elapsed * 0.025 + i * 0.7) * dt * 0.06;
    }
    this.writeCloudShadows(elapsed);
    this.writeCloudBanks(elapsed);
    this.writeSkyWisps(elapsed);
    if (this.skyWispMesh) {
      this.skyWispMesh.material.opacity = 0.12 + Math.sin(elapsed * 0.12) * 0.02;
    }
  }

  writeCloudShadows(elapsed) {
    if (!this.cloudShadowMesh) return;
    const visible = this.cloudShadowMesh.count;
    for (let i = 0; i < visible; i += 1) {
      const cloud = this.clouds[i];
      const drift = Math.sin(elapsed * 0.08 + i) * 2.6;
      this.shadowDummy.position.set(cloud.position.x * 0.55 + drift, 0.13, cloud.position.z * 0.55);
      this.shadowDummy.rotation.set(-Math.PI / 2, 0, cloud.rotation.y * 0.35);
      this.shadowDummy.scale.set(18 + (i % 4) * 3.2, 9 + (i % 3) * 2.1, 1);
      this.shadowDummy.updateMatrix();
      this.cloudShadowMesh.setMatrixAt(i, this.shadowDummy.matrix);
    }
    this.cloudShadowMesh.instanceMatrix.needsUpdate = true;
  }
}

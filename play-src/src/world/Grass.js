// ABOUTME: Covers the ground around the car in grass blades: one triangle each, in a square patch that follows the car.
// ABOUTME: Blades take the ground's own colour, stand only where the terrain is grass, and lean with the wind.
import * as THREE from 'three';
import { applyEveningShading } from './EveningLight.js';
import { GROUND_COLOUR_GLSL } from './Island.js';

// Blades per side of the patch, and the patch's size in metres. The patch wraps: a blade that falls off one edge
// as the car moves comes back on the opposite edge, so the same blades always surround the car.
const BLADES_PER_SIDE = { low: 0, medium: 300, high: 380 };
const PATCH_SIZE = 76;
const BLADE_WIDTH = 0.11;
const BLADE_HEIGHT = 0.42;

export class Grass {
  constructor(world) {
    this.world = world;
    this.mesh = null;
    this.uniforms = {
      grassCentre: { value: new THREE.Vector2() },
      grassTime: { value: 0 },
      grassPatch: { value: PATCH_SIZE },
      grassBlade: { value: new THREE.Vector2(BLADE_WIDTH, BLADE_HEIGHT) }
    };
  }

  build() {
    this.applyQuality();
  }

  applyQuality() {
    if (this.mesh) {
      this.world.scene.remove(this.mesh);
      this.mesh.geometry.dispose();
      this.mesh = null;
    }
    const perSide = BLADES_PER_SIDE[this.world.landscapeQuality] ?? BLADES_PER_SIDE.medium;
    this.world.island.grassCover.u_grassReach.value = perSide ? PATCH_SIZE / 2 : 0;
    if (!perSide) return;
    this.mesh = new THREE.Mesh(this.createGeometry(perSide), this.createMaterial());
    this.mesh.name = 'grass';
    // The blades are moved in the shader, so the mesh's own bounds say nothing about where they are drawn.
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.mesh.castShadow = false;
    this.world.scene.add(this.mesh);
  }

  // Every blade is three corners that all start at the blade's foot. The shader spreads them into a triangle.
  createGeometry(perSide) {
    const count = perSide * perSide;
    const foot = new Float32Array(count * 9);
    const corner = new Float32Array(count * 3);
    const variety = new Float32Array(count * 3);
    const cell = PATCH_SIZE / perSide;
    let seed = 12345;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let ix = 0; ix < perSide; ix += 1) {
      for (let iz = 0; iz < perSide; iz += 1) {
        const index = ix * perSide + iz;
        const x = (ix + random()) * cell - PATCH_SIZE / 2;
        const z = (iz + random()) * cell - PATCH_SIZE / 2;
        const tall = random();
        for (let c = 0; c < 3; c += 1) {
          foot[index * 9 + c * 3] = x;
          foot[index * 9 + c * 3 + 1] = 0;
          foot[index * 9 + c * 3 + 2] = z;
          corner[index * 3 + c] = c;
          variety[index * 3 + c] = tall;
        }
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(foot, 3));
    geometry.setAttribute('corner', new THREE.BufferAttribute(corner, 1));
    geometry.setAttribute('variety', new THREE.BufferAttribute(variety, 1));
    return geometry;
  }

  createMaterial() {
    const island = this.world.island;
    const terrain = island.getDataTexture();
    const heights = island.getHeightTexture();
    const material = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    material.name = 'grass';
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms, island.groundColourUniforms, {
        grassTerrain: { value: terrain },
        grassHeights: { value: heights.texture },
        grassHeightRange: { value: new THREE.Vector2(heights.low, heights.high) },
        grassSpan: { value: island.span },
        grassSeaLevel: { value: island.waterY }
      });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>
attribute float corner;
attribute float variety;
uniform vec2 grassCentre;
uniform float grassTime;
uniform float grassPatch;
uniform vec2 grassBlade;
uniform sampler2D grassTerrain;
uniform sampler2D grassHeights;
uniform vec2 grassHeightRange;
uniform float grassSpan;
uniform float grassSeaLevel;
varying vec2 vGrassFoot;
varying float vGrassTip;
varying float vGrassRichness;`)
        // Blades are flat cards that turn to face the camera, so they are lit as if they pointed straight up.
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3( 0.0, 1.0, 0.0 );')
        .replace('#include <begin_vertex>', `
	// Where this blade stands: its place in the patch, wrapped around the car.
	vec2 grassFoot = mod( position.xz - grassCentre + grassPatch * 0.5, grassPatch ) - grassPatch * 0.5 + grassCentre;
	vec2 grassUv = grassFoot / grassSpan + 0.5;
	vec4 grassData = texture2D( grassTerrain, grassUv );
	float grassGround = mix( grassHeightRange.x, grassHeightRange.y, texture2D( grassHeights, grassUv ).r );
	// No blades on sand, on or beside a road, or at the water. Blades shrink away towards the edge of the patch,
	// so the patch has no visible border.
	float grassHere = ( 1.0 - smoothstep( 0.3, 0.5, grassData.r ) ) * ( 1.0 - smoothstep( 0.42, 0.6, grassData.a ) )
		* smoothstep( grassSeaLevel + 0.25, grassSeaLevel + 0.6, grassGround );
	float grassFromCentre = length( grassFoot - grassCentre ) / ( grassPatch * 0.5 );
	grassHere *= 1.0 - smoothstep( 0.7, 0.98, grassFromCentre );
	float grassTall = grassBlade.y * ( 0.55 + variety * 0.9 ) * ( 0.75 + grassData.g * 0.5 ) * grassHere;
	float grassTipness = step( 1.5, corner );
	float grassSide = ( corner - 0.5 ) * 2.0 * ( 1.0 - grassTipness );
	vec2 grassToEye = normalize( cameraPosition.xz - grassFoot );
	vec2 grassAcross = vec2( -grassToEye.y, grassToEye.x );
	vec2 grassWind = vec2( sin( grassTime * 1.3 + grassFoot.x * 0.22 + grassFoot.y * 0.13 ), cos( grassTime * 1.1 + grassFoot.y * 0.19 ) ) * 0.11 * grassTipness * grassTall / grassBlade.y;
	vec3 transformed = vec3( grassFoot.x, grassGround, grassFoot.y );
	transformed.xz += grassAcross * grassSide * grassBlade.x * step( 0.01, grassHere ) + grassWind;
	transformed.y += grassTipness * grassTall;
	vGrassFoot = grassFoot;
	vGrassTip = grassTipness;
	vGrassRichness = grassData.g;`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
varying vec2 vGrassFoot;
varying float vGrassTip;
varying float vGrassRichness;
${GROUND_COLOUR_GLSL}`)
        // A blade is the colour the ground has at its foot, darker low down where blades shade each other and
        // lighter at the tip.
        .replace('#include <color_fragment>', `#include <color_fragment>
	diffuseColor.rgb = groundGrassColour( vGrassFoot, vGrassRichness ) * mix( 0.74, 1.26, vGrassTip );`)
        // A blade is seen from both sides. Lit as a card it would go dark whenever its back faced the camera, so
        // every blade is lit as ground: facing straight up.
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
	normal = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );`);
    };
    material.customProgramCacheKey = () => 'island-grass';
    return applyEveningShading(material);
  }

  update(elapsed, focus) {
    this.uniforms.grassTime.value = elapsed;
    this.uniforms.grassCentre.value.set(focus.x, focus.z);
    this.world.island.grassCover.u_grassCentre.value.set(focus.x, focus.z);
  }
}

// ABOUTME: Holds the evening palette and lights the world with one low sun whose shadows are coloured, not grey.
// ABOUTME: Patches a material so lit faces take the sun colour and shaded faces take the shadow colour.
import * as THREE from 'three';

// Every evening colour lives here so the sky, the fog, the sea and the lit surfaces cannot drift apart.
export const EVENING = {
  sun: new THREE.Color(0xffcfa6),
  sunStrength: 1.25,
  // A surface in shade shows its own colour multiplied by this.
  shade: new THREE.Color(0x8c86dc),
  shadeStrength: 0.75,
  // Where the sun sits, as a direction from the island towards it.
  sunDirection: new THREE.Vector3(-184, 96, -158).normalize(),
  skyZenith: new THREE.Color(0x20215c),
  skyUpper: new THREE.Color(0x7a4a94),
  skyHorizon: new THREE.Color(0xf58a6e),
  skyLow: new THREE.Color(0xffb98a),
  sunDisk: new THREE.Color(0xffd29a),
  fog: new THREE.Color(0xb07a9c),
  fogNear: 90,
  fogFar: 520,
  seaDeep: new THREE.Color(0x24347f),
  seaShallow: new THREE.Color(0x3d86b4),
  seaHorizon: new THREE.Color(0xc77f96),
  seaGlint: new THREE.Color(0xffd9a8),
  seaFoam: new THREE.Color(0xffe6d2),
  // The colour of lamplight and of anything else that glows warm.
  lamp: new THREE.Color(0xffb46a)
};

// The shadow map covers this far each side of the car. Smaller is sharper: 2048 texels over 90 m is 4.4 cm each.
const SHADOW_HALF_WIDTH = 45;
const SHADOW_DISTANCE = 220;
// The bloom pass picks up anything brighter than 1. Lit surfaces stop short of it.
const MOST_LIT_BRIGHTNESS = '0.94';

const shared = {
  sun: { value: EVENING.sun.clone().multiplyScalar(EVENING.sunStrength) },
  shade: { value: EVENING.shade.clone().multiplyScalar(EVENING.shadeStrength) },
  // A face turned this far from the sun (as the cosine of the angle) is fully in shade, and this far towards it
  // is fully lit. The wide band keeps low evening light soft on the ground.
  core: { value: new THREE.Vector2(-0.2, 0.25) }
};

export class EveningLight {
  constructor(scene) {
    // The sun's own brightness is zero on purpose: the patched materials add its colour themselves, so three's
    // lighting sum holds only lamps (the car's headlights). The light still exists to cast the shadow map and to
    // give the materials its direction.
    this.sun = new THREE.DirectionalLight(0xffffff, 0);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.left = -SHADOW_HALF_WIDTH;
    this.sun.shadow.camera.right = SHADOW_HALF_WIDTH;
    this.sun.shadow.camera.top = SHADOW_HALF_WIDTH;
    this.sun.shadow.camera.bottom = -SHADOW_HALF_WIDTH;
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = SHADOW_DISTANCE * 2;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.12;
    this.sun.shadow.radius = 2.5;
    // The directions across and up the shadow map, for moving it in whole texels.
    this.across = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), EVENING.sunDirection).normalize();
    this.upMap = new THREE.Vector3().crossVectors(EVENING.sunDirection, this.across).normalize();
    this.centre = new THREE.Vector3();
    scene.add(this.sun, this.sun.target);
    scene.background = EVENING.skyHorizon.clone();
    scene.fog = new THREE.Fog(EVENING.fog.clone(), EVENING.fogNear, EVENING.fogFar);
    this.follow(new THREE.Vector3());
  }

  // Keeps the shadow map centred on the point of interest, which is the car.
  follow(position) {
    // Moved only in whole texels of the shadow map. Moved smoothly, every shadow edge would shimmer as the car drives.
    const texel = (SHADOW_HALF_WIDTH * 2) / this.sun.shadow.mapSize.x;
    this.centre.set(position.x, 0, position.z);
    const across = Math.round(this.centre.dot(this.across) / texel) * texel;
    const up = Math.round(this.centre.dot(this.upMap) / texel) * texel;
    const along = this.centre.dot(EVENING.sunDirection);
    this.sun.target.position.copy(this.across).multiplyScalar(across).addScaledVector(this.upMap, up).addScaledVector(EVENING.sunDirection, along);
    this.sun.position.copy(this.sun.target.position).addScaledVector(EVENING.sunDirection, SHADOW_DISTANCE);
  }
}

// Makes a lit material (Lambert, Standard or Physical) show the sun colour where it faces the sun and is not in a
// cast shadow, and the shade colour elsewhere. Whatever three's own lighting added, such as headlights, is kept.
export function applyEveningShading(material) {
  if (!material || material.userData.eveningShading) return material;
  material.userData.eveningShading = true;
  const compileBefore = material.onBeforeCompile;
  const keyBefore = material.customProgramCacheKey.bind(material)();
  material.onBeforeCompile = (shader, renderer) => {
    compileBefore.call(material, shader, renderer);
    shader.uniforms.uEveningSun = shared.sun;
    shader.uniforms.uEveningShade = shared.shade;
    shader.uniforms.uEveningCore = shared.core;
    const withShadowMask = shader.fragmentShader.replace(
      '#include <shadowmap_pars_fragment>',
      `#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
uniform vec3 uEveningSun;
uniform vec3 uEveningShade;
uniform vec2 uEveningCore;`
    );
    const patched = withShadowMask.replace(/vec3 outgoingLight = ([^;]+);/, (line, lampLight) => `
	float eveningFacing = 1.0;
	#if NUM_DIR_LIGHTS > 0
		eveningFacing = dot( normal, directionalLights[ 0 ].direction );
	#endif
	float eveningShadeAmount = max( 1.0 - smoothstep( uEveningCore.x, uEveningCore.y, eveningFacing ), 1.0 - getShadowMask() );
	vec3 outgoingLight = mix( diffuseColor.rgb * uEveningSun, diffuseColor.rgb * uEveningShade, eveningShadeAmount ) + ( ${lampLight} );
	// A lit surface never reaches the brightness at which the bloom pass makes things glow, however many lamps
	// shine on it: glow belongs to lanterns and lit windows. Without this a pale wall in the headlights burns white.
	outgoingLight *= min( 1.0, ${MOST_LIT_BRIGHTNESS} / max( dot( outgoingLight, vec3( 0.299, 0.587, 0.114 ) ), 0.0001 ) );`);
    if (patched === withShadowMask || withShadowMask === shader.fragmentShader) {
      throw new Error(`Evening shading could not be added to the material "${material.name || material.type}".`);
    }
    shader.fragmentShader = patched;
  };
  material.customProgramCacheKey = () => `${keyBefore}|evening`;
  material.needsUpdate = true;
  return material;
}

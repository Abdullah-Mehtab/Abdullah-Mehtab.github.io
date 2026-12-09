// ABOUTME: Stands up the trees, palms and shore rocks that are modelled into the island: their shapes and their solid trunks.
// ABOUTME: They are placed in Blender by rule and found here by name, so moving or adding one changes no code in this file.
import * as THREE from 'three';
import { applyEveningShading } from './EveningLight.js';

// The chase camera rides behind the car and can pass through a tree's leaves. Anything of the scenery nearer the
// camera than the first distance is not drawn at all, and it thins out in dots up to the second, so a crown the
// camera is inside, or one standing between the camera and the car, opens up instead of filling the screen.
const GONE_WITHIN = 4.5;
const WHOLE_BEYOND = 9.0;

function thinNearTheCamera(material) {
  const compileBefore = material.onBeforeCompile;
  const keyBefore = material.customProgramCacheKey.bind(material)();
  material.onBeforeCompile = (shader, renderer) => {
    compileBefore.call(material, shader, renderer);
    const patched = shader.fragmentShader.replace(
      '#include <clipping_planes_fragment>',
      `#include <clipping_planes_fragment>
	float sceneryShown = smoothstep( ${GONE_WITHIN.toFixed(1)}, ${WHOLE_BEYOND.toFixed(1)}, length( vViewPosition ) );
	if ( sceneryShown < fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) + 0.001 ) discard;`
    );
    if (patched === shader.fragmentShader) throw new Error('The scenery material could not be made to thin out near the camera.');
    shader.fragmentShader = patched;
  };
  material.customProgramCacheKey = () => `${keyBefore}|thin-near-camera`;
  return material;
}

export class Scenery {
  constructor(world) {
    this.world = world;
  }

  build() {
    const group = new THREE.Group();
    group.name = 'scenery';
    const meshes = this.world.islandModel.children.filter((object) => object.isMesh && /^scenery_\d+$/.test(object.name));
    if (!meshes.length) throw new Error('The island model holds no scenery: no object named "scenery_<number>".');
    for (const mesh of meshes) {
      if (!mesh.geometry.attributes.color) throw new Error(`The scenery "${mesh.name}" has no colours written on its points.`);
      const holder = this.world.islandModel.getObjectByName(`${mesh.name}_solids`);
      const boxes = holder?.userData?.boxes ?? [];
      if (!holder || boxes.length % 7 !== 0) {
        throw new Error(`The scenery "${mesh.name}" ${holder ? `lists its solid boxes as ${boxes.length} numbers; it takes seven a box` : 'has no list of solid boxes'}.`);
      }
      // A palm frond is modelled with both of its faces, so one-sided drawing is right for everything here.
      mesh.material = thinNearTheCamera(applyEveningShading(new THREE.MeshLambertMaterial({ name: 'scenery', vertexColors: true })));
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      for (let index = 0; index < boxes.length; index += 7) {
        const [x, y, z, width, height, depth, turn] = boxes.slice(index, index + 7);
        this.world.physics.createFixedBox([x, y, z], [width, height, depth], {
          debugName: `${mesh.name}_solid_${index / 7}`,
          visualName: mesh.name,
          rotation: [0, turn, 0],
          friction: 0.7,
          restitution: 0.05
        });
      }
    }
    this.world.scene.add(group);
  }
}

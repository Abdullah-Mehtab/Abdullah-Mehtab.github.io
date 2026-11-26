// ABOUTME: Loads the model file that holds the protected FCC/S-block building.
// ABOUTME: Stops the page when that file cannot be loaded, so a missing building is never mistaken for an empty world.
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as THREE from 'three';
import runtimePropsUrl from '../../assets/models/world/runtime-props.glb?url';

export async function loadEnvironmentAssets() {
  const gltf = await new GLTFLoader().loadAsync(runtimePropsUrl);
  const templates = new Map();
  for (const object of gltf.scene.children) {
    if (object.name.startsWith('Env')) templates.set(object.name, object);
  }
  gltf.scene.traverse((object) => {
    if (!object.isMesh) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) material.side = THREE.FrontSide;
  });

  return {
    clone(name) {
      const template = templates.get(name);
      if (!template) return null;
      const clone = template.clone(true);
      clone.visible = true;
      return clone;
    }
  };
}

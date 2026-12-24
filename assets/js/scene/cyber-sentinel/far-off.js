// ABOUTME: How a machine of Cyber Sentinel that has something on it to read goes by behind the page's words while it is still far off.
// ABOUTME: Only with motion off, where nothing holds the words beside a set.
import { THREE, clamp01 } from "../kit.js";

// With motion off the words of one act scroll over the first sight of the next, which stands far down the track in the haze. What is
// behind words fades, all but a machine with something on it to read, which stays whole. Nobody can read it from there, so until the
// reader comes near it fades like the rest. Gives back what to call every frame, with the camera and the `past` that a set's update is
// handed. With motion on it stays whole all the way.
const FAR = 340; // units from the camera
const NEAR = 290;
const at = new THREE.Vector3();
export function fadesFarOff(...machines) {
  const share = { value: 0 };
  for (const machine of machines) {
    machine.userData.fadesBehindText = true;
    machine.material.userData.behindText = share;
  }
  return (camera, past) => {
    const away = machines[0].getWorldPosition(at).distanceTo(camera.position);
    share.value = past === null ? clamp01((away - NEAR) / (FAR - NEAR)) : 0;
  };
}

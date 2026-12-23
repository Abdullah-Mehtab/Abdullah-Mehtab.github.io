// ABOUTME: What the things in this film are made of: one set of colours worked out from the theme, shared by its sets.
// ABOUTME: A board, a rack and a desk that name the same material come out the same in every room.
import { THREE } from "../kit.js";

// In a dark room metal catches the light and everything else sits near the room's own colour. On a pale one metal is near the paper and
// the dark parts are inked in, because a socket is dark whatever the room is. Rejected: one set of steps turned the other way round for
// the pale themes, which drew every opening as a white hole.
export function materials({ face, ink, lightRoom }) {
  const lifted = (base, amount) => base.clone().offsetHSL(0, 0, amount);
  const inked = (amount) => face.clone().lerp(ink, amount);
  return {
    lifted,
    inked,
    // The colour of an edge.
    line: ink.clone().lerp(face, lightRoom ? 0.2 : 0.42),
    ...(lightRoom ? {
      metal: lifted(face, -0.1), pale: lifted(face, -0.03), plastic: inked(0.5), chip: inked(0.72), dark: inked(0.86), mat: inked(0.3)
    } : {
      metal: lifted(face, 0.1), pale: lifted(face, 0.2), plastic: lifted(face, 0.03), chip: lifted(face, 0.004), dark: lifted(face, -0.034), mat: lifted(face, -0.02)
    })
  };
}

export const hex = (colour) => "#" + colour.getHexString();

// One picture for a set's painted faces, handed over ready for the light: its colours are the ones a reader is meant to see.
export function readyPicture(texture) {
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

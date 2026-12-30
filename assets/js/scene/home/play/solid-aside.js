// ABOUTME: Makes the tree of what is solid (solid.js) on a thread of its own, so that the page goes on moving meanwhile.
import { treesOf } from "./solid.js";

self.onmessage = ({ data }) => { const tree = treesOf(data); self.postMessage(tree, [tree, ...tree.others].flatMap(({ tri, kind, box, link }) => [tri.buffer, kind.buffer, box.buffer, link.buffer])); };

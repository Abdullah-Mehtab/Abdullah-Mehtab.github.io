// ABOUTME: Makes the tree of what is solid (solid.js) on a thread of its own, so that the page goes on moving meanwhile.
import { growTree, together, trianglesOf } from "./solid.js";

self.onmessage = ({ data }) => { const tree = growTree(together(data.map(({ table, lists }) => trianglesOf(table, lists)))); self.postMessage(tree, [tree.tri.buffer, tree.kind.buffer, tree.box.buffer, tree.link.buffer]); };

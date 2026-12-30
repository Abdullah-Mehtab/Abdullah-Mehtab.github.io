// ABOUTME: A thread of its own on which Cassie's coat grows (grow.js) while the page goes on moving. cat.js starts it, sends it her file and its table, and ends it when the answer is there.
import { growCoat } from "./grow.js";

self.onmessage = async ({ data: { table, blob, share } }) => {
  const grown = await growCoat(table, blob, share, async () => {}), lists = Object.values(grown).flat(2).flatMap((part) => (ArrayBuffer.isView(part) ? [part] : part?.at ? [part.at, part.out] : []));
  self.postMessage(grown, [...new Set(lists.map((list) => list.buffer))]);
};

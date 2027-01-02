// ABOUTME: A thread on which the coat of one of the four other cats grows while somebody goes on playing: Cassie's body is made into that cat (kin.js), and then its hairs are spread like hers (grow.js).
import { growCoat } from "../grow.js";
import { kinOf } from "./kin.js";

self.onmessage = async ({ data: { table, blob, share, name } }) => {
  let made = null; const remakes = kinOf(name), coat = await growCoat(table, blob, share, async () => {}, (...hers) => (made = remakes(...hers))), lists = Object.values(coat).flat(2).flatMap((part) => (ArrayBuffer.isView(part) ? [part] : part?.at ? [part.at, part.out] : []));
  self.postMessage({ table: made.table, coat }, [...new Set(lists.map((list) => list.buffer))]);
};

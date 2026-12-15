// ABOUTME: Checks that island.glb was built from the current layout and Python sources.
// ABOUTME: Reads the built stops from the ground node so the browser check can measure every one.

import { createHash } from 'node:crypto';
import { lstatSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { worldZones } from '../../play-src/src/world/worldData.js';
import { islandLayout } from './island-layout.mjs';

const script = fileURLToPath(import.meta.url);
const root = resolve(dirname(script), '..', '..');
const model = resolve(root, 'play-src', 'assets', 'models', 'world', 'island.glb');
const blenderFolder = resolve(root, 'play-assets', 'source', 'blender');
// Keep a UTF-8 byte order mark as a character, just as Python's utf-8 decoder does.
const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

function parseJson(text, what) {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`${what} is not readable JSON.`);
  }
}

function isHash(value) {
  return typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);
}

function checkRecord(record) {
  if (!record || typeof record !== 'object' || Array.isArray(record) || !Object.keys(record).length) {
    throw new Error('The build_sources record on ground is empty or is not an object.');
  }

  const problems = [];
  if (!isHash(record.layout)) problems.push('The build_sources record has no valid layout hash.');
  const files = record.python;
  if (!files || typeof files !== 'object' || Array.isArray(files) || !Object.keys(files).length) {
    problems.push('The build_sources record lists no Python files.');
  } else {
    if (!Object.hasOwn(files, 'build_island.py')) problems.push('The build_sources record does not list build_island.py.');
    for (const [name, hash] of Object.entries(files)) {
      // Reject path separators on both platforms, drive letters and control characters before using a name.
      if (!/^[^/\\:\x00-\x1f]+\.py$/.test(name)) {
        problems.push(`The recorded Python name ${JSON.stringify(name)} is not a plain file name.`);
      } else if (!isHash(hash)) {
        problems.push(`The build_sources record has no valid hash for ${name}.`);
      }
    }
  }

  if (!Array.isArray(record.stops) || !record.stops.length) {
    problems.push('The build_sources record lists no built stops.');
  } else if (record.stops.some((id) => typeof id !== 'string' || !id.trim())) {
    problems.push('The build_sources record contains an invalid stop id.');
  } else if (new Set(record.stops).size !== record.stops.length) {
    problems.push('The build_sources record repeats a stop id.');
  }
  if (problems.length) throw new Error(problems.join('\n'));
}

// Reading the record does not run the source check. The browser check only needs the list Blender wrote.
export function readIslandSources() {
  let bytes;
  try {
    bytes = readFileSync(model);
  } catch (error) {
    if (error.code === 'ENOENT') throw new Error('The island model island.glb is missing.');
    throw new Error(`Cannot read island.glb: ${error.message}`);
  }

  // A GLB starts with a 12-byte header. The first chunk gives its byte count and type before its JSON.
  if (bytes.length < 20 || bytes.toString('utf8', 0, 4) !== 'glTF' || bytes.readUInt32LE(4) !== 2
      || bytes.readUInt32LE(8) !== bytes.length) {
    throw new Error('island.glb has an invalid or incomplete GLB header.');
  }
  if (bytes.toString('utf8', 16, 20) !== 'JSON') {
    throw new Error('The first chunk of island.glb is not JSON.');
  }
  const length = bytes.readUInt32LE(12);
  if (!length || length > bytes.length - 20) {
    throw new Error('The JSON chunk of island.glb is empty or incomplete.');
  }

  let text;
  try {
    text = utf8.decode(bytes.subarray(20, 20 + length));
  } catch {
    throw new Error('The JSON chunk of island.glb is not readable UTF-8.');
  }
  const gltf = parseJson(text, 'The JSON chunk of island.glb');
  const nodes = gltf?.nodes;
  const ground = Array.isArray(nodes) && nodes.find((node) => node?.name === 'ground');
  if (!ground) throw new Error('island.glb has no ground node.');

  const stamp = ground.extras?.build_sources;
  if (stamp === undefined) throw new Error('The ground node in island.glb has no build_sources property.');
  if (typeof stamp !== 'string') throw new Error('The build_sources property on ground is not a JSON string.');
  if (!stamp.trim()) throw new Error('The build_sources property on ground is empty.');
  const record = parseJson(stamp, 'The build_sources property on ground');
  checkRecord(record);
  return { record, nodes };
}

function readPython(name) {
  const path = resolve(blenderFolder, name);
  try {
    // A plain name can still be a link to a file outside the Blender folder.
    if (!lstatSync(path).isFile()) throw new Error('Expected a regular file, not a directory or link.');
    return utf8.decode(readFileSync(path));
  } catch (error) {
    if (error.code === 'ENOENT') throw new Error(`The Python source ${name} is missing.`);
    throw new Error(`Cannot read the Python source ${name}: ${error.message}`);
  }
}

function sha256(text) {
  return createHash('sha256').update(text, 'utf8').digest('hex');
}

function sourceHash(text) {
  return sha256(text.replaceAll('\r\n', '\n'));
}

function changedInputs(record, layout, sources) {
  const changed = [];
  if (sha256(layout) !== record.layout) changed.push('The island layout from worldData.js');
  for (const [name, text] of sources) {
    if (sourceHash(text) !== record.python[name]) changed.push(name);
  }
  return changed;
}

function proveComparison(layout, [name, text]) {
  // Start from the files on disk, not the model. A stale model must not make the proof fail.
  // Start with LF even on Windows so the last trial compares LF with CRLF, never CRLF with CRCRLF.
  const lf = text.replaceAll('\r\n', '\n');
  const record = { layout: sha256(layout), python: { [name]: sha256(lf) } };
  const compare = (layoutText, sourceText) => changedInputs(record, layoutText, [[name, sourceText]]);

  if (compare(layout, lf).length) throw new Error('Matching inputs were reported as changed.');
  if (compare(layout.replace('{', '['), lf).length !== 1) {
    throw new Error('Changing one character of the layout did not change its hash.');
  }
  if (compare(layout, `${lf}\n# One more line.\n`).length !== 1) {
    throw new Error('Adding a line to a Python source did not change its hash.');
  }
  if (compare(layout, lf.replaceAll('\n', '\r\n')).length) {
    throw new Error('Changing LF to CRLF changed a Python source hash.');
  }
}

function reportProblems(problems) {
  for (const problem of problems) console.error(problem);
  console.error('Rebuild the island with Blender: PLAY_ASSETS_BLENDER=1 npm run play:assets');
  console.error('Commit the rebuilt island.glb with the sources.');
  process.exitCode = 1;
}

function checkIslandSources() {
  const layout = islandLayout();
  const problems = [];
  let island;
  try {
    island = readIslandSources();
  } catch (error) {
    problems.push(error.message);
  }

  // The proof can still run against the builder when the model or its record cannot be read.
  const names = island ? Object.keys(island.record.python) : ['build_island.py'];
  const sources = [];
  for (const name of names) {
    try {
      sources.push([name, readPython(name)]);
    } catch (error) {
      problems.push(error.message);
    }
  }
  if (!sources.length) return reportProblems(problems);

  try {
    proveComparison(layout, sources[0]);
  } catch (error) {
    console.error(`The island source check itself is broken: ${error.message} Fix the comparison before trusting this check.`);
    process.exitCode = 2;
    return;
  }
  if (!island) return reportProblems(problems);

  const { record, nodes } = island;
  for (const input of changedInputs(record, layout, sources)) {
    problems.push(`${input} has changed since island.glb was built.`);
  }
  for (const id of record.stops) {
    if (!worldZones.some((zone) => zone.id === id)) {
      problems.push(`The recorded stop ${id} is not a zone in worldData.js.`);
    }
    const prefix = `stop_${id}_`;
    if (!nodes.some((node) => typeof node?.name === 'string' && node.name.startsWith(prefix))) {
      problems.push(`island.glb has no node whose name starts with ${prefix} for the recorded stop ${id}.`);
    }
  }

  if (problems.length) return reportProblems(problems);
  console.log(`island.glb matches the layout, ${sources.length} Python files and ${record.stops.length} built stops.`);
}

// Importing the reader from check-play.mjs must not run this command or set its exit code.
if (process.argv[1] && resolve(process.argv[1]) === script) checkIslandSources();

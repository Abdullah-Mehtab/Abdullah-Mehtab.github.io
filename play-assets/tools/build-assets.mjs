// ABOUTME: Prepares Portfolio Drive model assets for the Vite build.
// ABOUTME: Reuses committed GLBs by default and rebuilds them only when requested.

import { access, mkdir, rm, writeFile } from 'node:fs/promises';
import { constants } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..', '..');
const vehicleOutput = resolve(root, 'play-src', 'assets', 'models', 'vehicles', 'sabre-turbo.glb');
const runtimePropsOutput = resolve(root, 'play-src', 'assets', 'models', 'world', 'runtime-props.glb');
const islandOutput = resolve(root, 'play-src', 'assets', 'models', 'world', 'island.glb');
const manifest = resolve(root, 'play-src', 'assets', 'models', 'asset-manifest.json');
const assetOutputs = [vehicleOutput, runtimePropsOutput, islandOutput];

await mkdir(dirname(vehicleOutput), { recursive: true });
await mkdir(dirname(runtimePropsOutput), { recursive: true });
await mkdir(dirname(manifest), { recursive: true });

const blenderRequested = process.env.PLAY_ASSETS_BLENDER === '1';
// The protected Sabre Turbo car is the Blender export. There is no other way to rebuild any asset: a fallback that
// generated a different car without Blender would silently replace the protected one.
if (!blenderRequested) {
  const missing = [];
  for (const path of [...assetOutputs, manifest]) {
    if (!await fileExists(path)) missing.push(path);
  }
  if (missing.length) {
    throw new Error(`Play assets are missing and only Blender can rebuild them. Set PLAY_ASSETS_BLENDER=1.\n${missing.join('\n')}`);
  }
  console.log('Using committed play assets. Set PLAY_ASSETS_BLENDER=1 to regenerate GLBs with Blender.');
  process.exit(0);
}

const blenderBinary = await resolveBlenderBinary();
const vehicleBlenderScript = resolve(root, 'play-assets', 'source', 'blender', 'export_sabre_turbo.py');
// This script builds the FCC/S-block building. Its runtime-props kind exports that building with three small props.
const fccBuildingScript = resolve(root, 'play-assets', 'source', 'blender', 'export_medieval_world.py');

runBlender([vehicleBlenderScript, '--', '--output', vehicleOutput]);
runBlender([fccBuildingScript, '--', '--kind', 'runtime-props', '--output', runtimePropsOutput]);

// The island is built from the road and stop layout in worldData.js, handed to Blender as a JSON file.
const islandScript = resolve(root, 'play-assets', 'source', 'blender', 'build_island.py');
const layout = resolve(root, 'play-src', 'assets', 'models', 'world', 'island-layout.json');
const exported = spawnSync(process.execPath, [resolve(root, 'play-assets', 'tools', 'export-layout.mjs'), layout], { cwd: root, stdio: 'inherit' });
if (exported.status !== 0) throw new Error(`The island layout could not be exported (exit code ${exported.status}).`);
runBlender(['--factory-startup', islandScript, '--', '--layout', layout, '--output', islandOutput]);
await rm(layout);

await writeFile(manifest, JSON.stringify({
  schemaVersion: 1,
  builder: 'blender',
  assets: {
    sabreTurbo: 'models/vehicles/sabre-turbo.glb',
    runtimeProps: 'models/world/runtime-props.glb',
    island: 'models/world/island.glb'
  }
}, null, 2));

console.log(`Built the car with Blender: ${vehicleOutput}`);
console.log(`Built the FCC building with Blender: ${runtimePropsOutput}`);
console.log(`Built the island with Blender: ${islandOutput}`);

function runBlender(scriptArguments) {
  const flags = scriptArguments[0].startsWith('--') ? [scriptArguments.shift()] : [];
  const result = spawnSync(blenderBinary, ['--background', ...flags, '--python', ...scriptArguments], { cwd: root, stdio: 'inherit' });
  if (result.status !== 0) {
    throw new Error(`Blender asset export failed with exit code ${result.status}: ${scriptArguments[0]}`);
  }
}

async function fileExists(path) {
  try {
    await access(path, constants.F_OK);
    return true;
  } catch {
    return false;
  }
}

async function canExecute(command) {
  if (command.includes('\\') || command.includes('/')) {
    try {
      await access(command, constants.X_OK);
    } catch {
      return false;
    }
  }
  const result = spawnSync(command, ['--version'], { stdio: 'ignore' });
  return result.status === 0;
}

async function resolveBlenderBinary() {
  const candidates = [
    process.env.BLENDER,
    'C:\\Tools\\blender-4.5.0-windows-x64\\blender.exe',
    'C:\\Tools\\Blender\\blender-4.5.0-windows-x64\\blender.exe',
    'blender'
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (await canExecute(candidate)) {
      return candidate;
    }
  }

  throw new Error('PLAY_ASSETS_BLENDER=1 was set, but Blender could not be executed. Set BLENDER to blender.exe.');
}

// ABOUTME: Loads the built /play page in a test browser and measures what it really builds and does.
// ABOUTME: Fails when a model, a visible part, a collider's shape, a link or a car behaviour is missing.

// Usage:
//   node tools/check-play.mjs                    check the committed play/ folder, exit 1 on any failure
//   node tools/check-play.mjs --source           build play-src/ into a scratch folder first and check that
//   node tools/check-play.mjs --snapshot <name>  also save what was measured under .claude-tools/<name>/
//   node tools/check-play.mjs --pictures         with --snapshot: also save a picture from each camera pose
//   node tools/check-play.mjs --fault <name>     break the page in one named way and run the checks
//   node tools/check-play.mjs --prove            check the clean page and require each fault to trip its named rule
//   node tools/check-play.mjs --source --record-car-reference
//                                               record the pad readings if all other checks pass
//
// Every failure starts with its rule id in square brackets. Before building or looking for a browser, the
// script checks that every rule belongs to FAULTS or UNPROVED, never both. A bookkeeping error exits 2.
// Proof requires the rule id and the expected words on the same failure line. It reports the unproved
// rules without failing the run for them.
// An empty result is a failure here, never a pass: a check that finds nothing to measure says so.
// The page is served from this repository by this script. Every request to anywhere else is stopped and
// counted, so a run can never write to the live Supabase data or raise the shared potato counter.

import { spawnSync } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';
import { parseAst } from 'vite';
import { readIslandSources } from '../play-assets/tools/check-island-sources.mjs';
import { worldZones } from '../play-src/src/world/worldData.js';
import { protectedStopIds, protectedLinks, protectedAchievementIds, achievementsEarnedAtStop, achievementStorageKey } from './play-protected.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const toolsRoot = resolve(repoRoot, '.claude-tools');
const args = process.argv.slice(2);
const snapshotName = readFlagValue('--snapshot');
const wantPictures = args.includes('--pictures');
const fault = readFlagValue('--fault');
const recordCarReference = args.includes('--record-car-reference');
const carReferenceFile = resolve(repoRoot, 'tools', 'play-car-reference.json');
// With --source the page under test is a fresh build of play-src/, not the committed play/ folder. The committed
// folder is what visitors get, and it may deliberately lag behind the source while the world is being rebuilt.
const fromSource = args.includes('--source');
const sourceBuildDir = resolve(toolsRoot, 'play-check-build');
const failures = [];
const fail = (rule, message) => {
  failures.push(`[${rule}] ${message}`);
};
const notes = [];
// A collider may reach this far past what is seen before it counts as a wall the player cannot see.
const COLLIDER_OVERHANG_LIMIT = 0.5;
// The most any one view may ask of a machine. The draw-call figure is the worst the world measured on 2026-11-15,
// before the revamp: it must not cost a visitor more than the world it replaced.
// The triangle figure was raised from 312,766 on the owner's word of 2026-12-04, so the stops' grounds and the
// island's interior could be built: the old figure plus about 85,000 of room (48,000 for eight stops' grounds,
// 37,000 for the interior). It is an allowance against growth nobody noticed, not a frame-rate limit: on this
// machine's graphics card, hiding all 90,000 grass triangles changed the measured GPU time of a frame by nothing
// (docs/play/PLAN.md, section 27). Rejected: setting it to whatever the finished build measures, which would
// limit nothing.
const MOST_TRIANGLES_IN_A_VIEW = 400000;
const MOST_DRAW_CALLS_IN_A_VIEW = 382;
// Anything lower than this over a road is in the way of the car, which is about 1.5 m tall.
const ROAD_CLEAR_HEIGHT = 2.5;

// These bands absorb rounding differences between machines. They are narrow enough that a car with a
// tenth less engine fails. Counts of frames have their own band because they move in whole steps.
const CAR_RELATIVE_TOLERANCE = 0.03;
const CAR_ABSOLUTE_TOLERANCE = 0.03;
const CAR_FRAME_TOLERANCE = 3;

// In a sixth of a second the brakes and repeated damping take most of a held car's speed away.
const ARRIVAL_DRIVE_FRAMES = 10;
// With forward held on a clear approach the car must keep at least its entry speed.
const ARRIVAL_MIN_SPEED_SHARE = 1;
const ARRIVAL_UI_FRAMES = 3;
// A summoned potato lasts six seconds (PotatoFarm.js); a second more and none may be left.
const POTATO_GONE_FRAMES = 420;
// Stands in for the site's shared counter, which a test never reaches.
const POTATO_SHARED_COUNT = 4321;

// Both sides must supply every reading. Two equally incomplete sets of readings are not a match.
const CAR_MEASUREMENTS = [
  'steer.turned',
  'launch.speedAt1s', 'launch.speedAt2s', 'launch.speedAt3s',
  'brake.stoppedAfterFrames', 'brake.distance',
  'boost.speedAt1s', 'boost.speedAt2s', 'boost.speedAt3s',
  'burnout.burnoutFrames', 'burnout.maxSpeedWhileHeld', 'burnout.maxNoseLift',
  'jump.rise', 'jump.landedAfterFrames',
  'handbrake.steering.turned', 'handbrake.withHandbrake.turned', 'handbrake.withHandbrake.widestSlide'
];

// Each fault must trip the named rule with these words in its message.
const FAULTS = {
  // A model the page cannot fetch stops it booting, so the rule that fires is the one that waits for the page,
  // and its message names the file. The judgments made after loading are never reached.
  'missing-model': { rule: 'page-loads', words: 'runtime-props.glb' },
  'missing-car': { rule: 'page-loads', words: 'sabre-turbo.glb' },
  'car-wheel-renamed': { rule: 'page-loads', words: 'WheelSpinWheelFrontLeft' },
  'car-lamp-renamed': { rule: 'page-loads', words: 'flush_red_tail_lamp' },
  'no-fcc': { rule: 'kept-part-present', words: 'VIS_Landmark_education' },
  // Hiding the material leaves the ground object visible to the scene traversal but removes it from the picture.
  'hidden-ground': { rule: 'kept-part-drawn', words: 'ground (' },
  'ghost-wall': { rule: 'collider-has-visible-shape', words: 'FAULT_wall has no visible shape' },
  'oversized-collider': { rule: 'collider-overhang', words: 'FAULT_wide reaches' },
  'road-block': { rule: 'road-clearance', words: 'FAULT_block' },
  'outside-request': { rule: 'test-requests-stay-local', words: 'POST https://example.com/collect' },
  'no-steering': { rule: 'car-steering', words: 'steering does nothing' },
  'stuck-in-first': { rule: 'car-launch-speed', words: 'From rest the car reached' },
  'engine-ten-percent-weaker': { rule: 'car-matches-reference', words: 'The car differs from its reference' },
  'no-car-reference': { rule: 'car-reference-found', words: 'The car reference is missing or invalid' },
  'pad-too-short': { rule: 'car-pad-ready', words: 'The car left the pad' },
  'pad-on-axis': { rule: 'car-pad-ready', words: 'side impulse was exactly zero on every wheel' },
  'boost-applies-burnout-hold': { rule: 'car-boost-speed', words: 'boost adds nothing' },
  'brake-creep': { rule: 'car-braking', words: 'The brake did not stop the car' },
  'no-burnout': { rule: 'car-burnout', words: 'a burnout holds the car near still' },
  'no-wheelie': { rule: 'car-wheelie', words: 'wheelie' },
  'no-jump': { rule: 'car-jump', words: 'jump' },
  'handbrake-locks-yaw': { rule: 'handbrake-turn', words: 'the handbrake must swing the car round further' },
  'dead-link': { rule: 'local-link-exists', words: 'does not exist' },
  'cv-section-renamed': { rule: 'live-content-read', words: 'has no block headed "Education"' },
  'stale-stop-text': { rule: 'live-content-on-panel', words: 'does not show what cv.html says', when: 'before-stops' },
  'stop-removed': { rule: 'protected-stop-present', words: 'The game is missing protected stop ids', when: 'before-stops' },
  'cv-link-removed': { rule: 'protected-link-offered', words: 'The stop panels are missing protected links', when: 'before-stops' },
  'achievement-renamed': { rule: 'protected-achievement-defined', words: 'The game is missing protected achievement definitions', when: 'before-stops' },
  'merged-achievements-dropped': { rule: 'merged-place-achievement-earned', words: 'A place merged into that stop', when: 'before-stops' },
  'achievements-not-saved': { rule: 'achievements-survive-reload', words: 'The game did not save', when: 'before-driving' },
  'card-never-shows': { rule: 'arrival-card-shown', words: 'The arrival card did not show the stop and its links', when: 'before-arrivals' },
  'arrival-halts-car': { rule: 'arrival-keeps-driving', words: 'The car lost speed on arrival', when: 'before-arrivals' },
  'e-does-nothing': { rule: 'arrival-e-opens-panel', words: 'E did not match the arrival card', when: 'before-arrivals' },
  'panel-stays-open': { rule: 'arrival-leaving-closes', words: 'Leaving the stop did not clear the screen', when: 'before-arrivals' },
  'summon-pops-nothing': { rule: 'potato-summon-pops', words: 'did not pop a potato out', when: 'before-arrivals' },
  'sign-never-rewritten': { rule: 'potato-sign-counts', words: "The farm's sign did not count the potatoes", when: 'before-arrivals' },
  'potatoes-never-leave': { rule: 'potato-is-temporary', words: 'Summoned potatoes are still out', when: 'before-arrivals' },
  'ghost-building': { rule: 'scenery-has-collider', words: 'FAULT_ghost' },
  'grass-forecourt': { rule: 'forecourt-surface', words: 'drives as grass' },
  'slow-forecourt': { rule: 'paved-forecourt-speed', words: 'holds the car to' },
  'dead-headlight-switch': { rule: 'headlight-switch', words: 'The headlight switch does not switch' },
  'ctrl-drives': { rule: 'ctrl-shortcut', words: 'Ctrl+W drove the car forward' },
  'lamp-never-breaks': { rule: 'lamp-breaks-at-speed', words: 'it is still standing' },
  'no-wake': { rule: 'shallow-water-wake', words: 'Driving through shallow water laid 0 pieces of wake' },
  'spin-on-handbrake': { rule: 'handbrake-drift', words: 'it has spun, not drifted' },
  'no-trees': { rule: 'kept-part-visible', words: 'scenery (the trees' },
  'no-climb': { rule: 'car-hill-climb', words: 'the car must be able to climb it' }
};

// Each entry is a rule never seen to fail. This list is a debt: an id leaves it only when a fault is written for it.
const UNPROVED = [
  'analytics-requests-stay-local',
  'car-model-loads',
  'page-no-errors',
  'console-no-errors',
  'requested-file-served',
  'model-names-found',
  'model-request-succeeds',
  'scene-has-objects',
  'spawn-view-colours',
  'world-has-colliders',
  'road-surface-found',
  'view-triangle-budget',
  'view-draw-call-budget',
  'hill-height',
  'car-hill-contact',
  'built-stops-found',
  'forecourt-ground-found',
  'forward-key',
  'keys-released-on-blur',
  'lamp-count',
  'lamp-stops-slow-car',
  'car-speed-after-lamp',
  'fallen-lamp-settles',
  'no-wake-on-land',
  'shallow-water-found',
  'circuit-completion',
  'arrival-route-found',
  'zones-found',
  'stop-panel-opens',
  'stop-panel-content',
  'link-opens-separate-tab'
];

const faultRules = new Set(Object.values(FAULTS).map(({ rule }) => rule));
// What the stops must say, read here from the same two pages by plain text matching, not by the game's reader.
// Each stop shows these blocks of cv.html, named by the block's own heading on that page.
const LIVE_CV_BLOCKS = {
  education: ['Education'],
  career: ['Professional Experience', 'Skills'],
  awards: ['Certificates', 'Awards & Activities']
};
const NAMED_CHARACTERS = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rarr: '\u2192', copy: '\u00a9' };
// The two pages the stops' text is read from, as they are in the repository, for the comparison in judgeLiveContent.
const livePages = {
  cv: await readFile(resolve(repoRoot, 'cv.html'), 'utf8'),
  projects: await readFile(resolve(repoRoot, 'projects.html'), 'utf8')
};
const carPartList = fault === 'car-wheel-renamed' ? 'nodes' : fault === 'car-lamp-renamed' ? 'materials' : null;

// Blender records which zones have a built stop. A zone on its own need not have anything to draw.
let keptStops;
try {
  const { record } = readIslandSources();
  keptStops = record.stops.map((id) => {
    const zone = worldZones.find((zone) => zone.id === id);
    if (!zone) throw new Error(`The recorded stop ${id} is not a zone in worldData.js.`);
    return { name: `stop_${id}`, what: `the ${zone.name} stop`, pose: `zone:${id}` };
  });
} catch (error) {
  console.error(`Cannot list the built stops, so nothing was checked:\n${error.message}`);
  console.error('Rebuild the island with Blender: PLAY_ASSETS_BLENDER=1 npm run play:assets');
  process.exit(2);
}

// The kept parts of the world, by the name the page gives them. Each must exist, be visible, hold triangles,
// and change the picture when it is hidden.
const KEPT_PARTS = [
  { name: 'ground', what: 'the ground', pose: 'overview' },
  { name: 'roads', what: 'the roads', pose: 'overview' },
  { name: 'sea', what: 'the sea', pose: 'overview' },
  { name: 'MedievalIslandSkyDome', what: 'the sky', pose: 'spawn' },
  { name: 'Vehicle', what: 'the car', pose: 'car' },
  ...keptStops,
  { name: 'VIS_Landmark_education', what: 'the FCC building', pose: 'zone:education' },
  { name: 'scenery', what: 'the trees, palms and rocks', pose: 'overview' }
];

try {
  checkRules(await readFile(fileURLToPath(import.meta.url), 'utf8'));
} catch (error) {
  console.error(`The bookkeeping of tools/check-play.mjs found problems in its own source, so nothing was checked:\n${error.message}`);
  process.exit(2);
}

if (recordCarReference && args.includes('--fault')) {
  console.error('Cannot record the car reference with --fault. Remove --fault and run npm run record:play-car.');
  process.exit(2);
}
if (args.includes('--fault') && (!fault || !Object.hasOwn(FAULTS, fault))) {
  console.error(`Unknown fault "${fault || ''}". Choose one of: ${Object.keys(FAULTS).join(', ')}`);
  process.exit(2);
}
if (args.includes('--prove')) {
  process.exit(proveChecksFail());
}

const carReference = await readCarReference();
const chromePath = findTestBrowser();
if (fromSource && !process.env.PLAY_CHECK_BUILT) buildSource();
const playDir = fromSource ? sourceBuildDir : resolve(repoRoot, 'play');
const snapshotDir = snapshotName ? insideTools(snapshotName) : null;
const modelFiles = await readModelNames();
const server = await startServer();
const browser = await puppeteer.launch({
  executablePath: chromePath,
  headless: true,
  // Without a profile folder puppeteer makes one in the system temp folder, outside the repository.
  userDataDir: resolve(toolsRoot, 'play-check-profile'),
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--autoplay-policy=no-user-gesture-required']
});

let measured = null;
try {
  measured = await measurePage({ analyticsOff: true });
  if (measured.ready) {
    // The measured page has closed, so it cannot earn anything during the second load.
    // Read its progress in the same profile before the analytics trial clears storage.
    const reload = await measurePage({ analyticsOff: true, readProgress: true })
      .catch((error) => ({ ready: false, error: error.message, outsideRequests: [] }));
    judgeProtected(measured, reload);

    // A local copy of the page must not report a visit even when nothing switches its analytics off.
    const open = await measurePage({ analyticsOff: false, loadOnly: true });
    measured.withoutAnalyticsSwitch = { outsideRequests: open.outsideRequests };
    for (const request of open.outsideRequests) {
      fail('analytics-requests-stay-local', `A local copy of the page, with its analytics left on, tried to reach a server outside this repository: ${request}`);
    }

    // Visiting stops earns achievements. Give this drive its own page after both readings of the save
    // and every other drive, including the second drive for a snapshot.
    const visit = await measurePage({ analyticsOff: true, arrivalsOnly: true });
    judgeLocalRequests(visit.outsideRequests);
    // This visit is judged here, not by judge(), so its own errors are reported here too.
    for (const error of visit.pageErrors) fail('page-no-errors', `During the stop arrivals the page threw an error: ${error}`);
    for (const error of visit.consoleErrors) fail('console-no-errors', `During the stop arrivals the page logged an error: ${error}`);
    measured.arrivals = visit.arrivals || [];
    judgeArrivals(measured.arrivals, visit.arrivalError);
    measured.potato = visit.potato || null;
    judgePotatoFarm(visit.potato, visit.potatoError);
  }
} finally {
  await browser.close();
  await new Promise((done) => server.instance.close(done));
}

if (snapshotDir && measured?.ready) await saveSnapshot(snapshotDir, measured);

// Wait for every check, including the visit with analytics left on, before replacing a reference.
if (recordCarReference) {
  const onlyReferenceFailures = failures.every((line) =>
    line.startsWith('[car-reference-found] ') || line.startsWith('[car-matches-reference] ')
  );
  if (measured?.ready && onlyReferenceFailures && !carValuesProblem(measured.carPad?.values)) {
    await writeCarReference(measured.carPad.values);
    // Recording resolves only the missing or different reference, never a failure elsewhere.
    failures.length = 0;
  } else {
    console.error('The car reference was not written. Fix the other failures and run npm run record:play-car again.');
  }
}

for (const note of notes) console.log(`note: ${note}`);
if (failures.length) {
  console.error(`check-play failed with ${failures.length} issue(s):`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
console.log(`check-play passed: ${measured.summary}`);

// ---------------------------------------------------------------------------------------------------------

function checkRules(source) {
  const used = new Set();
  const problems = [];

  // Skip comments and quoted text. Find the start of each call before reading its argument, so a
  // computed id cannot disappear from the count just because it does not match the literal pattern.
  const calls = /\/\/.*|\/\*[\s\S]*?\*\/|(['"`])(?:\\.|(?!\1)[^\\\r\n])*\1|(\bfail\s*\()/g;
  for (const match of source.matchAll(calls)) {
    if (!match[2]) continue;
    const argument = source.slice(match.index + match[0].length);
    const literal = /^\s*'([a-z][a-z0-9]*(?:-[a-z0-9]+)*)'\s*,/.exec(argument);
    if (!literal) {
      const line = source.slice(0, match.index).split('\n').length;
      problems.push(`Line ${line}: use a plain single-quoted lower-case kebab-case rule id as the first argument to fail.`);
    } else {
      used.add(literal[1]);
    }
  }

  if (!used.size) problems.push('No rule ids were found in fail calls. Check the calls and the source scan.');
  for (const rule of used) {
    if (!faultRules.has(rule) && !UNPROVED.includes(rule)) {
      problems.push(`${rule}: write a fault for this rule or list it in UNPROVED.`);
    }
  }
  for (const rule of new Set([...faultRules, ...UNPROVED])) {
    if (!used.has(rule)) {
      problems.push(`${rule}: no fail call uses this id. Correct the id or remove it from the rule lists.`);
    }
    if (faultRules.has(rule) && UNPROVED.includes(rule)) {
      problems.push(`${rule}: this rule has a fault. Remove it from UNPROVED.`);
    }
  }
  checkProbeAccess(source, problems);
  if (problems.length) throw new Error(problems.join('\n'));
}

function checkProbeAccess(source, problems) {
  // Use the build tool's JavaScript parser. A name after a dot is an identifier too, including the
  // game in __portfolioDrive.game. Template expressions are code, but the surrounding text is not.
  const program = parseAst(source);
  const installs = program.body.filter((node) =>
    node.type === 'FunctionDeclaration' && node.id?.name === 'installProbe'
  );
  if (installs.length !== 1) {
    problems.push(`Expected to find one installProbe function in tools/check-play.mjs, found ${installs.length}.`);
    return;
  }
  const install = installs[0];
  const faults = install.body.body.map((statement) => statement.expression).filter((node) =>
    node?.type === 'AssignmentExpression' && node.operator === '='
    && node.left.type === 'MemberExpression' && !node.left.computed
    && node.left.object.name === 'probe' && node.left.property.name === 'breakPage'
    && (node.right.type === 'ArrowFunctionExpression' || node.right.type === 'FunctionExpression')
    && node.right.body.type === 'BlockStatement'
  );
  if (faults.length !== 1) {
    problems.push(`Expected to find one probe.breakPage function inside installProbe, found ${faults.length}.`);
    return;
  }

  // Exempt only the fault function, not the rest of the file or even the statements after it.
  const breakPage = faults[0].right;
  const forbidden = new Set(['game', 'world', 'vehicle']);
  const badLines = new Set();
  const visit = (node) => {
    if (!node?.type || node === breakPage) return;
    if (node.type === 'Identifier' && forbidden.has(node.name)) {
      badLines.add(source.slice(0, node.start).split('\n').length);
    }
    for (const child of Object.values(node)) {
      if (Array.isArray(child)) child.forEach(visit);
      else if (child?.type) visit(child);
    }
  };
  visit(install);
  const lines = source.split('\n');
  for (const line of [...badLines].sort((a, b) => a - b)) {
    problems.push(`Line ${line}: use the test controls inside installProbe: ${lines[line - 1].trim()}`);
  }
}

function carValuesProblem(values) {
  if (!values || typeof values !== 'object' || Array.isArray(values)) return 'no set of readings';
  const bad = CAR_MEASUREMENTS.filter((name) => {
    if (!Object.hasOwn(values, name)) return true;
    const value = values[name];
    // Only a stop or a landing can time out. A missing speed or angle must not become a null reading.
    if (value === null) return name !== 'brake.stoppedAfterFrames' && name !== 'jump.landedAfterFrames';
    if (name.endsWith('Frames')) return !Number.isSafeInteger(value) || value < 0;
    return !Number.isFinite(value);
  });
  if (bad.length) return `missing or invalid readings: ${bad.join(', ')}`;
  const extra = Object.keys(values).filter((name) => !CAR_MEASUREMENTS.includes(name));
  return extra.length ? `unknown readings: ${extra.join(', ')}` : null;
}

async function readCarReference() {
  if (fault === 'no-car-reference') return { problem: 'file not found' };
  let reference;
  try {
    reference = JSON.parse(await readFile(carReferenceFile, 'utf8'));
  } catch (error) {
    return { problem: error.message };
  }
  const date = reference?.measuredOn;
  const validDate = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
    && Number.isFinite(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date;
  const values = reference?.values;
  // Keep the readable values even if the date or another reading is wrong, so they can still be compared.
  return { values, problem: validDate ? carValuesProblem(values) : 'missing or invalid measuredOn date' };
}

async function writeCarReference(values) {
  const reference = { measuredOn: new Date().toISOString().slice(0, 10), values };
  await writeFile(carReferenceFile, `${JSON.stringify(reference, null, 2)}\n`);
  console.log('Recorded tools/play-car-reference.json. Previous and recorded values:');
  for (const name of CAR_MEASUREMENTS) {
    const previous = carReference.values?.[name];
    console.log(`  ${name}: ${previous === undefined ? '(missing)' : JSON.stringify(previous)} -> ${values[name]}`);
  }
  console.log('Review and commit tools/play-car-reference.json.');
}

async function measurePage({ analyticsOff, loadOnly = false, readProgress = false, arrivalsOnly = false }) {
  const result = { ready: false, outsideRequests: [], consoleErrors: [], pageErrors: [], badResponses: [], modelResponses: {} };
  const page = await browser.newPage();
  const record = !loadOnly && !readProgress;
  try {
    await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
    await page.setRequestInterception(true);
    page.on('request', (request) => {
      const url = request.url();
      if (url.startsWith(server.base) || url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('about:')) {
        request.continue();
        return;
      }
      result.outsideRequests.push(`${request.method()} ${url.split('?')[0]}`);
      request.abort();
    });
    page.on('response', (response) => {
      const url = response.url();
      if (!url.startsWith(server.base)) return;
      const file = url.slice(server.base.length).split('?')[0];
      if (file.endsWith('.glb')) result.modelResponses[file.split('/').pop()] = response.status();
      if (response.status() >= 400) result.badResponses.push(`${response.status()} ${file}`);
    });
    page.on('console', (message) => {
      // A stopped request to another site prints its own console error; it is counted as an outside request.
      if (message.type() === 'error' && !/net::ERR_FAILED|net::ERR_BLOCKED_BY_CLIENT/.test(message.text())) {
        let text = message.text();
        // Puppeteer can print the Error passed to console.error as JSHandle@error.
        // Keep the boot error's first line so the missing part is named on the page-loads failure line.
        if (text.startsWith('Portfolio Drive failed to boot:')) {
          const description = message.args()[1]?.remoteObject().description;
          if (description) text = text.replace('JSHandle@error', description.split('\n')[0]);
        }
        result.consoleErrors.push(text.slice(0, 300));
      }
    });
    page.on('pageerror', (error) => result.pageErrors.push(String(error.message).slice(0, 300)));
    await page.evaluateOnNewDocument((off, keepProgress) => {
      // The profile folder is reused between runs. Only the visit that reads back progress keeps it.
      if (!keepProgress) localStorage.clear();
      localStorage.setItem('portfolio-drive-landscape-quality', 'medium');
      localStorage.setItem('portfolio-drive-muted', '1');
      if (off) localStorage.setItem('portfolio-drive-disable-analytics', '1');
    }, analyticsOff, readProgress);

    await page.goto(`${server.base}/play/`, { waitUntil: 'domcontentloaded', timeout: 120000 });
    try {
      await page.waitForFunction(
        () => window.__portfolioDrive?.test?.ready() && document.getElementById('loading')?.classList.contains('is-hidden'),
        { timeout: 120000 }
      );
      result.ready = true;
    } catch {
      if (record) {
        fail('page-loads', `The page did not finish loading in 120 s, so nothing else could be measured. Page errors: ${result.pageErrors.join(' | ') || 'none'}. Console errors: ${result.consoleErrors.join(' | ') || 'none'}. Files not served: ${result.badResponses.join(' | ') || 'none'}.`);
      }
      return result;
    }
    if (readProgress) {
      // Read what the game restored, not what is still in storage. Do not earn anything on this visit.
      result.unlocked = await page.evaluate(() => window.__portfolioDrive.test.achievements().unlocked);
      return result;
    }
    if (loadOnly) {
      // The page records its visit shortly after loading; wait long enough to see it try.
      await new Promise((done) => setTimeout(done, 4000));
      return result;
    }

    const carModel = await page.waitForFunction(
      () => window.__portfolioDrive.test.carModelName(),
      { timeout: 60000 }
    ).then((handle) => handle.jsonValue()).catch(() => null);
    if (carModel !== 'VehicleModel_SabreTurboGLB') {
      fail('car-model-loads', `The car model did not load: the page shows ${carModel ? `"${carModel}"` : 'nothing'} where VehicleModel_SabreTurboGLB belongs.`);
    }

    await page.evaluate(installProbe);
    // Most faults need the game frozen. Saving starts with driving, and the camera trials need the stops intact.
    const breakPage = async (when) => {
      if (fault && (FAULTS[fault].when || 'frozen') === when) {
        await page.evaluate((name) => window.__playCheck.breakPage(name), fault);
      }
    };
    if (arrivalsOnly) {
      await page.evaluate(() => window.__playCheck.freeze());
      await breakPage('before-arrivals');
      try {
        result.arrivals = await page.evaluate(
          (driveFrames, uiFrames) => window.__playCheck.arrivals(driveFrames, uiFrames),
          ARRIVAL_DRIVE_FRAMES, ARRIVAL_UI_FRAMES
        );
      } catch (error) {
        result.arrivalError = error.message;
      }
      try {
        result.potato = await page.evaluate((frames, count) => window.__playCheck.potato(frames, count), POTATO_GONE_FRAMES, POTATO_SHARED_COUNT);
      } catch (error) {
        result.potatoError = error.message;
      }
      return result;
    }

    await breakPage('before-driving');
    result.graphics = await page.evaluate(() => window.__playCheck.graphics());
    if (snapshotDir) result.frameTimes = await page.evaluate(() => window.__playCheck.frameTimes(5000));

    await page.evaluate(() => window.__playCheck.freeze());
    await breakPage('frozen');

    result.scene = await page.evaluate(() => window.__playCheck.scene());
    result.colliders = await page.evaluate(() => window.__playCheck.colliders());
    result.parts = await page.evaluate((parts) => window.__playCheck.parts(parts), KEPT_PARTS);
    result.frames = await page.evaluate(() => window.__playCheck.frames());
    result.onRoads = await page.evaluate(() => window.__playCheck.onRoads());
    result.notSolid = await page.evaluate(() => window.__playCheck.notSolid());
    result.car = await page.evaluate(() => window.__playCheck.car());
    // The snapshot repeats the island trials, but a reference reading is taken only once per page load.
    result.carPad = await page.evaluate(() => window.__playCheck.carPad())
      .catch((error) => ({ error: error.message }));
    await breakPage('before-stops');
    result.zones = await page.evaluate(() => window.__playCheck.zones());
    // Read the save before another drive can give the game another chance to write it.
    result.contentProblems = await page.evaluate(() => window.__portfolioDrive.test.contentProblems());
    result.achievements = await page.evaluate((key) => window.__playCheck.achievements(key), achievementStorageKey);
    if (snapshotDir) result.carAgain = await page.evaluate(() => window.__playCheck.car());
    if (snapshotDir && wantPictures) result.pictures = await page.evaluate(() => window.__playCheck.pictures());

    judge(result);
  } finally {
    await page.close();
  }
  return result;
}

function judgeCarPad(pad) {
  if (carReference.problem) {
    fail('car-reference-found', `The car reference is missing or invalid in tools/play-car-reference.json: ${carReference.problem}. Restore the file or run npm run record:play-car and commit it.`);
  }
  const problem = pad?.error || carValuesProblem(pad?.values);
  if (problem) {
    fail('car-pad-ready', `The car pad could not give a complete set of readings: ${problem}. Check the pad and the car placement before measuring again.`);
    return;
  }

  const differences = [];
  for (const name of CAR_MEASUREMENTS) {
    const expected = carReference.values?.[name];
    const actual = pad.values[name];
    // A missing or malformed entry already fails car-reference-found. Compare every readable pair.
    if (expected !== null && !Number.isFinite(expected)) continue;
    let matches;
    if (expected === null || actual === null) {
      matches = expected === actual;
    } else {
      const band = name.endsWith('Frames')
        ? CAR_FRAME_TOLERANCE
        : Math.max(CAR_ABSOLUTE_TOLERANCE, Math.abs(expected) * CAR_RELATIVE_TOLERANCE);
      // Subtracting two decimal readings can put an exact boundary a fraction of a machine step outside it.
      const roundoff = Number.EPSILON * Math.max(1, Math.abs(expected), Math.abs(actual));
      matches = Math.abs(actual - expected) <= band + roundoff;
    }
    if (!matches) differences.push(`${name}: reference ${expected}, measured ${actual}`);
  }
  if (differences.length) {
    fail('car-matches-reference', `The car differs from its reference: ${differences.join('; ')}. Check the car. If it was changed on purpose, record the reference again with npm run record:play-car and commit the new tools/play-car-reference.json.`);
  }
}

function plainText(html) {
  return html.replace(/<[^>]*>/g, ' ').replace(/&(#\d+|[a-z]+);/gi, (whole, name) => {
    if (name[0] === '#') return String.fromCodePoint(Number(name.slice(1)));
    // An unknown name is not guessed: the comparison would then fail for a reason that is not the page's.
    if (!Object.hasOwn(NAMED_CHARACTERS, name)) throw new Error(`tools/check-play.mjs does not know the character &${name}; in a page it reads. Add it to NAMED_CHARACTERS.`);
    return NAMED_CHARACTERS[name];
  }).replace(/\s+/g, ' ').trim();
}

// Every heading, date, line and list item of one block of cv.html, or null when the page has no such block.
function cvBlockTexts(cv, heading) {
  for (const [, body] of cv.matchAll(/<section class="cv-block">([\s\S]*?)<\/section>/g)) {
    const title = /<h3>([\s\S]*?)<\/h3>/.exec(body);
    if (!title || plainText(title[1]) !== heading) continue;
    return [...body.replace(title[0], '').matchAll(/<(h4|li|p|span)\b[^>]*>([\s\S]*?)<\/\1>/g)].map((piece) => plainText(piece[2])).filter(Boolean);
  }
  return null;
}

function projectCards(page) {
  return [...page.matchAll(/<article id="[^"]*" class="work-card" data-categories="([^"]*)">([\s\S]*?)<\/article>/g)].map(([, categories, body]) => ({
    categories: categories.split(/\s+/).filter(Boolean),
    title: plainText(/<h3>([\s\S]*?)<\/h3>/.exec(body)?.[1] || ''),
    text: plainText(/<p>([\s\S]*?)<\/p>/.exec(body)?.[1] || '')
  }));
}

function judgeLiveContent(result) {
  const fix = 'Restore it on the page, or change what the stop reads in play-src/src/core/LiveContent.js.';
  if (!Array.isArray(result.contentProblems)) {
    fail('live-content-read', `The game did not say whether it could read the stops' text from the site's pages. Check contentProblems in play-src/src/core/TestControls.js.`);
  } else if (result.contentProblems.length) {
    fail('live-content-read', `The game could not read the stops' text from the site's pages: ${result.contentProblems.join('; ')}. ${fix}`);
  }

  const shown = (id) => {
    const zone = result.zones.find((entry) => entry.id === id);
    return zone?.opened ? zone : null;
  };
  const compare = (id, page, wanted) => {
    const zone = shown(id);
    if (!zone) {
      fail('live-content-on-panel', `The stop ${id} opened no panel, so what it says could not be compared with ${page}.`);
      return;
    }
    const said = zone.text.join(' ').replace(/\s+/g, ' ');
    const missing = wanted.filter((piece) => !said.includes(piece));
    if (!wanted.length || missing.length) {
      const detail = wanted.length ? `Missing: ${missing.slice(0, 6).map((piece) => JSON.stringify(piece.slice(0, 70))).join(', ')}${missing.length > 6 ? `, and ${missing.length - 6} more` : ''}` : 'Nothing was found on the page to compare';
      fail('live-content-on-panel', `The panel of the stop ${id} does not show what ${page} says. ${detail}. ${fix}`);
    }
  };

  for (const [id, headings] of Object.entries(LIVE_CV_BLOCKS)) {
    const wanted = [];
    for (const heading of headings) {
      const texts = cvBlockTexts(livePages.cv, heading);
      if (!texts?.length) fail('live-content-on-panel', `cv.html has no block headed "${heading}" with text in it, so the stop ${id} has nothing to say there. ${fix}`);
      else wanted.push(...texts);
    }
    if (wanted.length) compare(id, 'cv.html', wanted);
  }

  const cards = projectCards(livePages.projects);
  if (!cards.length || cards.some((card) => !card.title)) {
    fail('live-content-on-panel', `projects.html gave ${cards.length} project cards, ${cards.filter((card) => !card.title).length} of them without a title, so the Projects and Security stops could not be compared. ${fix}`);
    return;
  }
  const security = cards.filter((card) => card.categories.includes('security'));
  compare('security', 'projects.html', security.flatMap((card) => [card.title, card.text]).filter(Boolean));
  compare('projects', 'projects.html', [cards[0].title, cards[0].text].filter(Boolean));
  const gallery = shown('projects');
  if (gallery && gallery.counter !== `1 / ${cards.length}`) {
    fail('live-content-on-panel', `The panel of the stop projects does not show what projects.html says. It counts "${gallery.counter}" where the page has ${cards.length} projects. ${fix}`);
  }
}

function judgeLocalRequests(requests) {
  for (const request of requests) {
    fail('test-requests-stay-local', `The page tried to reach a server outside this repository during a test: ${request}`);
  }
}

function judgeProtected(result, reload) {
  const ownerDecision = 'If the owner decided to change this, edit tools/play-protected.mjs in the same commit.';
  judgeLocalRequests(reload.outsideRequests);

  // The probe opens each member of world.zones, whether or not that stop has a building.
  const stops = new Set(result.zones.map((zone) => zone.id));
  const missingStops = protectedStopIds.filter((id) => !stops.has(id));
  if (!stops.size || missingStops.length) {
    const problem = stops.size ? 'The game is missing protected stop ids' : 'The game has no zones';
    fail('protected-stop-present', `${problem}. Restore these stops: ${missingStops.join(', ')}. ${ownerDecision}`);
  }

  // A link can move to another stop or use different words. It must still appear in an open panel.
  const offered = new Set(result.zones.filter((zone) => zone.opened)
    .flatMap((zone) => zone.links.map((link) => link.href)).filter(Boolean));
  const missingLinks = protectedLinks.filter(({ href }) => !offered.has(href));
  if (!offered.size || missingLinks.length) {
    const problem = offered.size ? 'The stop panels are missing protected links' : 'No links were recorded from the stop panels';
    const links = missingLinks.map(({ label, href }) => `${label} (${href})`);
    fail('protected-link-offered', `${problem}. Restore these links: ${links.join(', ')}. ${ownerDecision}`);
  }

  // A saved id must still have a definition even if no stop on the island awards it.
  const defined = new Set(result.achievements.defined);
  const missingDefinitions = protectedAchievementIds.filter((id) => !defined.has(id));
  if (!defined.size || missingDefinitions.length) {
    const problem = defined.size ? 'The game is missing protected achievement definitions' : 'The game has no achievement definitions';
    fail('protected-achievement-defined', `${problem}. Restore these achievement ids: ${missingDefinitions.join(', ')}. ${ownerDecision}`);
  }

  // Every stop was opened, so every achievement of a place merged into a stop must have been earned.
  const earnedAtStops = new Set(result.achievements.unlocked);
  for (const [stop, ids] of Object.entries(achievementsEarnedAtStop)) {
    const missed = ids.filter((id) => !earnedAtStops.has(id));
    if (missed.length) fail('merged-place-achievement-earned', `Opening the stop ${stop} did not earn ${missed.join(', ')}. A place merged into that stop left the achievement behind, and nothing else awards it. ${ownerDecision}`);
  }

  // Check the second visit independently of the save. A failed load cannot stand in for an empty set.
  if (!reload.ready) {
    const detail = reload.error ? `: ${reload.error}` : ' within 120 s';
    fail('achievements-survive-reload', `The second load did not become ready to read achievements${detail}. Restore loading with saved progress. ${ownerDecision}`);
  }

  // Opening the panels should earn their achievements. Driving alone can leave a nonempty save.
  const expected = result.zones.map((zone) => zone.achievement).filter(Boolean);
  const unlocked = new Set(result.achievements.unlocked);
  const notEarned = expected.filter((id) => !unlocked.has(id));
  if (!expected.length || notEarned.length === expected.length) {
    fail('achievements-survive-reload', `Opening the stop panels earned no stop achievements. Restore the achievement ids on the stops and the awards for visiting them. ${ownerDecision}`);
  } else if (notEarned.length) {
    fail('achievements-survive-reload', `Opening the stop panels did not earn these achievements: ${notEarned.join(', ')}. Restore the awards for visiting those stops. ${ownerDecision}`);
  }

  // Read the protected key directly. The game's own reader treats a broken save as an empty array.
  let saved;
  try {
    saved = JSON.parse(result.achievements.saved);
  } catch {
    saved = null;
  }
  if (!Array.isArray(saved) || !saved.every((id) => typeof id === 'string' && id.length > 0)) {
    fail('achievements-survive-reload', `The game did not save a JSON array of achievement ids under ${achievementStorageKey}. Restore that key and format. ${ownerDecision}`);
    return;
  }

  const stored = new Set(saved);
  const notSaved = expected.filter((id) => !stored.has(id));
  if (!stored.size) {
    fail('achievements-survive-reload', `The game did not save any achievement ids under ${achievementStorageKey}. Restore saving earned achievements. ${ownerDecision}`);
  } else if (notSaved.length) {
    fail('achievements-survive-reload', `The game did not save these stop achievements under ${achievementStorageKey}: ${notSaved.join(', ')}. Restore saving every earned stop achievement. ${ownerDecision}`);
  }

  if (!reload.ready) return;
  // The save can also contain driving awards. The game must restore the whole set, in any order, and no more.
  const restored = new Set(reload.unlocked);
  const lost = [...stored].filter((id) => !restored.has(id));
  const added = [...restored].filter((id) => !stored.has(id));
  if (lost.length || added.length) {
    fail('achievements-survive-reload', `The unlocked achievements after reload differ from the save. Missing: ${lost.join(', ') || 'none'}. Unexpected: ${added.join(', ') || 'none'}. Restore exactly the ids saved under ${achievementStorageKey}. ${ownerDecision}`);
  }
}

function judgePotatoFarm(farm, error) {
  if (!farm || error || farm.error) {
    fail('potato-summon-pops', `The Potato Farm's summon could not be tried: ${error || farm?.error || 'the page gave no result'}. Check probe.potato and the farm's marks in the island model.`);
    return;
  }
  if (farm.seen < 1 || !(farm.rise >= 0.5)) {
    fail('potato-summon-pops', `A summon at the Potato Farm did not pop a potato out: ${farm.seen} in the scene, the highest rising ${farm.rise} m above where it began. A summoned potato must appear and be thrown up.`);
  }

  const problems = [];
  const reads = (state, count, shared) => state.sign && state.sign.count === count && state.sign.shared === shared
    && state.sign.lines.includes(count.toLocaleString('en-US'));
  if (!farm.before.sign) problems.push('nothing was written on it before the first summon');
  const start = farm.before.sign?.count ?? 0;
  if (!reads(farm.afterOne, start + 1, false)) problems.push(`after one summon it read ${JSON.stringify(farm.afterOne.sign?.lines)} where ${start + 1} was due`);
  if (farm.afterOne.picture === farm.before.picture) problems.push('its picture did not change with the first summon');
  if (!reads(farm.afterThree, start + 3, false)) problems.push(`after three summons it read ${JSON.stringify(farm.afterThree.sign?.lines)} where ${start + 3} was due`);
  if (!reads(farm.shared, POTATO_SHARED_COUNT, true)) problems.push(`given everyone's count of ${POTATO_SHARED_COUNT} it read ${JSON.stringify(farm.shared.sign?.lines)}`);
  if (farm.shared.picture === farm.afterThree.picture) problems.push("its picture did not change when everyone's count arrived");
  if (!reads(farm.sharedPlusOne, POTATO_SHARED_COUNT + 1, true)) problems.push(`a summon with everyone's count known left it reading ${JSON.stringify(farm.sharedPlusOne.sign?.lines)} where ${POTATO_SHARED_COUNT + 1} was due`);
  if (!reads(farm.restored, start + 4, false)) problems.push(`with everyone's count taken away it read ${JSON.stringify(farm.restored.sign?.lines)} where ${start + 4} was due`);
  if (problems.length) fail('potato-sign-counts', `The farm's sign did not count the potatoes: ${problems.join('; ')}. Every summon must show on the sign, and everyone's count must replace this visit's when it is known.`);

  if (farm.left !== 0) {
    fail('potato-is-temporary', `Summoned potatoes are still out after ${POTATO_GONE_FRAMES} frames: ${farm.left} of them. A summoned potato must go away by itself.`);
  }
}

function judgeArrivals(arrivals, error) {
  if (!arrivals.length) {
    const detail = error ? ` The page reported: ${error}.` : '';
    fail('arrival-route-found', `No stops were approached, 0 arrival records.${detail} Check the running zones and the arrival test controls.`);
    return;
  }

  for (const stop of arrivals) {
    const { frames, hrefs, press } = stop;
    const name = stop.name ? `${stop.name} (${stop.id})` : stop.id;
    const entry = frames.findIndex((frame) => frame.active);
    const through = entry + ARRIVAL_DRIVE_FRAMES;
    const inside = frames.slice(entry, through + 1);
    // The first reading is at rest outside. The entry reading counts as frame zero of the speed check.
    if (stop.error || entry < 1 || frames[0].active || !stop.entered
      || inside.length !== ARRIVAL_DRIVE_FRAMES + 1 || !inside.every((frame) => frame.active)
      || press !== through + 1) {
      const detail = stop.error || 'No clear line gave a continuous drive into the stop';
      fail('arrival-route-found', `${name}: ${detail}. Tried ${stop.attempts} of ${stop.lines} clear lines, recorded ${frames.length} frames, first active index ${entry}, needed ${ARRIVAL_DRIVE_FRAMES} further active frames. Check the road, forecourt and obstacles in front of the stop.`);
      continue;
    }

    const first = inside.slice(0, ARRIVAL_UI_FRAMES);
    const correctCard = (frame) => frame.card && frame.title === stop.name
      && frame.linksVisible && frame.hrefs.length === hrefs.length
      && frame.hrefs.every((href, index) => href === hrefs[index]);
    if (!first.some(correctCard)) {
      const seen = first.map((frame) => ({
        visible: frame.card, title: frame.title, linksVisible: frame.linksVisible, hrefs: frame.hrefs
      }));
      fail('arrival-card-shown', `${name}: The arrival card did not show the stop and its links within ${ARRIVAL_UI_FRAMES} frames. Expected "${stop.name}" and ${JSON.stringify(hrefs)}, saw ${JSON.stringify(seen)}. Show the card on entry with the stop's links in order.`);
    }

    const from = frames[entry].speed;
    const to = frames[through].speed;
    if (!Number.isFinite(from) || from <= 0 || !Number.isFinite(to) || to < from * ARRIVAL_MIN_SPEED_SHARE) {
      fail('arrival-keeps-driving', `${name}: The car lost speed on arrival or gave no moving entry reading. With forward held it went from ${from} m/s to ${to} m/s in ${ARRIVAL_DRIVE_FRAMES} frames. Keep driving input live at a stop and leave the approach clear.`);
    }

    const before = frames[press - 1];
    const after = frames.slice(press);
    const left = after.findIndex((frame) => !frame.active);
    const atStop = left < 0 ? after : after.slice(0, left);
    const response = atStop.slice(0, ARRIVAL_UI_FRAMES);
    const opened = response.findIndex((frame) => frame.panel && frame.panelTitle === stop.name && !frame.card);
    const panelBeforeE = inside.some((frame) => frame.panel);
    // Check every frame of an open panel, not just the frame on which its title first appeared.
    const matches = before.action
      ? opened >= 0 && atStop.slice(opened).every((frame) => frame.panel && frame.panelTitle === stop.name)
        && !after.some((frame) => frame.panel && frame.card)
      : !after.some((frame) => frame.panel);
    if (panelBeforeE || response.length !== ARRIVAL_UI_FRAMES || !matches) {
      const seen = response.map((frame) => ({ panel: frame.panel, title: frame.panelTitle, card: frame.card }));
      const panelFrames = atStop.filter((frame) => frame.panel).length;
      const together = after.filter((frame) => frame.panel && frame.card).length;
      fail('arrival-e-opens-panel', `${name}: E did not match the arrival card. Action visible ${before.action}, panel before E ${panelBeforeE}, first ${ARRIVAL_UI_FRAMES} frames ${JSON.stringify(seen)}, panel open for ${panelFrames} of ${atStop.length} frames at the stop, card and panel together for ${together} frames. Open the named panel only where the card offers E and hide the card while it is open.`);
    }

    const outside = left < 0 ? [] : after.slice(left, left + ARRIVAL_UI_FRAMES);
    const cleared = outside.some((frame) => !frame.active && !frame.panel && !frame.card);
    if (stop.respawns || outside.length !== ARRIVAL_UI_FRAMES || !cleared) {
      const seen = outside.map((frame) => ({ active: frame.active, panel: frame.panel, card: frame.card }));
      fail('arrival-leaving-closes', `${name}: Leaving the stop did not clear the screen. After E the car spent ${atStop.length} frames at the stop, with ${stop.respawns} respawn(s), and the first ${ARRIVAL_UI_FRAMES} frames away showed ${JSON.stringify(seen)}. Let the car drive out and hide both the panel and the card on departure.`);
    }
  }
}

function judge(result) {
  // Loading.
  for (const error of result.pageErrors) fail('page-no-errors', `The page threw an error: ${error}`);
  for (const error of result.consoleErrors) fail('console-no-errors', `The page logged an error: ${error}`);
  for (const bad of result.badResponses) fail('requested-file-served', `A file the page asked for was not served: ${bad}`);
  if (!modelFiles.length) fail('model-names-found', 'No model file names were found in the built game-assets/index.js, so model loading could not be checked.');
  for (const file of modelFiles) {
    const status = result.modelResponses[file];
    if (status !== 200) fail('model-request-succeeds', `The model ${file} ${status ? `was answered with ${status}` : 'was never requested'}; the page needs it.`);
  }
  judgeLocalRequests(result.outsideRequests);

  // The kept parts exist and draw.
  if (result.scene.objects.length < 20) fail('scene-has-objects', `The scene holds only ${result.scene.objects.length} objects, so there was no world to measure.`);
  if (result.frames.spawn.colours < 64) {
    fail('spawn-view-colours', `The first view shows only ${result.frames.spawn.colours} different colours across the screen; a world is not being drawn.`);
  }
  for (const part of result.parts) {
    if (!part.found) {
      fail('kept-part-present', `${part.name} (${part.what}) is not in the scene.`);
    } else if (!part.visible || part.triangles < 1) {
      fail('kept-part-visible', `${part.name} (${part.what}) is in the scene but ${part.visible ? 'holds no triangles' : 'is hidden'}.`);
    } else if (part.changed < 0.005) {
      fail('kept-part-drawn', `Hiding ${part.name} (${part.what}) changes ${(part.changed * 100).toFixed(2)}% of the picture taken looking at it, so it is not being drawn.`);
    }
  }

  // Colliders match what is visible.
  if (!result.colliders.length) fail('world-has-colliders', 'The physics world holds no colliders, so the car has nothing to drive on.');
  for (const collider of result.colliders) {
    if (collider.sensor) continue;
    if (!collider.visual) {
      fail('collider-has-visible-shape', `The collider ${collider.name} has no visible shape: it ${collider.visualName ? `names ${collider.visualName}, which is ${collider.visualFound ? 'hidden' : 'not in the scene'}` : 'names none'}.`);
    } else if (collider.overhang > COLLIDER_OVERHANG_LIMIT) {
      fail('collider-overhang', `The collider ${collider.name} reaches ${collider.overhang.toFixed(2)} m past the visible shape ${collider.visualName}; anything over ${COLLIDER_OVERHANG_LIMIT} m is a wall the player cannot see.`);
    }
  }

  // Nothing on a road.
  if (result.onRoads.roadTriangles < 1) {
    fail('road-surface-found', 'No road surface was found in the scene, so whether anything sits on a road could not be checked.');
  }
  for (const item of result.onRoads.items) {
    fail('road-clearance', `${item.path} sits on a road or its shoulder: ${item.triangles} of its triangles overlap the road surface below ${ROAD_CLEAR_HEIGHT} m, lowest at ${item.lowest} m.`);
  }

  // No view over budget.
  for (const [name, frame] of Object.entries(result.frames)) {
    if (frame.triangles > MOST_TRIANGLES_IN_A_VIEW) fail('view-triangle-budget', `The view "${name}" draws ${frame.triangles} triangles; the ceiling is ${MOST_TRIANGLES_IN_A_VIEW}.`);
    if (frame.calls > MOST_DRAW_CALLS_IN_A_VIEW) fail('view-draw-call-budget', `The view "${name}" takes ${frame.calls} draw calls; the ceiling is ${MOST_DRAW_CALLS_IN_A_VIEW}.`);
  }

  // The car.
  judgeCarPad(result.carPad);
  const car = result.car;
  if (car.steer.turned < 0.05) fail('car-steering', `Steering left for half a second turned the car ${car.steer.turned.toFixed(3)} rad; steering does nothing.`);
  if (car.launch.speedAt3s < 15) fail('car-launch-speed', `From rest the car reached ${car.launch.speedAt3s} m/s in 3 s; it should pass 15.`);
  if (car.boost.speedAt3s < car.launch.speedAt3s * 1.1) fail('car-boost-speed', `With boost the car reached ${car.boost.speedAt3s} m/s in 3 s against ${car.launch.speedAt3s} without; boost adds nothing.`);
  if (car.brake.stoppedAfterFrames === null) fail('car-braking', `The brake did not stop the car within 5 s from ${car.brake.fromSpeed} m/s.`);
  if (car.burnout.burnoutFrames < 30 || car.burnout.maxSpeedWhileHeld > 4.5) {
    fail('car-burnout', `Holding forward and reverse from rest gave ${car.burnout.burnoutFrames} of 72 frames of burnout with the car reaching ${car.burnout.maxSpeedWhileHeld} m/s; a burnout holds the car near still.`);
  }
  if (!car.burnout.wheelieSeen || car.burnout.maxNoseLift < 0.05) {
    fail('car-wheelie', `Releasing reverse after a burnout gave no wheelie: wheelie state ${car.burnout.wheelieSeen ? 'seen' : 'never seen'}, nose lifted ${car.burnout.maxNoseLift} (0.05 is about 3 degrees).`);
  }
  if (car.jump.rise < 0.3 || car.jump.landedAfterFrames === null) {
    fail('car-jump', `The jump lifted the car ${car.jump.rise} m and it ${car.jump.landedAfterFrames === null ? 'did not land on its wheels within 3 s' : 'landed'}; a jump clears 0.3 m and lands.`);
  }
  // This holds only at speed. The handbrake cuts the engine, so below about 10 m/s it turns the car less than
  // steering alone (measured 0.712 against 0.769 rad with the car held to 10 m/s). The trial runs at about 31 m/s.
  if (car.handbrake.withHandbrake.turned <= car.handbrake.steering.turned) {
    fail('handbrake-turn', `Holding the handbrake while steering turned the car ${car.handbrake.withHandbrake.turned} rad in 40 frames against ${car.handbrake.steering.turned} by steering alone; the handbrake must swing the car round further, not hold it straight.`);
  }
  if (car.handbrake.withHandbrake.widestSlide > 1.2) {
    fail('handbrake-drift', `Holding the handbrake while steering slid the car ${car.handbrake.withHandbrake.widestSlide} rad off its direction of travel; past 1.2 it has spun, not drifted.`);
  }
  if (car.hill.top[2] < 3) {
    fail('hill-height', `The island's highest ground is ${car.hill.top[2]} m; the land inside the loop is meant to rise, and the hill trial needs a hill.`);
  } else if (car.hill.highestGroundReached < car.hill.top[2] - 1) {
    // The very top holds a tree and rocks, so the measure is the ground the car stood on, not the point itself.
    fail('car-hill-climb', `Driving up the island's highest ground (${car.hill.top[2]} m) from 60 m away, the car got no higher than ground at ${car.hill.highestGroundReached} m; the car must be able to climb it.`);
  } else if (car.hill.framesOffTheGround > car.hill.frames * 0.1) {
    fail('car-hill-contact', `Driving over the island's highest ground the car had fewer than two wheels down for ${car.hill.framesOffTheGround} of ${car.hill.frames} frames; the land must not throw the car.`);
  }
  if (!car.forecourts.length) fail('built-stops-found', 'No built stop was found, so whether a forecourt drives as grass could not be checked.');
  for (const court of car.forecourts) {
    if (!court.found) fail('forecourt-ground-found', `No ground laid by the stop ${court.id} was found in front of it, so its forecourt could not be checked.`);
    else if (/grass/.test(court.surface)) fail('forecourt-surface', `The forecourt of the stop ${court.id} drives as ${court.surface}; ground a stop has laid is paving or earth.`);
    else if (!court.earth && court.topSpeed < 1) fail('paved-forecourt-speed', `The paved forecourt of the stop ${court.id} holds the car to ${court.topSpeed} of a street's top speed; turning in off the road must not slow the car.`);
  }
  if (!car.lights.atStart || car.lights.afterOneSwitch || !car.lights.afterTwoSwitches) {
    fail('headlight-switch', `The headlight switch does not switch: beam on at start ${car.lights.atStart}, after one press ${car.lights.afterOneSwitch}, after two ${car.lights.afterTwoSwitches}.`);
  }
  if (car.keys.forwardWithCtrl) fail('ctrl-shortcut', 'Ctrl+W drove the car forward; a key pressed with Ctrl belongs to the browser.');
  if (!car.keys.forwardAlone) fail('forward-key', 'W alone did not drive the car forward.');
  if (car.keys.forwardAfterBlur) fail('keys-released-on-blur', 'W stayed held after the window lost focus.');
  if (car.lamps.count < 2) fail('lamp-count', `The world has ${car.lamps.count} lamp(s); the lamp trials need two.`);
  if (!car.lamps.slow.standing || car.lamps.slow.carSpeedAtEnd > 1) {
    fail('lamp-stops-slow-car', `A car at ${car.lamps.slow.carSpeedBefore} m/s met a lamp and ${car.lamps.slow.standing ? 'left it standing' : 'knocked it over'}, ending at ${car.lamps.slow.carSpeedAtEnd} m/s; below its breakaway speed a lamp stands and stops the car.`);
  }
  if (car.lamps.fast.standing) {
    fail('lamp-breaks-at-speed', `A car at ${car.lamps.fast.carSpeedBefore} m/s drove at a lamp and it is still standing.`);
  } else {
    if (car.lamps.fast.carSpeedAfter < car.lamps.fast.carSpeedBefore * 0.8) {
      fail('car-speed-after-lamp', `Hitting a lamp took the car from ${car.lamps.fast.carSpeedBefore} to ${car.lamps.fast.carSpeedAfter} m/s; a lamp gives way and costs the car under a fifth of its speed.`);
    }
    if (car.lamps.fast.lampSpeedAtEnd > 0.5 || car.lamps.fast.lampHeightAtEnd > 1 || car.lamps.fast.lampMoved > 40) {
      fail('fallen-lamp-settles', `Four seconds after being hit a lamp was moving at ${car.lamps.fast.lampSpeedAtEnd} m/s, ${car.lamps.fast.lampHeightAtEnd} m above the ground and ${car.lamps.fast.lampMoved} m from its foot; it should be lying still nearby.`);
    }
  }
  if (car.wake.onLand.pieces !== 0 || car.wake.onLand.drops !== 0) {
    fail('no-wake-on-land', `Driving on dry land laid ${car.wake.onLand.pieces} pieces of wake and threw ${car.wake.onLand.drops} drops of spray.`);
  }
  if (!car.wake.inWater.found) fail('shallow-water-found', 'No shallow water was found along the east side of the island, so the wake could not be checked.');
  else if (car.wake.inWater.pieces < 1 || car.wake.inWater.drops < 1) {
    fail('shallow-water-wake', `Driving through shallow water laid ${car.wake.inWater.pieces} pieces of wake and threw ${car.wake.inWater.drops} drops of spray; it should do both.`);
  }
  if (!car.loop.finished || car.loop.respawns > 0) {
    fail('circuit-completion', `Driving the circuit ${car.loop.finished ? 'finished' : `stopped at checkpoint ${car.loop.checkpoint} of ${car.loop.checkpoints}`} with ${car.loop.respawns} respawn(s) in ${car.loop.frames} frames; the car must be able to drive the whole loop.`);
  }

  // Every stop opens, says something, and its links lead somewhere.
  if (!result.zones.length) fail('zones-found', 'The world holds no zones, so no stop could be opened.');
  judgeLiveContent(result);
  for (const zone of result.zones) {
    if (!zone.opened) fail('stop-panel-opens', `The stop ${zone.id} did not open a panel.`);
    else if (zone.lines + zone.links.length < 1) fail('stop-panel-content', `The stop ${zone.id} opened an empty panel.`);
    for (const link of zone.links) {
      if (link.target !== '_blank') fail('link-opens-separate-tab', `The link "${link.label}" at ${zone.id} does not open in a new tab.`);
      if (/^(https?:|mailto:)/.test(link.href)) continue;
      const file = localFileForLink(link.href);
      if (!file || !existsSync(file)) fail('local-link-exists', `The link "${link.label}" at ${zone.id} points at ${link.href}, which does not exist in this repository.`);
    }
  }

  const solid = result.colliders.filter((collider) => !collider.sensor).length;
  result.summary = `${result.scene.objects.length} objects, ${result.scene.triangles} triangles in the scene, ${solid} solid colliders, ${result.zones.length} stops, circuit driven in ${(result.car.loop.frames / 60).toFixed(1)} s of game time`;
  for (const item of result.notSolid.items) {
    fail('scenery-has-collider', `${item.path} stands ${item.tall} m tall on the island with no collider anywhere under it, so the car drives through it.`);
  }
}


// Everything below runs inside the page.
function installProbe() {
  const test = window.__portfolioDrive.test;
  const scene = test.scene;
  const ROAD_CLEAR_HEIGHT = 2.5;
  const r3 = (value) => Math.round(value * 1000) / 1000;
  const probe = { get frame() { return test.frame; } };
  window.__playCheck = probe;

  probe.graphics = () => {
    const gl = test.renderer.getContext();
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      renderer: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unknown',
      canvas: [test.canvas.width, test.canvas.height],
      quality: test.quality
    };
  };

  // Real frames, driven by the browser, with the car driving forward. Reported only: this number depends on
  // what else the machine is doing.
  probe.frameTimes = (milliseconds) => new Promise((done) => {
    test.startDriving();
    test.forward = true;
    const deltas = [];
    let last = null;
    const started = performance.now();
    const tick = (now) => {
      if (last !== null) deltas.push(now - last);
      last = now;
      if (now - started < milliseconds) requestAnimationFrame(tick);
      else {
        test.forward = false;
        deltas.sort((a, b) => a - b);
        const at = (fraction) => r3(deltas[Math.min(deltas.length - 1, Math.floor(deltas.length * fraction))] || 0);
        done({ frames: deltas.length, median: at(0.5), p95: at(0.95), worst: at(1) });
      }
    };
    requestAnimationFrame(tick);
  });

  // From here on the page advances only when asked, one sixtieth of a second at a time, and draws only when
  // asked. The same inputs then give the same motion on every run.
  probe.freeze = () => test.freeze();
  probe.step = (count, each) => test.step(count, each);

  const hold = test.hold.bind(test);
  const state = () => test.carState();

  // Choose the placement after releasing the keys and stopping the circuit. Rest through probe.step
  // so the pad checks the wheels on the settling frames as well as the driving frames.
  const startTrial = (place, { rest = 90, clearPresses = false } = {}) => {
    hold([], { clearPresses });
    test.setCircuitActive(false);
    place();
    probe.step(rest);
  };

  const startAt = (zoneId) => startTrial(() => test.placeCar({ stop: zoneId }));

  const placeOnLand = (x, z, heading) => {
    const position = { x, y: test.heightAt(x, z) + 1.05, z };
    test.placeCar({ position, heading });
  };

  const wrap = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));

  // On a flat pad along a world axis, Rapier left the wheels' grip unlimited whenever their side impulse
  // was exactly zero, as measured. Keep the heading in radians away from multiples of a right angle.
  const CAR_PAD_HEADING = -0.5643;
  const CAR_PAD_ZERO_IMPULSE_FRAMES = 5;
  let padHeading = CAR_PAD_HEADING;
  let padHalfLength = 160;
  const padHalfWidth = 15;

  const placeCarPad = () => {
    const ground = scene.getObjectByName('ground');
    const box = ground && treeBox(ground);
    if (!box || !box.every(Number.isFinite)) throw new Error('The island has no usable ground bounds');
    const middleX = (box[0] + box[3]) / 2;
    const middleZ = (box[2] + box[5]) / 2;
    const heading = padHeading;
    return { x: middleX, z: middleZ, top: box[4] + 60, heading, dx: Math.sin(heading), dz: Math.cos(heading) };
  };

  // The straight-line trials need a straight road with nothing in the way. The longest one is found from the
  // roads themselves: the stretch whose direction changes least over 170 m.
  const straight = (() => {
    let best = null;
    for (const points of test.roadLines()) {
      const count = points.length / 2;
      for (let i = 0; i + 1 < count; i += 4) {
        let length = 0;
        let j = i;
        while (j + 1 < count && length < 170) { length += Math.hypot(points[j * 2 + 2] - points[j * 2], points[j * 2 + 3] - points[j * 2 + 1]); j += 1; }
        if (length < 170) break;
        const heading = Math.atan2(points[j * 2] - points[i * 2], points[j * 2 + 1] - points[i * 2 + 1]);
        let bend = 0;
        for (let k = i; k < j; k += 1) bend = Math.max(bend, Math.abs(wrap(Math.atan2(points[k * 2 + 2] - points[k * 2], points[k * 2 + 3] - points[k * 2 + 1]) - heading)));
        if (!best || bend < best.bend) best = { bend, heading, x: points[i * 2 + 16], z: points[i * 2 + 17] };
      }
    }
    return best;
  })();
  const startOnStraight = () => startTrial(() => {
    const pose = test.roadPoseNear(straight.x, straight.z, straight.heading, 5);
    placeOnLand(pose.x, pose.z, pose.heading);
  });

  const startOnPad = (pad) => startTrial(() => {
    // Leave 20 m of pad behind the car.
    const back = padHalfLength - 20;
    const position = { x: pad.x - back * pad.dx, y: pad.top + 1.05, z: pad.z - back * pad.dz };
    test.placeCar({ position, heading: pad.heading });
  }, { clearPresses: true });

  const checkPadEnd = (pad, trial) => {
    const position = test.carPosition;
    const x = position.x - pad.x;
    const z = position.z - pad.z;
    const height = position.y - pad.top;
    // Project onto the box's own axes. Its world bounds also contain ground outside a rotated pad.
    const along = x * pad.dx + z * pad.dz;
    const across = x * pad.dz - z * pad.dx;
    if (!(height >= 0 && height <= 3 && Math.abs(along) <= padHalfLength && Math.abs(across) <= padHalfWidth)) {
      throw new Error(`The car left the pad during ${trial}: height ${r3(height)} m, along ${r3(along)} m, across ${r3(across)} m`);
    }
  };

  probe.car = () => {
    const result = {};
    const trace = [];
    const sample = (label) => trace.push({ label, ...state() });

    // Which way is left: read from what the car does, not assumed.
    startOnStraight();
    hold(['forward']);
    probe.step(60);
    const before = test.heading;
    hold(['forward', 'left']);
    probe.step(30);
    const turned = wrap(test.heading - before);
    result.steer = { turned: r3(Math.abs(turned)), leftSign: Math.sign(turned) || 1 };

    startOnStraight();
    hold(['forward']);
    const launchSpeeds = [];
    probe.step(180, (index) => { if ((index + 1) % 60 === 0) { launchSpeeds.push(state().speed); sample('launch'); } });
    result.launch = { speedAt1s: launchSpeeds[0], speedAt2s: launchSpeeds[1], speedAt3s: launchSpeeds[2] };

    // Braking carries straight on from the launch.
    const brakeFrom = state();
    hold(['brake']);
    let stoppedAfter = null;
    probe.step(300, (index) => {
      if (state().speed < 0.5) { stoppedAfter = index + 1; return false; }
      return true;
    });
    const brakeEnd = state();
    sample('brake');
    result.brake = {
      fromSpeed: brakeFrom.speed,
      stoppedAfterFrames: stoppedAfter,
      distance: r3(Math.hypot(brakeEnd.x - brakeFrom.x, brakeEnd.z - brakeFrom.z))
    };

    startOnStraight();
    hold(['forward', 'boost']);
    const boostSpeeds = [];
    let boostSeen = false;
    probe.step(180, (index) => {
      if (state().boost) boostSeen = true;
      if ((index + 1) % 60 === 0) { boostSpeeds.push(state().speed); sample('boost'); }
    });
    result.boost = { speedAt1s: boostSpeeds[0], speedAt2s: boostSpeeds[1], speedAt3s: boostSpeeds[2], boostSeen };

    startOnStraight();
    hold(['forward', 'backward']);
    let burnoutFrames = 0;
    let maxHeld = 0;
    probe.step(72, () => {
      const now = state();
      if (now.burnout) burnoutFrames += 1;
      maxHeld = Math.max(maxHeld, now.speed);
    });
    sample('burnout');
    hold(['forward']);
    let wheelieSeen = false;
    let maxNose = -1;
    probe.step(90, () => {
      const now = state();
      if (now.wheelie) wheelieSeen = true;
      maxNose = Math.max(maxNose, now.nose);
    });
    sample('wheelie');
    result.burnout = { burnoutFrames, maxSpeedWhileHeld: r3(maxHeld), wheelieSeen, maxNoseLift: r3(maxNose), speedAfter: state().speed };

    startOnStraight();
    hold(['forward']);
    probe.step(90);
    const ground = state().y;
    test.press('jump');
    let top = ground;
    let left = false;
    let landedAfter = null;
    probe.step(180, (index) => {
      const now = state();
      top = Math.max(top, now.y);
      if (now.wheels < 2) left = true;
      if (left && now.wheels >= 2) { landedAfter = index + 1; return false; }
      return true;
    });
    sample('jump');
    result.jump = { rise: r3(top - ground), leftGround: left, landedAfterFrames: landedAfter };

    // The handbrake: with the wheel turned it must swing the car round further than steering alone, without
    // spinning it. Both runs start at the same speed on the same road.
    const turnFor = (keys) => {
      startOnStraight();
      hold(['forward']);
      probe.step(120);
      const from = test.heading;
      let widestSlide = 0;
      hold(keys);
      probe.step(40, () => {
        const v = test.carVelocity;
        if (Math.hypot(v.x, v.z) > 3) widestSlide = Math.max(widestSlide, Math.abs(wrap(test.heading - Math.atan2(v.x, v.z))));
        return true;
      });
      return { turned: r3(wrap(test.heading - from) * result.steer.leftSign), widestSlide: r3(widestSlide) };
    };
    result.handbrake = { steering: turnFor(['forward', 'left']), withHandbrake: turnFor(['forward', 'left', 'handbrake']) };

    // A stop's own ground is not grass: straight down from above each forecourt, the first thing met is ground
    // the stop laid, and the car must be told so.
    result.forecourts = test.stopPlaces().map((place) => {
      const { id } = place;
      const laid = [];
      scene.getObjectByName(`stop_${id}`).traverse((object) => { if (object.isMesh && object.userData.flush) laid.push(object); });
      const Vector3 = place.middle.constructor;
      for (let out = 3; out <= 16; out += 0.5) {
        const x = place.middle.x + place.front.x * out;
        const z = place.middle.z + place.front.z * out;
        const from = new Vector3(x, 30, z);
        const down = new Vector3(0, -1, 0);
        const hit = laid.some((mesh) => { const hits = []; mesh.raycast({ ray: { origin: from, direction: down }, near: 0, far: 100, layers: mesh.layers }, hits); return hits.length > 0; });
        if (hit) {
          const surface = test.surfaceAt(x, z);
          return { id, found: true, surface: surface.label, earth: surface.roadHierarchy === 'dirt', topSpeed: surface.topSpeedFactor };
        }
      }
      return { id, found: false, surface: null };
    });

    // The land inside the loop rises, and the car goes anywhere: from the foot of the island's highest ground it
    // must drive to the top on grass, with its wheels on the ground, and come down the far side.
    {
      let top = { x: 0, z: 0, y: -Infinity };
      for (let x = -100; x <= 100; x += 4) for (let z = -100; z <= 100; z += 4) { const y = test.heightAt(x, z); if (y > top.y) top = { x, z, y }; }
      const away = Math.hypot(top.x, top.z) || 1;
      // Start 60 m from the top on the side towards the boulevard, which is the down's longest slope.
      const from = { x: top.x - 0.76 * 60, z: top.z - 0.65 * 60 };
      startTrial(() => {
        placeOnLand(from.x, from.z, Math.atan2(top.x - from.x, top.z - from.z));
      }, { rest: 60 });
      let nearest = Infinity;
      let offGround = 0;
      let frames = 0;
      let highest = -Infinity;
      probe.step(600, () => {
        const now = state();
        const error = wrap(Math.atan2(top.x - now.x, top.z - now.z) - test.heading);
        const gap = Math.hypot(top.x - now.x, top.z - now.z);
        hold(gap > 6 ? ['forward', ...(Math.abs(error) > 0.06 ? [error * result.steer.leftSign > 0 ? 'left' : 'right'] : [])] : ['forward']);
        nearest = Math.min(nearest, gap);
        highest = Math.max(highest, test.heightAt(now.x, now.z));
        frames += 1;
        if (now.wheels < 2) offGround += 1;
        return true;
      });
      hold([]);
      result.hill = { top: [top.x, top.z, r3(top.y)], away: r3(away), nearestToTop: r3(nearest), highestGroundReached: r3(highest), framesOffTheGround: offGround, frames };
    }

    // The headlight switch.
    startOnStraight();
    const beam = () => test.headlightStrength > 0;
    const lights = { atStart: beam() };
    test.press('lights');
    probe.step(2);
    lights.afterOneSwitch = beam();
    test.press('lights');
    probe.step(2);
    lights.afterTwoSwitches = beam();
    result.lights = lights;

    // Keys: a letter pressed with Ctrl is the browser's shortcut and must not drive the car, and a key held when
    // the window loses focus must not stay held.
    const press = (type, init) => window.dispatchEvent(new KeyboardEvent(type, { code: 'KeyW', bubbles: true, cancelable: true, ...init }));
    const keys = {};
    hold([]);
    press('keydown', { ctrlKey: true });
    keys.forwardWithCtrl = test.forward;
    press('keyup', {});
    press('keydown', {});
    keys.forwardAlone = test.forward;
    window.dispatchEvent(new Event('blur'));
    keys.forwardAfterBlur = test.forward;
    result.keys = keys;

    // Lamps: a slow car is stopped by one and leaves it standing; a car at speed knocks it down, keeps
    // most of its speed, and the lamp comes to rest on the ground nearby.
    const lamps = test.lamps();
    const lampTrial = (index, run, creep) => {
      const lamp = lamps[index];
      const road = test.roadPoseNear(lamp.x, lamp.z, 0, 12);
      startTrial(() => {
        const x = lamp.x - Math.sin(road.heading) * run;
        const z = lamp.z - Math.cos(road.heading) * run;
        placeOnLand(x, z, road.heading);
      }, { rest: 60 });
      let fastest = 0;
      let speedAfterHit = null;
      let framesSinceHit = 0;
      probe.step(420, () => {
        const speed = state().speed;
        hold(!creep || speed < 2 ? ['forward'] : []);
        if (lamp.standing) fastest = Math.max(fastest, speed);
        else {
          framesSinceHit += 1;
          if (framesSinceHit === 12) speedAfterHit = speed;
          if (framesSinceHit > 240) return false;
        }
        return true;
      });
      hold([]);
      const at = lamp.position;
      const moving = lamp.velocity;
      return {
        standing: lamp.standing,
        carSpeedBefore: r3(fastest),
        carSpeedAfter: speedAfterHit === null ? null : r3(speedAfterHit),
        carSpeedAtEnd: state().speed,
        lampSpeedAtEnd: r3(Math.hypot(moving.x, moving.y, moving.z)),
        lampHeightAtEnd: r3(at.y - test.heightAt(at.x, at.z)),
        lampMoved: r3(Math.hypot(at.x - lamp.x, at.z - lamp.z)),
        weightAgainstCar: r3(lamp.weightAgainstCar)
      };
    };
    result.lamps = { count: lamps.length, slow: lampTrial(0, 7, true), fast: lampTrial(1, 26, false) };

    // The wake: foam and spray in shallow water, none on dry land.
    startOnStraight();
    test.clearSpray();
    const laidOnLandBefore = test.wakePieces;
    hold(['forward']);
    probe.step(120);
    const onLand = { pieces: test.wakePieces - laidOnLandBefore, drops: test.dropsFlying };
    let shore = null;
    for (let distance = 40; distance < 199 && shore === null; distance += 0.25) {
      if (test.depthAt(distance, 0) > 0.3) shore = distance;
    }
    const inWater = { found: shore !== null, pieces: 0, drops: 0 };
    if (shore !== null) {
      hold([]);
      // The water run follows the dry run with a respawn, keeping the throttle and physics clock.
      test.respawnCar({ x: shore, y: test.heightAt(shore, 0) + 1.0, z: 0 }, 0);
      probe.step(25);
      const laidBefore = test.wakePieces;
      hold(['forward']);
      probe.step(60, () => { inWater.drops = Math.max(inWater.drops, test.dropsFlying); return true; });
      inWater.pieces = test.wakePieces - laidBefore;
    }
    hold([]);
    result.wake = { onLand, inWater };

    // The circuit: start at its gate and steer for each checkpoint in turn.
    startAt('circuit');
    const checkpoints = test.startCircuit();
    const finishedBefore = test.circuitState().finishedCount;
    let onRoadFrames = 0;
    let slowFrames = 0;
    const loopFrames = probe.step(7200, (index) => {
      const circuit = test.circuitState();
      if (circuit.finishedCount > finishedBefore) return false;
      const target = checkpoints[Math.min(checkpoints.length - 1, circuit.checkpoint + 1)];
      const now = state();
      const error = wrap(Math.atan2(target.x - now.x, target.z - now.z) - test.heading);
      const limit = Math.abs(error) > 0.5 ? 12 : 30;
      const names = [];
      if (now.speed < limit) names.push('forward');
      else if (now.speed > limit + 6) names.push('brake');
      if (Math.abs(error) > 0.04) names.push(error * result.steer.leftSign > 0 ? 'left' : 'right');
      hold(names);
      if (test.onRoad) onRoadFrames += 1;
      if (index > 180 && now.speed < 1) slowFrames += 1;
      if (index % 120 === 0) sample('loop');
      return true;
    });
    hold([]);
    const circuit = test.circuitState();
    result.loop = {
      finished: circuit.finishedCount > finishedBefore,
      frames: loopFrames,
      checkpoint: circuit.checkpoint,
      checkpoints: checkpoints.length - 1,
      respawns: circuit.respawns,
      onRoadShare: r3(onRoadFrames / Math.max(1, loopFrames)),
      framesNearStill: slowFrames,
      lap: r3(circuit.lastLap || 0)
    };
    test.setCircuitActive(false);
    result.trace = trace;
    return result;
  };

  probe.carPad = () => {
    const pad = placeCarPad();
    const restoreState = test.saveSurfaceState();
    const step = probe.step;
    let removeGround;
    let releaseSurface;
    try {
      removeGround = test.addGround({
        position: [pad.x, pad.top - 0.5, pad.z],
        halfSize: [padHalfWidth, 0.5, padHalfLength],
        heading: pad.heading,
        friction: 0.85,
        restitution: 0.05
      });
      // Ask the road itself for its grip, drive and speed factors. The lookup also sets the road status.
      const road = test.surfaceAt(straight.x, straight.z);
      if (road?.id !== 'road' || !test.onRoad) {
        return { error: 'The straight road did not supply a road surface for the pad' };
      }
      // The road's own kind is set aside: an avenue grips 3 percent better than a street, and which kind of road
      // the straight happens to be is the island's choice, not the car's. Every factor is held at a plain road's 1.
      const plainRoad = { ...road, forwardGrip: 1, sideGrip: 1, engineFactor: 1, topSpeedFactor: 1, drag: 1, roughnessFeedback: 0 };
      // Water depth comes from x and z alone, even when the car is high above the sea.
      releaseSurface = test.holdSurface(plainRoad, -1);
      return { values: driveOnPad(pad, step) };
    } finally {
      probe.step = step;
      releaseSurface?.();
      restoreState();
      removeGround?.();
      hold([]);
    }
  };

  const driveOnPad = (pad, step) => {
    const values = {};
    let currentTrial;
    let frame = 0;
    let zeroFrames = 0;
    const beginTrial = (trial) => {
      currentTrial = trial;
      frame = 0;
    };

    // Check every frame, including those spent at rest before the driver presses a key.
    probe.step = (count, each) => step(count, (index) => {
      frame += 1;
      let contacts = 0;
      let allZero = true;
      for (let i = 0; i < 4; i += 1) {
        const { sideImpulse, contact } = test.wheelState(i);
        if (contact) {
          contacts += 1;
          if (sideImpulse !== 0) allZero = false;
        }
      }
      zeroFrames = contacts >= 2 && allZero ? zeroFrames + 1 : 0;
      if (zeroFrames === CAR_PAD_ZERO_IMPULSE_FRAMES) {
        throw new Error(`During ${currentTrial} at frame ${frame}, side impulse was exactly zero on every wheel in contact for ${zeroFrames} frames in a row`);
      }
      if (each) return each(index);
    });

    beginTrial('steering');
    startOnPad(pad);
    hold(['forward']);
    probe.step(60);
    const before = test.heading;
    hold(['forward', 'left']);
    probe.step(30);
    const turned = wrap(test.heading - before);
    const leftSign = Math.sign(turned) || 1;
    values['steer.turned'] = r3(Math.abs(turned));
    checkPadEnd(pad, 'steering');

    const speeds = (trial, keys) => {
      beginTrial(trial);
      startOnPad(pad);
      hold(keys);
      probe.step(180, (index) => {
        if ((index + 1) % 60 === 0) values[`${trial}.speedAt${(index + 1) / 60}s`] = state().speed;
      });
      checkPadEnd(pad, trial);
    };
    speeds('launch', ['forward']);

    // Braking begins on the very next frame, at the speed the launch actually reached.
    beginTrial('braking');
    const brakeFrom = state();
    hold(['brake']);
    let stoppedAfter = null;
    probe.step(300, (index) => {
      if (state().speed < 0.5) { stoppedAfter = index + 1; return false; }
      return true;
    });
    const brakeEnd = state();
    values['brake.stoppedAfterFrames'] = stoppedAfter;
    values['brake.distance'] = r3(Math.hypot(brakeEnd.x - brakeFrom.x, brakeEnd.z - brakeFrom.z));
    checkPadEnd(pad, 'braking');

    speeds('boost', ['forward', 'boost']);

    beginTrial('burnout');
    startOnPad(pad);
    hold(['forward', 'backward']);
    let burnoutFrames = 0;
    let maxHeld = 0;
    probe.step(72, () => {
      const now = state();
      if (now.burnout) burnoutFrames += 1;
      maxHeld = Math.max(maxHeld, now.speed);
    });
    values['burnout.burnoutFrames'] = burnoutFrames;
    values['burnout.maxSpeedWhileHeld'] = r3(maxHeld);
    checkPadEnd(pad, 'burnout');
    beginTrial('wheelie');
    hold(['forward']);
    let maxNose = -1;
    probe.step(90, () => { maxNose = Math.max(maxNose, state().nose); });
    values['burnout.maxNoseLift'] = r3(maxNose);
    checkPadEnd(pad, 'wheelie');

    beginTrial('jump');
    startOnPad(pad);
    hold(['forward']);
    probe.step(90);
    // Measure the rise from the car's running height, not the clearance it already has above the pad.
    const ground = state().y;
    test.press('jump');
    let top = ground;
    let left = false;
    let landedAfter = null;
    probe.step(180, (index) => {
      const now = state();
      top = Math.max(top, now.y);
      if (now.wheels < 2) left = true;
      if (left && now.wheels >= 2) { landedAfter = index + 1; return false; }
      return true;
    });
    values['jump.rise'] = r3(top - ground);
    values['jump.landedAfterFrames'] = landedAfter;
    checkPadEnd(pad, 'jump');

    const turnFor = (trial, keys) => {
      beginTrial(trial);
      startOnPad(pad);
      hold(['forward']);
      probe.step(120);
      const from = test.heading;
      let widestSlide = 0;
      hold(keys);
      probe.step(40, () => {
        const v = test.carVelocity;
        if (Math.hypot(v.x, v.z) > 3) widestSlide = Math.max(widestSlide, Math.abs(wrap(test.heading - Math.atan2(v.x, v.z))));
      });
      values[`${trial}.turned`] = r3(wrap(test.heading - from) * leftSign);
      checkPadEnd(pad, trial);
      return r3(widestSlide);
    };
    turnFor('handbrake.steering', ['forward', 'left']);
    values['handbrake.withHandbrake.widestSlide'] = turnFor('handbrake.withHandbrake', ['forward', 'left', 'handbrake']);
    return values;
  };

  // ---- the scene ----

  const visibleInScene = (object) => {
    for (let node = object; node; node = node.parent) if (!node.visible) return false;
    return true;
  };

  const pathOf = (object) => {
    const names = [];
    for (let node = object; node && node !== scene; node = node.parent) names.unshift(node.name || `(${node.type})`);
    return names.join('/');
  };

  const triangleCount = (object) => {
    const geometry = object.geometry;
    if (!geometry) return 0;
    const base = geometry.index ? geometry.index.count / 3 : (geometry.attributes.position?.count || 0) / 3;
    return Math.round(base * (object.isInstancedMesh ? object.count : 1));
  };

  const localBox = (object) => {
    if (object.isInstancedMesh) {
      object.computeBoundingBox();
      return object.boundingBox;
    }
    if (!object.geometry.boundingBox) object.geometry.computeBoundingBox();
    return object.geometry.boundingBox;
  };

  const worldBox = (object) => {
    const box = localBox(object);
    if (!box || box.isEmpty()) return null;
    const moved = box.clone().applyMatrix4(object.matrixWorld);
    return [moved.min.x, moved.min.y, moved.min.z, moved.max.x, moved.max.y, moved.max.z];
  };

  const treeBox = (root) => {
    let union = null;
    root.traverse((object) => {
      if (!object.isMesh || !object.geometry || !visibleInScene(object)) return;
      const box = worldBox(object);
      if (!box) return;
      if (!union) union = box.slice();
      else for (let axis = 0; axis < 3; axis += 1) {
        union[axis] = Math.min(union[axis], box[axis]);
        union[axis + 3] = Math.max(union[axis + 3], box[axis + 3]);
      }
    });
    return union;
  };

  const hashNumbers = (seed, read, count) => {
    let hash = seed;
    for (let index = 0; index < count; index += 1) {
      const value = read(index) | 0;
      hash = Math.imul(hash ^ (value & 0xff), 16777619);
      hash = Math.imul(hash ^ ((value >>> 8) & 0xff), 16777619);
      hash = Math.imul(hash ^ ((value >>> 16) & 0xff), 16777619);
      hash = Math.imul(hash ^ (value >>> 24), 16777619);
    }
    return hash;
  };

  // A fingerprint of a mesh's shape: its points to the millimetre and its triangle order.
  const shapeHash = (object) => {
    const geometry = object.geometry;
    const position = geometry.attributes.position;
    let hash = 2166136261;
    if (position) {
      hash = hashNumbers(hash, (index) => Math.round(position.getX(index) * 1000), position.count);
      hash = hashNumbers(hash, (index) => Math.round(position.getY(index) * 1000), position.count);
      hash = hashNumbers(hash, (index) => Math.round(position.getZ(index) * 1000), position.count);
    }
    if (geometry.index) hash = hashNumbers(hash, (index) => geometry.index.getX(index), geometry.index.count);
    return (hash >>> 0).toString(16).padStart(8, '0');
  };

  const materialOf = (object) => {
    const material = Array.isArray(object.material) ? object.material[0] : object.material;
    if (!material) return null;
    return {
      type: material.type,
      name: material.name || '',
      colour: material.color ? `#${material.color.getHexString()}` : null,
      glow: material.emissive ? `#${material.emissive.getHexString()}` : null,
      roughness: material.roughness ?? null,
      metalness: material.metalness ?? null,
      opacity: material.opacity,
      seeThrough: Boolean(material.transparent),
      textured: Boolean(material.map)
    };
  };

  probe.scene = () => {
    scene.updateMatrixWorld(true);
    const objects = [];
    let triangles = 0;
    scene.traverse((object) => {
      if (object === scene) return;
      const entry = { path: pathOf(object), type: object.type, visible: visibleInScene(object) };
      const e = object.matrixWorld.elements;
      entry.at = [r3(e[12]), r3(e[13]), r3(e[14])];
      if (object.isMesh && object.geometry) {
        entry.triangles = triangleCount(object);
        entry.points = object.geometry.attributes.position?.count || 0;
        if (object.isInstancedMesh) entry.instances = object.count;
        entry.box = worldBox(object)?.map(r3) || null;
        entry.shape = shapeHash(object);
        entry.material = materialOf(object);
        if (entry.visible) triangles += entry.triangles;
      }
      if (object.isLight) {
        entry.light = { colour: `#${object.color.getHexString()}`, strength: r3(object.intensity) };
      }
      objects.push(entry);
    });
    const groups = scene.children.map((child) => {
      let meshes = 0;
      let tris = 0;
      child.traverse((object) => {
        if (object.isMesh && object.geometry && visibleInScene(object)) { meshes += 1; tris += triangleCount(object); }
      });
      return { name: child.name || `(${child.type})`, type: child.type, visible: child.visible, meshes, triangles: tris };
    });
    return { objects, triangles, groups };
  };

  // ---- colliders ----

  const boxOfCollider = (collider) => {
    const [cx, cy, cz] = collider.position;
    if (collider.type === 'trimesh') {
      const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
      for (let index = 0; index < collider.vertices.length; index += 3) {
        for (let axis = 0; axis < 3; axis += 1) {
          const value = collider.vertices[index + axis] + collider.position[axis];
          box[axis] = Math.min(box[axis], value);
          box[axis + 3] = Math.max(box[axis + 3], value);
        }
      }
      return box;
    }
    if (collider.type === 'ball') {
      const r = collider.radius;
      return [cx - r, cy - r, cz - r, cx + r, cy + r, cz + r];
    }
    const half = collider.type === 'cylinder'
      ? [collider.radius, collider.halfHeight, collider.radius]
      : [collider.size[0] / 2, collider.size[1] / 2, collider.size[2] / 2];
    const [rx, ry, rz] = collider.rotation || [0, 0, 0];
    const a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz);
    const m = [
      [c * e, -c * f, d],
      [a * f + b * e * d, a * e - b * f * d, -b * c],
      [b * f - a * e * d, b * e + a * f * d, a * c]
    ];
    const reach = [0, 1, 2].map((row) => Math.abs(m[row][0]) * half[0] + Math.abs(m[row][1]) * half[1] + Math.abs(m[row][2]) * half[2]);
    return [cx - reach[0], cy - reach[1], cz - reach[2], cx + reach[0], cy + reach[1], cz + reach[2]];
  };

  probe.colliders = () => {
    scene.updateMatrixWorld(true);
    return test.colliders().map((collider) => {
      const box = boxOfCollider(collider);
      const visualObject = collider.visualName ? scene.getObjectByName(collider.visualName) : null;
      const visualBox = visualObject && visibleInScene(visualObject) ? treeBox(visualObject) : null;
      let overhang = null;
      let cover = null;
      if (visualBox) {
        overhang = 0;
        for (let axis = 0; axis < 3; axis += 1) {
          // A collider may sit lower than what is seen (it has thickness under the ground), never wider or taller.
          if (axis !== 1) overhang = Math.max(overhang, visualBox[axis] - box[axis]);
          overhang = Math.max(overhang, box[axis + 3] - visualBox[axis + 3]);
        }
        const area = (b) => Math.max(0, b[3] - b[0]) * Math.max(0, b[5] - b[2]);
        cover = area(visualBox) > 0 ? area(box) / area(visualBox) : null;
      }
      return {
        name: collider.name,
        type: collider.type,
        sensor: Boolean(collider.sensor),
        visualName: collider.visualName || null,
        visualFound: Boolean(visualObject),
        visual: Boolean(visualBox),
        box: box.map(r3),
        visualBox: visualBox?.map(r3) || null,
        overhang: overhang === null ? null : r3(overhang),
        footprintCover: cover === null ? null : r3(cover),
        points: collider.vertices ? collider.vertices.length / 3 : null
      };
    });
  };

  // ---- drawing ----

  const aim = (pose) => test.aim(pose);

  const poseFor = (name) => {
    if (name === 'overview') return { from: [0.01, 330, 0], at: [0, 0, 0], fov: 60 };
    if (name === 'spawn') {
      const p = test.carPosition;
      return { from: [p.x - 4, p.y + 5, p.z - 13], at: [p.x + 2, p.y + 1.5, p.z + 8], fov: 58 };
    }
    if (name === 'car') {
      const p = test.carPosition;
      return { from: [p.x + 5, p.y + 3, p.z - 7], at: [p.x, p.y + 0.4, p.z], fov: 50 };
    }
    return test.presentationPose(name.replace('zone:', ''));
  };

  const grab = () => {
    test.render({ count: true });
    const gl = test.renderer.getContext();
    const width = gl.drawingBufferWidth;
    const height = gl.drawingBufferHeight;
    const pixels = new Uint8Array(width * height * 4);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    const samples = [];
    for (let y = 4; y < height; y += 8) {
      for (let x = 4; x < width; x += 8) {
        const offset = (y * width + x) * 4;
        samples.push((pixels[offset] << 16) | (pixels[offset + 1] << 8) | pixels[offset + 2]);
      }
    }
    return { samples, ...test.renderStats };
  };

  probe.parts = (parts) => {
    startAt('landing');
    return parts.map((part) => {
      const object = scene.getObjectByName(part.name);
      if (!object) return { ...part, found: false };
      let triangles = 0;
      object.traverse((child) => { if (child.isMesh && child.geometry) triangles += triangleCount(child); });
      const visible = visibleInScene(object);
      aim(poseFor(part.pose));
      const shown = grab().samples;
      const was = object.visible;
      object.visible = false;
      const hidden = grab().samples;
      object.visible = was;
      let differing = 0;
      for (let index = 0; index < shown.length; index += 1) if (shown[index] !== hidden[index]) differing += 1;
      return { ...part, found: true, visible, triangles, changed: r3(differing / Math.max(1, shown.length)) };
    });
  };

  const poseNames = () => ['spawn', 'overview', ...test.zones().map((zone) => `zone:${zone.id}`)];

  probe.frames = () => {
    const result = {};
    for (const name of poseNames()) {
      aim(poseFor(name));
      const frame = grab();
      result[name.replace('zone:', '')] = { calls: frame.calls, triangles: frame.triangles, colours: new Set(frame.samples).size };
    }
    return result;
  };

  probe.pictures = () => {
    const result = {};
    for (const name of poseNames()) {
      aim(poseFor(name));
      test.render();
      result[name.replace('zone:', '')] = test.canvas.toDataURL('image/png');
    }
    return result;
  };

  // ---- what stands where ----

  // The objects a player would call scenery: on the island, smaller than a district, and not the car, the
  // ground, the roads, the sea or the sky.
  const scenery = () => {
    const list = [];
    scene.updateMatrixWorld(true);
    scene.traverse((object) => {
      if (!object.isMesh || !object.geometry?.attributes.position || !visibleInScene(object)) return;
      for (let node = object; node; node = node.parent) {
        if (node === test.carGroup || node.name === 'roads') return;
        // The car's own dust and smoke and the dark patch it lays on the ground under itself, and the sky's clouds.
        // Grass blades and the pools of lamplight are drawn on the ground but are not things standing on it.
        if (/^(DEBUG_|VehicleFX_|VehicleContactShadow|Atmosphere_|Cloud_|Cinematic|grass$|lamp_pools$)/.test(node.name)) return;
      }
      const box = worldBox(object);
      if (!box) return;
      const wide = Math.max(box[3] - box[0], box[5] - box[2]);
      const middle = Math.hypot((box[0] + box[3]) / 2, (box[2] + box[5]) / 2);
      if (wide > 90 || middle > 175) return;
      list.push({ object, box });
    });
    return list;
  };

  const eachTriangle = (object, visit) => {
    const position = object.geometry.attributes.position;
    const index = object.geometry.index;
    const count = index ? index.count : position.count;
    const matrices = [];
    if (object.isInstancedMesh) {
      const local = object.matrixWorld.clone();
      for (let instance = 0; instance < object.count; instance += 1) {
        object.getMatrixAt(instance, local);
        matrices.push(object.matrixWorld.clone().multiply(local).elements.slice());
      }
    } else {
      matrices.push(object.matrixWorld.elements);
    }
    const point = (e, i) => {
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
      return [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]];
    };
    for (const e of matrices) {
      for (let i = 0; i + 2 < count; i += 3) {
        const a = point(e, index ? index.getX(i) : i);
        const b = point(e, index ? index.getX(i + 1) : i + 1);
        const c = point(e, index ? index.getX(i + 2) : i + 2);
        visit(a, b, c);
      }
    }
  };

  // Do two flat triangles (x and z only) overlap by more than a touch.
  const overlap = (t1, t2) => {
    for (const [tri, other] of [[t1, t2], [t2, t1]]) {
      for (let i = 0; i < 3; i += 1) {
        const p = tri[i];
        const q = tri[(i + 1) % 3];
        const nx = q[1] - p[1];
        const nz = p[0] - q[0];
        const side = (point) => (point[0] - p[0]) * nx + (point[1] - p[1]) * nz;
        const inside = side(tri[(i + 2) % 3]);
        const sign = inside >= 0 ? 1 : -1;
        if (other.every((point) => side(point) * sign <= 0.0001)) return false;
      }
    }
    return true;
  };

  probe.onRoads = () => {
    const cell = 6;
    const grid = new Map();
    let roadTriangles = 0;
    const network = scene.getObjectByName('roads');
    network?.traverse((object) => {
      // The shoulder layer is the driving surface plus its verges.
      if (!object.isMesh || !object.geometry || !/_(shoulder|surface)$/.test(object.name)) return;
      eachTriangle(object, (a, b, c) => {
        const tri = [[a[0], a[2]], [b[0], b[2]], [c[0], c[2]]];
        roadTriangles += 1;
        const minX = Math.floor(Math.min(a[0], b[0], c[0]) / cell), maxX = Math.floor(Math.max(a[0], b[0], c[0]) / cell);
        const minZ = Math.floor(Math.min(a[2], b[2], c[2]) / cell), maxZ = Math.floor(Math.max(a[2], b[2], c[2]) / cell);
        for (let x = minX; x <= maxX; x += 1) for (let z = minZ; z <= maxZ; z += 1) {
          const key = `${x},${z}`;
          if (!grid.has(key)) grid.set(key, []);
          grid.get(key).push(tri);
        }
      });
    });
    const items = [];
    if (!roadTriangles) return { roadTriangles, items };
    for (const { object, box } of scenery()) {
      if (box[1] > ROAD_CLEAR_HEIGHT) continue;
      // The ground itself lies under every road.
      if (object.name === 'ground' || object.name === 'sea') continue;
      let hits = 0;
      let lowest = Infinity;
      eachTriangle(object, (a, b, c) => {
        const low = Math.min(a[1], b[1], c[1]);
        if (low > ROAD_CLEAR_HEIGHT) return;
        const tri = [[a[0], a[2]], [b[0], b[2]], [c[0], c[2]]];
        const minX = Math.floor(Math.min(a[0], b[0], c[0]) / cell), maxX = Math.floor(Math.max(a[0], b[0], c[0]) / cell);
        const minZ = Math.floor(Math.min(a[2], b[2], c[2]) / cell), maxZ = Math.floor(Math.max(a[2], b[2], c[2]) / cell);
        for (let x = minX; x <= maxX; x += 1) for (let z = minZ; z <= maxZ; z += 1) {
          const roads = grid.get(`${x},${z}`);
          if (roads && roads.some((road) => overlap(tri, road))) {
            hits += 1;
            lowest = Math.min(lowest, low);
            return;
          }
        }
      });
      if (hits) items.push({ path: pathOf(object), triangles: hits, lowest: r3(lowest) });
    }
    return { roadTriangles, items };
  };

  probe.notSolid = () => {
    const colliders = probe.colliders().filter((collider) => !collider.sensor && collider.type !== 'trimesh');
    const solids = colliders.map((collider) => collider.box);
    const named = new Set(colliders.map((collider) => collider.visualName).filter(Boolean));
    const items = [];
    for (const { object, box } of scenery()) {
      if (object.name === 'ground' || object.name === 'sea') continue;
      const tall = box[4] - box[1];
      const area = (box[3] - box[0]) * (box[5] - box[2]);
      if (tall < 1 || box[1] > ROAD_CLEAR_HEIGHT || area < 1) continue;
      // Solid means a collider says this object, or something it is part of, is its visible shape. Failing that,
      // colliders must lie under a good share of it: one tree trunk under a building does not make it solid.
      let isNamed = false;
      for (let node = object; node; node = node.parent) if (named.has(node.name)) isNamed = true;
      let covered = 0;
      for (const solid of solids) {
        covered += Math.max(0, Math.min(box[3], solid[3]) - Math.max(box[0], solid[0])) * Math.max(0, Math.min(box[5], solid[5]) - Math.max(box[2], solid[2]));
      }
      if (!isNamed && covered < area * 0.3) items.push({ path: pathOf(object), tall: r3(tall), area: r3(area) });
    }
    items.sort((a, b) => b.area * b.tall - a.area * a.tall);
    return { count: items.length, items: items.slice(0, 200) };
  };

  // ---- stops ----

  probe.zones = () => {
    hold([]);
    test.setCircuitActive(false);
    const panel = document.getElementById('panel');
    return test.zones().map((zone, index) => {
      test.openStop(index);
      const opened = !panel.hidden;
      const entry = {
        id: zone.id,
        achievement: zone.achievement,
        at: [r3(zone.position.x), r3(zone.position.z)],
        radius: zone.radius,
        opened,
        title: document.getElementById('panel-title').textContent,
        lines: document.querySelectorAll('#panel-body p, #panel-body h3').length,
        text: [...document.querySelectorAll('#panel-body p, #panel-body h3')].map((node) => node.textContent),
        counter: document.querySelector('#panel-body .project-counter')?.textContent ?? null,
        links: [...document.querySelectorAll('#panel-actions a')].map((link) => ({
          label: link.textContent,
          href: link.getAttribute('href'),
          target: link.target
        })),
        buttons: [...document.querySelectorAll('#panel-actions button')].map((item) => item.textContent)
      };
      test.closePanel();
      test.setCircuitActive(false);
      return entry;
    });
  };

  // The ground a solid box stands on, as the arrival scan tests it. A box turned only about the vertical is tested
  // against its true footprint, in its own frame: the world-aligned bounding box of a turned box covers ground the
  // box does not, and turned the Circuit's pit wall, 21 m long and a few centimetres thick, into a 16 by 14 m block
  // over the whole frontage. Other shapes, and boxes tilted about a horizontal axis, keep the bounding box, which
  // can only reject more ground, never less.
  const solidFootprint = (collider) => {
    const box = boxOfCollider(collider);
    const [rx, ry, rz] = collider.rotation || [0, 0, 0];
    const footprint = { bottom: box[1], top: box[4] };
    if (collider.type !== 'box' || rx !== 0 || rz !== 0) {
      footprint.covers = (px, pz, margin) => px >= box[0] - margin && px <= box[3] + margin
        && pz >= box[2] - margin && pz <= box[5] + margin;
      return footprint;
    }
    // The inverse of the turn boxOfCollider applies for a rotation about y alone.
    const [cx, , cz] = collider.position;
    const halfX = collider.size[0] / 2;
    const halfZ = collider.size[2] / 2;
    const cos = Math.cos(ry);
    const sin = Math.sin(ry);
    footprint.covers = (px, pz, margin) => {
      const wx = px - cx;
      const wz = pz - cz;
      return Math.abs(cos * wx - sin * wz) <= halfX + margin && Math.abs(sin * wx + cos * wz) <= halfZ + margin;
    };
    return footprint;
  };

  // Run parallel to the road through the respawn pose, moving the line towards the stop if the road
  // passes outside its range. Try both directions. A chord of at least 12 m leaves room to brake.
  const arrivalLines = (zone, place, respawn, solids, lamps) => {
    const { x, z } = zone.position;
    const reach = zone.radius + 4;
    const run = 2;
    const lines = [];
    const add = (heading, offset = 0) => {
      const dx = Math.sin(heading), dz = Math.cos(heading);
      const half = Math.sqrt(reach * reach - offset * offset);
      const startX = x + dz * offset - dx * (half + run);
      const startZ = z - dx * offset - dz * (half + run);
      let road = 0;

      // Allow for the ends and width of the car. Look past the speed reading and the turn into reverse.
      // Ground under the wheels and objects above the roof do not block an approach.
      for (let along = -2; along <= run + 8; along += 1) {
        const px = startX + dx * along, pz = startZ + dz * along;
        const ground = test.heightAt(px, pz);
        if (!Number.isFinite(ground) || test.depthAt(px, pz) > 0.12) return;
        if (solids.some((solid) => solid.top > ground + 0.35 && solid.bottom < ground + ROAD_CLEAR_HEIGHT
          && solid.covers(px, pz, 1.25))) return;
        if (lamps.some((lamp) => lamp.standing && Math.hypot(px - lamp.x, pz - lamp.z) < 1.5)) return;
        test.surfaceAt(px, pz);
        if (test.onRoad) road += 1;
      }
      lines.push({ x: startX, z: startZ, heading, road });
    };

    const { heading } = respawn;
    const side = (respawn.x - x) * Math.cos(heading) - (respawn.z - z) * Math.sin(heading);
    const widest = Math.sqrt(reach * reach - 6 * 6);
    for (let distance = Math.min(Math.abs(side), widest); distance > 0; distance -= 2) {
      const offset = Math.sign(side) * distance;
      add(heading, offset);
      add(heading + Math.PI, -offset);
    }
    add(heading);
    add(heading + Math.PI);

    // Some forecourts lie between the road and the range. Approach those from the stop's own front.
    // A stop without a building has its written respawn instead.
    const front = place
      ? { x: place.middle.x + place.front.x * 14, z: place.middle.z + place.front.z * 14 }
      : respawn;
    const towards = Math.atan2(x - front.x, z - front.z);
    for (const turn of [0, 1, -1, 2, -2, 3, -3]) add(towards + turn * Math.PI / 6);
    return lines.sort((a, b) => b.road - a.road);
  };

  const arrivalFrame = (id) => {
    const visible = (element) => Boolean(element && !element.hidden && element.checkVisibility({ checkVisibilityCSS: true }));
    const read = (name) => document.getElementById(name);
    const links = [...document.querySelectorAll('#prompt-links a')];
    return {
      speed: state().speed,
      active: test.activeStopId === id,
      card: visible(read('interaction-prompt')),
      title: read('prompt-title')?.textContent,
      hrefs: links.map((link) => link.getAttribute('href')),
      linksVisible: links.every(visible),
      action: visible(read('prompt-action')),
      panel: visible(read('panel')),
      panelTitle: read('panel-title')?.textContent
    };
  };

  probe.arrivals = (driveFrames, uiFrames) => {
    const places = test.stopPlaces();
    const solids = test.colliders().filter((item) => !item.sensor && item.type !== 'trimesh').map(solidFootprint);
    const lamps = test.lamps();

    return test.zones().map((zone, index) => {
      const stop = { id: zone.id, lines: 0, attempts: 0, frames: [], entered: false, press: null, respawns: 0 };
      try {
        const { name, hrefs, respawn } = test.stopForArrival(index);
        stop.name = name;
        stop.hrefs = hrefs;
        const place = places.find((item) => item.id === zone.id);
        const lines = arrivalLines(zone, place, respawn, solids, lamps);
        stop.lines = lines.length;

        for (const line of lines) {
          stop.attempts += 1;
          startTrial(() => placeOnLand(line.x, line.z, line.heading), { clearPresses: true });
          const atRest = state();
          const distance = Math.hypot(atRest.x - zone.position.x, atRest.z - zone.position.z);
          const frames = [];
          stop.frames = frames;
          const sample = () => {
            const frame = arrivalFrame(zone.id);
            frames.push(frame);
            return frame.active;
          };

          // Settling must not carry the car into range. The horizontal distance alone proves it is outside.
          sample();
          if (test.activeStopId !== null || distance <= zone.radius + 4 || atRest.speed >= 0.5 || atRest.wheels < 2) continue;
          const respawns = test.circuitState().respawns;
          hold(['forward']);
          probe.step(120, () => !sample());
          if (!frames[frames.length - 1].active) continue;

          // Use the active stop the loop chose before physics, not the position after the car moved.
          // A route is chosen on room and continuity alone, never on the speed comparison or what the UI did.
          probe.step(driveFrames, sample);
          if (!frames[frames.length - 1].active || test.circuitState().respawns !== respawns) continue;
          stop.entered = true;

          // The press is consumed on the next frame. Forward stays down for the whole response.
          stop.press = frames.length;
          test.press('interact');
          probe.step(uiFrames, sample);
          hold(['backward']);
          if (frames[frames.length - 1].active) probe.step(300, sample);

          // Count the first inactive frame as the first chance to close. Do not close anything ourselves yet.
          if (!frames[frames.length - 1].active) {
            probe.step(uiFrames - 1, () => { sample(); });
          }
          stop.respawns = test.circuitState().respawns - respawns;
          break;
        }
      } catch (error) {
        stop.error = error.message;
      } finally {
        hold([], { clearPresses: true });
        test.closePanel();
        test.setCircuitActive(false);
      }
      return stop;
    });
  };

  // The farm's summon, tried from beside its gate: a potato must come out and go again, and the sign must count it.
  probe.potato = (goneFrames, sharedCount) => {
    const place = test.stopPlaces().find((item) => item.id === 'potato');
    if (!place) return { error: 'The island has no Potato Farm stop' };
    // On the worn ground where the track ends, two metres to the left of the stop's middle line and facing the farm.
    const x = place.middle.x - place.front.z * 2 + place.front.x * 7;
    const z = place.middle.z + place.front.x * 2 + place.front.z * 7;
    startTrial(() => placeOnLand(x, z, Math.atan2(-place.front.x, -place.front.z)), { clearPresses: true });
    const brief = (state) => ({ sign: state.sign, picture: state.picture, potatoes: state.potatoes.length });

    const before = test.potatoFarm();
    test.summonPotato();
    const began = test.potatoFarm().potatoes[0]?.y ?? null;
    let highest = began ?? -Infinity;
    let seen = 0;
    probe.step(30, () => {
      const now = test.potatoFarm();
      seen = Math.max(seen, now.potatoes.filter((potato) => potato.inScene).length);
      for (const potato of now.potatoes) highest = Math.max(highest, potato.y);
    });
    const afterOne = test.potatoFarm();
    test.summonPotato();
    test.summonPotato();
    probe.step(2);
    const afterThree = test.potatoFarm();
    const takeAway = test.holdSharedPotatoCount(sharedCount);
    const shared = test.potatoFarm();
    // With everyone's count known, a summon shows on the sign at once, before any answer from the site.
    test.summonPotato();
    const sharedPlusOne = test.potatoFarm();
    takeAway();
    const restored = test.potatoFarm();
    probe.step(goneFrames);
    return {
      before: brief(before), afterOne: brief(afterOne), afterThree: brief(afterThree), shared: brief(shared), sharedPlusOne: brief(sharedPlusOne), restored: brief(restored),
      seen, rise: began === null ? null : r3(highest - began), left: test.potatoFarm().potatoes.length
    };
  };

  // Read the save independently of the achievements the UI awarded.
  probe.achievements = (key) => {
    return {
      ...test.achievements(),
      saved: localStorage.getItem(key)
    };
  };

  // ---- breaking the page on purpose, for --prove ----

  probe.breakPage = (name) => {
    const game = window.__portfolioDrive.game;
    const world = game.world;
    const vehicle = game.vehicle;
    if (name === 'no-fcc') {
      const fcc = scene.getObjectByName('VIS_Landmark_education');
      fcc.parent.remove(fcc);
    }
    if (name === 'hidden-ground') scene.getObjectByName('ground').material.visible = false;
    if (name === 'ghost-wall') game.physics.createFixedBox([40, 2, 40], [6, 4, 1], { debugName: 'FAULT_wall' });
    if (name === 'oversized-collider') {
      game.physics.createFixedBox([-74, 6, 58], [40, 12, 40], { debugName: 'FAULT_wide', visualName: 'VIS_Landmark_education' });
    }
    if (name === 'road-block') {
      const block = scene.getObjectByName('VIS_Landmark_education').clone(true);
      block.name = 'FAULT_block';
      block.position.set(56, 0, -100);
      block.scale.setScalar(0.2);
      scene.add(block);
    }
    if (name === 'outside-request') fetch('https://example.com/collect', { method: 'POST', body: 'x' }).catch(() => {});
    if (name === 'no-steering') {
      // A jammed steering rack holds the front wheels straight however far the driver turns the wheel.
      const wheels = vehicle.controller.controller;
      const steer = wheels.setWheelSteering.bind(wheels);
      wheels.setWheelSteering = (index) => steer(index, 0);
    }
    if (name === 'pad-too-short') padHalfLength = 20;
    if (name === 'pad-on-axis') padHeading = 0;
    if (name === 'engine-ten-percent-weaker') {
      // Keep the gearing and speed limits, but deliver only nine tenths of every force asked of a wheel.
      const wheels = vehicle.controller.controller;
      const drive = wheels.setWheelEngineForce.bind(wheels);
      wheels.setWheelEngineForce = (index, force) => drive(index, force * 0.9);
    }
    if (name === 'stuck-in-first') {
      // A gearbox stuck in first cuts engine power at 10 m/s instead of changing up.
      const wheels = vehicle.controller.controller;
      const drive = wheels.setWheelEngineForce.bind(wheels);
      wheels.setWheelEngineForce = (index, force) => drive(index, vehicle.controller.speed >= 10 ? 0 : force);
    }
    // The boost runs the burnout hold instead of pushing the car forward.
    if (name === 'boost-applies-burnout-hold') vehicle.controller.applyHeldBoost = vehicle.controller.applyBurnoutHold;
    if (name === 'no-wheelie') vehicle.controller.launchWheelie = () => false;
    if (name === 'no-jump') vehicle.controller.jump = () => false;
    if (name === 'brake-creep') {
      // The idle drive keeps the car creeping forward at 4 m/s even against the foot brake.
      const drive = vehicle.controller.update.bind(vehicle.controller);
      vehicle.controller.update = (input, dt) => {
        const result = drive(input, dt);
        if (input.actions.brake) {
          const v = vehicle.body.linvel();
          if (Math.hypot(v.x, v.z) < 4) {
            const forward = vehicle.controller.getForwardVector();
            vehicle.body.setLinvel({ x: forward.x * 4, y: v.y, z: forward.z * 4 }, true);
          }
        }
        return result;
      };
    }
    if (name === 'no-burnout') {
      // The lockout meant to prevent burnouts at speed also blocks them from rest.
      const drive = vehicle.controller.update.bind(vehicle.controller);
      vehicle.controller.update = (input, dt) => {
        vehicle.controller.burnoutBlocked = true;
        return drive(input, dt);
      };
    }
    if (name === 'dead-link') world.zones.find((zone) => zone.actions?.length).actions[0].href = '../no-such-page.html';
    if (name === 'stop-removed') world.zones = world.zones.filter((zone) => zone.id !== 'contact');
    if (name === 'cv-link-removed') {
      const career = world.zones.find((zone) => zone.id === 'career');
      career.actions = career.actions.filter((action) => action.href !== '../Abdullah-Mehtab-Master-CV.pdf');
    }
    if (name === 'achievement-renamed') {
      // A visitor may have earned this id even though no stop awards it today.
      const definition = game.ui.achievements.definitions.find((item) => item.id === 'cv_vault');
      definition.id = 'FAULT_renamed';
    }
    if (name === 'merged-achievements-dropped') for (const zone of world.zones) delete zone.alsoEarns;
    if (name === 'achievements-not-saved') game.ui.achievements.save = () => {};
    // The game shows words it kept from an earlier load, where the page has moved on.
    if (name === 'stale-stop-text') game.content.blocks.education = [{ heading: null, lines: ['Bachelor of an earlier year.'] }];
    if (name === 'card-never-shows') game.ui.showPrompt = () => game.ui.hidePrompt();
    if (name === 'arrival-halts-car') {
      // Let the loop give the car its parked input and damp its motion on every frame at a stop.
      const blocking = game.ui.isBlocking.bind(game.ui);
      game.ui.isBlocking = () => Boolean(game.activeZone) || blocking();
    }
    // The card still offers E, but the input handler is told there is nothing more to open.
    if (name === 'e-does-nothing') game.ui.hasMore = () => false;
    if (name === 'panel-stays-open') game.ui.closePanelAwayFrom = () => {};
    if (name === 'summon-pops-nothing') world.potatoFarm.spawn = () => {};
    if (name === 'sign-never-rewritten') world.potatoFarm.write = () => {};
    if (name === 'potatoes-never-leave') world.potatoFarm.putAway = () => {};
    if (name === 'ghost-building') {
      const ghost = scene.getObjectByName('VIS_Landmark_education').clone(true);
      ghost.name = 'FAULT_ghost';
      ghost.position.set(20, 0, 20);
      scene.add(ghost);
    }
    if (name === 'grass-forecourt') world.stops.groundAt = () => null;
    if (name === 'slow-forecourt') {
      const real = world.getSurfaceInfo.bind(world);
      world.getSurfaceInfo = (position) => { const surface = real(position); return surface.roadId === 'forecourt' ? { ...surface, topSpeedFactor: 0.9 } : surface; };
    }
    if (name === 'dead-headlight-switch') vehicle.toggleHeadlights = () => {};
    if (name === 'ctrl-drives') window.addEventListener('keydown', (event) => { if (event.ctrlKey && event.code === 'KeyW') game.input.actions.forward = true; });
    if (name === 'lamp-never-breaks') game.physics.setPostLoose = () => {};
    if (name === 'no-wake') world.wake.update = () => {};
    if (name === 'handbrake-locks-yaw') {
      // The drift assist cancels the car's turn instead of swinging the tail out.
      vehicle.controller.applyDriftAssist = (rawSteer, handbrake) => {
        if (!handbrake) return;
        const angular = vehicle.body.angvel();
        vehicle.body.setAngvel({ x: angular.x, y: 0, z: angular.z }, true);
      };
    }
    if (name === 'spin-on-handbrake') {
      // A twist that never eases off, which is the fault the drift angle limit exists to prevent.
      vehicle.controller.applyDriftAssist = (rawSteer, handbrake) => {
        if (handbrake) vehicle.body.applyTorqueImpulse({ x: 0, y: rawSteer * vehicle.body.mass() * 1.6, z: 0 }, true);
      };
    }
    if (name === 'no-trees') scene.getObjectByName('scenery').visible = false;
    // A car with a tenth of its drive cannot climb.
    if (name === 'no-climb') { const drive = vehicle.controller.update.bind(vehicle.controller); let n = 0; vehicle.controller.update = (input, dt) => { n += 1; return drive(n % 10 ? { ...input, actions: { ...input.actions, forward: false } } : input, dt); }; }
  };
}

// ---------------------------------------------------------------------------------------------------------

function buildSource() {
  rmSync(sourceBuildDir, { recursive: true, force: true });
  const vite = resolve(repoRoot, 'node_modules', 'vite', 'bin', 'vite.js');
  const config = resolve(repoRoot, 'play-src', 'vite.config.mjs');
  const built = spawnSync(process.execPath, [vite, 'build', '--config', config, '--outDir', sourceBuildDir, '--logLevel', 'error'], { cwd: repoRoot, encoding: 'utf8' });
  if (built.status !== 0) throw new Error(`play-src did not build:\n${built.stdout}\n${built.stderr}`);
}

function readFlagValue(flag) {
  const index = args.indexOf(flag);
  return index === -1 ? null : args[index + 1] || null;
}

function insideTools(name) {
  const target = resolve(toolsRoot, name);
  if (!target.startsWith(toolsRoot + sep)) throw new Error(`A snapshot must stay inside .claude-tools: ${name}`);
  return target;
}

// The browser named in CHROME_PATH. On Windows nothing else is tried: a system search there lands on the
// Chrome the owner is using. CI runs on Linux, where the image's own Chrome is the test browser.
function findTestBrowser() {
  const named = process.env.CHROME_PATH;
  if (named) {
    if (!existsSync(named)) throw new Error(`CHROME_PATH names a file that does not exist: ${named}`);
    return named;
  }
  if (process.platform !== 'win32') {
    const found = ['/usr/bin/google-chrome', '/usr/bin/chromium-browser', '/usr/bin/chromium',
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((candidate) => existsSync(candidate));
    if (found) return found;
  }
  throw new Error('Set CHROME_PATH to chrome-headless-shell (or another Chrome kept for testing) to run the /play check.');
}

async function readModelNames() {
  const bundle = await readFile(resolve(playDir, 'game-assets', 'index.js'), 'utf8');
  return [...new Set(bundle.match(/[\w-]+\.glb/g) || [])];
}

function localFileForLink(href) {
  const url = new URL(href, 'http://local/play/');
  let pathname = decodeURIComponent(url.pathname);
  if (pathname.endsWith('/')) pathname += 'index.html';
  const file = resolve(repoRoot, `.${pathname}`);
  return file.startsWith(repoRoot + sep) ? file : null;
}

function renameCarPart(data, list, name) {
  // A GLB starts with a 12 byte file header and an 8 byte chunk header.
  // The first chunk holds the JSON. Its length excludes both headers.
  if (data.length < 20 || data.toString('utf8', 16, 20) !== 'JSON') {
    throw new Error('The first GLB chunk is not JSON');
  }
  const end = 20 + data.readUInt32LE(12);
  if (end > data.length) throw new Error('The GLB JSON chunk runs past the end of the file');
  const json = data.subarray(20, end);
  const parts = JSON.parse(json.toString('utf8'))[list];
  const quotedName = JSON.stringify(name);
  const offset = json.indexOf(quotedName);
  if (offset === -1 || !parts?.some((part) => part.name === name)) {
    throw new Error(`Could not find the name ${name} in the GLB ${list}`);
  }
  if (json.lastIndexOf(quotedName) !== offset) {
    throw new Error(`The name ${name} occurs more than once in the GLB JSON`);
  }

  // Both target names start with an ASCII letter other than X. Replacing that one byte after the
  // opening quote keeps every length and offset intact, including the start of the binary chunk.
  json.write('X', offset + 1);
}

async function startServer() {
  const types = new Map([
    ['.html', 'text/html; charset=utf-8'], ['.js', 'text/javascript; charset=utf-8'], ['.css', 'text/css; charset=utf-8'],
    ['.json', 'application/json; charset=utf-8'], ['.png', 'image/png'], ['.jpg', 'image/jpeg'], ['.svg', 'image/svg+xml'],
    ['.glb', 'model/gltf-binary'], ['.wasm', 'application/wasm'], ['.pdf', 'application/pdf']
  ]);
  const withheld = fault === 'missing-model' ? 'runtime-props.glb' : fault === 'missing-car' ? 'sabre-turbo.glb' : null;
  const instance = createServer(async (request, response) => {
    let pathname = decodeURIComponent(new URL(request.url, 'http://local').pathname);
    if (pathname.endsWith('/')) pathname += 'index.html';
    let file = resolve(repoRoot, `.${pathname}`);
    // With --source the game is served from a fresh build of the source, not from the committed play/.
    if (fromSource && pathname.startsWith('/play/')) {
      const built = resolve(sourceBuildDir, pathname.slice('/play/'.length));
      if (built.startsWith(sourceBuildDir + sep) && existsSync(built)) file = built;
    }
    if (!(file.startsWith(repoRoot + sep)) || (withheld && file.endsWith(withheld))) {
      response.writeHead(404);
      response.end('not found');
      return;
    }
    const renamePart = carPartList && file.endsWith(`${sep}sabre-turbo.glb`);
    const renameSection = fault === 'cv-section-renamed' && file === resolve(repoRoot, 'cv.html');
    try {
      let data = await readFile(file);
      if (renamePart) renameCarPart(data, carPartList, FAULTS[fault].words);
      if (renameSection) {
        // The page is served with one block's heading changed, as an edit to the CV might change it.
        const page = data.toString('utf8');
        if (page.split('<h3>Education</h3>').length !== 2) throw new Error('cv.html does not hold exactly one <h3>Education</h3>');
        data = Buffer.from(page.replace('<h3>Education</h3>', '<h3>Schooling</h3>'), 'utf8');
      }
      response.writeHead(200, { 'content-type': types.get(extname(file).toLowerCase()) || 'application/octet-stream' });
      response.end(data);
    } catch (error) {
      if (renamePart || renameSection) {
        // Keep the server's diagnosis out of the browser error that must prove the game caught the fault.
        console.error(`Could not apply ${fault} to ${renamePart ? 'sabre-turbo.glb' : 'cv.html'}: ${error.message}. Check the file and the name in tools/check-play.mjs.`);
        response.writeHead(500);
        response.end('Could not apply the fault. Check the test server log.');
        return;
      }
      response.writeHead(404);
      response.end('not found');
    }
  });
  await new Promise((done) => instance.listen(0, '127.0.0.1', done));
  return { instance, base: `http://127.0.0.1:${instance.address().port}` };
}

async function saveSnapshot(dir, result) {
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  const { scene, pictures, car, carAgain, ...rest } = result;
  const sameMotion = carAgain ? JSON.stringify(carAgain.trace) === JSON.stringify(car.trace) : null;
  const firstDifference = sameMotion === false
    ? car.trace.map((entry, index) => ({ first: entry, second: carAgain.trace[index] })).find((pair) => JSON.stringify(pair.first) !== JSON.stringify(pair.second))
    : null;
  await writeFile(resolve(dir, 'scene.json'), JSON.stringify(scene, null, 1));
  await writeFile(resolve(dir, 'car.json'), JSON.stringify({ ...car, sameMotionOnASecondRun: sameMotion, firstDifference }, null, 1));
  await writeFile(resolve(dir, 'world.json'), JSON.stringify({ takenAt: new Date().toISOString(), modelFiles, ...rest }, null, 1));
  if (pictures) {
    await mkdir(resolve(dir, 'pictures'), { recursive: true });
    for (const [name, dataUrl] of Object.entries(pictures)) {
      await writeFile(resolve(dir, 'pictures', `${name}.png`), Buffer.from(dataUrl.split(',')[1], 'base64'));
    }
  }
  console.log(`Snapshot saved to ${dir}${sameMotion === false ? ' (the car did not move the same way on a second run)' : ''}`);
}

// Runs this script once clean and once per fault. The clean run must pass. Each broken run must fail for the
// named rule, not just for another consequence of the same fault. Several faults can prove one rule.
// A check that still passes on a broken page is not a check.
function proveChecksFail() {
  const page = args.includes('--source') ? ['--source'] : [];
  let env = process.env;
  const run = (extra) => {
    const result = spawnSync(process.execPath, [fileURLToPath(import.meta.url), ...page, ...extra], { encoding: 'utf8', env });
    // The first run builds the source; the rest reuse that build.
    env = { ...process.env, PLAY_CHECK_BUILT: '1' };
    return result;
  };
  let wrong = 0;
  const clean = run([]);
  console.log(`clean page: ${clean.status === 0 ? 'passes' : 'FAILS'}`);
  if (clean.status !== 0) {
    wrong += 1;
    console.log(clean.stderr || clean.stdout);
  }
  const proved = new Set();
  for (const [name, { rule, words }] of Object.entries(FAULTS)) {
    const broken = run(['--fault', name]);
    const output = `${broken.stdout}\n${broken.stderr}`;
    const prefix = `- [${rule}] `;
    // Look for the words in the message only. A word such as "jump" can also occur in the rule id.
    const caught = broken.status === 1 && output.split(/[\r\n]/).some((line) =>
      line.startsWith(prefix) && line.slice(prefix.length).includes(words)
    );
    console.log(`${name}: ${caught ? 'caught' : 'NOT CAUGHT'}`);
    if (caught) {
      proved.add(rule);
    } else {
      wrong += 1;
      console.log(`Expected exit 1 and [${rule}] with "${words}" on one failure line. Check the fault and its rule.`);
      console.log(output.trim().split('\n').slice(0, 12).join('\n'));
    }
  }
  // A missed fault still fails the run, even if another fault proved the same rule.
  const unproved = [...UNPROVED];
  for (const rule of faultRules) {
    if (!proved.has(rule)) unproved.push(rule);
  }
  if (unproved.length) {
    console.log('Rules not proved in this run:');
    for (const rule of unproved) console.log(`  ${rule}`);
  }
  const verdict = wrong ? `${wrong} case(s) wrong.` : `All ${Object.keys(FAULTS).length} broken pages were caught and the clean page passes.`;
  console.log(`${verdict} ${proved.size} rules proved, ${unproved.length} unproved.`);
  return wrong ? 1 : 0;
}

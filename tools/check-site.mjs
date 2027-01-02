// ABOUTME: Validates protected GitHub Pages routes and local static asset references.
// ABOUTME: Can also smoke-test routes through a tiny local static server.

import { createReadStream, existsSync } from 'node:fs';
import { access as accessOnDisk, mkdir, readdir as readdirOnDisk, readFile as readFileOnDisk, stat as statOnDisk } from 'node:fs/promises';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { availableParallelism } from 'node:os';
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(scriptDir, '..');
const args = new Set(process.argv.slice(2));

const protectedRoutes = [
  { route: '/', file: 'index.html' },
  { route: '/index.html', file: 'index.html' },
  { route: '/projects.html', file: 'projects.html' },
  { route: '/cv.html', file: 'cv.html' },
  { route: '/todo.html', file: 'todo.html' },
  { route: '/cyber-sentinel.html', file: 'cyber-sentinel.html' },
  { route: '/chapters/cyber-sentinel.html', file: 'chapters/cyber-sentinel.html' },
  { route: '/chapters/offensive-security-home-lab.html', file: 'chapters/offensive-security-home-lab.html' },
  { route: '/chapters/linear-regression.html', file: 'chapters/linear-regression.html' },
  { route: '/chapters/expression-parser.html', file: 'chapters/expression-parser.html' },
  { route: '/play/', file: 'play/index.html' },
  { route: '/kali/', file: 'kali/index.html' },
  { route: '/classic/', file: 'classic/index.html' },
  { route: '/Abdullah-Mehtab-Master-CV.pdf', file: 'Abdullah-Mehtab-Master-CV.pdf' },
  { route: '/Abdullah-Mehtab-Cyber-CV.pdf', file: 'Abdullah-Mehtab-Cyber-CV.pdf' },
  { route: '/robots.txt', file: 'robots.txt' },
  { route: '/sitemap.xml', file: 'sitemap.xml' }
];

const smokeRoutes = [
  ...protectedRoutes,
  { route: '/admin.html', file: 'admin.html' },
  { route: '/classic/index.html', file: 'classic/index.html' }
];

const requiredFiles = [
  'assets/js/site-config.js',
  'assets/js/portfolio-v2.js',
  'assets/js/theme-life.js',
  'assets/js/scene/home.js',
  'assets/js/comments.js',
  'assets/js/visitor-proof.js',
  'play/game-assets/index.js',
  'play/game-assets/index.css',
  'kali/kali.js',
  'kali/mux.js',
  'kali/carry.js',
  'kali/network.js',
  'kali/backgrounds/kali-cubes.jpg',
  'kali/backgrounds/kali-cubes2.jpg',
  'kali/backgrounds/grub-16x9.jpg',
  'kali/backgrounds/LICENSE.txt',
  'kali/xfwm4/close-active.png',
  'kali/xfwm4/LICENSE.txt',
  'kali/vendor/libv86.js',
  'kali/vendor/v86.wasm',
  'kali/vendor/xterm.js',
  'kali/vendor/addon-search.js',
  'kali/machine/manifest.json',
  'kali/machine/packages.txt',
  'kali/machine/fs.json',
  'kali/machine/state.bin.zst'
];

const ignoredDirs = new Set([
  '.git',
  '.codex-tmp',
  '.codex-tools',
  // This era's equivalent of .codex-tools, and git-ignored for the same reason. Without it the
  // browser checks measure scratch fixtures that exist on one machine and not in CI.
  '.claude-tools',
  '.migration-safety',
  '.vscode',
  'docs',
  'drafts',
  'localbackups',
  'node_modules',
  'supabase'
]);

const scannedExtensions = new Set(['.css', '.html', '.txt', '.xml']);
const mimeTypes = new Map([
  ['.css', 'text/css; charset=utf-8'],
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.pdf', 'application/pdf'],
  ['.png', 'image/png'],
  ['.svg', 'image/svg+xml'],
  ['.txt', 'text/plain; charset=utf-8'],
  ['.webp', 'image/webp'],
  ['.xml', 'application/xml; charset=utf-8']
]);

const externalSchemes = /^(?:mailto|tel|data|javascript):/i;
const sameSiteHost = 'abdullah-mehtab.github.io';

const failures = [];
const warnings = [];

function toDisplayPath(filePath) {
  return relative(repoRoot, filePath).split(sep).join('/');
}

function isInsideRepo(filePath) {
  const rel = relative(repoRoot, filePath);
  // On Windows the way to another drive is the full path there, with no .. in it.
  return rel === '' || !(rel.startsWith('..') || isAbsolute(rel));
}

// The fault planted for this run, or null on every ordinary run. --prove runs one check against a
// site broken in one named way, to show the check can fail. The site on disk is never edited: every
// read of it in this file goes through the four functions below, and they hand the check a doctored
// answer instead. Rejected: editing the real file and restoring it afterwards, because a run that
// dies in between leaves a broken page in a tree that is the deployment.
//
// A fault is one of:
//   { file, find, replace }  the file reads with the first "find" swapped for "replace"
//   { missing }              the file reads as absent
//   { dropFirstIn }          the folder lists without its first entry
//   { gitTracks }            git reports this path as tracked as well
// The first takes more of its kind in `also`, for a fault that is only there once two files are changed.
let plantedFault = null;

const editsOf = (fault) => [fault, ...(fault?.also ?? [])].filter((edit) => edit?.file);
const plantedEdits = (filePath) => editsOf(plantedFault).filter((edit) => edit.file === toDisplayPath(resolve(filePath)));

function isPlanted(filePath, key) {
  return Boolean(plantedFault && plantedFault[key] && toDisplayPath(resolve(filePath)) === plantedFault[key]);
}

function absentFile(filePath) {
  return Object.assign(new Error(`ENOENT: no such file or directory, '${filePath}' (planted fault)`), { code: 'ENOENT' });
}

async function readFile(filePath, encoding) {
  if (isPlanted(filePath, 'missing')) throw absentFile(filePath);
  const content = await readFileOnDisk(filePath, encoding);
  const edits = plantedEdits(filePath);
  if (edits.length === 0) return content;
  if (typeof content !== 'string') throw new Error(`The planted fault edits ${edits[0].file}, which was read as bytes and not as text.`);
  return edits.reduce((changed, { find, replace }) => changed.replace(find, () => replace), content);
}

async function stat(filePath) {
  if (isPlanted(filePath, 'missing')) throw absentFile(filePath);
  return statOnDisk(filePath);
}

async function readdir(dir, options) {
  const entries = await readdirOnDisk(dir, options);
  const nameOf = (entry) => (typeof entry === 'string' ? entry : entry.name);
  const kept = entries.filter((entry) => !isPlanted(join(dir, nameOf(entry)), 'missing'));
  return isPlanted(dir, 'dropFirstIn') ? kept.slice(1) : kept;
}

async function fileExists(filePath) {
  if (isPlanted(filePath, 'missing')) return false;
  try {
    await accessOnDisk(filePath);
    return true;
  } catch {
    return false;
  }
}

function listGitTracked(folders) {
  const tracked = execFileSync('git', ['ls-files', '--', ...folders], { cwd: repoRoot, encoding: 'utf8' });
  return plantedFault && plantedFault.gitTracks ? `${tracked}${plantedFault.gitTracks}\n` : tracked;
}

// A fault that changes nothing would let its check pass for the wrong reason, so it is confirmed
// against the real site before the check runs.
async function plantFault(fault) {
  for (const { file, find } of editsOf(fault)) {
    const content = await readFileOnDisk(resolve(repoRoot, file), 'utf8');
    if (!content.includes(find)) throw new Error(`The fault cannot be planted: ${file} does not contain ${JSON.stringify(find)}.`);
  }
  if (fault.missing) await accessOnDisk(resolve(repoRoot, fault.missing));
  if (fault.dropFirstIn && (await readdirOnDisk(resolve(repoRoot, fault.dropFirstIn))).length === 0) {
    throw new Error(`The fault cannot be planted: ${fault.dropFirstIn} is empty.`);
  }
  plantedFault = fault;
}

async function resolveFileTarget(targetPath, sourceFile) {
  let resolved = targetPath.startsWith('/src/') && toDisplayPath(sourceFile).startsWith('play-src/')
    ? resolve(repoRoot, 'play-src', `.${targetPath}`)
    : targetPath.startsWith('/')
    ? resolve(repoRoot, `.${targetPath}`)
    : resolve(dirname(sourceFile), targetPath);

  if (!isInsideRepo(resolved)) {
    return { ok: false, filePath: resolved, reason: 'resolves outside the repository' };
  }

  try {
    const info = await stat(resolved);
    if (info.isDirectory()) {
      resolved = join(resolved, 'index.html');
    }
  } catch {
    if (targetPath.endsWith('/')) {
      resolved = join(resolved, 'index.html');
    }
  }

  return { ok: await fileExists(resolved), filePath: resolved };
}

function localPathFromUrl(rawValue) {
  const value = rawValue.trim();
  if (!value || value.startsWith('#') || externalSchemes.test(value) || value.startsWith('//')) {
    return null;
  }

  if (/^https?:\/\//i.test(value)) {
    let parsed;
    try {
      parsed = new URL(value);
    } catch {
      return null;
    }
    if (parsed.hostname !== sameSiteHost) return null;
    if (!isCurrentSitePath(parsed.pathname)) return null;
    return parsed.pathname || '/';
  }

  const [withoutHash] = value.split('#', 1);
  const [withoutQuery] = withoutHash.split('?', 1);
  return withoutQuery || null;
}

function isCurrentSitePath(pathname) {
  return (
    pathname === '/'
    || pathname.endsWith('.html')
    || pathname.endsWith('.pdf')
    || pathname === '/robots.txt'
    || pathname === '/sitemap.xml'
    || pathname.startsWith('/assets/')
    || pathname.startsWith('/classic/')
    || pathname.startsWith('/play/')
    || pathname.startsWith('/kali/')
  );
}

function extractReferences(content, filePath) {
  const references = [];
  const extension = extname(filePath).toLowerCase();

  if (extension === '.html') {
    const attrPattern = /\b(?:href|src|poster|action)=["']([^"']+)["']/gi;
    for (const match of content.matchAll(attrPattern)) {
      references.push({ value: match[1] });
    }

    const srcsetPattern = /\bsrcset=["']([^"']+)["']/gi;
    for (const match of content.matchAll(srcsetPattern)) {
      for (const candidate of match[1].split(',')) {
        const value = candidate.trim().split(/\s+/)[0];
        if (value) references.push({ value });
      }
    }

    // The picture that goes with a shared link.
    for (const match of content.matchAll(/<meta property="og:image" content="([^"]+)">/g)) {
      references.push({ value: match[1] });
    }
  }

  if (extension === '.css') {
    const urlPattern = /url\(\s*(['"]?)(.*?)\1\s*\)/gi;
    for (const match of content.matchAll(urlPattern)) {
      references.push({ value: match[2] });
    }
  }

  if (extension === '.xml' || extension === '.txt') {
    const urlPattern = /https?:\/\/[^\s<>"']+/gi;
    for (const match of content.matchAll(urlPattern)) {
      references.push({ value: match[0] });
    }
  }

  return references;
}

async function walkFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (ignoredDirs.has(entry.name)) continue;
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...await walkFiles(fullPath));
    } else if (scannedExtensions.has(extname(entry.name).toLowerCase())) {
      files.push(fullPath);
    }
  }
  return files;
}

async function checkProtectedRoutes() {
  for (const item of protectedRoutes) {
    const filePath = resolve(repoRoot, item.file);
    if (!await fileExists(filePath)) {
      failures.push(`Protected route ${item.route} is missing ${item.file}`);
    }
  }

  for (const file of requiredFiles) {
    const filePath = resolve(repoRoot, file);
    if (!await fileExists(filePath)) {
      failures.push(`Required runtime file is missing: ${file}`);
    }
  }
}

// The CV links deliberately split two things: a stable href so a shared link never dies, and a
// versioned download filename so the saved file says which version it is. Those two drift apart the
// moment someone edits one and forgets the other, and nothing else would notice.
async function checkDownloadNames() {
  const html = await readFile(resolve(repoRoot, 'cv.html'), 'utf8');
  // Match every PDF anchor first, so removing the attribute outright is caught too.
  const anchors = [...html.matchAll(/<a\b[^>]*href="([^"]+\.pdf)"[^>]*>/g)];

  if (anchors.length === 0) {
    failures.push('cv.html links no PDF downloads at all; the CV downloads were lost.');
    return;
  }

  for (const [tag, href] of anchors) {
    const stem = href.replace(/\.pdf$/, '');
    const named = tag.match(/\bdownload="([^"]+)"/);

    if (!named) {
      failures.push(`cv.html links ${href} without download="..."; it would save under the versionless served name instead of saying which version it is.`);
      continue;
    }

    const downloadName = named[1];
    if (!downloadName.startsWith(`${stem}-v`)) {
      failures.push(`cv.html serves ${href} but would save it as ${downloadName}; the download name must be the href plus a version, e.g. ${stem}-vX.Y.pdf`);
    }
  }
}

// cyber-sentinel.html is a redirect stub: the page moved to chapters/ but the old path stays live
// because two portfolio actions inside play-src/src/world/worldData.js still point at it, and those
// are protected. A stub that stops redirecting serves an almost-empty page and looks fine, so the
// refresh target and the visible link are checked against each other and against the file on disk.
async function checkRedirectStub() {
  const stubFile = 'cyber-sentinel.html';
  const html = await readFile(resolve(repoRoot, stubFile), 'utf8');

  const refresh = html.match(/<meta\s+http-equiv="refresh"\s+content="\d+;\s*url=([^"]+)"/i);
  const anchor = html.match(/<a\s+href="([^"]+)"/i);

  if (!refresh) {
    failures.push(`${stubFile} lost its meta refresh; the old URL would serve a dead end.`);
    return;
  }
  if (!anchor) {
    failures.push(`${stubFile} lost its fallback link; a reader who blocks refreshes has no way out.`);
    return;
  }
  if (refresh[1] !== anchor[1]) {
    failures.push(`${stubFile} refreshes to ${refresh[1]} but links to ${anchor[1]}; they must name the same page.`);
    return;
  }

  const target = resolve(repoRoot, refresh[1]);
  if (!await fileExists(target)) {
    failures.push(`${stubFile} redirects to ${refresh[1]}, which does not exist.`);
  }
}

// Em-dashes and en-dashes are banned from published copy: they read as machine-written to the
// people this site is aimed at. classic/ is exempt because it is a frozen archive, and play/ is
// generated output. Char codes, not literals, so this file never trips its own check.
async function checkDashes() {
  const EM = String.fromCharCode(0x2014);
  const EN = String.fromCharCode(0x2013);
  const files = (await walkFiles(repoRoot))
    .filter((file) => extname(file).toLowerCase() === '.html')
    .filter((file) => {
      const shown = toDisplayPath(file);
      return !shown.startsWith('classic/') && !shown.startsWith('play/');
    });

  for (const file of files) {
    const content = await readFile(file, 'utf8');
    content.split(/\r?\n/).forEach((line, index) => {
      if (!line.includes(EM) && !line.includes(EN)) return;
      const which = line.includes(EM) ? 'em-dash' : 'en-dash';
      failures.push(
        `${toDisplayPath(file)}:${index + 1} uses an ${which}; published copy must use a colon, comma, full stop or brackets instead.`
      );
    });
  }
}

// "Chapter" is what this repository calls a project page while building it. A visitor reads a
// project called Cyber Sentinel, not a chapter of something. Owner, 2026-09-11: calling them
// chapters on the front end "is revealing our methodology". Only what a reader can see is
// checked: text between tags, and the text attributes a screen reader or a hover reads. Class
// names, data attributes, URLs, comments, scripts and styles keep the word, they are names.
async function checkNoChapterWordInCopy() {
  const files = (await walkFiles(repoRoot))
    .filter((file) => extname(file).toLowerCase() === '.html')
    .filter((file) => {
      const shown = toDisplayPath(file);
      return !shown.startsWith('classic/') && !shown.startsWith('play/');
    });

  for (const file of files) {
    const hit = readerVisibleText(await readFile(file, 'utf8')).find((text) => /\bchapters?\b/i.test(text));
    if (hit) {
      failures.push(
        `${toDisplayPath(file)} shows the word "chapter" to a reader: "${hit.trim().slice(0, 80)}". Name the project, not the repository's word for it.`
      );
    }
  }
}

// What a reader of an HTML file can see or have read out: the text between tags, and the alt,
// title and aria-label attributes. Comments, scripts and styles are left out.
function readerVisibleText(html) {
  const markup = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '');
  const seen = [];
  for (const match of markup.matchAll(/\b(?:aria-label|alt|title)="([^"]*)"/gi)) seen.push(match[1]);
  for (const text of markup.replace(/<[^>]*>/g, '\n').split(/\r?\n/)) seen.push(text);
  return seen;
}

// The filler and marketing words the project's writing rules ban: they are what machine-written
// copy reaches for, and a recruiter reading the page notices. Only the HTML a reader sees is
// checked, as for the word "chapter" above; text a script writes into the page is not.
const FILLER_WORDS = /\b(?:delv(?:e|es|ed|ing)|leverag(?:e|es|ed|ing)|seamless(?:ly)?|robust(?:ly|ness)?|tapestr(?:y|ies)|underscor(?:e|es|ed|ing)|foster(?:s|ed|ing)?|pivotal|realms?|it is important to note|fast-paced)\b/i;

async function checkFillerWords() {
  const files = (await walkFiles(repoRoot))
    .filter((file) => extname(file).toLowerCase() === '.html')
    .filter((file) => {
      const shown = toDisplayPath(file);
      return !shown.startsWith('classic/') && !shown.startsWith('play/');
    });

  for (const file of files) {
    for (const text of readerVisibleText(await readFile(file, 'utf8'))) {
      const word = text.match(FILLER_WORDS)?.[0];
      if (!word) continue;
      failures.push(
        `${toDisplayPath(file)} uses the filler word "${word}": "${text.trim().slice(0, 80)}". Say the same thing with a plain word.`
      );
    }
  }
}

// A date range that ends in Present is a claim with an expiry date, and nothing here notices when
// it passes. The owner's current role is the one fact the site keeps current, and it is shown twice
// on purpose: on the home timeline and on the CV page, because a recruiter reads both and checks one
// against the other, and dates that disagree read as carelessness or worse. So exactly those two
// may say Present, once each, and they must say the same thing. Anywhere else it is finished work
// that needs its end date.
async function checkPresentDates() {
  const roleFiles = ['index.html', 'cv.html'];
  const pattern = /[\d/]*\d\s*(?:-|to)\s*Present\b/i;
  const files = (await walkFiles(repoRoot))
    .filter((file) => extname(file).toLowerCase() === '.html')
    .filter((file) => {
      const shown = toDisplayPath(file);
      return !shown.startsWith('classic/') && !shown.startsWith('play/');
    });

  const roleRanges = new Map();
  for (const file of files) {
    const shown = toDisplayPath(file);
    const content = await readFile(file, 'utf8');
    const found = [];
    content.split(/\r?\n/).forEach((line, index) => {
      const range = line.match(pattern)?.[0];
      if (range) found.push({ line: index + 1, range, text: line.replace(/<[^>]+>/g, ' ').trim() });
    });

    if (!roleFiles.includes(shown)) {
      for (const hit of found) {
        failures.push(`${shown}:${hit.line} dates something as ongoing ("${hit.text}"). Only the current role may say Present; give finished work its end date.`);
      }
      continue;
    }
    if (found.length !== 1) {
      failures.push(`${shown} has ${found.length} date ranges ending in Present; it must have exactly one, the current role.`);
      continue;
    }
    roleRanges.set(shown, found[0]);
  }

  for (const file of roleFiles) {
    if (!files.some((candidate) => toDisplayPath(candidate) === file)) {
      failures.push(`${file} is missing, so the current role's dates cannot be checked.`);
    }
  }
  const [home, cv] = roleFiles.map((file) => roleRanges.get(file));
  if (home && cv && home.range !== cv.range) {
    failures.push(`The current role's dates disagree: index.html:${home.line} says "${home.range}" and cv.html:${cv.line} says "${cv.range}". Change both together.`);
  }
}

// A finished film page that nothing links to is not on the site. Each one needs an "Explore <name>"
// button on the projects page, a line in the sitemap and a protected route here, and a page can be
// built and pass every film check with none of the three. The projects page's featured row is
// checked too: each project there needs its picture, its dates and a way in (or a word that its
// repository is private), or the first screen a reader sees says less than the cards under it.
// Themes are a menu in assets/js/portfolio-v2.js and a block of values per theme in portfolio-v2.css. Nothing tied
// the two together: a theme could be listed with no colours, keep half of the default's, or leave styles behind
// after it was retired, and every one of those still looks fine in the theme someone happened to test in.
async function checkThemes() {
  const js = await readFile(resolve(repoRoot, 'assets/js/portfolio-v2.js'), 'utf8');
  const css = await readFile(resolve(repoRoot, 'assets/css/portfolio-v2.css'), 'utf8');
  const film = await readFile(resolve(repoRoot, 'assets/css/film.css'), 'utf8');
  const list = (name) => {
    const block = js.match(new RegExp(`const ${name} = \\[([\\s\\S]*?)\\];`));
    return block ? [...block[1].matchAll(/\[\s*"([^"]+)"\s*,\s*"([^"]+)"\s*\]/g)].map((m) => m[1]) : [];
  };
  const themes = list('themeOptions');
  const trails = list('cursorOptions');
  if (themes.length === 0) {
    failures.push('assets/js/portfolio-v2.js has no themeOptions list the check can read, so no theme was checked.');
    return;
  }
  if (themes[0] !== 'professional') failures.push(`The first theme in the Style menu is "${themes[0]}"; the default, professional, belongs first.`);

  // The values each theme sets, read from the rule whose selector is that theme alone.
  const declared = new Map();
  for (const rule of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selectors = rule[1].split(',').map((s) => s.trim());
    for (const selector of selectors) {
      const theme = selector.match(/^body\[data-theme="([^"]+)"\]$/);
      if (!theme) continue;
      const names = declared.get(theme[1]) || new Set();
      for (const prop of rule[2].matchAll(/(--[\w-]+)\s*:/g)) names.add(prop[1]);
      declared.set(theme[1], names);
    }
  }
  const required = declared.get('professional');
  if (!required || required.size === 0) {
    failures.push('assets/css/portfolio-v2.css has no body[data-theme="professional"] block, so there is nothing to hold the other themes to.');
    return;
  }
  for (const theme of themes) {
    const names = declared.get(theme);
    if (!names) {
      failures.push(`The theme "${theme}" is in the Style menu but assets/css/portfolio-v2.css has no body[data-theme="${theme}"] block, so picking it shows the default.`);
      continue;
    }
    const missing = [...required].filter((name) => !names.has(name));
    if (missing.length) failures.push(`The theme "${theme}" does not set ${missing.join(', ')}, so it shows professional's values for those. Give it its own.`);
  }
  for (const [source, sheet] of [['assets/css/portfolio-v2.css', css], ['assets/css/film.css', film]]) {
    for (const used of new Set([...sheet.matchAll(/data-theme="([^"]+)"/g)].map((m) => m[1]))) {
      if (!themes.includes(used)) failures.push(`${source} still styles data-theme="${used}", which is not in the Style menu. Remove the leftover rules.`);
    }
  }

  // "Match theme" draws the trail each theme names; a theme without one, or naming a trail that does not exist, draws nothing.
  const map = js.match(/const trailForTheme = \{([\s\S]*?)\};/);
  if (!map) {
    failures.push('assets/js/portfolio-v2.js has no trailForTheme map, so "Match theme" in the cursor menu has nothing to draw.');
    return;
  }
  const pairs = new Map([...map[1].matchAll(/(\w+)\s*:\s*"([^"]+)"/g)].map((m) => [m[1], m[2]]));
  for (const theme of themes) {
    const trail = pairs.get(theme);
    if (!trail) failures.push(`trailForTheme in assets/js/portfolio-v2.js has no trail for the theme "${theme}".`);
    else if (!trails.includes(trail) || trail === 'theme' || trail === 'off') failures.push(`trailForTheme gives the theme "${theme}" the trail "${trail}", which is not a trail in the cursor menu.`);
  }
}

async function checkFilmPagesListed() {
  const projects = await readFile(resolve(repoRoot, 'projects.html'), 'utf8');
  const sitemap = await readFile(resolve(repoRoot, 'sitemap.xml'), 'utf8');
  const routes = await filmRoutes();
  if (routes.length === 0) {
    failures.push('Found no film page at all, so whether each one is linked was not checked.');
    return;
  }
  const anchors = [...projects.matchAll(/<a\b[^>]*\bhref="([^"]+)"[^>]*>([^<]*)<\/a>/g)];
  for (const route of routes) {
    const file = route.slice(1);
    const explored = anchors.some(([, href, text]) => href === file && /^Explore\s+\S/.test(text.trim()));
    if (!explored) failures.push(`${route} is a film page with no "Explore <name>" button on projects.html, so no reader can reach it.`);
    if (!sitemap.includes(`<loc>https://${sameSiteHost}${route}</loc>`)) failures.push(`${route} is missing from sitemap.xml.`);
    if (!protectedRoutes.some((item) => item.route === route)) failures.push(`${route} is not in protectedRoutes in tools/check-site.mjs.`);
  }

  const featured = projects.match(/<div class="[^"]*\bfeatured-projects\b[^"]*">([\s\S]*?)<\/section>/);
  if (!featured) {
    failures.push('projects.html has no featured projects block (div.featured-projects).');
    return;
  }
  const cards = featured[1].split(/<article\b/).slice(1);
  if (cards.length === 0) failures.push('projects.html has a featured row with no projects in it.');
  for (const card of cards) {
    const id = (card.match(/\bid="([^"]+)"/) || [null, '(no id)'])[1];
    if (!/<img\b[^>]*\bsrc="[^"]+"|\bdata-video-id="[^"]+"/.test(card)) failures.push(`Featured project ${id} on projects.html has no picture or video.`);
    const meta = card.match(/<div class="work-meta">([\s\S]*?)<\/div>/);
    if (!meta || !/\b(?:19|20)\d\d\/\d\d\b/.test(meta[1])) failures.push(`Featured project ${id} on projects.html shows no dates.`);
    if (!/<a class="(?:button\b[^"]*|work-link)" href="[^"]+"|class="[^"]*\bwork-private\b[^"]*"/.test(card)) failures.push(`Featured project ${id} on projects.html has no link, and does not say its repository is private.`);
  }
}

// docs/ and .claude/ hold notes written for the coding assistant, not for a reader of this
// repository, and the repository is public. .gitignore used to name each private doc one by one,
// so every new doc was public by default and two of them shipped that way. It now ignores the
// folders and names the one public file, but an ignore rule is not a gate: git add -f walks
// straight past it. So this asks git what it is actually tracking there.
// /kali/ downloads each file of its machine only when the machine reads it, by the name fs.json gives it under
// kali/machine/flat/. One missing there breaks that program the first time a visitor runs it, long after a deploy, so
// every name fs.json lists must exist, and the manifest must belong to a built machine.
async function checkKaliMachineFiles() {
  const machine = join(repoRoot, 'kali', 'machine');
  let fsJson;
  let manifest;
  try {
    fsJson = JSON.parse(await readFile(join(machine, 'fs.json'), 'utf8'));
    manifest = JSON.parse(await readFile(join(machine, 'manifest.json'), 'utf8'));
  } catch (error) {
    failures.push(`kali/machine/fs.json or manifest.json could not be read (${error.message}); rebuild with node kali-src/build.mjs.`);
    return;
  }
  const flat = new Set(await readdir(join(machine, 'flat')));
  const missing = [];
  // The bridge's CA is made inside each visitor's machine; a key in the published files would be a private key on
  // GitHub (kali-src/Dockerfile and build.mjs keep it out, this catches a build that did not).
  const keys = [];
  let listed = 0;
  const walk = (entries, path) => {
    for (const entry of entries) {
      const [name, , , mode, , , target] = entry;
      if (Array.isArray(target)) walk(target, `${path}/${name}`);
      else if ((mode & 0xf000) === 0x8000) {
        listed++;
        if (!flat.has(target)) missing.push(`${name} (${target})`);
      }
      if (`${path}/${name}`.startsWith('/etc/kali-web-bridge/') || /\.key$/.test(name) && path.includes('kali-web-bridge')) keys.push(`${path}/${name}`);
    }
  };
  walk(fsJson.fsroot || [], '');
  if (listed === 0) failures.push('kali/machine/fs.json lists no file under "fsroot", so none was looked for in kali/machine/flat/; rebuild with node kali-src/build.mjs.');
  if (missing.length) {
    failures.push(`kali/machine/flat/ lacks ${missing.length} file(s) that fs.json lists, for example ${missing.slice(0, 3).join(', ')}; rebuild with node kali-src/build.mjs.`);
  }
  if (keys.length) {
    failures.push(`kali/machine/fs.json publishes the bridge's private key files (${keys.join(', ')}); each visitor's machine must make its own. Rebuild with node kali-src/build.mjs.`);
  }
  for (const key of ['version', 'stateBytes', 'downloadBytes', 'kernel', 'os', 'network']) {
    if (manifest[key] === undefined) failures.push(`kali/machine/manifest.json has no "${key}"; rebuild with node kali-src/build.mjs.`);
  }
  if (manifest.network !== undefined && !['fetch', 'off'].includes(manifest.network)) {
    failures.push(`kali/machine/manifest.json has "network": ${JSON.stringify(manifest.network)}; the page knows only "fetch" and "off".`);
  }
}

async function checkPrivateFolders() {
  const allowed = new Set(['docs/maintenance.md']);
  let tracked;
  try {
    tracked = listGitTracked(['docs', '.claude']);
  } catch (error) {
    failures.push(`Could not ask git which files are tracked under docs/ and .claude/ (${error.message}); this check needs a git checkout.`);
    return;
  }
  for (const file of tracked.split(/\r?\n/).filter(Boolean)) {
    if (!allowed.has(file)) {
      failures.push(`${file} is tracked, so it is published on GitHub. docs/ and .claude/ are internal: untrack it with git rm --cached, or add it to the allowed list here if it is meant for readers.`);
    }
  }
}

// The visitor counter only records on one host, set in site-config.js. If the site moves to
// another domain and that setting does not move with it, real visits stop being counted and
// nothing on the page says so. sitemap.xml has to name the live domain anyway, so the two are
// held together here.
async function checkVisitorProofHost() {
  const config = await readFile(resolve(repoRoot, 'assets/js/site-config.js'), 'utf8');
  const sitemap = await readFile(resolve(repoRoot, 'sitemap.xml'), 'utf8');
  const host = config.match(/visitorProofHost:\s*"([^"]+)"/)?.[1];
  if (!host) {
    failures.push('assets/js/site-config.js sets no visitorProofHost, so the visitor counter would count no visit anywhere.');
    return;
  }
  const named = new Set([...sitemap.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map(([, loc]) => {
    try {
      return new URL(loc).hostname;
    } catch {
      return `an unreadable address (${loc})`;
    }
  }));
  if (named.size === 0) {
    failures.push("sitemap.xml lists no pages, so the visitor counter's host could not be checked against the live domain.");
    return;
  }
  for (const hostname of named) {
    if (hostname !== host) {
      failures.push(`sitemap.xml names ${hostname} but the visitor counter only counts visits on ${host} (visitorProofHost in assets/js/site-config.js). Change them together.`);
    }
  }
}

// An act's copy is pinned for part of the act and then scrolls away, and its camera is parked on the
// set for a share of the act the set chooses (its hold). When the hold outlasts the pin, the copy
// travels up the screen past a set that has not moved, and any block of it that reaches into the
// set's place is drawn across the set. The engine then fades the set behind the words, so the text
// check passes while the reader sees a heading sitting on a half-vanished object.
//
// The fault, on 2026-11-01: the Expression Parser's act one held its train for 75% of the act and its
// copy let go at 58%. The row of stat cards ran a column wider than the copy, into the train's place,
// and the fourth card crossed the first wagon at about 72%. Seven camera settings were tried and none
// could work, because the card was where the train was wherever the train went.
//
// The act that outlasts its pin on the site is that film's act four: its copy lets go at 67% and its
// camera is parked to 95%, while the train it built drives off past the words.
//
// So, for every act whose hold outlasts its pin, the act's own set is photographed alone and against
// an empty room at each depth in between, and no line of that act's copy may have the set drawn
// behind its words. Only the act's own set while the camera is parked on it: the next act's set
// arriving behind the last of the copy is a move, it dims, and checkFilmTextClear holds that.
const HELD_SET_STEP = 0.02;
// A line of words is crossed when this share of its box shows the set, and at least this many
// pixels of it. Below that is a rail's end touching the space after a full stop.
const HELD_SET_SHARE = 0.004;
const HELD_SET_PIXELS = 40;

async function checkFilmCopyClearOfHeldSet(baseUrl) {
  const routes = await filmRoutes();
  if (routes.length === 0) {
    failures.push('The held set check found no page carrying the film body class, so it measured nothing.');
    return;
  }
  const engine = await readFile(resolve(repoRoot, 'assets/js/scene/engine.js'), 'utf8');
  const usualHold = Number(engine.match(/^const HOLD = ([\d.]+);/m)?.[1]);
  if (!(usualHold > 0 && usualHold < 1)) {
    failures.push('assets/js/scene/engine.js no longer states the usual hold as "const HOLD = <share>;", so the held set check cannot tell how long a camera is parked.');
    return;
  }

  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    let measured = 0;
    for (const route of routes) {
      await openPage(page, `${baseUrl}${route}?scene-debug`, { scene: true });
      await page.evaluate(() => new Promise((done) => setTimeout(done, 1800)));
      await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });
      const seam = await page.evaluate(() => Boolean(window.chapterFilm)
        && typeof window.chapterFilm.pause === 'function'
        && typeof window.chapterFilm.render === 'function'
        && typeof window.chapterFilm.resume === 'function');
      if (!seam) {
        failures.push(`${route} did not publish a scene that can be held still through ?scene-debug, so its copy could not be checked against a parked set.`);
        continue;
      }
      const bands = await page.evaluate(() => [...document.querySelectorAll('main > .act')].map((act, i) => ({
        act: i + 1,
        top: Math.round(act.getBoundingClientRect().top + window.scrollY),
        span: Math.round(act.getBoundingClientRect().height),
        hold: window.chapterFilm.stations[i] ? window.chapterFilm.stations[i].hold : undefined,
        screen: window.innerHeight
      })));

      for (const band of bands) {
        const hold = band.hold === undefined ? usualHold : band.hold;
        // The pin is one screen tall, so it lets go one screen before the act ends.
        const release = (band.span - band.screen) / band.span;
        const crossed = new Map();
        for (let depth = release + HELD_SET_STEP; depth < hold - 0.005; depth += HELD_SET_STEP) {
          await page.evaluate((to) => window.scrollTo(0, to), Math.round(band.top + band.span * depth));
          await page.evaluate(() => new Promise((done) => {
            let n = 0;
            const tick = () => (++n > 50 ? done() : requestAnimationFrame(tick));
            requestAnimationFrame(tick);
          }));
          // Where this act's copy is, read before anything is hidden.
          const blocks = await page.evaluate((index) => {
            const act = document.querySelectorAll('main > .act')[index];
            const header = document.querySelector('.site-header');
            const top = header ? header.getBoundingClientRect().bottom : 0;
            // Each line of words as it is set, not the block's box: a heading's box runs the width of its column, and a
            // set behind the empty end of a short line is behind nothing a reader is reading.
            const lines = [];
            for (const el of act.querySelectorAll('h1, h2, h3, p, li, .stat-card strong, .stat-card span, .button')) {
              if (Number(getComputedStyle(el).opacity) <= 0.05) continue;
              const range = document.createRange();
              range.selectNodeContents(el);
              const words = el.textContent.trim().replace(/\s+/g, ' ').slice(0, 40);
              for (const box of range.getClientRects()) {
                if (box.width <= 4 || box.height <= 4 || box.bottom <= top || box.top >= window.innerHeight) continue;
                lines.push({
                  words,
                  x: Math.max(0, Math.floor(box.left)), y: Math.max(Math.ceil(top), Math.floor(box.top)),
                  right: Math.min(window.innerWidth, Math.ceil(box.right)), bottom: Math.min(window.innerHeight, Math.ceil(box.bottom))
                });
              }
            }
            return lines.filter((line) => line.right > line.x && line.bottom > line.y);
          }, band.act - 1);
          if (blocks.length === 0) continue;

          await page.evaluate(() => window.chapterFilm.pause());
          // The set alone, then the same camera in an empty room. Dust, drift and labels are left
          // out of both: they spread across the frame by design and labels have their own checks.
          const draw = (mode) => page.evaluate(([index, what]) => {
            window.chapterFilm.stations.forEach((station, si) => {
              station.group.traverse((node) => {
                if (node.userData.heldWasVisible === undefined) node.userData.heldWasVisible = node.visible;
                if (what === 'restore') {
                  node.visible = node.userData.heldWasVisible;
                  delete node.userData.heldWasVisible;
                  return;
                }
                if (node === station.group) {
                  node.visible = what === 'set' && si === index;
                  return;
                }
                node.visible = node.userData.heldWasVisible && !(node.userData.ambient || node.userData.caption);
              });
            });
            for (const el of document.body.children) {
              if (el.tagName === 'SCRIPT') continue;
              const isCanvas = el.tagName === 'CANVAS' || el.querySelector('canvas');
              if (what === 'restore') {
                el.style.visibility = el.dataset.heldVisibility || '';
                delete el.dataset.heldVisibility;
              } else {
                if (el.dataset.heldVisibility === undefined) el.dataset.heldVisibility = el.style.visibility;
                el.style.visibility = isCanvas ? '' : 'hidden';
              }
            }
            if (what !== 'restore') window.chapterFilm.render();
          }, [band.act - 1, mode]);
          await draw('empty');
          const empty = await page.screenshot({ encoding: 'base64' });
          await draw('set');
          const withSet = await page.screenshot({ encoding: 'base64' });
          await draw('restore');
          await page.evaluate(() => window.chapterFilm.resume());

          const shares = await page.evaluate(async ([one, two, boxes]) => {
            const read = async (data) => {
              const img = new Image();
              img.src = 'data:image/png;base64,' + data;
              await img.decode();
              const canvas = document.createElement('canvas');
              canvas.width = img.width;
              canvas.height = img.height;
              const ctx = canvas.getContext('2d', { willReadFrequently: true });
              ctx.drawImage(img, 0, 0);
              return { px: ctx.getImageData(0, 0, canvas.width, canvas.height).data, w: canvas.width };
            };
            const first = await read(one);
            const second = await read(two);
            const luma = (px, i) => px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114;
            return boxes.map((box) => {
              let drawn = 0;
              for (let y = box.y; y < box.bottom; y++) {
                for (let x = box.x; x < box.right; x++) {
                  const i = (y * first.w + x) * 4;
                  // Above the room's own dither, as in the framing check.
                  if (Math.abs(luma(first.px, i) - luma(second.px, i)) > 3) drawn++;
                }
              }
              return { drawn, area: Math.max(1, (box.right - box.x) * (box.bottom - box.y)) };
            });
          }, [empty, withSet, blocks]);
          measured++;
          shares.forEach((share, i) => {
            if (share.drawn < HELD_SET_PIXELS || share.drawn / share.area < HELD_SET_SHARE) return;
            const worst = crossed.get(blocks[i].words);
            if (!worst || share.drawn > worst.drawn) crossed.set(blocks[i].words, { drawn: share.drawn, share: share.drawn / share.area, depth });
          });
        }
        for (const [words, worst] of crossed) {
          failures.push(`${route} act ${band.act} draws its own set behind "${words}" at ${Math.round(worst.depth * 100)}% through the act (${worst.drawn} pixels, ${(worst.share * 100).toFixed(1)}% of one of its lines), while the camera is still parked on the set until ${Math.round(hold * 100)}%. The copy has let go and is scrolling past a set that has not moved, so the words have to stay out of the set's place: narrow the block or move the set.`);
        }
      }
    }
    // A film can be built with no hold that outlasts its pin. The site has had one that does since
    // the Expression Parser, and a check that finds none has stopped seeing it.
    if (measured === 0) {
      failures.push('No act on any film holds its camera after its copy lets go, so the held set check measured nothing. The Expression Parser act four does (hold 0.95); if that changed, or acts changed length, this check no longer sees the case it exists for.');
    }
  } finally {
    await browser.close();
  }
}

// While an act is read, nothing of its set stands behind its words or behind the thin rules over them, in the window of a small laptop as in
// a larger one.
//
// The other checks of what is behind the words look at a 1440x900 window, and none of them at a rule. On 2026-12-23 the rule over the second
// column of the Expression Parser's last act ran across its engine and into the first wagon in every window 1366 wide or less, and the line
// across act three's steps ran through a wagon. At 1440x900 both stopped just short.
//
// So the set is drawn alone and held against the same picture without it, and along each line of words and each rule the px are counted that
// have something there which stands COLUMN_SEEN or more of 255 off the bare picture. A road is ground here, as whatever a set marks as ambient
// is. The most on 2026-12-23 was 1px, on both films drawn lit and in both windows; the two planted faults gave 74 and 90.
//
// The third window is there since 2026-12-24. In it the dashboard of Cyber Sentinel's last act stood behind the ends of three lines, 26px of
// one of them, and both the others were clear.
//
// Only a film drawn lit is held to it, which every film is since 2026-12-24.
const COLUMN_WINDOWS = [[1440, 900], [1366, 657], [1280, 720]]; // the second is a page in a browser on a 1366x768 screen
const COLUMN_READ_AT = [0.05, 0.2, 0.35, 0.65, 0.95]; // of what is read of an act
const COLUMN_SEEN = 40;
const COLUMN_CROSSED_MOST = 12; // px

// Runs in the page. Every line of act `index`'s words and every rule in it, and how many px of its length have something of the set behind them.
function readBehindColumns(index, seen) {
  const parts = [];
  const gather = (node) => {
    if (node.userData.ambient || node.userData.caption) return;
    parts.push(node);
    node.children.forEach(gather);
  };
  gather(window.chapterFilm.stations[index].group);
  const [bare, set] = [window.drawnAlone([]), window.drawnAlone(parts)];
  const isThere = (x, y) => {
    const dot = (y * innerWidth + x) * 4;
    return [0, 1, 2].reduce((sum, channel) => sum + Math.abs(set[dot + channel] - bare[dot + channel]) / 3, 0) >= seen;
  };

  const act = document.querySelectorAll('main > .act')[index];
  const under = document.querySelector('.site-header').getBoundingClientRect().bottom;
  const lines = [];
  const add = (what, least, { left, right, top, bottom }) => {
    if (right - left > least && top > under && bottom < innerHeight) lines.push({ what, left, right, top, bottom });
  };
  for (const el of act.querySelectorAll('*')) {
    if (Number(getComputedStyle(el).opacity) < 0.2 || el.closest('.button')) continue;
    const says = `"${el.textContent.trim().replace(/\s+/g, ' ').slice(0, 28)}"`;
    if (el.matches('h1, h2, h3, p, li, pre, .stat-card strong, .stat-card span, .tag')) {
      const words = document.createRange();
      words.selectNodeContents(el);
      for (const line of words.getClientRects()) add(says, 4, line);
    }
    const box = el.getBoundingClientRect();
    if (parseFloat(getComputedStyle(el).borderTopWidth) > 0) add(`the rule over ${says}`, 60, { left: box.left, right: box.right, top: box.top - 2, bottom: box.top + 3 });
    const drawn = getComputedStyle(el, '::before');
    if (drawn.content !== 'none' && parseFloat(drawn.height) <= 4) {
      const [left, top] = [box.left + parseFloat(drawn.left), box.top + parseFloat(drawn.top)];
      add(`the rule over ${says}`, 60, { left, right: left + parseFloat(drawn.width), top: top - 2, bottom: top + 3 });
    }
  }
  return lines.map(({ what, left, right, top, bottom }) => {
    let crossed = 0;
    for (let x = Math.ceil(left); x < right; x++) {
      for (let y = Math.ceil(top); y < bottom; y++) {
        if (!isThere(x, y)) continue;
        crossed++;
        break;
      }
    }
    return { what, crossed };
  });
}

async function checkFilmColumnsClearOfSet(baseUrl) {
  const routes = await filmRoutes();
  let lit = 0;

  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    for (const route of routes) {
      for (const [width, height] of COLUMN_WINDOWS) {
        await page.setViewport({ width, height, deviceScaleFactor: 1 });
        await openPage(page, `${baseUrl}${route}?still&scene-debug`, { scene: true });
        if (!await page.evaluate(() => Boolean(window.chapterFilm))) {
          failures.push(`${route} did not publish its scene through ?scene-debug, so what stands behind its words and rules could not be measured in a ${width}x${height} window.`);
          continue;
        }
        if (!await page.evaluate(() => window.chapterFilm.lit)) break;
        lit++;
        await page.evaluate(giveRoadReaders);
        // An act is read until its words let go or its camera leaves, whichever comes first.
        const acts = await page.evaluate((usualHold) => [...document.querySelectorAll('main > .act')].map((act, i) => {
          const box = act.getBoundingClientRect();
          const { hold } = window.chapterFilm.stations[i];
          return { from: box.top + window.scrollY, span: Math.min(box.height * (typeof hold === 'number' ? hold : usualHold), box.height - window.innerHeight) };
        }), TRANSIT_DESIGNED_HOLD);
        const over = new Map();
        for (const [i, { from, span }] of acts.entries()) {
          let read = 0;
          for (const share of COLUMN_READ_AT) {
            await page.evaluate((to) => window.scrollTo(0, to), Math.round(from + span * share));
            await settleFrozenFilm(page);
            for (const { what, crossed } of await page.evaluate(readBehindColumns, i, COLUMN_SEEN)) {
              read++;
              const name = `${what} in act ${i + 1}`;
              if (crossed > COLUMN_CROSSED_MOST) over.set(name, Math.max(crossed, over.get(name) || 0));
            }
          }
          if (read === 0) failures.push(`${route} act ${i + 1} showed no words and no rule at any place it was read at in a ${width}x${height} window, so what stands behind them was not measured.`);
        }
        if (over.size === 0) continue;
        const said = [...over].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([name, crossed]) => `${crossed}px of ${name}`);
        failures.push(`${route} has its own set behind its words or its rules while an act is read, in a ${width}x${height} window: ${said.join('; ')}, ceiling ${COLUMN_CROSSED_MOST}px. Move the words or the set: see the padding of .act-pin in assets/css/film-expression-parser.css.`);
      }
    }
    if (lit === 0) failures.push('The check that an act\'s words and rules are clear of its set found no film drawn lit, so it measured nothing.');
  } finally {
    await browser.close();
  }
}

// The header, the footer and the truck strip are written out in full on every page, because the site
// has no build step and a menu built by script vanishes when script fails. Nothing held the copies
// together: a link added to one page's menu was simply missing from the others until someone
// happened to look. So every page that carries the site header is compared with the home page,
// whitespace and the ../ of a page in a folder aside, and has to match it apart from three things
// each page is meant to own:
//   its footer's headline and the line under it, which are that page's own words;
//   a film page's Autoplay choice in the Style panel, which only a film has a use for;
//   admin.html, which has a shorter menu (no Portfolio Drive, no Kali Box) and no footer. It is
//   the moderation page, not one a visitor is sent to, and the owner ruled on 2026-12-16 that it
//   does not carry those links. Any other difference on that page fails like anywhere else.
//
// Rejected: building the header in portfolio-v2.js, one place to edit, at the cost of a menu that
// is absent without script and a page that shifts when it arrives.
const PAGE_CHROME_PARTS = [
  { name: 'header', pattern: /<header class="site-header">[\s\S]*?<\/header>/ },
  { name: 'truck strip', pattern: /<div class="loop-wrapper"[\s\S]*?<div class="wheels"><\/div>\s*<\/div>/ },
  { name: 'footer', pattern: /<footer class="site-footer">[\s\S]*?<\/footer>/ }
];
const AUTOPLAY_CHOICE = '<label><span>Autoplay</span><select data-autoplay-select aria-label="Play the film when idle"></select></label>';
const FOOTER_OWN_WORDS = /<h2>[^<]+<\/h2><p class="footer-note">[^<]+<\/p>/;
const ADMIN_MENU_LEAVES_OUT = '<a href="play/">Portfolio Drive</a><a href="kali/">Kali Box</a>';
// Only the home page shows the cat, so only its footer names the model she was made from. The model's licence, CC BY 4.0, asks for this: who made
// it, a link to it, that it was changed, and the licence.
const CAT_CREDIT = / Cat model based on <a href="https:\/\/sketchfab\.com\/3d-models\/[^"]+"[^>]*>Fripouille by guillaume\.bolis<\/a> \(<a href="https:\/\/creativecommons\.org\/licenses\/by\/4\.0\/"[^>]*>CC BY 4\.0<\/a>\)\./;

async function checkPageChrome() {
  const homeFile = resolve(repoRoot, 'index.html');
  const pages = [];
  for (const htmlFile of (await walkFiles(repoRoot)).filter((entry) => extname(entry) === '.html')) {
    const html = await readFile(htmlFile, 'utf8');
    if (html.includes('<header class="site-header">')) pages.push({ path: toDisplayPath(htmlFile), html });
  }
  const home = pages.find((page) => page.path === toDisplayPath(homeFile));
  if (!home || pages.length < 2) {
    failures.push(`The header and footer check found ${pages.length} page(s) carrying the site header${home ? '' : ' and index.html is not one of them'}, so it compared nothing.`);
    return;
  }

  // One part of one page, as text that only differs when the markup does.
  const partOf = (page, part) => {
    const found = page.html.match(part.pattern);
    if (!found) return null;
    const up = '../'.repeat(page.path.split('/').length - 1);
    let markup = found[0].replace(/\s+/g, ' ').replace(/> </g, '><').trim();
    if (up) markup = markup.split(`="${up}`).join('="');
    return markup;
  };

  for (const part of PAGE_CHROME_PARTS) {
    let homeMarkup = partOf(home, part);
    if (!homeMarkup) {
      failures.push(`index.html has no ${part.name} the header and footer check can read, so no page's ${part.name} was compared.`);
      continue;
    }
    if (part.name === 'footer' && !FOOTER_OWN_WORDS.test(homeMarkup)) {
      failures.push("index.html's footer no longer opens with a headline and a line under it, so the check cannot tell a page's own words from the shared footer.");
      continue;
    }
    if (part.name === 'footer') {
      if (!CAT_CREDIT.test(homeMarkup)) failures.push("index.html's footer no longer credits the model the cat was made from, with links to it and to its licence. The licence (CC BY 4.0) asks for that.");
      homeMarkup = homeMarkup.replace(CAT_CREDIT, '');
    }
    for (const page of pages) {
      if (page === home) continue;
      const isAdmin = page.path === 'admin.html';
      const isFilm = /<body[^>]*class="[^"]*\bfilm\b/.test(page.html);
      let markup = partOf(page, part);
      let expected = homeMarkup;
      if (!markup) {
        if (part.name === 'footer' && isAdmin) continue;
        failures.push(`${page.path} has no ${part.name}. Every page with the site header carries the same ${part.name} as index.html.`);
        continue;
      }
      if (part.name === 'header') {
        if (isFilm) markup = markup.replace(AUTOPLAY_CHOICE, '');
        if (isAdmin) expected = expected.split(ADMIN_MENU_LEAVES_OUT).join('');
      }
      if (part.name === 'footer') {
        if (!FOOTER_OWN_WORDS.test(markup)) {
          failures.push(`${page.path}'s footer does not open with a headline and a line under it, as every other page's does.`);
          continue;
        }
        markup = markup.replace(FOOTER_OWN_WORDS, '');
        expected = expected.replace(FOOTER_OWN_WORDS, '');
      }
      if (markup === expected) continue;
      let at = 0;
      while (at < markup.length && markup[at] === expected[at]) at++;
      const from = Math.max(0, at - 40);
      failures.push(`${page.path}'s ${part.name} differs from index.html's. Where index.html has "${expected.slice(from, at + 80) || 'nothing more'}", it has "${markup.slice(from, at + 80) || 'nothing more'}". A change to the ${part.name} has to be made on every page.`);
    }
  }
}

// Rows reach the visitor table through the visitor-proof edge function and no other way. The function
// is where the rate limit, the duplicate window and the salted hashes live, so anything that writes
// the table directly is a way round all three. Until 2026-12-16 there were two such ways: the
// database let anyone holding the public key insert rows, and the page did exactly that whenever
// the function refused it, the rate limit included.
//
// Read from the files, so it holds the repository and not the live database: a migration that was
// never applied passes here. Nothing in the repository can see the live database.
async function checkVisitorTableOneDoor() {
  // Scripts a browser runs. Reading the table (the admin page does) is fine; writing it is not.
  const scripts = [];
  for (const folder of ['assets/js', 'play-src/src/core']) {
    for (const entry of await readdir(resolve(repoRoot, folder), { withFileTypes: true })) {
      if (entry.isFile() && entry.name.endsWith('.js')) scripts.push(`${folder}/${entry.name}`);
    }
  }
  if (!scripts.includes('assets/js/visitor-proof.js')) {
    failures.push('The visitor table check did not find assets/js/visitor-proof.js among the scripts it reads, so it could not vouch for how a visit is recorded.');
  }
  for (const script of scripts) {
    const source = await readFile(resolve(repoRoot, script), 'utf8');
    if (/visitor_events["'`]\s*\)\s*\.\s*(insert|upsert|update|delete)\s*\(/.test(source) || /rest\/v1\/visitor_events/.test(source)) {
      failures.push(`${script} writes to visitor_events directly. Every row has to go through the visitor-proof edge function, which is where the rate limit and the hashing live.`);
    }
  }

  // The table's rules as the files leave them, in order: each create adds a policy, each drop removes it, and row level security, without
  // which no policy counts, is on or off as it was last set. Read in every way Postgres takes them: a name with or without quotes, the table
  // with or without "public.", and a policy that does not say what it is for, which is then for everything.
  const visitorTable = String.raw`(?:"?public"?\s*\.\s*)?"?visitor_events"?(?![\w$])`;
  const policyName = String.raw`("[^"]+"|[\w$]+)`;
  const statements = new RegExp([
    String.raw`drop\s+policy\s+(?:if\s+exists\s+)?${policyName}\s+on\s+${visitorTable}`,
    String.raw`create\s+policy\s+${policyName}\s+on\s+${visitorTable}([^;]*)`,
    String.raw`alter\s+table\s+(?:if\s+exists\s+)?(?:only\s+)?${visitorTable}([^;]*)`
  ].join('|'), 'gi');
  const rulesLeftBy = (sql) => {
    const open = new Set();
    let rowSecurity = false;
    const asStored = (written) => (written.startsWith('"') ? written.slice(1, -1) : written.toLowerCase());
    const withoutComments = sql.replace(/"[^"]*"|'[^']*'|\/\*[\s\S]*?\*\/|--[^\n]*/g, (part) => (/^["']/.test(part) ? part : ' '));
    for (const [, dropped, created, terms, change] of withoutComments.matchAll(statements)) {
      if (dropped) open.delete(asStored(dropped));
      if (created) {
        const action = terms.split(/\b(?:using|with\s+check)\b/i)[0].match(/\bfor\s+(\w+)/i)?.[1] ?? 'all';
        if (!/^select$/i.test(action)) open.add(asStored(created));
      }
      for (const [, setTo] of (change ?? '').matchAll(/\b(enable|disable)\s+row\s+level\s+security\b/gi)) rowSecurity = /^enable$/i.test(setTo);
    }
    return { open: [...open], rowSecurity };
  };
  const migrationFolder = resolve(repoRoot, 'supabase/migrations');
  const migrations = (await readdir(migrationFolder)).filter((name) => name.endsWith('.sql')).sort();
  let applied = '';
  for (const name of migrations) applied += await readFile(resolve(migrationFolder, name), 'utf8') + '\n';
  const schema = await readFile(resolve(repoRoot, 'supabase/schema.sql'), 'utf8');
  if (!/create\s+table[^;]*public\.visitor_events/i.test(applied) || !/create\s+table[^;]*public\.visitor_events/i.test(schema)) {
    failures.push('The visitor table check found no visitor_events table in supabase/migrations or supabase/schema.sql, so it read no policies and vouches for nothing.');
    return;
  }
  for (const [where, sql] of [['supabase/migrations, applied in order,', applied], ['supabase/schema.sql', schema]]) {
    const { open, rowSecurity } = rulesLeftBy(sql);
    for (const policy of open) {
      failures.push(`${where} leaves the policy "${policy}" letting a caller write to visitor_events directly. Only the visitor-proof edge function may write that table.`);
    }
    if (!rowSecurity) {
      failures.push(`${where} leaves row level security off on visitor_events, so no policy counts and anyone holding the public key can write that table. Turn it on: alter table public.visitor_events enable row level security.`);
    }
  }
}

// A theme's life rewrites the page while it is picked: headings split into words, marks and cats added, text nudged
// onto ruled lines. It must load only for themes that have one, never on a film page, and must give the page back
// exactly as it found it when the visitor picks another theme, or every theme after it inherits stray classes,
// styles and elements. Every theme has a life now, Professional included, so the page as written is read with
// theme-life.js blocked; then each theme is picked on the real page and its life stopped again, and the page must
// come back to that byte for byte. Once slowly, and once as somebody in a hurry does it, who has gone on before a
// theme's letters have arrived.
async function checkThemeLife(baseUrl) {
  const js = await readFile(resolve(repoRoot, 'assets/js/portfolio-v2.js'), 'utf8');
  const life = await readFile(resolve(repoRoot, 'assets/js/theme-life.js'), 'utf8');
  const listed = js.match(/const themesWithLife = new Set\(\[([^\]]*)\]\)/);
  const defined = life.match(/const lives = \{([^}]*)\}/);
  if (!listed || !defined) {
    failures.push('Could not read themesWithLife in assets/js/portfolio-v2.js or the lives list in assets/js/theme-life.js, so theme life was not checked.');
    return;
  }
  const withLife = [...listed[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  const lives = defined[1].split(',').map((name) => name.trim().split(':')[0].trim()).filter(Boolean);
  for (const theme of withLife) if (!lives.includes(theme)) failures.push(`portfolio-v2.js loads theme-life.js for "${theme}", but theme-life.js has no life for it.`);
  for (const theme of lives) if (!withLife.includes(theme)) failures.push(`theme-life.js has a life for "${theme}", but portfolio-v2.js never loads it for that theme (themesWithLife).`);
  if (withLife.length === 0) {
    failures.push('No theme is listed as having a life, neither in themesWithLife in assets/js/portfolio-v2.js nor in lives in assets/js/theme-life.js, so none was picked and nothing was checked.');
    return;
  }

  const browser = await launchTestBrowser('plain');
  const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
  async function open(path, theme, { blockLife = false, lettersLate = false } = {}) {
    const page = await browser.newPage();
    if (lettersLate) {
      await page.evaluateOnNewDocument(() => {
        const late = new Promise((arrive) => { window.lettersArrive = arrive; });
        Object.defineProperty(document.fonts, 'ready', { get: () => late });
      });
    }
    if (blockLife) {
      // Registered before guardPage, whose listener lets every same-site request through at once.
      await page.setRequestInterception(true);
      page.on('request', (request) => {
        if (!request.isInterceptResolutionHandled() && request.url().includes('theme-life.js')) request.abort();
      });
    }
    // The home page's house writes into the page as long as it runs: where each room's name hangs, how dark the page is behind the words. What a
    // theme's life leaves behind is looked for on the page without it.
    if (path === 'index.html') await refuseHouse(page);
    await guardPage(page, baseUrl);
    await page.setViewport({ width: 1440, height: 900 });
    const loaded = [];
    page.on('request', (request) => { if (request.url().includes('theme-life.js')) loaded.push(request.url()); });
    await page.evaluateOnNewDocument((value) => {
      localStorage.setItem('abdullah-portfolio-theme', value);
      localStorage.setItem('abdullah-portfolio-motion', 'full');
    }, theme);
    await page.goto(`${baseUrl}/${path}`, { waitUntil: 'load', timeout: 60000 });
    await sleep(1500);
    return { page, loaded };
  }
  const pick = (page, value) => page.evaluate((v) => {
    const select = document.querySelector('[data-theme-select]');
    select.value = v;
    select.dispatchEvent(new Event('change'));
  }, value);
  // The backdrop counts too: Forest slides its layers, and a layer left with so much as an empty style attribute is not
  // the page it was. It is read only before and after, never while a life runs: reading an element's HTML makes Chrome
  // write its pending inline style into the attribute, which hides exactly that leak.
  const snapshot = (page, withBackdrop = true) => page.evaluate((backdrop) => {
    return [document.body.className, document.querySelector('main').innerHTML, document.querySelector('.site-footer').innerHTML, document.querySelectorAll('body > :not(script)').length, backdrop ? (document.querySelector('.theme-backdrop') || {}).outerHTML : ''].join('\u0000');
  }, withBackdrop);
  const firstDifference = (a, b) => {
    let i = 0;
    while (i < a.length && a[i] === b[i]) i += 1;
    return `"${a.slice(Math.max(0, i - 60), i + 80).replace(/\s+/g, ' ')}" became "${b.slice(Math.max(0, i - 60), i + 80).replace(/\s+/g, ' ')}"`;
  };
  try {
    for (const path of ['index.html', 'projects.html']) {
      // The page as written: the same load with theme-life.js refused, so no life ever touched it.
      const written = await open(path, 'professional', { blockLife: true });
      const before = await snapshot(written.page);
      const beforeWithoutBackdrop = await snapshot(written.page, false);
      await written.page.close();
      const { page, loaded } = await open(path, 'professional');
      try {
        const professionalLives = withLife.includes('professional');
        if (professionalLives !== loaded.length > 0) failures.push(`/${path} ${loaded.length ? 'loaded' : 'did not load'} theme-life.js under Professional, which ${professionalLives ? 'has' : 'has no'} life.`);
        for (const theme of withLife) {
          await pick(page, theme);
          await sleep(2500);
          if (!loaded.length) failures.push(`/${path} did not load theme-life.js when ${theme} was picked.`);
          if (await snapshot(page, false) === beforeWithoutBackdrop) failures.push(`/${path} did not change at all when ${theme} was picked, so its life never started.`);
          // No theme of this name has a life, so the running one is stopped and nothing takes its place.
          await page.evaluate(() => { document.body.dataset.theme = 'no-life'; });
          await sleep(300);
          const after = await snapshot(page);
          if (after !== before) failures.push(`/${path} was not given back as it was after leaving ${theme}: ${firstDifference(before, after)}`);
        }
      } finally {
        await page.close();
      }
      const { page: hurried } = await open(path, 'professional', { lettersLate: true });
      try {
        for (const theme of withLife) {
          await pick(hurried, theme);
          await hurried.evaluate(async () => { for (let i = 0; i < 3; i += 1) await new Promise((done) => requestAnimationFrame(done)); document.body.dataset.theme = 'no-life'; });
        }
        await hurried.evaluate(() => window.lettersArrive());
        await sleep(2500);
        const after = await snapshot(hurried);
        if (after !== before) failures.push(`/${path} is not as it was after somebody went through all themes before their letters had arrived: ${firstDifference(before, after)}`);
      } finally {
        await hurried.close();
      }
    }
    for (const route of await filmRoutes()) {
      for (const theme of withLife) {
        const { page, loaded } = await open(route.slice(1), theme);
        if (loaded.length) failures.push(`${route} loaded theme-life.js under ${theme}. A film page keeps its own life.`);
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
}

// Film pages keep their own type under every theme (owner ruling 2026-10-23): a theme may change a film page's
// colours, surfaces, corners and vehicle, never its fonts, sizes, letter case or the marks it writes around words. Themes reach type through custom
// properties (--font-display, --font-controls, --label-case and others) that film.css pins or overrides, and a theme
// control added later could reach a film page silently. So every film page is typed in Professional and then in each
// other theme, and every heading, label, button and paragraph must come out identical.
//
// How a reading is known to have settled: taken every other frame, `steady` alike in a row, within `most`.
const FILM_TYPE_STEADY = { steady: 6, most: 120 };
async function checkFilmType(baseUrl) {
  const js = await readFile(resolve(repoRoot, 'assets/js/portfolio-v2.js'), 'utf8');
  const menu = js.match(/const themeOptions = \[([\s\S]*?)\];/);
  if (!menu) {
    failures.push('assets/js/portfolio-v2.js has no themeOptions list the film type check can read.');
    return;
  }
  const themes = [...menu[1].matchAll(/\["([^"]+)"/g)].map((m) => m[1]).filter((theme) => theme !== 'professional');
  if (themes.length === 0) {
    failures.push('The film type check read no theme besides Professional from themeOptions in assets/js/portfolio-v2.js, so it compared nothing.');
    return;
  }
  const browser = await launchTestBrowser('plain');
  async function typeOf(route, theme) {
    const page = await browser.newPage();
    try {
      await page.setViewport({ width: 1440, height: 900 });
      await page.evaluateOnNewDocument((value) => {
        localStorage.setItem('abdullah-portfolio-theme', value);
        localStorage.setItem('abdullah-portfolio-motion', 'off');
      }, theme);
      await openPage(page, `${baseUrl}${route}`);
      // The type is read once the page has stopped changing it, not at a fixed moment after the load.
      //
      // Two things change a film's type after the load. The 3D scene going live narrows the copy's column, and a heading
      // sized from that column (8cqi) shrinks with it: Cyber Sentinel's first heading goes from 51.2px to 46.16px. And
      // with motion off the site still gives every property a 0.001s transition, and a computed style read while one is
      // pending returns the value it started from. Read two frames after the load, the heading came back as 51.2px in
      // one theme and 46.16px in the next whenever a loaded machine let the scene arrive a frame apart, which failed a
      // page whose type was the same; and a theme's letter spacing of 21.6px read at the load instant came back as
      // Professional's -2.52px, which passed a page whose type was not.
      //
      // So: wait for the scene, then read every other frame until six readings in a row agree. A scene that never
      // comes is not waited out in silence: whether it was live goes back with the reading, and a theme read with the
      // scene in a different state from Professional's is reported as such.
      const live = await sceneGoesLive(page);
      const readType = () => page.evaluate(() => [...document.querySelectorAll('h1, h2, h3, p, .eyebrow, .nav-links a, .button, .filter-button, .style-toggle')].map((element) => {
        const style = getComputedStyle(element);
        const name = `${element.tagName.toLowerCase()}${element.className && typeof element.className === 'string' ? '.' + element.className.trim().split(/\s+/)[0] : ''} "${element.textContent.trim().slice(0, 30)}"`;
        // A theme may also write marks around a page's words (Cyber's prompt, # and brackets), and those must not reach a film either.
        return [name, style.fontFamily, style.fontSize, style.fontWeight, style.fontStyle, style.textTransform, style.letterSpacing, style.lineHeight, getComputedStyle(element, '::before').content, getComputedStyle(element, '::after').content].join(' | ');
      }));
      let lines = await readType();
      let agreed = 1;
      for (let reading = 1; reading < FILM_TYPE_STEADY.most && agreed < FILM_TYPE_STEADY.steady; reading++) {
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
        const next = await readType();
        agreed = next.length === lines.length && next.every((line, i) => line === lines[i]) ? agreed + 1 : 1;
        lines = next;
      }
      return { lines, live, steady: agreed >= FILM_TYPE_STEADY.steady };
    } finally {
      await page.close();
    }
  }
  try {
    for (const route of await filmRoutes()) {
      const base = await typeOf(route, 'professional');
      const professional = base.lines;
      if (!professional.length) {
        failures.push(`${route}: the film type check found no text to compare.`);
        continue;
      }
      if (!base.steady) {
        failures.push(`${route}: its type never held still under professional (${FILM_TYPE_STEADY.most} readings, no ${FILM_TYPE_STEADY.steady} in a row alike), so the film type check has nothing to compare the themes with.`);
        continue;
      }
      for (const theme of themes) {
        const read = await typeOf(route, theme);
        if (!read.steady) {
          failures.push(`${route}: its type never held still under ${theme} (${FILM_TYPE_STEADY.most} readings, no ${FILM_TYPE_STEADY.steady} in a row alike), so it could not be compared with Professional's.`);
          continue;
        }
        if (read.live !== base.live) {
          failures.push(`${route}: the 3D scene was ${base.live ? 'live' : 'not live'} under professional and ${read.live ? 'live' : 'not live'} under ${theme}, and the scene changes the copy's column, so the two were not compared. Run the check again; if it repeats, the scene is failing to start under one theme.`);
          continue;
        }
        const themed = read.lines;
        const index = professional.findIndex((line, i) => line !== themed[i]);
        if (index >= 0 || themed.length !== professional.length) {
          const at = index >= 0 ? index : Math.min(professional.length, themed.length);
          failures.push(`${route} sets its type differently under ${theme}: "${professional[at] || 'nothing'}" became "${themed[at] || 'nothing'}". Reset that theme control in body.film in assets/css/film.css.`);
        }
      }
    }
  } finally {
    await browser.close();
  }
}

// No page opens on a hole, or has one further down.
//
// The blocks of a page fade in as they come onto the screen (setupReveal in portfolio-v2.js), each once 16% of it is there. The CV is one block
// about four windows tall, so until 2026-12-25 its page opened with a title over nothing: for the first 160px of scroll in a 1440x900 window, for
// 400px in a small laptop's, and for good in that laptop's zoomed to 125%. Every check passed, because each of them scrolls a page or lays its
// blocks open before it reads it.
//
// So the pages are opened as a visitor opens them, in four windows, and gone down half a window at a time, and nothing with words in it may be
// invisible while it has BLANK_MOST of the window. A block that is let in at 16% of itself or of the window never comes near that.
const BLANK_WINDOWS = [[1440, 900], [1366, 657], [1280, 585], [1093, 525]];
const BLANK_MOST = 0.25;

// Given to the page. What is invisible at the place it stands at and has words in it, with its share of the window.
function readBlanks() {
  const under = document.querySelector('.site-header').getBoundingClientRect().bottom;
  const found = [];
  let seen = 0;
  const look = (el) => {
    const box = el.getBoundingClientRect();
    // Most of a page is off the screen. Something with no height of its own can still hold what is on it.
    if (box.height > 0 && (box.bottom <= under || box.top >= innerHeight)) return;
    const style = getComputedStyle(el);
    if (style.display === 'none') return;
    seen++;
    if (Number(style.opacity) > 0.05 && style.visibility !== 'hidden') {
      for (const child of el.children) look(child);
      return;
    }
    const words = el.textContent.trim().replace(/\s+/g, ' ').slice(0, 40);
    const tall = Math.min(innerHeight, box.bottom) - Math.max(under, box.top);
    const wide = Math.min(innerWidth, box.right) - Math.max(0, box.left);
    if (words && tall > 0 && wide > 0) found.push({ words, share: tall * wide / (innerWidth * innerHeight) });
  };
  look(document.querySelector('main'));
  return { found, seen };
}

async function checkNoPageOpensBlank(baseUrl) {
  const browser = await launchTestBrowser('plain');
  try {
    const page = await browser.newPage();
    for (const [width, height] of BLANK_WINDOWS) {
      await page.setViewport({ width, height, deviceScaleFactor: 1 });
      for (const route of ['/index.html', '/projects.html', '/cv.html', '/todo.html']) {
        await openPage(page, `${baseUrl}${route}`);
        // A block is either let in or not, and that is read; how it fades is not waited for.
        await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; }' });
        await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });
        const blank = [];
        let elements = 0;
        for (let down = 0, end = 1; down < end; down += Math.round(height / 2)) {
          end = await page.evaluate(async (to) => {
            window.scrollTo(0, to);
            // The browser tells the page what has come onto the screen in the frame after it has, and the page shows it in the next.
            for (let i = 0; i < 4; i++) await new Promise((done) => requestAnimationFrame(done));
            return document.documentElement.scrollHeight - innerHeight + 1;
          }, down);
          const { found, seen } = await page.evaluate(readBlanks);
          elements += seen;
          for (const { words, share } of found) if (share >= BLANK_MOST) blank.push(`${down === 0 ? 'as it opens' : `${down}px down`}, "${words}" with ${Math.round(share * 100)}% of the window`);
        }
        // The page's own main, and at least something in it.
        if (elements < 10) failures.push(`${route} gave the check for blank blocks ${elements} elements to look at in a ${width}x${height} window, so it measured nothing.`);
        if (blank.length > 0) {
          failures.push(`${route} leaves a hole in a ${width}x${height} window: ${blank.slice(0, 3).join('; ')}${blank.length > 3 ? `, and at ${blank.length - 3} more places` : ''}. What has that much of the screen has to be shown: see setupReveal in assets/js/portfolio-v2.js.`);
        }
      }
    }
  } finally {
    await browser.close();
  }
}

// Every theme must leave every page readable. A theme is a block of values, and nothing else tested what those values
// do to text: the drive link in the header was the theme's green on the pale header bar in every theme, about 1:1,
// until 2026-10-23, and the CV in Light was dark text on a sheet drawn dark for dark themes. This reads text the way a
// visitor meets it: each piece is measured against the pixels its own letters cover, found by capturing the screen
// with the words and again with them hidden, so gradients, pictures and veils behind the text all count.
// WCAG AA: 4.5:1, or 3:1 for large text. Motion and smooth scrolling are switched off so nothing moves between captures.
async function checkThemeContrast(baseUrl) {
  const js = await readFile(resolve(repoRoot, 'assets/js/portfolio-v2.js'), 'utf8');
  const menu = js.match(/const themeOptions = \[([\s\S]*?)\];/);
  const themes = menu ? [...menu[1].matchAll(/\[\s*"([^"]+)"\s*,/g)].map((m) => m[1]) : [];
  if (themes.length === 0) {
    failures.push('The theme contrast check could not read the theme list in assets/js/portfolio-v2.js, so it measured nothing.');
    return;
  }
  const pages = ['index.html', 'projects.html', 'cv.html', 'todo.html'];
  // What a reader must be able to read: menu links, buttons, filter buttons, body copy, card meta and labels.
  const selector = ['.nav-links a', '.button', '.filter-button', 'main p', '.work-meta span', '.eyebrow', 'main h1', 'main h2', 'main h3', '.tag', '.work-links .work-link'].join(', ');
  // Software drawing with a fixed colour profile, so two captures of one screen differ only where something changed.
  const browser = await launchTestBrowser('steady');
  try {
    for (const theme of themes) {
      let measured = 0;
      for (const pageName of pages) {
        const page = await browser.newPage();
        try {
          // The home page's words are read here on the page without its house, and over the house by checkHomeWordsRead.
          if (pageName === 'index.html') await refuseHouse(page);
          // Nothing leaves the local copy: no comments, no analytics, nothing outside this machine.
          await guardPage(page, baseUrl);
          await page.setViewport({ width: 1440, height: 900 });
          await page.evaluateOnNewDocument((value) => {
            localStorage.setItem('abdullah-portfolio-theme', value);
            localStorage.setItem('abdullah-portfolio-cursor', 'off');
            localStorage.setItem('abdullah-portfolio-motion', 'off');
          }, theme);
          await page.goto(`${baseUrl}/${pageName}`, { waitUntil: 'load', timeout: 60000 });
          await page.waitForNetworkIdle({ idleTime: 800, timeout: 15000 }).catch(() => {});
          await page.addStyleTag({ content: 'html { scroll-behavior: auto !important; } *, *::before, *::after { animation: none !important; transition: none !important; } canvas { visibility: hidden !important; } * { content-visibility: visible !important; }' });
          await page.evaluate(() => document.fonts.ready);
          // Comments and lazy pictures load as they scroll into view and push the page down when they do, so the
          // page is walked once to the bottom first and given its final shape before anything is measured.
          await page.evaluate(async () => {
            document.querySelectorAll('img[loading=lazy]').forEach((image) => { image.loading = 'eager'; });
            for (let y = 0; y < document.documentElement.scrollHeight; y += 400) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); }
            await Promise.all([...document.images].map((image) => image.complete ? null : new Promise((r) => { image.onload = image.onerror = r; })));
          });
          await page.waitForNetworkIdle({ idleTime: 1000, timeout: 20000 }).catch(() => {});
          const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
          // A screen at a time. The header is read at the top, where its bar is pale, and once after scrolling, where it is dark.
          for (let y = 0; y < pageHeight; y += 800) {
            await page.evaluate((top) => { window.scrollTo(0, top); window.dispatchEvent(new Event('scroll')); }, y);
            await new Promise((r) => setTimeout(r, 300));
            const items = await page.evaluate((sel, step) => {
              document.querySelectorAll('[data-contrast-probe]').forEach((el) => el.removeAttribute('data-contrast-probe'));
              const seen = [...document.querySelectorAll(sel)].filter((el) => {
                const r = el.getBoundingClientRect();
                const cs = getComputedStyle(el);
                if (!(r.width > 4 && r.height > 4 && r.top >= 0 && r.bottom <= innerHeight && cs.visibility !== 'hidden' && el.textContent.trim())) return false;
                // Only text a reader actually sees: fully opaque all the way up, and on top at its own centre.
                for (let e = el; e; e = e.parentElement) if (Number(getComputedStyle(e).opacity) < 0.99) return false;
                const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
                if (!hit || !(hit === el || el.contains(hit))) return false;
                // Only elements whose words are their own, so the colour read is the colour of the text.
                const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim().length;
                return own >= el.textContent.trim().length * 0.6;
              }).filter((el) => step === 0 || step === 800 || !el.closest('.site-header')).slice(0, 40);
              return seen.map((el) => {
                el.setAttribute('data-contrast-probe', '');
                const r = el.getBoundingClientRect();
                const cs = getComputedStyle(el);
                const size = parseFloat(cs.fontSize);
                return { text: el.textContent.trim().slice(0, 40), color: cs.color, large: size >= 24 || (Number(cs.fontWeight) >= 700 && size >= 18.66), box: { x: r.x, y: r.y, width: r.width, height: r.height } };
              });
            }, selector, y);
            if (items.length === 0) continue;
            const withText = await page.screenshot({ encoding: 'base64', captureBeyondViewport: false });
            await page.evaluate(() => document.querySelectorAll('[data-contrast-probe]').forEach((el) => [el, ...el.querySelectorAll('*')].forEach((e) => { e.style.setProperty('color', 'transparent', 'important'); e.style.setProperty('-webkit-text-fill-color', 'transparent', 'important'); e.style.setProperty('text-shadow', 'none', 'important'); })));
            const withoutText = await page.screenshot({ encoding: 'base64', captureBeyondViewport: false });
            await page.evaluate(() => document.querySelectorAll('[data-contrast-probe]').forEach((el) => [el, ...el.querySelectorAll('*')].forEach((e) => { e.style.removeProperty('color'); e.style.removeProperty('-webkit-text-fill-color'); e.style.removeProperty('text-shadow'); })));
            const ratios = await page.evaluate(async (a64, b64, list) => {
              const load = async (b) => { const i = new Image(); i.src = `data:image/png;base64,${b}`; await i.decode(); return i; };
              const [a, b] = await Promise.all([load(a64), load(b64)]);
              const lum = (r, g, bl) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(bl); };
              return list.map(({ color, box }) => {
                const w = Math.max(1, Math.round(box.width)), h = Math.max(1, Math.round(box.height));
                const read = (img) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(img, -Math.round(box.x), -Math.round(box.y)); return x.getImageData(0, 0, w, h).data; };
                const da = read(a), db = read(b);
                const m = color.match(/[\d.]+/g).map(Number);
                const alpha = m.length > 3 ? m[3] : 1;
                let br = 0, bg = 0, bb = 0, n = 0;
                for (let i = 0; i < da.length; i += 4) {
                  if (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]) > 30) { br += db[i]; bg += db[i + 1]; bb += db[i + 2]; n++; }
                }
                if (!n) return null;
                br /= n; bg /= n; bb /= n;
                const lt = lum(m[0] * alpha + br * (1 - alpha), m[1] * alpha + bg * (1 - alpha), m[2] * alpha + bb * (1 - alpha));
                const lb = lum(br, bg, bb);
                return (Math.max(lt, lb) + 0.05) / (Math.min(lt, lb) + 0.05);
              });
            }, withText, withoutText, items);
            items.forEach((item, i) => {
              const ratio = ratios[i];
              if (ratio === null) return;
              measured++;
              const need = item.large ? 3 : 4.5;
              if (ratio < need) failures.push(`In the ${theme} theme, "${item.text}" on ${pageName} (${Math.round(item.box.y + y)}px down) reads at ${ratio.toFixed(2)}:1 against what is behind it; it needs ${need}:1. Adjust that theme's values, not the page.`);
            });
          }
        } finally {
          await page.close();
        }
      }
      // A theme where nothing could be measured is a broken check, not a readable theme.
      if (measured < 100) failures.push(`The theme contrast check measured only ${measured} pieces of text in the ${theme} theme across ${pages.join(', ')}, so it cannot vouch for that theme.`);
    }
  } finally {
    await browser.close();
  }
}

// Keyboard, screen reader and reduced motion basics on the four main pages. Each of these was
// a real fault found by review on 2026-12-15 and none was visible to a mouse user on a default
// system, which is why nothing caught them: a focus ring nobody could see on the header's pale
// bar, labels no screen reader read out, a menu that marked the current page for the eye only,
// a button whose spoken name did not contain the words on it, motion that ignored the system's
// reduced motion setting until the page script had run, and two error messages that named the
// failure and not the next step.
async function checkKeyboardAndAssistive(baseUrl) {
  const browser = await launchTestBrowser('steady');
  try {
    await checkAssistiveBasics(browser, baseUrl);
    await checkReducedMotionBeforeScript(browser, baseUrl);
    await checkCommentFailureSaysWhatNext(browser, baseUrl);
    await checkFocusRing(browser, baseUrl);
  } finally {
    await browser.close();
  }
}

async function checkAssistiveBasics(browser, baseUrl) {
  const pages = ['index.html', 'projects.html', 'cv.html', 'todo.html'];
  for (const pageName of pages) {
    const page = await browser.newPage();
    try {
      await guardPage(page, baseUrl);
      await page.setViewport({ width: 1440, height: 900 });
      await page.goto(`${baseUrl}/${pageName}`, { waitUntil: 'load', timeout: 60000 });
      await page.waitForFunction(() => document.body.dataset.motion, { timeout: 15000 });
      const found = await page.evaluate(() => {
        const shown = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
        const words = (s) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
        return {
          // A label on a plain container is never read out: only a role makes it a named thing.
          unnamed: [...document.querySelectorAll('div[aria-label]:not([role]), span[aria-label]:not([role]), p[aria-label]:not([role])')].map((el) => el.getAttribute('aria-label')),
          // Someone using voice control says the words they can see, so the name has to contain them.
          mislabelled: [...document.querySelectorAll('a[aria-label], button[aria-label], summary[aria-label]')].filter(shown).filter((el) => { const text = words(el.innerText || ''); return text && !words(el.getAttribute('aria-label')).includes(text); }).map((el) => `"${(el.innerText || '').trim()}" is named "${el.getAttribute('aria-label')}"`),
          current: [...document.querySelectorAll('.nav-links a')].filter(shown).filter((a) => a.classList.contains('active')).map((a) => a.getAttribute('aria-current')),
        };
      });
      for (const label of found.unnamed) failures.push(`${pageName} labels a plain container "${label}" with aria-label but gives it no role, so a screen reader never says the label. Add role="group" (or the role it really has).`);
      for (const item of found.mislabelled) failures.push(`On ${pageName}, ${item}. The name must contain the words on screen, or voice control cannot press it.`);
      if (found.current.length !== 1 || found.current[0] !== 'page') failures.push(`On ${pageName} the menu marks the current page for the eye but not for a screen reader (aria-current read as ${JSON.stringify(found.current)}). setActiveNav in assets/js/portfolio-v2.js sets both.`);
    } finally {
      await page.close();
    }
  }
}

async function checkReducedMotionBeforeScript(browser, baseUrl) {
  // Three visitors on one page. The first two asked their system for less motion; the second
  // also has scripting off, which is how the page looks if its script ever fails. The third
  // asked for nothing and has to keep the eased scroll.
  const cases = [
    { name: 'a visitor who asked for less motion', reduce: true, script: true, smooth: false },
    { name: 'a visitor who asked for less motion, with the page script not running', reduce: true, script: false, smooth: false },
    { name: 'a visitor with no motion preference', reduce: false, script: true, smooth: true },
  ];
  for (const item of cases) {
    const page = await browser.newPage();
    try {
      await guardPage(page, baseUrl);
      await page.setViewport({ width: 1440, height: 900 });
      await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: item.reduce ? 'reduce' : 'no-preference' }]);
      await page.setJavaScriptEnabled(item.script);
      // The visitor's own saved Motion choice would outrank the system preference, so none is saved.
      await page.evaluateOnNewDocument(() => { localStorage.removeItem('abdullah-portfolio-motion'); });
      await page.goto(`${baseUrl}/projects.html`, { waitUntil: 'load', timeout: 60000 });
      if (item.script) await page.waitForFunction(() => document.body.dataset.motion, { timeout: 15000 });
      const seen = await page.evaluate(() => {
        const seconds = (value) => Math.max(...value.split(',').map((part) => part.trim().endsWith('ms') ? parseFloat(part) / 1000 : parseFloat(part)));
        const moving = [...document.querySelectorAll('.loop-wrapper *')].map((el) => getComputedStyle(el)).filter((cs) => cs.animationName !== 'none');
        return { scroll: getComputedStyle(document.documentElement).scrollBehavior, moving: moving.length, longest: moving.length ? Math.max(...moving.map((cs) => seconds(cs.animationDuration))) : 0 };
      });
      if ((seen.scroll === 'smooth') !== item.smooth) failures.push(`For ${item.name}, projects.html scrolls with "${seen.scroll}" where it should be "${item.smooth ? 'smooth' : 'auto'}". The rules are beside "html {" in assets/css/portfolio-v2.css.`);
      if (seen.moving === 0) failures.push(`For ${item.name}, the reduced motion check found no animated part in the truck strip on projects.html, so it could not tell whether motion stops.`);
      else if (item.reduce && seen.longest > 0.01) failures.push(`For ${item.name}, the truck strip on projects.html still animates for ${seen.longest}s. Motion has to stop from the system preference alone, before and without the page script.`);
      else if (!item.reduce && seen.longest <= 0.01) failures.push(`For ${item.name}, the truck strip on projects.html does not animate. The reduced motion fallback must not reach a visitor who did not ask for it.`);
    } finally {
      await page.close();
    }
  }
}

async function checkCommentFailureSaysWhatNext(browser, baseUrl) {
  // The checks reach nothing outside this machine, so here the comment server is always out of
  // reach: exactly the state these two messages exist for.
  const page = await browser.newPage();
  try {
    await guardPage(page, baseUrl);
    await page.setViewport({ width: 1440, height: 900 });
    await page.goto(`${baseUrl}/projects.html`, { waitUntil: 'load', timeout: 60000 });
    await page.evaluate(() => { const first = document.querySelector('details.work-comments'); first.open = true; first.scrollIntoView(); });
    try {
      await page.waitForFunction(() => document.querySelector('details.work-comments .comment-list')?.textContent.trim(), { timeout: 20000 });
    } catch (error) {
      if (error?.name !== 'TimeoutError') throw error;
      failures.push('The first comment thread on projects.html showed nothing within 20s of being opened with the server out of reach. It has to say comments are not loading.');
      return;
    }
    const loadText = await page.evaluate(() => document.querySelector('details.work-comments .comment-list').textContent.trim());
    if (!/not loading/i.test(loadText)) failures.push(`With the comment server out of reach, the thread on projects.html says "${loadText}". An outage must not read as an empty thread.`);
    else if (!/reload/i.test(loadText)) failures.push(`The message for comments that will not load, "${loadText}", does not tell the visitor what to do next.`);
    await page.type('details.work-comments input[name="author_name"]', 'Check');
    await page.type('details.work-comments textarea[name="body"]', 'A comment that cannot be sent.');
    await page.click('details.work-comments button[type="submit"]');
    await page.waitForFunction(() => { const t = document.querySelector('details.work-comments .comment-status').textContent; return t && !/^Posting/.test(t); }, { timeout: 20000 });
    const sent = await page.evaluate(() => ({ status: document.querySelector('details.work-comments .comment-status').textContent, kept: document.querySelector('details.work-comments textarea[name="body"]').value }));
    if (!/did not send/i.test(sent.status)) failures.push(`A comment posted with the server out of reach was answered with "${sent.status}". It was not saved, and the visitor has to be told so.`);
    else if (!/try again/i.test(sent.status)) failures.push(`The message for a comment that did not send, "${sent.status}", does not tell the visitor what to do next.`);
    if (sent.kept !== 'A comment that cannot be sent.') failures.push('After a comment failed to send, the box no longer holds what the visitor typed, while the message tells them it does.');
  } finally {
    await page.close();
  }
}

// Served in place of the Supabase library's CDN file. The checks reach nothing outside this
// machine, so the real library and the real project are both out of reach, and without a stand-in
// no check could tell a comment that was saved from one that was not. It answers the calls
// comments.js and admin.js make, keeps what it was sent on window.__sentToBackend, and waits
// window.__backendDelayMs before each answer. Lists and the session also wait for
// window.__backendHeld, a promise a check can hold the page's start-up with.
const STAND_IN_SUPABASE_LIBRARY = [
  'const answer = (value) => new Promise((resolve) => setTimeout(() => resolve(value), window.__backendDelayMs || 0));',
  'const held = (value) => Promise.resolve(window.__backendHeld).then(() => answer(value));',
  'const sent = (window.__sentToBackend = window.__sentToBackend || { comments: [], signIns: [] });',
  'function rows() {',
  '  const query = { then: (onDone, onFail) => held({ data: [], error: null, count: 0 }).then(onDone, onFail) };',
  '  for (const step of ["select", "eq", "order", "limit", "update"]) query[step] = () => query;',
  '  query.insert = (row) => { sent.comments.push(row); return answer({ error: null }); };',
  '  return query;',
  '}',
  'export function createClient() {',
  '  return {',
  '    from: () => rows(),',
  '    auth: {',
  '      getSession: () => held({ data: { session: null } }),',
  '      signInWithOtp: ({ email }) => { sent.signIns.push(email); return answer({ error: null }); },',
  '      signOut: () => answer({ error: null })',
  '    }',
  '  };',
  '}'
].join('\n');

// Opens a page that may load from the local copy and gets the stand-in library for the CDN's.
// While network.libraryDown is true the library request fails, as it does on a dropped connection.
async function openWithStandInBackend(browser, baseUrl, path, network, beforePageScripts) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });
  if (beforePageScripts) await page.evaluateOnNewDocument(beforePageScripts);
  await page.setRequestInterception(true);
  page.on('request', (request) => {
    if (request.isInterceptResolutionHandled()) return;
    const target = request.url();
    if (target === baseUrl || target.startsWith(`${baseUrl}/`) || /^(data|blob|about):/.test(target)) {
      request.continue();
    } else if (target.includes('/@supabase/supabase-js') && !network.libraryDown) {
      request.respond({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: STAND_IN_SUPABASE_LIBRARY });
    } else {
      request.abort('blockedbyclient');
    }
  });
  await page.goto(`${baseUrl}${path}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  return page;
}

// Four ways a visitor's comment or the owner's sign-in was lost with nothing on the page saying so,
// each reproduced on 2026-12-22 before it was fixed:
//   - a browser that refuses to save site data was told a comment that had been saved did not send,
//     with the text left in the box to be sent again;
//   - a browser that blocks site data got no answer at all to Post comment;
//   - one failed load of the library was kept as the answer, so every later post failed until a reload;
//   - the admin form had no handler until the health checks finished, so pressing its button in
//     those seconds reloaded the page with the typed address in the URL and sent no link.
async function checkCommentsAndSignInSurviveFaults(baseUrl) {
  const refuseWrites = () => {
    Storage.prototype.setItem = function refuse() { throw new DOMException('The quota has been exceeded.', 'QuotaExceededError'); };
  };
  const denyStorage = () => {
    Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Access is denied for this document.', 'SecurityError'); } });
  };
  const typed = 'A comment for the stand-in backend.';
  const openThread = async (page) => {
    await page.evaluate(() => document.querySelector('[data-comments]').scrollIntoView());
    await page.waitForFunction(() => document.querySelector('[data-comments] .comment-list')?.textContent.trim(), { timeout: 20000 });
  };
  const postComment = async (page) => {
    await page.type('[data-comments] input[name="author_name"]', 'Check');
    await page.type('[data-comments] textarea[name="body"]', typed);
    await page.click('[data-comments] button[type="submit"]');
    await page.waitForFunction(() => { const t = document.querySelector('[data-comments] .comment-status').textContent; return t && !/^Posting/.test(t); }, { timeout: 8000 }).catch(() => {});
    return page.evaluate(() => ({
      status: document.querySelector('[data-comments] .comment-status').textContent,
      saved: (window.__sentToBackend?.comments || []).length,
      kept: document.querySelector('[data-comments] textarea[name="body"]').value
    }));
  };
  const judgeComment = (when, result) => {
    if (result.saved !== 1) failures.push(`${when}, Post comment on the home page saved ${result.saved} comments and answered "${result.status}". The comment has to be sent once.`);
    else if (!/^Sent/.test(result.status)) failures.push(`${when}, a comment that was saved was answered with "${result.status}". The visitor is told it failed and sends it again.`);
    else if (result.kept) failures.push(`${when}, a comment was saved and the box still holds its text, ready to be sent twice.`);
  };

  const browser = await launchTestBrowser('plain');
  try {
    // The library case goes last: it is the one that can save the time of a post, and that time
    // would hold back the next case's post for 25 seconds.
    for (const [when, before] of [['In a browser that refuses to save site data', refuseWrites], ['In a browser that blocks site data', denyStorage]]) {
      const page = await openWithStandInBackend(browser, baseUrl, '/index.html', { libraryDown: false }, before);
      try {
        await openThread(page);
        judgeComment(when, await postComment(page));
      } finally {
        await page.close();
      }
    }

    const network = { libraryDown: true };
    const page = await openWithStandInBackend(browser, baseUrl, '/index.html', network);
    try {
      await openThread(page);
      const offline = await page.evaluate(() => document.querySelector('[data-comments] .comment-list').textContent.trim());
      if (!/not loading/i.test(offline)) {
        failures.push(`The comment check could not set up a failed library load: the thread says "${offline}" where it should say comments are not loading, so the retry was not tested.`);
      } else {
        network.libraryDown = false;
        judgeComment('After the comment library failed to load once and the network came back', await postComment(page));
      }
    } finally {
      await page.close();
    }

    const admin = await openWithStandInBackend(browser, baseUrl, '/admin.html', { libraryDown: false }, () => {
      window.__backendDelayMs = 200;
      window.__backendHeld = new Promise((letGo) => { window.__letBackendAnswer = letGo; });
    });
    try {
      await admin.waitForSelector('.health-state.is-checking', { timeout: 20000 });
      await admin.type('[data-admin-login] input[name="email"]', 'someone@example.com');
      const stillChecking = await admin.evaluate(() => Boolean(document.querySelector('.health-state.is-checking')));
      await admin.click('[data-admin-login] button[type="submit"]');
      await admin.waitForFunction(() => document.querySelector('[data-admin-status]')?.textContent || window.location.search, { timeout: 8000 }).catch(() => {});
      // The page goes on loading its comments and visitor rows after the health rows, and each has a message
      // of its own. The answer to the button has to be the one still standing when the last of them is done.
      await admin.evaluate(() => window.__letBackendAnswer?.());
      const settled = await admin.waitForFunction(() => /No visitor proof rows/.test(document.querySelector('[data-admin-visitor-stats]')?.textContent || ''), { timeout: 20000 }).then(() => true, () => false);
      await new Promise((resolveWait) => setTimeout(resolveWait, 500));
      const seen = await admin.evaluate(() => ({
        search: window.location.search,
        status: document.querySelector('[data-admin-status]')?.textContent || '',
        asked: (window.__sentToBackend?.signIns || []).length
      }));
      if (!stillChecking) failures.push('The admin sign-in check could not press the button while the health rows were still checking, so it did not test those seconds.');
      else if (seen.search.includes('email=')) failures.push('On admin.html, Send magic link pressed while the health rows were still checking reloaded the page with the typed address in the URL and asked for no link.');
      else if (!settled) failures.push('The admin sign-in check waited 20 s and admin.html never finished opening, so it cannot tell whether the answer to Send magic link stays on the page.');
      else if (seen.asked !== 1 || !/sign-in link/.test(seen.status)) failures.push(`On admin.html, Send magic link pressed while the health rows were still checking asked for ${seen.asked} links and answered "${seen.status}".`);
    } finally {
      await admin.close();
    }
  } finally {
    await browser.close();
  }
}

// The ring is every pixel that changes when the outline is hidden. Each is compared with the
// pixel that shows through in its place.
async function measureFocusRing(page) {
  const target = await page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body) return null;
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return { inHeader: Boolean(el.closest(".site-header")), text: (el.innerText || el.getAttribute("aria-label") || el.tagName).trim().slice(0, 30), box: { x: r.x, y: r.y, width: r.width, height: r.height }, reach: parseFloat(cs.outlineOffset) + parseFloat(cs.outlineWidth) };
  });
  // An item off the screen is measured, not skipped. Its ring changes no pixels, and that is the fault to report: the
  // keyboard is somewhere the visitor cannot see, such as a skip link that never comes into view.
  // One that has shrunk to nothing has no ring to measure, and says so.
  if (!target || target.box.width < 2) return target && { ...target, skipped: true };
  const withRing = await page.screenshot({ encoding: "base64", captureBeyondViewport: false });
  const hide = await page.addStyleTag({ content: "*:focus-visible { outline-color: transparent !important; }" });
  const withoutRing = await page.screenshot({ encoding: "base64", captureBeyondViewport: false });
  await hide.evaluate((node) => node.remove());
  const result = await page.evaluate(async (a64, b64, box, reach) => {
    const load = async (b) => { const i = new Image(); i.src = "data:image/png;base64," + b; await i.decode(); return i; };
    const [a, b] = await Promise.all([load(a64), load(b64)]);
    const pad = Math.ceil(reach) + 2;
    const x0 = Math.max(0, Math.floor(box.x) - pad), y0 = Math.max(0, Math.floor(box.y) - pad);
    const w = Math.ceil(box.width) + pad * 2, h = Math.ceil(box.height) + pad * 2;
    const read = (img) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.drawImage(img, -x0, -y0); return x.getImageData(0, 0, w, h).data; };
    const da = read(a), db = read(b);
    const lum = (r, g, bl) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(bl); };
    const ratios = [];
    for (let i = 0; i < da.length; i += 4) {
      if (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]) < 6) continue;
      const lr = lum(da[i], da[i + 1], da[i + 2]), lb = lum(db[i], db[i + 1], db[i + 2]);
      ratios.push((Math.max(lr, lb) + 0.05) / (Math.min(lr, lb) + 0.05));
    }
    ratios.sort((p, q) => p - q);
    // The median, so the anti-aliased corners of the ring do not decide the result.
    return { n: ratios.length, ratio: ratios.length ? ratios[Math.floor(ratios.length / 2)] : 0 };
  }, withRing, withoutRing, target.box, target.reach);
  return { ...target, ...result };
}


// The ring has to show at 3:1 against whatever is behind it, in every theme, on the header in
// both its states and on the page's own controls. It is measured from the drawn pixels, so a
// gradient bar, a clear bar and a panel are all judged by what the visitor would see.
async function checkFocusRing(browser, baseUrl) {
  const js = await readFile(resolve(repoRoot, 'assets/js/portfolio-v2.js'), 'utf8');
  const menu = js.match(/const themeOptions = \[([\s\S]*?)\];/);
  const themes = menu ? [...menu[1].matchAll(/\[\s*"([^"]+)"\s*,/g)].map((m) => m[1]) : [];
  if (themes.length === 0) {
    failures.push('The focus ring check could not read the theme list in assets/js/portfolio-v2.js, so it measured nothing.');
    return;
  }
  const pageName = 'projects.html';
  const judge = (theme, where, m) => {
    const label = `In the ${theme} theme, the keyboard focus ring on "${m.text}" (${where}, ${pageName})`;
    const perimeter = 2 * (m.box.width + m.box.height);
    if (m.skipped) failures.push(`${label} cannot be seen: what it goes round is ${m.box.width.toFixed(1)}px wide.`);
    else if (m.n < perimeter * 0.5) failures.push(`${label} changes only ${m.n} pixels, so it cannot be seen.`);
    else if (m.ratio < 3) failures.push(`${label} is ${m.ratio.toFixed(2)}:1 against what is behind it; it needs 3:1. The ring's colours are beside ":focus-visible" in assets/css/portfolio-v2.css.`);
  };
  for (const theme of themes) {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900 });
    await page.evaluateOnNewDocument((value) => {
      localStorage.setItem("abdullah-portfolio-theme", value);
      localStorage.setItem("abdullah-portfolio-cursor", "off");
      localStorage.setItem("abdullah-portfolio-motion", "off");
    }, theme);
    await guardPage(page, baseUrl);
      await page.goto(`${baseUrl}/${pageName}`, { waitUntil: 'load', timeout: 60000 });
    await page.addStyleTag({ content: "html { scroll-behavior: auto !important; } *, *::before, *::after { animation: none !important; transition: none !important; }" });
    await page.evaluate(() => document.fonts.ready);
    const counts = { top: 0, page: 0 };
    for (let presses = 0; presses < 18; presses++) {
      await page.keyboard.press("Tab");
      await new Promise((r) => setTimeout(r, 60));
      const first = await measureFocusRing(page);
      if (!first) continue;
      if (!first.inHeader) { counts.page++; judge(theme, "page", first); continue; }
      // A header control is measured twice: with the header as it is at the top of the page, and
      // as it is once the page has scrolled. Focus stays where it is while the page moves.
      const y = await page.evaluate(() => window.scrollY);
      await page.evaluate(() => { window.scrollTo(0, 0); window.dispatchEvent(new Event("scroll")); });
      await new Promise((r) => setTimeout(r, 120));
      const top = await measureFocusRing(page);
      counts.top++; judge(theme, "header at the top", top);
      await page.evaluate(() => { window.scrollTo(0, 400); window.dispatchEvent(new Event("scroll")); });
      await new Promise((r) => setTimeout(r, 120));
      const scrolledState = await page.evaluate(() => document.querySelector(".site-header").classList.contains("is-scrolled"));
      if (!scrolledState) failures.push(`${theme}: the header did not take its scrolled state at 400px, so that state was not measured.`);
      const after = await measureFocusRing(page);
      judge(theme, "header after scrolling", after);
      await page.evaluate((top0) => { window.scrollTo(0, top0); window.dispatchEvent(new Event("scroll")); }, y);
    }
    if (counts.top < 5 || counts.page < 5) failures.push(`${theme}: measured ${counts.top} header controls and ${counts.page} page controls, too few to vouch for it.`);
    await page.close();
  }
}

// The visitor counter has to stay silent in every browser npm test drives, and still count a real
// visitor. Three cases on the home page, each in a fresh browser, and each of the first two
// leaves exactly one of the counter's two rules able to keep it silent:
//   the local copy as served, in a browser that does not report automation, which is someone
//   previewing the site locally: only the host rule stands between it and a recorded visit;
//   the local copy presented as the published host, in an automated browser, which is a test
//   run against the live site: only the automation rule does;
//   the published host in a browser that does not report automation, which is how a visitor's
//   browser looks: the counter has to try.
// The third case is what tells silence because the rules work apart from silence because counting
// broke. It also proves the wait is long enough: if the counter ever waits longer than this check
// does, the third case fails rather than the first two passing for the wrong reason. guardPage
// refuses every request that leaves the local copy, so even the third case reaches nothing outside
// this machine.
//
// The counter waits 6s after the page loads, then up to 8s more for the browser to go idle.
const VISIT_COUNTER_WAIT_MS = 16000;

async function checkVisitCounting(baseUrl) {
  const config = await readFile(resolve(repoRoot, 'assets/js/site-config.js'), 'utf8');
  const endpoint = config.match(/visitorProofEndpoint:\s*"([^"]+)"/)?.[1];
  if (!endpoint) {
    failures.push('assets/js/site-config.js sets no visitorProofEndpoint, so the visitor counter check cannot tell whether a visit was sent.');
    return;
  }
  // The counter's one route, its edge function, and the table itself, which it must never write to
  // directly (checkVisitorTableOneDoor) but which would still be a visit recorded if it did.
  // Not the Supabase library itself, which the comments load from the same CDN.
  const isVisitRecord = (url) => url.startsWith(endpoint) || url.includes('/rest/v1/visitor_events');

  const cases = [
    { name: 'the local copy as served, in a browser that does not report automation', published: false, automated: false, expectVisit: false },
    { name: 'the local copy presented as the published host, in an automated browser', published: true, automated: true, expectVisit: false },
    { name: 'the local copy presented as the published host, in a browser that does not report automation', published: true, automated: false, expectVisit: true },
    // Reading window.localStorage throws where a browser blocks site data. The visit still counts: reproduced lost on 2026-12-22.
    { name: 'the local copy presented as the published host, in a browser that blocks site data and does not report automation', published: true, automated: false, storageDenied: true, expectVisit: true }
  ];

  for (const testCase of cases) {
    const browser = await launchTestBrowser('plain', testCase.automated ? [] : ['--disable-blink-features=AutomationControlled']);
    try {
      const page = await browser.newPage();
      if (testCase.published) {
        // site-config.js assigns window.PORTFOLIO_CONFIG. Catching that assignment points the
        // counter's host at wherever this copy is being served from, and changes nothing else.
        await page.evaluateOnNewDocument(() => {
          let held;
          Object.defineProperty(window, 'PORTFOLIO_CONFIG', {
            configurable: true,
            get: () => held,
            set: (value) => { held = { ...value, visitorProofHost: window.location.hostname }; }
          });
        });
      }
      if (testCase.storageDenied) {
        await page.evaluateOnNewDocument(() => {
          Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Access is denied for this document.', 'SecurityError'); } });
        });
      }
      await openPage(page, `${baseUrl}/`);
      const automated = await page.evaluate(() => navigator.webdriver === true);
      if (automated !== testCase.automated) {
        failures.push(`The visitor counter check could not set up ${testCase.name}: navigator.webdriver was ${automated}. Chrome has changed how it reports automation, so this check no longer tests what it says.`);
        continue;
      }
      const deadline = Date.now() + VISIT_COUNTER_WAIT_MS;
      while (Date.now() < deadline && !refusedRequests(page).some(isVisitRecord)) {
        await new Promise((resolveWait) => setTimeout(resolveWait, 250));
      }
      const tried = refusedRequests(page).some(isVisitRecord);
      if (tried && !testCase.expectVisit) {
        failures.push(`With ${testCase.name}, the visitor counter tried to record a visit. Test runs and local previews would be counted as visitors in the live data.`);
      }
      if (!tried && testCase.expectVisit) {
        failures.push(`With ${testCase.name}, the visitor counter never tried to record a visit within ${VISIT_COUNTER_WAIT_MS / 1000}s. Either real visitors are no longer counted, or the counter now waits longer than this check does.`);
      }
    } finally {
      await browser.close();
    }
  }
}

// The truck strip's mountain range is a repeating tile, and three files have to agree on its
// width for the loop to be invisible: the tile's own width in mountains.svg, the
// background-size in animations.css, and the distance the mtn keyframes travel. Before this
// they did not: a single non-repeating image slid 5350px in 20s, which left the strip with no
// mountain at all for seven seconds in every twenty, and cut the skyline off with a 55px
// vertical cliff at each of its own edges twice per pass.
//
// The artwork has to hold two properties as well, and neither is visible in a diff: the
// skyline has to match at the two tile edges, or the repeat shows a step, and it has to stay
// above the strip's own clip line, or the ground shows through a slit between two peaks.
async function checkTruckStripLoop() {
  const cssFile = resolve(repoRoot, 'assets/css/animations.css');
  const svgFile = resolve(repoRoot, 'assets/images/mountains.svg');
  if (!await fileExists(cssFile) || !await fileExists(svgFile)) {
    failures.push('The truck strip loop check needs assets/css/animations.css and assets/images/mountains.svg, and at least one of them is missing.');
    return;
  }

  const css = await readFile(cssFile, 'utf8');
  const rule = css.match(/\.mountain\s*\{([\s\S]*?)\}/);
  const keyframes = css.match(/@keyframes\s+mtn\s*\{([\s\S]*?)\}\s*\}/) || css.match(/@keyframes\s+mtn\s*\{([\s\S]*?)\n\}/);
  if (!rule || !keyframes) {
    failures.push('assets/css/animations.css no longer has both a .mountain rule and mtn keyframes, so the truck strip loop could not be checked.');
    return;
  }

  const size = rule[1].match(/background-size:\s*(\d+)px\s+(\d+)px/);
  const repeats = /background:[^;]*\brepeat-x\b/.test(rule[1]);
  const travel = keyframes[1].match(/translateX\(\s*-(\d+)px\s*\)/);
  const sits = rule[1].match(/bottom:\s*(-?\d+)px/);
  if (!size || !travel || !sits) {
    failures.push('assets/css/animations.css .mountain must set background-size in pixels, a bottom offset in pixels, and mtn must translateX a pixel distance, so that the tile width, the clip line and the travel can be compared.');
    return;
  }
  const tile = Number(size[1]);
  const tall = Number(size[2]);
  const clip = Math.max(0, -Number(sits[1]));

  if (!repeats) {
    failures.push('assets/css/animations.css .mountain does not repeat-x its background. A single tile runs out before the loop comes round, and the strip shows no mountain at all for part of every pass.');
  }
  if (Number(travel[1]) !== tile) {
    failures.push(`assets/css/animations.css moves the mountain range ${travel[1]}px per loop while its tile is ${tile}px wide. The travel has to be exactly one tile or the skyline jumps once per loop.`);
  }

  // The skyline the artwork actually draws, as the union of its triangles, with the copies one
  // tile either side that make the tile seamless.
  const svg = await readFile(svgFile, 'utf8');
  const box = svg.match(/viewBox="0 0 (\d+) (\d+)"/);
  if (!box || Number(box[1]) !== tile || Number(box[2]) !== tall) {
    failures.push(`assets/images/mountains.svg is ${box ? `${box[1]}x${box[2]}` : 'not on a 0 0 w h viewBox'} while animations.css draws it at ${tile}x${tall}. A scaled tile makes every measurement below meaningless.`);
    return;
  }
  const triangles = [...svg.matchAll(/points="([^"]+)"/g)]
    .map((match) => match[1].trim().split(/[\s,]+/).map(Number))
    .filter((n) => n.length === 6 && n[0] < n[2] && n[2] < n[4]);
  if (triangles.length < 3) {
    failures.push('assets/images/mountains.svg has fewer than three left-to-right triangles, so its skyline could not be read. Either the artwork changed shape or this check can no longer read it.');
    return;
  }
  // Where the artwork is actually painted, read from the file rather than assumed. What makes
  // the tile seamless is that each range is drawn again one tile to the left and one to the
  // right, and that is a <use x> per copy. Measuring the polygon list as if those copies were
  // always there would report a seamless tile however the file draws it.
  const uses = [...svg.matchAll(/<use\b[^>]*>/g)].map((tag) => Number((tag[0].match(/\sx="(-?\d+)"/) || [0, 0])[1]));
  const drawn = [...new Set(uses.length ? uses : [0])];
  if (uses.length && /<polygon/.test(svg.replace(/<defs>[\s\S]*<\/defs>/, ''))) {
    failures.push('assets/images/mountains.svg mixes polygons drawn directly with polygons drawn through <use>, and this check reads only one of those. Put every triangle in the defs block or this measurement is not describing the file.');
    return;
  }
  const topAt = (x) => {
    let top = tall;
    for (const [ax, ay, bx, by, cx, cy] of triangles) {
      for (const shift of drawn) {
        const a = ax + shift, b = bx + shift, c = cx + shift;
        if (x < a || x > c) continue;
        const y = x <= b ? ay + (x - a) / (b - a) * (by - ay) : by + (x - b) / (c - b) * (cy - by);
        if (y < top) top = y;
      }
    }
    return top;
  };
  let lowest = { height: Infinity, x: 0 };
  for (let x = 0; x < tile; x++) {
    const height = tall - topAt(x);
    if (height < lowest.height) lowest = { height, x };
  }
  // A tile edge that does not match its opposite edge is the vertical cliff, measured.
  const seam = Math.abs((tall - topAt(0)) - (tall - topAt(tile - 1)));
  if (seam > 2) {
    failures.push(`assets/images/mountains.svg is ${seam.toFixed(1)}px taller at one edge of the tile than the other, so every repeat shows a vertical step in the skyline. Draw each range again at -${tile} and +${tile} so what leaves one edge arrives at the other.`);
  }
  if (lowest.height <= clip + 4) {
    failures.push(`assets/images/mountains.svg drops to ${lowest.height.toFixed(1)}px at x=${lowest.x}, and animations.css hides the bottom ${clip}px of it. The range vanishes there and the ground line shows through a slit between two peaks.`);
  }
}

// Themes are declared on body[data-theme], so a custom property in film.css that aliases one
// must also live on body. A "var(--cyan)" written inside :root resolves against the :root default
// and freezes to a single colour in every theme, while still looking correct in whichever
// theme was used to build it. That has now happened twice: once to the scenery, once to the
// chapter accents. film.css keeps constants in :root and everything derived on body.film, and
// this enforces the split cheaply, without needing a browser.
// The same rule as checkNoChapterWordInCopy, read from the page after its scripts have run. The film's own controls are labelled
// by script (film.js), so the static check never saw them: "Play this chapter" and "Jump to a part of this chapter" were read out
// by screen readers on every film page until 2026-10-19. Both the labels the page carries on load and the labels the script can
// switch to later are read: the second from the script source, because a check cannot press every control into every state.
async function checkFilmNoChapterWordShown(baseUrl) {
  const routes = await filmRoutes();
  if (routes.length === 0) {
    failures.push('The check for the word chapter in scripted labels found no page carrying the film body class, so it read nothing.');
    return;
  }
  const word = /\bchapters?\b/i;
  for (const name of ['assets/js/film.js', 'assets/js/portfolio-v2.js']) {
    const source = resolve(repoRoot, name);
    if (!await fileExists(source)) continue;
    const js = await readFile(source, 'utf8');
    for (const match of js.matchAll(/setAttribute\(\s*["'](aria-label|title|alt)["']\s*,\s*["'`]([^"'`]*)["'`]/g)) {
      if (word.test(match[2])) failures.push(`${name} labels a control "${match[2]}" (${match[1]}), which a screen reader reads out. Name the page or the project, not the repository's word for it.`);
    }
  }
  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    for (const route of routes) {
      await openPage(page, `${baseUrl}${route}`);
      // Read once the film's own script has built and labelled its controls, and the scene is up. This used to ask openPage to wait
      // for the scene's measuring handle, which a page opened without ?scene-debug never publishes, so it sat out the full thirty
      // second timeout on every film: 120 of this check's 121 seconds. Read at this point and again thirty seconds after load, the
      // labels and text were the same list on all four films (2026-12-19).
      const built = await page.waitForFunction(() => Boolean(document.querySelector('.film-play') && document.querySelector('.film-act-nav')), { timeout: 15000 }).then(() => true, () => false);
      if (!built) {
        failures.push(`${route} had not built its play control and act rail fifteen seconds after loading, so its scripted labels could not be read.`);
        continue;
      }
      await page.waitForFunction(() => document.body.classList.contains('scene-live'), { timeout: 10000 }).catch(() => {});
      const shown = await page.evaluate(() => {
        const out = [];
        document.querySelectorAll('[aria-label], [alt], [title]').forEach((el) => {
          for (const name of ['aria-label', 'alt', 'title']) if (el.hasAttribute(name)) out.push(el.getAttribute(name));
        });
        out.push(...document.body.innerText.split('\n'));
        return out;
      });
      if (shown.length === 0) {
        failures.push(`${route} gave the check for the word chapter nothing to read, so the page was not checked.`);
        continue;
      }
      const hit = shown.find((t) => word.test(t || ''));
      if (hit) failures.push(`${route} shows the word "chapter" to a reader after its scripts run: "${hit.trim().slice(0, 80)}". Name the page or the project, not the repository's word for it.`);
    }
  } finally {
    await browser.close();
  }
}

async function checkFilmTokenScope() {
  const file = resolve(repoRoot, 'assets/css/film.css');
  if (!await fileExists(file)) {
    failures.push('assets/css/film.css is missing, so the check that no film token is frozen at :root read nothing.');
    return;
  }

  // Comments go first: the file's own comments talk about :root, and a rule must not be read
  // out of prose. A stylesheet with no :root rule at all has nothing that could freeze.
  const css = (await readFile(file, 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '');
  for (const rule of css.matchAll(/:root\s*\{([^}]*)\}/g)) {
    for (const match of rule[1].matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]*var\([^;]*)/gi)) {
      failures.push(
        `assets/css/film.css declares ${match[1]} in :root using ${match[2].trim()}; a token that aliases a theme value must be declared on body.film or it freezes to the :root default in every theme.`
      );
    }
  }
}

async function checkFilmActHandoff() {
  const cssFile = resolve(repoRoot, 'assets/css/film.css');
  const jsFile = resolve(repoRoot, 'assets/js/film.js');
  for (const file of [cssFile, jsFile]) {
    if (!await fileExists(file)) failures.push(`${toDisplayPath(file)} is missing, so the check of how film acts hand over read nothing.`);
  }
  if (!await fileExists(cssFile) || !await fileExists(jsFile)) return;

  const css = await readFile(cssFile, 'utf8');
  const js = await readFile(jsFile, 'utf8');

  // Two structural facts carry the handoff between chapter acts, and breaking either one is
  // invisible in a diff.
  //
  // This replaced an arithmetic check over three tuned numbers: how far the act wrappers
  // overlapped, how fast the outgoing copy faded, and how early the incoming copy arrived.
  // That check could only work while the copy's opacity was computed from scroll position,
  // and it passed a page with the title card and the next act printed on top of each other
  // once the copy started latching instead. The numbers are gone; these two facts are what
  // the page actually relies on now.

  // 1. Acts must not overlap. A negative margin between them puts two pinned screens in the
  //    same band, and with a latched reveal both are at full opacity there.
  const overlap = css.match(/\.act \+ \.act \{[^}]*margin-top:\s*-([0-9.]+)(vh|px|rem|em)/);
  if (overlap) {
    failures.push(
      `assets/css/film.css pulls chapter acts back over each other by ${overlap[1]}${overlap[2]}. Acts hand off by one pin scrolling away as the next climbs in; overlapping them puts two acts' copy in the same pixels, which the owner reported as the worst fault on the page.`
    );
  }

  // 2. The reveal must latch. It arrives once and is never taken off again: copy whose
  //    opacity or position is recomputed from scroll offset runs backwards when the reader
  //    scrolls back, and the text visibly twitches against the scrollbar.
  const latches = /classList\.add\(["']is-arrived["']\)/.test(js);
  const unlatches = /classList\.(remove|toggle)\(["']is-arrived["']/.test(js);
  if (!latches) {
    failures.push(
      'assets/js/film.js no longer adds the is-arrived class that reveals the copy in a chapter act, so either the reveal has been rewritten or it is dead. A reveal driven by a scroll-derived value instead of a latched class reverses when the reader scrolls back.'
    );
  }
  if (unlatches) {
    failures.push(
      'assets/js/film.js removes or toggles the is-arrived class. It must only ever be added: copy that has been shown to a reader has to stay shown, whatever they do with the wheel.'
    );
  }
}

// A chapter act is a pinned screen, and a sticky element taller than the viewport does not
// hold with its top at zero: it scrolls until its bottom is flush with the bottom of the
// screen, which puts its top above the fold and behind the fixed header. The reader sees a
// heading cut through the middle of its first line.
//
// Every page that carries the film body class, which is what makes a page a chapter.
async function filmRoutes() {
  const files = (await walkFiles(repoRoot)).filter((file) => extname(file) === '.html');
  const routes = [];
  for (const file of files) {
    const html = await readFile(file, 'utf8');
    if (!/<body[^>]*class="[^"]*\bfilm\b/.test(html)) continue;
    routes.push('/' + toDisplayPath(file));
  }
  return routes;
}

// Nothing static can catch this. It depends on how many lines the copy wraps to at the
// rendered type size, so it comes back the next time anyone lengthens a heading.
// The screens this is measured on. 1440x900 is the size every other measurement on this page
// uses; the other two are the laptop screens the chapter was failing on while it passed here.
// At 1366x768 the opening act ran 35px over and the problem act 71px, and at 1280x720 it was
// 67px and 115px, none of which a check that only ever looked at one height could see.
const FRAME_FIT_SIZES = [
  { width: 1440, height: 900 },
  { width: 1366, height: 768 },
  { width: 1280, height: 720 }
];

// Measured twice, because a chapter is two different pages. With the scene running the copy is
// held to a narrower reading column, so a heading that wraps to two lines in the plain page wraps
// to three beside the scene and pushes the rest of the frame under the bottom of the screen. This
// check measured only whichever state the page happened to be in when it looked, which was the
// plain one, and passed a first screen whose cards were cut off by the edge of the window.
//
// So each size is measured with the scene's scripts refused, which is the page a reader without
// WebGL gets, and again once the scene is running.
async function checkFilmFrameFit(baseUrl) {

  const routes = await filmRoutes();
  // Fail closed. A check that finds nothing to look at and reports success is
  // indistinguishable from a check that looked and found everything fine.
  if (routes.length === 0) {
    failures.push('The chapter frame fit check found no page carrying the film body class, so it measured nothing. Either the class was renamed or the check can no longer find the chapter pages.');
    return;
  }

  const browser = await launchTestBrowser('scene');
  try {
    const states = [
      { name: 'with the scene refused', live: false },
      { name: 'with the scene running', live: true }
    ];
    for (const state of states) {
      const page = await browser.newPage();
      let refusedScripts = 0;
      try {
        if (!state.live) {
          // Registered before the guard's own handler, which continues every local request: the
          // first handler to resolve a request wins, so this has to be the one that sees it first.
          await page.setRequestInterception(true);
          page.on('request', (request) => {
            if (!request.isInterceptResolutionHandled() && request.url().includes('/assets/js/scene/')) {
              refusedScripts++;
              request.abort('blockedbyclient');
            }
          });
        }
        for (const size of FRAME_FIT_SIZES) {
          await page.setViewport({ width: size.width, height: size.height, deviceScaleFactor: 1 });
          for (const route of routes) {
            await openPage(page, `${baseUrl}${route}`);
            if (!state.live) {
              // Proof that the scene was refused. A page that never asked for its scene's scripts, or was
              // given them anyway, would be measured as the plain page while being the other one.
              const running = await page.evaluate(() => document.body.classList.contains('scene-live'));
              if (refusedScripts === 0 || running) {
                failures.push(`${route} could not be loaded without its scene at ${size.width}x${size.height} (scene scripts refused: ${refusedScripts}, scene running: ${running}), so its plain frames could not be measured.`);
                continue;
              }
              refusedScripts = 0;
            } else if (!await sceneGoesLive(page)) {
              failures.push(`${route} never started its scene at ${size.width}x${size.height}, so its frames could not be measured with the scene running.`);
              continue;
            }
            const tall = await page.evaluate(() => {
              const pins = [...document.querySelectorAll('main > .act .act-pin')];
              return pins
                .map((pin, i) => ({ act: i + 1, over: Math.round(pin.getBoundingClientRect().height - window.innerHeight) }))
                .filter((row) => row.over > 1);
            });
            for (const row of tall) {
              failures.push(
                `${route} act ${row.act} needs ${row.over}px more than a ${size.width}x${size.height} screen is tall ${state.name}, so its pinned frame cannot hold with its top at the header line and the first line of its heading is cut off. Shorten the heading, or give that frame less to carry.`
              );
            }
          }
        }
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
}

// The widths this is measured at, and why these two. 1181 is the narrowest screen that still
// shows the rail and the running head, so it is where they come closest to the copy. 2560 is
// where the fault this catches was visible: the gutter is max(--film-inset, (100vw - --max)/2)
// and grows without limit, so chrome centred inside a container as wide as the gutter walked
// 340px in from the right edge of that screen while measuring 0px from the edge at 1440.
const EDGE_CHROME_SIZES = [
  { width: 1181, height: 800 },
  { width: 2560, height: 1440 }
];
// How far a piece of edge chrome may sit from the edge it is pinned to, as a share of the
// screen width. At 6% of 2560 it is already 154px in, which no reader would call an edge.
const EDGE_CHROME_SHARE = 0.06;
// How far the reading column's left edge may sit right of the wordmark's, in pixels. The two
// come from different rules and will never be to the pixel; 64 is about one indent, past which
// the eye stops reading them as one edge.
// How much of a piece of chrome's own rectangle has to change when it is hidden, before the
// page can be said to be drawing it. Low on purpose: a two pixel hairline inside the fourteen
// pixel letterbox bar changes a seventh of the bar's rectangle and that is the whole of it.
const CHROME_DRAWN_SHARE = 0.02;
const COLUMN_EDGE_DRIFT = 64;
// What film.js builds round every film, and how many of each. A piece that is no longer built leaves nothing to measure, so each is asked for.
const FILM_CHROME = { 'film-progress': 1, 'film-spine': 1, 'film-act-nav': 1, 'film-play': 1, 'film-bar': 2 };

async function checkFilmEdgeChrome(baseUrl) {
  const routes = await filmRoutes();
  if (routes.length === 0) {
    failures.push('The chapter edge chrome check found no page carrying the film body class, so it measured nothing.');
    return;
  }

  const browser = await launchTestBrowser('plain');
  try {
    const page = await browser.newPage();
    for (const size of EDGE_CHROME_SIZES) {
      await page.setViewport({ width: size.width, height: size.height, deviceScaleFactor: 1 });
      for (const route of routes) {
        await openPage(page, `${baseUrl}${route}`);
        // The copy scrolls under the header, so the header has to be opaque.
        //
        // It was 95% of the page's ground mixed with transparent, with a blur behind it, and
        // the chapter's own title read straight through it as the reader left the first act:
        // measured as a luma spread of 5.2 in a band of the bar carrying none of the bar's own
        // ink, against 1 to 2 for the room's dither. A blur softens what shows through; it does
        // not stop it.
        await page.evaluate(() => new Promise((done) => setTimeout(done, 400)));
        const seeThrough = await page.evaluate(() => {
          const bar = document.querySelector('.site-header');
          if (!bar) return 'missing';
          const background = getComputedStyle(bar).backgroundColor;
          let opacity = 1;
          for (let el = bar; el; el = el.parentElement) opacity *= Number(getComputedStyle(el).opacity);
          if (opacity < 0.999) return `${background} with an opacity of ${opacity}`;
          if (background === 'transparent') return background;
          // Two serialisations, and reading only the first is how this check passed a header
          // that was 95% opaque: a color-mix comes back as color(srgb r g b / a), not as rgba().
          const slash = background.lastIndexOf('/');
          const alpha = slash >= 0
            ? Number(background.slice(slash + 1, background.lastIndexOf(')')))
            : (background.startsWith('rgba') ? Number(background.slice(background.lastIndexOf(',') + 1, -1)) : 1);
          // Asked this way round, because an alpha that is no number, such as the word none, is not a solid one.
          return alpha >= 0.999 ? null : background;
        });
        // The running head is type a reader is meant to read, so it is held to the same 12px floor
        // as every label in the scene. It was 9.6px, the faintest type on the page, until a
        // review found it on 2026-10-05.
        const spine = await page.evaluate(() => {
          const el = document.querySelector('.film-spine span');
          if (!el || getComputedStyle(el.parentElement).display === 'none') return null;
          return parseFloat(getComputedStyle(el).fontSize);
        });
        if (spine !== null && spine < 12) {
          failures.push(`${route} sets its running head at ${spine}px at ${size.width}x${size.height}, floor 12px. It names the act a reader is in, and under 12px it is visible without being readable.`);
        }
        if (seeThrough === 'missing') {
          failures.push(`${route} has no site header, so the check that copy cannot read through it measured nothing.`);
        } else if (seeThrough) {
          failures.push(`${route} draws its fixed header at ${seeThrough}, which is not opaque. The page's own copy scrolls under that bar and reads through it.`);
        }
        const marks = await page.evaluate(() => {
          // The mark a reader sees, not the box it is positioned in. A container pinned to
          // the edge and as wide as the gutter measures 0px from the edge however far inside
          // it the dots actually sit, which is how this went unnoticed.
          const ink = (selector, from) => {
            const root = document.querySelector(selector);
            if (!root) return null;
            const inside = [...root.querySelectorAll('*')].filter((el) => el.childElementCount === 0);
            const marks = (inside.length ? inside : [root]).filter((el) => {
              const box = el.getBoundingClientRect();
              const style = getComputedStyle(el);
              return box.width >= 1 && box.height >= 1 && style.visibility !== 'hidden' && Number(style.opacity) > 0.05;
            });
            if (!marks.length) return null;
            return Math.min(...marks.map((el) => {
              const box = el.getBoundingClientRect();
              return from === 'right' ? innerWidth - box.right : box.left;
            }));
          };
          // The reading column against the page's own left edge. film.css says a reader should
          // be able to draw a straight line down the left edge of the page from the wordmark
          // to the footer, and a container capped at --max and centred cannot keep that: the
          // stage behind it is the whole viewport, so every pixel of leftover width becomes
          // dead screen on the left that the scene never grows on the right. Measured at 130px
          // in on a 1440 screen, 370px at 1920 and 1130px at 3440, against a wordmark that
          // stayed at 56px.
          const brand = document.querySelector('.site-nav .brand, .site-header .brand, header a');
          const column = document.querySelector('main .act .section-inner') || document.querySelector('main .section-inner');
          const straight = brand && column
            ? Math.round(column.getBoundingClientRect().left - brand.getBoundingClientRect().left)
            : null;
          return {
            'act rail': ink('.film-act-nav', 'right'),
            'running head': ink('.film-spine', 'left'),
            'play control': ink('.film-play', 'right'),
            straight
          };
        });
        const straight = marks.straight;
        delete marks.straight;
        if (straight === null) {
          failures.push(`${route} has no wordmark or no reading column that this check can find at ${size.width}x${size.height}, so the page's left edge could not be measured.`);
        } else if (straight > COLUMN_EDGE_DRIFT) {
          failures.push(
            `${route} sets its reading column ${straight}px right of the wordmark above it on a ${size.width}px screen, ceiling ${COLUMN_EDGE_DRIFT}px. A column centred inside a capped container walks inward as the window grows while the scene behind it stays full width, so the whole composition slides to one side and the other side goes dead. Anchor the container to the page inset instead of centring it.`
          );
        }
        // Fail closed. All three are built by film.js on every chapter page, so none of them
        // being measurable means the selectors moved, not that the page is fine.
        if (Object.values(marks).every((value) => value === null)) {
          failures.push(`${route} showed none of the act rail, running head or play control at ${size.width}x${size.height}, so nothing could be measured. Either film.js stopped building them or this check can no longer find them.`);
          continue;
        }
        for (const [name, value] of Object.entries(marks)) {
          if (value === null) continue;
          if (value / size.width > EDGE_CHROME_SHARE) {
            failures.push(
              `${route} puts the ${name} ${Math.round(value)}px from its own edge on a ${size.width}px screen, ${((value / size.width) * 100).toFixed(1)}% of the width against a ceiling of ${EDGE_CHROME_SHARE * 100}%. Edge chrome centred in a gutter walks toward the middle of the page as the window grows; pin it to the edge instead.`
            );
          }
        }

        // Every piece of chrome the film builds actually changes the pixels where it is.
        //
        // The progress indicator was built, positioned, given the act's colour and updated on
        // every scroll, and no reader ever saw it: it sits at the bottom edge of the header at
        // z-index 25 and the top letterbox bar sits at the same place, 14px of the page's own
        // ground, at 26. Every check the page had asked whether a thing existed and where its
        // box was. None asked whether it reached the reader.
        //
        // Measured by hiding one piece at a time and comparing only its own rectangle, so a
        // piece that is drawn but identical to what is behind it fails and a piece that merely
        // moved the layout does not. visibility, not display: the film reads the acts' own
        // rects to drive the camera.
        const shotOf = async () => page.screenshot({ encoding: 'base64' });
        const differsInside = (a, b, rect) => page.evaluate(async ([one, two, box]) => {
          const read = async (data) => {
            const img = new Image();
            img.src = 'data:image/png;base64,' + data;
            await img.decode();
            const canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            ctx.drawImage(img, 0, 0);
            return { px: ctx.getImageData(0, 0, canvas.width, canvas.height).data, w: canvas.width, h: canvas.height };
          };
          const first = await read(one);
          const second = await read(two);
          const x0 = Math.max(0, Math.floor(box[0]));
          const y0 = Math.max(0, Math.floor(box[1]));
          const x1 = Math.min(first.w - 1, Math.ceil(box[2]));
          const y1 = Math.min(first.h - 1, Math.ceil(box[3]));
          let moved = 0;
          let total = 0;
          for (let y = y0; y <= y1; y++) {
            for (let x = x0; x <= x1; x++) {
              const i = (y * first.w + x) * 4;
              total++;
              const d = Math.abs(first.px[i] - second.px[i]) + Math.abs(first.px[i + 1] - second.px[i + 1]) + Math.abs(first.px[i + 2] - second.px[i + 2]);
              if (d > 8) moved++;
            }
          }
          return total > 0 ? moved / total : 0;
        }, [a, b, rect]);

        // Partway through the film, so anything whose size tracks the scroll is not at zero.
        await page.evaluate(() => {
          document.documentElement.style.scrollBehavior = 'auto';
          window.scrollTo(0, Math.round(document.documentElement.scrollHeight * 0.5));
        });
        // Until the progress bar has caught up with the scroll, not for a fixed time. It is set
        // from an animation frame after the scroll, and a load can land the scroll in a long
        // first frame: 3 loads in 9 took over a second under a throttled CPU, on code from before
        // 2026-10-05, and a fixed 600ms failed two CI runs in four that way. A bar that never
        // gets a width still fails below, with the same message.
        try {
          await page.waitForFunction(() => {
            const bar = document.querySelector('.film-progress');
            return !bar || bar.getBoundingClientRect().width >= 1;
          }, { timeout: PAGE_PATIENCE_MS });
        } catch (error) {
          if (error?.name !== 'TimeoutError') throw error;
        }
        const pieces = await page.evaluate((selector) => [...document.querySelectorAll(selector)]
          .map((el, i) => {
            el.dataset.filmChromeId = String(i);
            const rect = el.getBoundingClientRect();
            return {
              id: String(i),
              name: el.className.split(' ').find((c) => c.startsWith('film-')) || el.tagName.toLowerCase(),
              rect: [rect.left, rect.top, rect.right, rect.bottom],
              width: rect.width,
              height: rect.height
            };
          }), Object.keys(FILM_CHROME).map((name) => `.${name}`).join(', '));
        for (const [name, asked] of Object.entries(FILM_CHROME)) {
          const built = pieces.filter((piece) => piece.name === name).length;
          if (built < asked) failures.push(`${route} is missing its ${name} at ${size.width}x${size.height}: ${built} of ${asked} there. film.js builds it on every film page.`);
        }
        const withAll = await shotOf();
        for (const piece of pieces) {
          if (piece.width < 1 || piece.height < 1) {
            failures.push(`${route} draws its ${piece.name} at ${Math.round(piece.width)}x${Math.round(piece.height)} halfway through the film, so there is nothing of it on screen.`);
            continue;
          }
          await page.evaluate((id) => {
            document.querySelector(`[data-film-chrome-id="${id}"]`).style.visibility = 'hidden';
          }, piece.id);
          const without = await shotOf();
          await page.evaluate((id) => {
            document.querySelector(`[data-film-chrome-id="${id}"]`).style.visibility = '';
          }, piece.id);
          const share = await differsInside(withAll, without, piece.rect);
          if (share < CHROME_DRAWN_SHARE) {
            failures.push(
              `${route} builds a ${piece.name} halfway through the film that changes ${(share * 100).toFixed(1)}% of its own ${Math.round(piece.width)}x${Math.round(piece.height)} rectangle, floor ${CHROME_DRAWN_SHARE * 100}%. It is positioned, coloured and updated, and nothing of it reaches the reader: something is painted over it.`
            );
          }
        }
        await page.evaluate(() => {
          document.querySelectorAll('[data-film-chrome-id]').forEach((el) => { delete el.dataset.filmChromeId; });
          window.scrollTo(0, 0);
        });
      }
    }
  } finally {
    await browser.close();
  }
}

// How much of the frame the chapter's closing set must fill at the last frame of its act.
//
// The closing act is the only one the camera does not fly through, so size is the only way it
// can read as arrived at rather than watched from across the room. It was measured at 17.6% of
// the frame, its biggest, at the final sample of the act, while the three acts before it
// reached 96%, 100% and 52%. A quarter is the line below which it is a detail in a room.
const CLOSING_SET_SHARE = 0.25;
// How far outside the frame a set that declares itself contained may reach, as a share of the
// frame's width. A contained set is one whose surfaces the reader is meant to read, and a
// screen with its top row of text past the edge is not readable. Not zero, because the pointer
// moves the camera a little and the margin that allows for is the engine's business.
const CONTAINED_SPILL = 0.02;
// How faded the scene may be on the last frame of the closing act. The scene fades out as the chapter's last act leaves the
// screen, and the fade once started 1.4 screens out, inside the last act's own pinned scroll: the frame a chapter ends on was
// drawn at 71% strength, its dimmest. Not 1, because the value is written to three decimals.
const CLOSING_FULL_STRENGTH = 0.99;

// The closing set is big enough to be the subject, and a contained one is whole.
//
// Both numbers come out of the engine's own docking arithmetic, which is easy to get wrong in a
// way nothing on the page complains about: the standoff that keeps a set inside the frame was
// measured from the camera's own x while the camera was already turned towards the set, and
// against the middle of the set rather than its near face. The first cost the closing act half
// its size, the second called a subject contained while its near corners were a fifth outside
// the frame.
async function checkFilmClosingSet(baseUrl) {

  const routes = await filmRoutes();
  if (routes.length === 0) {
    failures.push('The chapter closing set check found no page carrying the film body class, so it measured nothing. Either the class was renamed or the check can no longer find the chapter pages.');
    return;
  }

  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    for (const route of routes) {
      await openPage(page, `${baseUrl}${route}?still&scene-debug`, { scene: true });
      await page.evaluate(() => new Promise((done) => setTimeout(done, 1800)));
      const published = await page.evaluate(() => Boolean(window.chapterFilm));
      if (!published) {
        failures.push(`${route} did not publish its scene through ?scene-debug, so the closing set could not be measured. A chapter page has to keep that seam for this check to mean anything.`);
        continue;
      }
      const end = await page.evaluate(() => {
        const acts = [...document.querySelectorAll('main > .act')];
        const last = acts[acts.length - 1];
        if (!last) return null;
        const top = Math.round(last.getBoundingClientRect().top + window.scrollY);
        const span = Number(last.dataset.stationSpan) || Math.round(last.getBoundingClientRect().height);
        return top + span;
      });
      if (end === null) {
        failures.push(`${route} carries the film body class but has no acts, so there is no closing set to measure.`);
        continue;
      }
      await page.evaluate((to) => window.scrollTo(0, to), end);
      await settleFrozenFilm(page);
      const shot = await page.evaluate(() => {
        const film = window.chapterFilm;
        const camera = film.camera;
        const station = film.stations[film.stations.length - 1];
        let min = null;
        let max = null;
        station.group.updateMatrixWorld(true);
        station.group.traverse((node) => {
          if (!node.isMesh && !node.isLine && !node.isLineSegments && !node.isPoints) return;
          // Dust, glow and captions are the room, not the subject, and they are authored to
          // run past the frame on purpose.
          for (let p = node; p && p !== station.group.parent; p = p.parent) {
            if (p.userData && (p.userData.ambient || p.userData.caption)) return;
          }
          if (!node.geometry) return;
          if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
          const bb = node.geometry.boundingBox;
          node.updateWorldMatrix(true, false);
          for (let c = 0; c < 8; c++) {
            const v = bb.min.clone();
            if (c & 1) v.x = bb.max.x;
            if (c & 2) v.y = bb.max.y;
            if (c & 4) v.z = bb.max.z;
            v.applyMatrix4(node.matrixWorld);
            if (!min) { min = v.clone(); max = v.clone(); } else { min.min(v); max.max(v); }
          }
        });
        if (!min) return null;
        let x0 = Infinity;
        let y0 = Infinity;
        let x1 = -Infinity;
        let y1 = -Infinity;
        for (let c = 0; c < 8; c++) {
          const v = min.clone();
          if (c & 1) v.x = max.x;
          if (c & 2) v.y = max.y;
          if (c & 4) v.z = max.z;
          // A corner behind the camera projects to nonsense, so say so rather than measure it.
          if (v.clone().applyMatrix4(camera.matrixWorldInverse).z > -0.1) return { behind: true };
          v.project(camera);
          x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x);
          y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y);
        }
        const width = Math.max(0, Math.min(1, x1) - Math.max(-1, x0)) / 2;
        const height = Math.max(0, Math.min(1, y1) - Math.max(-1, y0)) / 2;
        return {
          behind: false,
          contained: Boolean(station.contained),
          share: width * height,
          spill: Math.max(0, -1 - x0, x1 - 1, -1 - y0, y1 - 1) / 2
        };
      });
      if (!shot) {
        failures.push(`${route} closing set has nothing in it that is not dust or a caption, so the chapter ends on an empty room.`);
        continue;
      }
      if (shot.behind) {
        failures.push(`${route} ends with part of its closing set behind the camera, so the chapter closes on a room the reader has already flown through.`);
        continue;
      }
      if (shot.share < CLOSING_SET_SHARE) {
        failures.push(
          `${route} closing set fills ${(shot.share * 100).toFixed(1)}% of the last frame of its act, floor ${CLOSING_SET_SHARE * 100}%. The chapter ends on a subject the reader watches from across the room instead of one they arrived at.`
        );
      }
      if (shot.contained && shot.spill > CONTAINED_SPILL) {
        failures.push(
          `${route} closing set says it is contained but ${(shot.spill * 100).toFixed(1)}% of the frame's width of it is outside the frame, ceiling ${CONTAINED_SPILL * 100}%. Its surfaces are what the reader is meant to read, and the engine's standoff is not keeping them whole.`
        );
      }
      const strength = await page.evaluate(() => {
        const canvas = document.getElementById('chapter-scene');
        return canvas ? Number(getComputedStyle(canvas).opacity) : null;
      });
      if (strength === null) {
        failures.push(`${route} has no #chapter-scene canvas, so how strongly its closing frame is drawn could not be measured.`);
      } else if (strength < CLOSING_FULL_STRENGTH) {
        failures.push(
          `${route} draws the last frame of its closing act at ${(strength * 100).toFixed(0)}% strength, floor ${CLOSING_FULL_STRENGTH * 100}%. The scene has started fading out while the act is still pinned, so the chapter ends on its dimmest frame. Start the fade where the last act lets go of the screen.`
        );
      }
    }
  } finally {
    await browser.close();
  }
}

// Where in each act to look. The first three are inside the hold, where the camera is parked in
// front of its own set and a reader is stationary in front of it. The fourth is the transit,
// where the camera has left this set and the next one is still ahead: the frame still carries
// this act's words, so it is still a frame a reader stops on.
const FRAMING_DEPTHS = [0, 0.2, 0.45, 0.7];
// Up and down the frame, only the hold is judged. A set leaving the frame during a flight is
// the flight, and the engine's own note says so.
const FRAMING_HOLD = 0.45;
// Where the subject's middle may sit, as a share of the frame measured from the top. Half is
// the neutral answer and a third down is the cinematographic one, so the band runs from a third
// to a little below the middle.
const SUBJECT_BAND = [0.35, 0.62];
// How far that middle may move across the reading window. This is the one that matters: every
// act's opening frame was already right and none of them stayed right, because each set's move
// descends the camera through its act while the camera aimed at a height derived from its own.
// Six per cent of the frame is 54 pixels at 900 high.
const SUBJECT_DRIFT = 0.06;
// Within this much of an edge, the subject's middle stops meaning anything: what is measured
// then is the middle of the part still in shot, and that moves when the subject grows as
// readily as when the composition does. A subject this close to one edge is judged on the
// other one instead.
const SUBJECT_EDGE = 0.06;
// How much of the frame may be empty on the side away from the edge the subject is running off.
// A set filling the frame and running off the top is a camera that has arrived. A set running
// off the top with half the frame empty underneath is a camera aiming at itself, which is what
// act three did for the whole second half of its hold.
const SUBJECT_OVERRUN = 0.2;
// Acts the owner has ruled may move their set in the frame while they are read, because the act is a camera tour of its set. Not a
// lowered floor: each act keeps a ceiling of its own, set a little above what was measured when the ruling was made, so it still fails
// if the act gets worse than what was looked at and accepted, and every run prints what it measured as a warning.
const FRAMING_TOURS = {
  // Act one goes from the whole desk to the laptop, to the targets and to Kali. Measured on 2026-12-24: at 45%, before the laptop, its things
  // stand 0.09 higher in the frame than at the opening. It never runs off an edge, so its overrun ceiling is the shared one.
  '/chapters/offensive-security-home-lab.html': {
    1: { ruling: 'act one tours the desk, owner ruling 2026-10-18', drift: 0.12, overrun: SUBJECT_OVERRUN }
  },
  // Act four, measured on 2026-12-24: at 45% the camera has leaned in on the top of the 98, to show that it stands half a slip over the line.
  // The stack runs off the bottom with 48% of the frame over it, where the program's page is and not an empty room. Owner ruling that day.
  '/chapters/linear-regression.html': {
    4: { ruling: 'act four leans in on the top of the 98, owner ruling 2026-12-24', drift: 0.06, overrun: 0.5 }
  }
};
// Across the frame, how much wider the dead band at one edge may be than the dead band at the
// other, counting both the scene and the page's own words. A set is not meant to be centred:
// the copy takes one side of the frame and the set stands in the lane beside it. What this
// catches is a frame where content runs to one edge and a fifth of the screen at the other has
// nothing in it at all, which is a composition made for a reader sitting off to one side.
const EDGE_IMBALANCE = 0.12;

// Where each act's set sits in the frame, across it and up and down it.
//
// It exists because nothing measured the second of those. Eighteen deterministic sweeps and
// five gates all measured the horizontal axis, because the complaint they were written for was
// that everything leaned right; the owner then found a set floating at the top of the frame
// with the space beneath it empty and no number in this repository could report it.
//
// Measured from pixels rather than from the geometry's bounding boxes, and the difference is
// not academic: the two disagree by up to 0.13 of the frame on this page, because a box around
// a sparse wireframe reaches further than anything drawn inside it, and a material at three per
// cent opacity has a bounding box and no pixels. The question is where the set appears, so the
// answer has to come from what was drawn.
async function checkFilmSetFraming(baseUrl) {

  const routes = await filmRoutes();
  if (routes.length === 0) {
    failures.push('The chapter set framing check found no page carrying the film body class, so it measured nothing. Either the class was renamed or the check can no longer find the chapter pages.');
    return;
  }

  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    // One size. The field of view is vertical, so how much of a set fits up and down the frame
    // does not change with the width of the window, and the widest screen is not the one with
    // the least margin across it either: the fault this caught at 1440 read 16% against a 12%
    // ceiling, and 20% at 1920 and 2560.
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    for (const route of routes) {
      await openPage(page, `${baseUrl}${route}?still&scene-debug`, { scene: true });
      await page.evaluate(() => new Promise((done) => setTimeout(done, 1800)));
      const seam = await page.evaluate(() => Boolean(window.chapterFilm)
        && typeof window.chapterFilm.pause === 'function'
        && typeof window.chapterFilm.render === 'function'
        && typeof window.chapterFilm.resume === 'function');
      if (!seam) {
        failures.push(`${route} did not publish a scene that can be held still through ?scene-debug, so where its sets sit in the frame could not be measured. A chapter page has to keep that seam for this check to mean anything.`);
        continue;
      }
      const bands = await page.evaluate(() => [...document.querySelectorAll('main > .act')].map((act, i) => ({
        act: i + 1,
        top: Math.round(act.getBoundingClientRect().top + window.scrollY),
        span: Number(act.dataset.stationSpan) || Math.round(act.getBoundingClientRect().height)
      })));
      if (bands.length === 0) {
        failures.push(`${route} carries the film body class but has no acts, so there are no sets to measure.`);
        continue;
      }

      // One layer at a time, by visibility rather than by display: the engine drives the camera
      // off the acts' own rects, and taking them out of layout would move the camera while it
      // is being measured. Only main counts as the page's own words. The site header's nav sits
      // in the right half of every frame at the same brightness as a heading, and counting it
      // reads the copy's weight as right of centre on a screen where the text is left of it.
      const showOnly = (layer) => page.evaluate((which) => {
        for (const el of document.body.children) {
          if (el.tagName === 'SCRIPT') continue;
          const isCanvas = el.tagName === 'CANVAS' || el.querySelector('canvas');
          const isMain = el.tagName === 'MAIN';
          el.style.visibility = (which === 'scene' ? isCanvas : isMain) ? '' : 'hidden';
        }
        document.querySelectorAll('*').forEach((el) => {
          if (getComputedStyle(el).position === 'fixed' && el.tagName !== 'CANVAS') el.style.visibility = 'hidden';
        });
      }, layer);

      for (const band of bands) {
        let opened = null;
        for (const depth of FRAMING_DEPTHS) {
          await page.evaluate((to) => window.scrollTo(0, to), Math.round(band.top + band.span * depth));
          await settleFrozenFilm(page);
          // The film has to be held still before anything is hidden. Its loop writes each
          // station group's visibility every frame and each set's update writes visibility on
          // its own parts, so with it running anything hidden here is drawn again before the
          // shot is taken.
          await page.evaluate(() => window.chapterFilm.pause());
          const draw = (mode) => page.evaluate(([i, what]) => {
            window.chapterFilm.stations.forEach((station, si) => {
              station.group.traverse((node) => {
                if (node.userData.filmWasVisible === undefined) node.userData.filmWasVisible = node.visible;
                if (what === 'restore') {
                  node.visible = node.userData.filmWasVisible;
                  delete node.userData.filmWasVisible;
                  return;
                }
                if (node === station.group) {
                  node.visible = what !== 'none' && si === i;
                  return;
                }
                // Dust, drift and labels spread across the whole frame by design. Counting
                // them would say every act fills its frame from edge to edge.
                const scenery = Boolean(node.userData.ambient || node.userData.caption);
                node.visible = node.userData.filmWasVisible && !scenery;
              });
            });
            if (what !== 'restore') window.chapterFilm.render();
          }, [band.act - 1, mode]);

          await showOnly('scene');
          await draw('none');
          const empty = await page.screenshot({ encoding: 'base64' });
          await draw('subject');
          const subject = await page.screenshot({ encoding: 'base64' });
          // The whole scene, not one act's subject: what fills the frame during a transit is
          // whatever is drawn, including the act ahead and the matter along the track.
          await draw('restore');
          await page.evaluate(() => window.chapterFilm.resume());
          const scene = await page.screenshot({ encoding: 'base64' });
          await showOnly('page');
          const copy = await page.screenshot({ encoding: 'base64' });

          // Ink per row and per column: the per pixel luma difference between two shots. For
          // the set that is the act's subject against the same camera in an empty room, which
          // is a control frame rather than a threshold against the room's own colour, because
          // the track carries drifting matter through every frame and a colour threshold counts
          // that as part of the act.
          const profile = (a, b) => page.evaluate(async ([one, two]) => {
            const read = async (data) => {
              const img = new Image();
              img.src = 'data:image/png;base64,' + data;
              await img.decode();
              const canvas = document.createElement('canvas');
              canvas.width = img.width;
              canvas.height = img.height;
              const ctx = canvas.getContext('2d', { willReadFrequently: true });
              ctx.drawImage(img, 0, 0);
              return { px: ctx.getImageData(0, 0, canvas.width, canvas.height).data, w: canvas.width, h: canvas.height };
            };
            const first = await read(one);
            const second = await read(two);
            const luma = (px, i) => px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114;
            const rows = new Array(first.h).fill(0);
            const cols = new Array(first.w).fill(0);
            for (let y = 0; y < first.h; y++) {
              for (let x = 0; x < first.w; x++) {
                const i = (y * first.w + x) * 4;
                const d = Math.abs(luma(first.px, i) - luma(second.px, i));
                // Below this is the room's own dither, not something drawn in front of it.
                if (d <= 3) continue;
                rows[y] += d;
                cols[x] += d;
              }
            }
            // Smoothed, then cut at two per cent of the brightest line. A single bright speck
            // cannot reach that, and it sits below the fall-off where a fraction of a point
            // moves the reported edge by a tenth of the frame.
            const bandOf = (series) => {
              const reach = Math.max(6, Math.round(series.length / 90));
              const smooth = series.map((_, i) => {
                let sum = 0;
                for (let k = Math.max(0, i - reach); k <= Math.min(series.length - 1, i + reach); k++) sum += series[k];
                return sum / (reach * 2 + 1);
              });
              const peak = Math.max(...smooth);
              if (peak <= 0) return null;
              const floor = peak * 0.02;
              const lo = smooth.findIndex((v) => v >= floor);
              if (lo < 0) return null;
              const hi = smooth.length - 1 - [...smooth].reverse().findIndex((v) => v >= floor);
              return { lo: lo / series.length, hi: (hi + 1) / series.length };
            };
            return { down: bandOf(rows), across: bandOf(cols) };
          }, [a, b]);

          // Where a layer's content reaches, across the frame. Measured as distance from the
          // room's own colour rather than as a difference against an empty room, because what
          // this answers is whether a reader sees anything at that edge of the screen, and the
          // fog, the room's gradient and the matter drifting along the track are all things a
          // reader sees. The ground is read from the frame's own corners rather than assumed,
          // because each act tints its room.
          const spread = (shot) => page.evaluate(async (data) => {
            const img = new Image();
            img.src = 'data:image/png;base64,' + data;
            await img.decode();
            const canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            ctx.drawImage(img, 0, 0);
            const px = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
            const at = (x, y) => {
              const i = (y * canvas.width + x) * 4;
              return [px[i], px[i + 1], px[i + 2]];
            };
            const corners = [at(2, 2), at(canvas.width - 3, 2), at(2, canvas.height - 3), at(canvas.width - 3, canvas.height - 3)];
            const ground = [0, 1, 2].map((k) => corners.reduce((sum, p) => sum + p[k], 0) / corners.length);
            const cols = new Array(canvas.width).fill(0);
            for (let y = 0; y < canvas.height; y += 2) {
              for (let x = 0; x < canvas.width; x++) {
                const i = (y * canvas.width + x) * 4;
                const d = Math.abs(px[i] - ground[0]) + Math.abs(px[i + 1] - ground[1]) + Math.abs(px[i + 2] - ground[2]);
                if (d > 24) cols[x] += d;
              }
            }
            const reach = Math.max(8, Math.round(cols.length / 90));
            const smooth = cols.map((_, i) => {
              let sum = 0;
              for (let k = Math.max(0, i - reach); k <= Math.min(cols.length - 1, i + reach); k++) sum += cols[k];
              return sum / (reach * 2 + 1);
            });
            const peak = Math.max(...smooth);
            if (peak <= 0) return null;
            // Two per cent of the brightest column. Six was the first answer and it sits inside
            // a fall-off: act one's drift flock fades away toward the right edge through exactly
            // that value, and a one point change in the profile moved the reported edge of the
            // frame by 13% of the screen.
            const floor = peak * 0.02;
            const lo = smooth.findIndex((v) => v >= floor);
            if (lo < 0) return null;
            const hi = smooth.length - 1 - [...smooth].reverse().findIndex((v) => v >= floor);
            return { lo: lo / cols.length, hi: (hi + 1) / cols.length };
          }, shot);

          const subjectShape = (await profile(subject, empty)).down;
          const sceneShape = await spread(scene);
          const copyShape = await spread(copy);
          const at = `${route} act ${band.act} at ${Math.round(depth * 100)}% through it`;

          // Across the frame, counting both layers.
          if (!sceneShape || !copyShape) {
            failures.push(`${at}: one of the two layers drew nothing, so how the frame is balanced across the screen could not be measured.`);
          } else {
            const left = Math.min(sceneShape.lo, copyShape.lo);
            const right = Math.max(sceneShape.hi, copyShape.hi);
            const imbalance = left - (1 - right);
            if (Math.abs(imbalance) > EDGE_IMBALANCE) {
              failures.push(`${at}: ${Math.round(left * 100)}% of the screen is empty at the left edge against ${Math.round((1 - right) * 100)}% at the right, ceiling ${Math.round(EDGE_IMBALANCE * 100)}% apart. The frame is composed for a reader sitting off to one side of it.`);
            }
          }

          // Up and down the frame, the act's own subject only, and only while the camera is
          // parked in front of it. Past the hold it has flown through and the act's own set is
          // behind it, so there is nothing of it to place.
          if (depth > FRAMING_HOLD) continue;
          if (!subjectShape) {
            failures.push(`${at}: its own set draws nothing at all, at a depth the camera is still parked in front of it. A set that is not there cannot be what the act is about.`);
            continue;
          }
          const middle = (subjectShape.lo + subjectShape.hi) / 2;
          const above = subjectShape.lo;
          const below = 1 - subjectShape.hi;
          const atTop = above <= SUBJECT_EDGE;
          const atBottom = below <= SUBJECT_EDGE;
          if (opened === null) opened = { middle, atTop, atBottom };

          // Filling the frame in both directions. There is no composition left to judge and no
          // empty frame to complain about.
          if (atTop && atBottom) continue;
          if (atTop || atBottom) {
            const opposite = atTop ? below : above;
            const tour = (FRAMING_TOURS[route] || {})[band.act];
            if (tour && opposite > SUBJECT_OVERRUN && opposite <= tour.overrun) {
              warnings.push(`${at}: its set runs off the ${atTop ? 'top' : 'bottom'} of the frame with ${Math.round(opposite * 100)}% of the frame empty at the ${atTop ? 'bottom' : 'top'}, accepted up to ${Math.round(tour.overrun * 100)}% (${tour.ruling}).`);
              continue;
            }
            if (opposite > (tour ? tour.overrun : SUBJECT_OVERRUN)) {
              failures.push(`${at}: its set runs off the ${atTop ? 'top' : 'bottom'} of the frame with ${Math.round(opposite * 100)}% of the frame empty at the ${atTop ? 'bottom' : 'top'}, ceiling ${Math.round((tour ? tour.overrun : SUBJECT_OVERRUN) * 100)}%. The reader is still reading this act's words while its subject leaves the frame in one direction and abandons it in the other.`);
            }
            continue;
          }
          // The act opened on a frame its own set was already larger than, so there is no
          // middle from that frame to measure this one against.
          if (opened.atTop || opened.atBottom) continue;

          if (middle < SUBJECT_BAND[0] || middle > SUBJECT_BAND[1]) {
            failures.push(`${at}: its set's middle sits ${middle.toFixed(2)} down the frame, band ${SUBJECT_BAND[0]} to ${SUBJECT_BAND[1]}, with ${Math.round(above * 100)}% of the frame empty above it and ${Math.round(below * 100)}% below it.`);
          }
          const drift = middle - opened.middle;
          const tour = (FRAMING_TOURS[route] || {})[band.act];
          if (tour && Math.abs(drift) > SUBJECT_DRIFT && Math.abs(drift) <= tour.drift) {
            warnings.push(`${at}: its set has moved ${Math.abs(drift).toFixed(2)} of the frame ${drift < 0 ? 'up' : 'down'} since the frame the act opens on, accepted up to ${tour.drift} (${tour.ruling}).`);
          }
          if (Math.abs(drift) > (tour ? tour.drift : SUBJECT_DRIFT)) {
            failures.push(`${at}: its set has moved ${Math.abs(drift).toFixed(2)} of the frame ${drift < 0 ? 'up' : 'down'} since the frame the act opens on, ceiling ${tour ? tour.drift : SUBJECT_DRIFT}. The reader is still reading this act's words while its subject slides ${drift < 0 ? 'out of the top of' : 'down'} the frame.`);
          }
        }
      }
    }
  } finally {
    await browser.close();
  }
}

// How strong a sequence's own wiring has to be at the frame its act opens on, as a share of
// what it reaches while the camera is still parked in front of it.
//
// This asks about the wiring and nothing else, and the narrowing is deliberate. It replaced a
// check that asked the same question of every drawable part of a sequence, which was more than
// the fault: how many of act three's nine nodes are up at its opening frame is a draw call
// decision, nine nodes cost 26 against a ceiling of 120, and the owner ruled on 2026-09-16 that
// they are not being paid for. Wiring costs nothing, because a set's connective geometry is one
// buffer that is already being drawn and how much of it appears is a draw range.
//
// Asked only of a set that declares partsTogether, and that restriction is what makes the rule
// honest rather than convenient. A set assembling as the reader descends is a device this page
// uses on purpose: act two's whole story is a rack room nobody is watching and then the moment
// agents start reporting, so its attack lanes arriving late is the act.
//
// partsTogether is a set saying a reader has to take it in at once. The frame they take it in
// at is the one the act opens on: the frame the act rail lands on, the frame a deep link lands
// on, and the frame the act's heading is read beside. Act three's heading is "Open-source
// components wired into a practical monitoring flow" and the eight edges that sentence names
// were at opacity zero for the first 30% of the act.
const WIRING_OPENING_SHARE = 0.3;
const WIRING_SETTLED = 0.45;
// What counts as a node being there, for the purpose of a line reaching it. Well below the
// threshold any set should use, so this catches wiring drawn to nothing and never argues with a
// set about how far into its arrival a box is far enough.
const JOINED_NODE_DRAWN = 0.05;

// A set that has to be read as a sequence draws the wiring its heading names, and draws none of
// it to a node that is not there.
async function checkFilmSequenceWiring(baseUrl) {
  const routes = await filmRoutes();
  if (routes.length === 0) {
    failures.push('The chapter sequence wiring check found no page carrying the film body class, so it measured nothing.');
    return;
  }

  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    let declaredSequences = 0;
    for (const route of routes) {
      await openPage(page, `${baseUrl}${route}?still&scene-debug`, { scene: true });
      await page.evaluate(() => new Promise((done) => setTimeout(done, 1800)));
      if (!await page.evaluate(() => Boolean(window.chapterFilm))) {
        failures.push(`${route} did not publish its scene through ?scene-debug, so its sequences could not be measured.`);
        continue;
      }
      const bands = await page.evaluate(() => [...document.querySelectorAll('main > .act')].map((act, i) => ({
        act: i + 1,
        top: Math.round(act.getBoundingClientRect().top + window.scrollY),
        span: Number(act.dataset.stationSpan) || Math.round(act.getBoundingClientRect().height)
      })));
      const sequences = await page.evaluate(() => window.chapterFilm.stations.map((station) => station.partsTogether || 0));
      declaredSequences += sequences.filter((depth) => depth > 0).length;

      // Every piece of connective geometry a set has marked, with how strongly it is drawn and
      // how much of it is in its own draw range. Scale counts alongside opacity, because
      // scaling a part up from nothing is the other way a set brings one in, and a part scaled
      // to nothing is not drawn however opaque its material claims to be.
      const readAt = async (index, depth, band) => {
        await page.evaluate((to) => window.scrollTo(0, to), Math.round(band.top + band.span * depth));
        await settleFrozenFilm(page);
        return page.evaluate(([i, joinedAt]) => {
          const root = window.chapterFilm.stations[i].group;
          const drawn = (node) => {
            let scale = 1;
            for (let q = node; q && q !== root.parent; q = q.parent) {
              if (!q.visible) return 0;
              scale *= q.scale.x;
            }
            scale = Math.min(1, scale);
            if (scale <= 0) return 0;
            // A node a set joins with wiring is usually a group of a face and its lit edges,
            // and a group has no material. It is drawn if anything under it is.
            let opacity = 0;
            node.traverse((child) => {
              if (!child.visible || !child.material) return;
              const materials = Array.isArray(child.material) ? child.material : [child.material];
              for (const m of materials) opacity = Math.max(opacity, m.transparent ? m.opacity : 1);
            });
            return opacity * scale;
          };
          const out = [];
          root.traverse((node) => {
            if (!node.userData || !node.userData.connective) return;
            const total = node.geometry && node.geometry.attributes.position
              ? node.geometry.attributes.position.count : 0;
            const range = node.geometry ? node.geometry.drawRange.count : Infinity;
            const shownPoints = Math.min(total, range);
            const stride = node.userData.stride || total || 1;
            const joins = node.userData.joins || [];
            // A drawn run of wiring that reaches a node which is not itself drawn. This is the
            // concern the whole device was built around: a line arriving at nothing.
            const reaching = [];
            const runs = Math.floor(shownPoints / stride);
            for (let r = 0; r < Math.min(runs, joins.length); r++) {
              if (joins[r].map(drawn).some((end) => end < joinedAt)) reaching.push(r);
            }
            out.push({
              id: node.uuid,
              shown: drawn(node),
              runs,
              declaredRuns: joins.length,
              orphans: reaching
            });
          });
          return out;
        }, [index, JOINED_NODE_DRAWN]);
      };

      for (const band of bands) {
        const index = band.act - 1;
        if (!sequences[index]) continue;
        const opening = await readAt(index, 0, band);
        const settled = await readAt(index, WIRING_SETTLED, band);
        if (settled.length === 0) {
          failures.push(
            `${route} act ${band.act} declares itself a sequence and marks nothing as connective, so the wiring its heading names could not be measured. A set that is a flow sets userData.connective on the geometry that joins its parts.`
          );
          continue;
        }
        settled.forEach((part) => {
          if (part.shown < JOINED_NODE_DRAWN) {
            failures.push(
              `${route} act ${band.act} declares itself a sequence and never draws its wiring: ${Math.round(WIRING_SETTLED * 100)}% through the act it is at ${part.shown.toFixed(2)} of full strength, so the flow its heading names is a set of parts with nothing between them.`
            );
            return;
          }
          const before = opening.find((one) => one.id === part.id);
          if (!before) {
            failures.push(
              `${route} act ${band.act} opens without wiring it has ${Math.round(WIRING_SETTLED * 100)}% through: its set only puts it in the scene later, and the opening is the frame the act rail and a deep link both land on, and the one its heading is read beside.`
            );
            return;
          }
          if (before.shown / part.shown < WIRING_OPENING_SHARE) {
            failures.push(
              `${route} act ${band.act} declares itself a sequence and opens on a frame where its wiring is drawn at ${before.shown.toFixed(2)} against the ${part.shown.toFixed(2)} it reaches by ${Math.round(WIRING_SETTLED * 100)}% through the act, while the camera is still parked. That is under ${Math.round(WIRING_OPENING_SHARE * 100)}% of its own strength in the frame the act rail and a deep link both land on, and the frame its heading is read beside.`
            );
          }
          if (before.declaredRuns && before.runs === 0) {
            failures.push(
              `${route} act ${band.act} opens on a frame with none of its ${before.declaredRuns} runs of wiring in the draw range, so the flow its heading names is a set of parts with nothing between them.`
            );
          }
          if (before.orphans.length) {
            failures.push(
              `${route} act ${band.act} opens on a frame drawing ${before.orphans.length} run${before.orphans.length === 1 ? '' : 's'} of wiring to a part that is not itself drawn, at index ${before.orphans.join(', ')}. A line reaching for something that is not there reads as a fault in the set rather than as a flow being laid down.`
            );
          }
          if (part.orphans.length) {
            failures.push(
              `${route} act ${band.act} is still drawing ${part.orphans.length} run${part.orphans.length === 1 ? '' : 's'} of wiring to a part that is not drawn at ${Math.round(WIRING_SETTLED * 100)}% through the act, at index ${part.orphans.join(', ')}.`
            );
          }
        });
      }
    }
    // Being a sequence is something a set declares, so most sets rightly have nothing here to
    // measure. But the site has had one since its first film, and a check that finds none has
    // lost sight of it.
    if (declaredSequences === 0) {
      failures.push('No set on any film declares itself a sequence (partsTogether), so the sequence wiring check measured nothing. Cyber Sentinel act three is one; if its declaration was removed or renamed, the check can no longer see it.');
    }
  } finally {
    await browser.close();
  }
}

// How much of a bead's journey may be spent inside a solid body it is not arriving at.
//
// A bead that ends at a component is meant to go into it: that is the flow reaching the thing it
// flows to, and a reader reads it as arrival. So the bodies a journey's own two ends sit in are
// exempt, and every other body it enters is a wall it went through. That is a better question
// than how far along the journey the bead is, which was the first form of this check and could
// not tell act three's beads from act two's: act three's edges run between node centres and the
// Wazuh Manager is 32 units across, so a bead is inside it for 40% of the run that arrives at
// it, which no distance fraction can call arrival without also excusing a bead crossing a rack.
//
// The fault: "Some beads go THROUGH the servers, some float in front, inconsistently." Owner,
// on act two. Nothing was sorting them wrongly. A bead inside an opaque body is hidden by it, so
// a run that crosses one blinks out partway along and comes back, and a run that does not stays
// solid. Act two's reporting lines started six units down inside a cabinet and sagged to 32 over
// cabinets 37 tall: measured at 1.69% of every journey against 0.01% once they were routed over.
//
// Not zero, because a path may graze a corner for a frame and a floor of zero is a check that
// fails on a rounding error.
const TRAFFIC_THROUGH = 0.005;
// A sprite that does not move is a fixture, not traffic: act one's power light sits inside the
// board it is mounted on, which is where a light on a board belongs.
const TRAFFIC_MOVES = 4;
// Long enough for the slowest bead on the page to get most of the way along its run.
const TRAFFIC_FRAMES = 180;
// How long something that belongs to no set is watched before it is told from the dust, which hangs there: a packet on Cyber Sentinel's cable
// goes 20 units in it.
const TRAFFIC_TOLD_BY = 30;

// Gives the page a watch on the dots that move and belong to no set: the packets of a cable that runs from the first set of a film to its last,
// 22 of them on Cyber Sentinel. A look through each set for what moves in it never meets them.
//
// They pass under the beam of Suricata's gate, so a box round a body will not do here, and each packet is asked whether it is inside the body
// itself. A line from inside a closed shape goes out through its surface once more than it goes in. It is asked along four lines that point
// away from each other, because a flat sheet is crossed by some of them and never by all four.
function giveCableWatch() {
  window.watchTheCable = (index, moves) => {
    const film = window.chapterFilm;
    const root = film.stations[index].group;
    const shown = (node) => { for (let p = node; p; p = p.parent) if (!p.visible) return false; return true; };
    const marked = (node, key) => { for (let p = node; p; p = p.parent) if (p.userData && p.userData[key]) return true; return false; };
    const solids = [];
    root.traverse((node) => {
      if (!node.isMesh || !shown(node) || marked(node, 'ambient') || marked(node, 'caption') || marked(node, 'connective')) return;
      const material = [].concat(node.material)[0];
      if (!material || material.transparent || material.visible === false) return;
      if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
      solids.push(node);
    });
    const dots = [];
    for (const child of film.scene.children) {
      if (film.stations.some((station) => station.group === child)) continue;
      child.traverse((node) => {
        if (!node.isPoints || !shown(node) || marked(node, 'ambient')) return;
        for (let i = 0; i < node.geometry.attributes.position.count; i++) dots.push({ node, i });
      });
    }
    const V = film.camera.position.constructor;
    const placeOf = ({ node, i }) => new V().fromBufferAttribute(node.geometry.attributes.position, i).applyMatrix4(node.matrixWorld);
    const LINES = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(([x, y, z]) => new V(x + 0.013, y + 0.029, z - 0.017)); // off the slant, so none runs along an edge
    const [a, b, c, p, q, s] = Array.from({ length: 6 }, () => new V());
    const timesInside = (geometry, at, line) => {
      const position = geometry.attributes.position;
      const { index } = geometry;
      let over = 0;
      for (let t = 0; t + 2 < (index ? index.count : position.count); t += 3) {
        [a, b, c].forEach((corner, k) => corner.fromBufferAttribute(position, index ? index.getX(t + k) : t + k));
        b.sub(a);
        c.sub(a);
        p.crossVectors(line, c);
        const turn = b.dot(p);
        if (Math.abs(turn) < 1e-9) continue;
        s.subVectors(at, a);
        const u = s.dot(p) / turn;
        if (u < 0 || u > 1) continue;
        q.crossVectors(s, b);
        const v = line.dot(q) / turn;
        if (v < 0 || u + v > 1 || c.dot(q) / turn <= 0) continue;
        over += turn > 0 ? -1 : 1;
      }
      return Math.abs(over);
    };
    const holds = (node, at) => {
      const inIts = (matrix) => {
        const local = at.clone().applyMatrix4(matrix.invert());
        return node.geometry.boundingBox.containsPoint(local) && LINES.every((line) => timesInside(node.geometry, local, line) > 0);
      };
      if (!node.isInstancedMesh) return inIts(node.matrixWorld.clone());
      for (let k = 0; k < node.count; k++) {
        const own = node.matrixWorld.clone();
        node.getMatrixAt(k, own);
        if (inIts(own.premultiply(node.matrixWorld))) return true;
      }
      return false;
    };

    const began = dots.map(placeOf);
    const read = { samples: 0, through: 0, where: null };
    let packets = null;
    return {
      read,
      look(frame, toldBy) {
        if (frame === toldBy) packets = dots.filter((dot, i) => placeOf(dot).distanceTo(began[i]) >= moves);
        if (!packets) return;
        for (const packet of packets) {
          const at = placeOf(packet);
          const beside = root.worldToLocal(at.clone());
          // Beside this set, and not on the way to another.
          if (Math.abs(beside.x) > 200 || Math.abs(beside.z) > 200) continue;
          read.samples++;
          if (!solids.some((node) => holds(node, at))) continue;
          read.through++;
          read.where ??= [beside.x, beside.y, beside.z].map(Math.round);
        }
      }
    };
  };
}

// Nothing a set moves along a path travels through a body it is not arriving at, and nothing on a cable between the sets goes through one of them.
async function checkFilmTrafficPaths(baseUrl) {
  const routes = await filmRoutes();
  if (routes.length === 0) {
    failures.push('The chapter traffic path check found no page carrying the film body class, so it measured nothing.');
    return;
  }

  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    await page.evaluateOnNewDocument(giveCableWatch);
    let packetsSeen = 0;
    for (const route of routes) {
      await openPage(page, `${baseUrl}${route}?scene-debug`, { scene: true });
      await page.evaluate(() => new Promise((done) => setTimeout(done, 1800)));
      if (!await page.evaluate(() => Boolean(window.chapterFilm))) {
        failures.push(`${route} did not publish its scene through ?scene-debug, so its traffic could not be measured.`);
        continue;
      }
      const bands = await page.evaluate(() => [...document.querySelectorAll('main > .act')].map((act, i) => ({
        act: i + 1,
        top: Math.round(act.getBoundingClientRect().top + window.scrollY),
        span: Number(act.dataset.stationSpan) || Math.round(act.getBoundingClientRect().height)
      })));
      if (bands.length === 0) {
        failures.push(`${route} carries the film body class and has no acts, so its traffic could not be measured.`);
        continue;
      }

      let measured = 0;
      for (const band of bands) {
        const index = band.act - 1;
        await page.evaluate((to) => window.scrollTo(0, to), Math.round(band.top + band.span * 0.3));
        await page.evaluate(() => new Promise((done) => {
          let n = 0;
          const tick = () => (++n > 40 ? done() : requestAnimationFrame(tick));
          requestAnimationFrame(tick);
        }));
        const reading = await page.evaluate(async ([i, moves, frames, toldBy]) => {
          const root = window.chapterFilm.stations[i].group;
          const cable = window.watchTheCable(i, moves);
          const apply = (e, x, y, z) => [
            e[0] * x + e[4] * y + e[8] * z + e[12],
            e[1] * x + e[5] * y + e[9] * z + e[13],
            e[2] * x + e[6] * y + e[10] * z + e[14]
          ];
          const multiply = (a, b) => {
            const out = new Array(16);
            for (let c = 0; c < 4; c++) {
              for (let q = 0; q < 4; q++) {
                out[c * 4 + q] = a[q] * b[c * 4] + a[4 + q] * b[c * 4 + 1] + a[8 + q] * b[c * 4 + 2] + a[12 + q] * b[c * 4 + 3];
              }
            }
            return out;
          };
          const boxOf = (geometry, elements) => {
            if (!geometry.boundingBox) geometry.computeBoundingBox();
            const bb = geometry.boundingBox;
            const lo = [Infinity, Infinity, Infinity];
            const hi = [-Infinity, -Infinity, -Infinity];
            for (let c = 0; c < 8; c++) {
              const p = apply(elements, c & 1 ? bb.max.x : bb.min.x, c & 2 ? bb.max.y : bb.min.y, c & 4 ? bb.max.z : bb.min.z);
              for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], p[a]); hi[a] = Math.max(hi[a], p[a]); }
            }
            return [lo, hi];
          };

          // A solid body is a mesh with an opaque material. Those are the only things with a
          // surface a bead can be hidden behind. Scenery is not one: a bead crossing the back
          // wall of the room is the room, not a fault.
          const boxes = [];
          const movers = [];
          root.traverse((node) => {
            if (node.userData && node.userData.ambient) return;
            if (node.isSprite || node.isPoints) { movers.push(node); return; }
            if (!node.isMesh || !node.visible) return;
            const material = Array.isArray(node.material) ? node.material[0] : node.material;
            if (!material || material.transparent) return;
            if (node.isInstancedMesh) {
              for (let k = 0; k < node.count; k++) {
                boxes.push(boxOf(node.geometry, multiply(node.matrixWorld.elements, [...node.instanceMatrix.array.slice(k * 16, k * 16 + 16)])));
              }
            } else {
              boxes.push(boxOf(node.geometry, node.matrixWorld.elements));
            }
          });

          const holds = (b, p) => p[0] >= b[0][0] && p[0] <= b[1][0] && p[1] >= b[0][1] && p[1] <= b[1][1] && p[2] >= b[0][2] && p[2] <= b[1][2];
          const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

          // One track per thing that moves: a sprite is one, a point buffer is one per index.
          const tracks = new Map();
          const nextFrame = () => new Promise((r) => requestAnimationFrame(r));
          for (let f = 0; f < frames; f++) {
            await nextFrame();
            cable.look(f, toldBy);
            for (let mi = 0; mi < movers.length; mi++) {
              const mover = movers[mi];
              if (!mover.visible) continue;
              const e = mover.matrixWorld.elements;
              const push = (key, p) => {
                if (!tracks.has(key)) tracks.set(key, []);
                tracks.get(key).push(p);
              };
              if (mover.isSprite) {
                push(`${mi}:s`, [e[12], e[13], e[14]]);
              } else {
                const pos = mover.geometry.attributes.position;
                const range = mover.geometry.drawRange.count;
                const n = Math.min(pos.count, range);
                for (let q = 0; q < n; q++) push(`${mi}:${q}`, apply(e, pos.getX(q), pos.getY(q), pos.getZ(q)));
              }
            }
          }

          let samples = 0;
          let through = 0;
          for (const path of tracks.values()) {
            // The two ends of the journey: the furthest apart pair on the track. A fixture's
            // ends are the same point, so its span is nothing and it is not traffic.
            let a = path[0];
            let b = path[0];
            let span = 0;
            for (const p of path) {
              for (const q of [path[0], path[path.length - 1]]) {
                const d = dist(p, q);
                if (d > span) { span = d; a = p; b = q; }
              }
            }
            for (const p of path) {
              const d = dist(p, a);
              if (d > span) { span = d; b = p; }
            }
            if (span < moves) continue;
            const ends = new Set();
            boxes.forEach((box, k) => { if (holds(box, a) || holds(box, b)) ends.add(k); });
            for (const p of path) {
              samples++;
              if (boxes.some((box, k) => !ends.has(k) && holds(box, p))) through++;
            }
          }
          return { samples, through, cable: cable.read };
        }, [index, TRAFFIC_MOVES, TRAFFIC_FRAMES, TRAFFIC_TOLD_BY]);

        packetsSeen += reading.cable.samples;
        const cut = reading.cable.through / Math.max(1, reading.cable.samples);
        if (cut > TRAFFIC_THROUGH) {
          failures.push(
            `${route} act ${band.act} runs the cable between its sets through a solid body, for ${(cut * 100).toFixed(1)}% of the way it goes beside this set, ceiling ${(TRAFFIC_THROUGH * 100).toFixed(1)}%, first at ${reading.cable.where.join(', ')} in the set's own units. Its packets blink out in there: move the points of the set's run.`
          );
        }
        if (reading.samples === 0) continue;
        measured++;
        const share = reading.through / reading.samples;
        if (share > TRAFFIC_THROUGH) {
          failures.push(
            `${route} act ${band.act} runs a bead through a solid body it is not arriving at, on ${(share * 100).toFixed(2)}% of its journey, ceiling ${(TRAFFIC_THROUGH * 100).toFixed(1)}%. A bead inside an opaque body is hidden by it, so a run that crosses one blinks out partway along and a run that does not stays solid, which is the inconsistency the owner reported against act two.`
          );
        }
      }
      if (measured === 0) {
        failures.push(`${route} moves nothing along a path in any of its ${bands.length} acts, so the traffic check measured nothing. A chapter with no traffic is possible, but it has never been this one, and a check that measures nothing has to say so rather than pass.`);
      }
    }
    if (packetsSeen === 0) {
      failures.push('No film moves anything along a cable between its sets, so whether one goes through a machine was not measured. Cyber Sentinel does; if its cable was renamed or moved into its sets, the check can no longer see it.');
    }
  } finally {
    await browser.close();
  }
}

// The band a nameplate may not be drawn in.
//
// A plate's dark ground and its words are one canvas texture, painted together by nameplate()
// in kit.js, so every fade in the engine multiplies both at once. The ground is the whole reason
// a label survives standing in front of a wireframe, and fading it first is backwards: a third
// of the way out, act three's "Elasticsearch" and "alerts.json" were grey type on the cage they
// name with nothing behind them, while two plates beside them were fully drawn. Measured before
// the fix: eight readings in this band out of 176. After: none.
//
// The published practice for labels in a 3D scene is to drop a dimmed one rather than fade it,
// because a partly faded label is harder to read than no label at all. This holds the engine to
// that: a plate is legible or it is gone.
//
// Not a contrast check. checkFilmNameplates already asks whether a plate's ink separates from
// its ground, and it asks at the depth each plate is strongest, which is exactly where this
// fault never appears.
//
// The top of the band is PLATE_SOLID, the line every other plate check calls solid, not a
// number of its own. A band with a lower top lets a plate drawn between the two pass here
// while it still reads as unfinished.
const PLATE_GONE = 0.02;
// Where to look. The same window the other plate checks use, plus the start of the flight, since
// a plate on its way out of frame is the case that produces the band.
const PLATE_BAND_DEPTHS = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7];

// No nameplate is ever drawn with its ground faded out from under its words.
async function checkFilmPlateLegibility(baseUrl) {
  const routes = await filmRoutes();
  if (routes.length === 0) {
    failures.push('The chapter plate legibility check found no page carrying the film body class, so it measured nothing.');
    return;
  }

  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    for (const route of routes) {
      await openPage(page, `${baseUrl}${route}?still&scene-debug`, { scene: true });
      await page.evaluate(() => new Promise((done) => setTimeout(done, 1800)));
      if (!await page.evaluate(() => Boolean(window.chapterFilm))) {
        failures.push(`${route} did not publish its scene through ?scene-debug, so its plates could not be measured.`);
        continue;
      }
      const bands = await page.evaluate(() => [...document.querySelectorAll('main > .act')].map((act, i) => ({
        act: i + 1,
        top: Math.round(act.getBoundingClientRect().top + window.scrollY),
        span: Number(act.dataset.stationSpan) || Math.round(act.getBoundingClientRect().height)
      })));

      let readings = 0;
      const caught = [];
      for (const band of bands) {
        for (const depth of PLATE_BAND_DEPTHS) {
          await page.evaluate((to) => window.scrollTo(0, to), Math.round(band.top + band.span * depth));
          await settleFrozenFilm(page);
          const rows = await page.evaluate((i) => {
            const out = [];
            window.chapterFilm.stations[i].group.traverse((node) => {
              if (!node.userData || !node.userData.caption || !node.material) return;
              out.push({ text: node.userData.caption, shown: node.material.opacity });
            });
            return out;
          }, band.act - 1);
          for (const row of rows) {
            readings++;
            if (row.shown > PLATE_GONE && row.shown < PLATE_SOLID) {
              caught.push(`act ${band.act} at ${Math.round(depth * 100)}% "${row.text}" at ${row.shown.toFixed(2)}`);
            }
          }
        }
      }

      if (readings === 0) {
        failures.push(`${route} carries the film body class and has no nameplates at any sampled depth, so the plate legibility check measured nothing.`);
        continue;
      }
      if (caught.length) {
        failures.push(
          `${route} draws ${caught.length} nameplate${caught.length === 1 ? '' : 's'} with the ground faded out from under the words, between ${PLATE_GONE} and ${PLATE_SOLID} opacity: ${caught.slice(0, 6).join('; ')}. A plate's ground and its words are one texture and fade together, and the ground is what makes the words legible over geometry. A label is legible or it is gone.`
        );
      }
    }
  } finally {
    await browser.close();
  }
}

// Where in each act to look for nameplates. Seven depths an act, all inside the part of it the
// camera spends in front of its own set: past about 60% the camera is in flight to the next
// station and an act's own labels are behind it, so a sample there measures the next act. Even
// spacing out to 0.95 looked more thorough and missed a plate whose whole window is at 30%.
const PLATE_DEPTHS = [0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6];
// The smallest a label's own type may be, in CSS pixels, at the one depth in its act where it is
// biggest.
//
// 12px is the working floor for readable screen text; 14 to 16 is what is actually recommended.
// In a scene the stake is higher than on a page, because a nameplate is the only thing that makes
// a shape a component rather than a box: at 8px a reader can see that a word is there and cannot
// tell which word, so the set is a diagram with the labels rubbed off.
//
// Two rules. Each label reaches this somewhere in its own act, which keeps the owner's ruling of
// 2026-09-14 that every label is shown somewhere. And no label is drawn under it: a plate too
// small to read is hidden by the engine, not enlarged, so nothing has to grow at every depth and
// the displacement pass is not set fighting itself. A label coming up as the camera nears is what
// a label is for. Decided by the owner on 2026-10-05.
const LABEL_FLOOR = 12;
// A label says how much of its own height its title's type takes (typeShare, from nameplate() in
// kit.js), and that turns its height on screen into a type size. It was worked out from the picture
// the label is painted in, as 46px of that picture's height. A lit film paints the picture again at
// the size it is shown at, so until 2026-12-24 every label of one read as 46px, however small it was
// drawn. A label that does not say counts as nought.
//
// Its second line is held to the floor as well, wherever it is drawn, because it does not follow the title: the Home Lab sizes it by its own
// length, and one long sentence there would make itself too small to read. The least on 2026-12-25 was 12.4px.

// Every label a set means as a name is readable somewhere in its own act.
async function checkFilmLabelSize(baseUrl) {
  const routes = await filmRoutes();
  if (routes.length === 0) {
    failures.push('The chapter label size check found no page carrying the film body class, so it measured nothing.');
    return;
  }

  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    for (const route of routes) {
      await openPage(page, `${baseUrl}${route}?still&scene-debug`, { scene: true });
      await page.evaluate(() => new Promise((done) => setTimeout(done, 1800)));
      if (!await page.evaluate(() => Boolean(window.chapterFilm))) {
        failures.push(`${route} did not publish its scene through ?scene-debug, so its labels could not be sized.`);
        continue;
      }
      const bands = await page.evaluate(() => [...document.querySelectorAll('main > .act')].map((act, i) => ({
        act: i + 1,
        top: Math.round(act.getBoundingClientRect().top + window.scrollY),
        span: Number(act.dataset.stationSpan) || Math.round(act.getBoundingClientRect().height)
      })));

      const biggest = new Map();
      const smallDrawn = [];
      for (const band of bands) {
        const index = band.act - 1;
        for (const depth of PLATE_DEPTHS) {
          await page.evaluate((to) => window.scrollTo(0, to), Math.round(band.top + band.span * depth));
          await settleFrozenFilm(page);
          const reading = await page.evaluate((i) => {
            const film = window.chapterFilm;
            const camera = film.camera;
            const out = [];
            film.stations[i].group.traverse((node) => {
              if (!node.userData || !node.userData.caption) return;
              if (!node.visible || !node.material || node.material.opacity <= 0.02) return;
              if (!node.material.map || !node.geometry.parameters) return;
              // The plate's own height on screen, from the two ends of its vertical axis. A
              // plate faces the camera, so its height is what the type scales with and its
              // width is not: a long name and a short one are the same type at the same depth.
              const h = node.geometry.parameters.height;
              const Vector = node.position.constructor;
              const ends = [new Vector(0, h / 2, 0), new Vector(0, -h / 2, 0)].map((v) => {
                const p = node.localToWorld(v);
                if (p.clone().applyMatrix4(camera.matrixWorldInverse).z > -0.1) return null;
                p.project(camera);
                return (-p.y * 0.5 + 0.5) * window.innerHeight;
              });
              if (ends.some((e) => e === null)) return;
              out.push({
                text: node.userData.caption,
                swarm: Boolean(node.userData.swarm),
                type: (node.userData.typeShare || 0) * Math.abs(ends[0] - ends[1])
              });
            });
            return out;
          }, index);
          for (const plate of reading) {
            const key = `act ${band.act} "${plate.text}"`;
            const had = biggest.get(key);
            if (!had || plate.type > had.type) biggest.set(key, plate);
          }
          // Every plate drawn right now, whichever act it belongs to. The biggest-in-its-act
          // reading above cannot see this: act three's labels are visible from inside act two,
          // a few pixels high, and are only ever sized against act three's own depths.
          const drawnSmall = await page.evaluate((floor) => {
            const film = window.chapterFilm;
            const camera = film.camera;
            const out = [];
            film.scene.traverse((node) => {
              if (!node.userData || !node.userData.caption || node.userData.swarm) return;
              if (!node.visible || !node.material || node.material.opacity <= 0.02) return;
              if (!node.material.map || !node.geometry.parameters) return;
              const h = node.geometry.parameters.height;
              const Vector = node.position.constructor;
              const ends = [new Vector(0, h / 2, 0), new Vector(0, -h / 2, 0)].map((v) => {
                const p = node.localToWorld(v);
                if (p.clone().applyMatrix4(camera.matrixWorldInverse).z > -0.1) return null;
                p.project(camera);
                return (-p.y * 0.5 + 0.5) * window.innerHeight;
              });
              if (ends.some((e) => e === null)) return;
              const tall = Math.abs(ends[0] - ends[1]);
              const { caption, typeShare, sub, subBox } = node.userData;
              const type = (typeShare || 0) * tall;
              if (type < floor) out.push({ text: caption, type });
              if (sub && (subBox.bottom - subBox.top) * tall < floor) out.push({ text: `${caption}", second line "${sub}`, type: (subBox.bottom - subBox.top) * tall });
            });
            return out;
          }, LABEL_FLOOR);
          for (const plate of drawnSmall) {
            smallDrawn.push(`act ${band.act} at ${Math.round(depth * 100)}% "${plate.text}" at ${plate.type.toFixed(1)}px`);
          }
        }
      }

      if (smallDrawn.length) {
        failures.push(
          `${route} draws ${smallDrawn.length} label${smallDrawn.length === 1 ? '' : 's'} under ${LABEL_FLOOR}px of type: ${smallDrawn.slice(0, 6).join('; ')}. A word too small to read is worse than no word, so a label is readable or it is not drawn: see keepNameplatesLegible in engine.js. A label a set means as atmosphere says so with userData.swarm.`
        );
      }
      const named = [...biggest.entries()].filter(([, plate]) => !plate.swarm);
      if (named.length === 0) {
        failures.push(`${route} has no label that is not marked as swarm, so the label size check measured nothing. Either the page lost its labels or every set is claiming its labels are atmosphere.`);
        continue;
      }
      for (const [key, plate] of named) {
        if (plate.type < LABEL_FLOOR) {
          failures.push(
            `${route} ${key} never gets above ${plate.type.toFixed(1)}px of type anywhere in its own act, floor ${LABEL_FLOOR}px. A reader can see a word is there and cannot read it, which leaves the part it names as an unexplained shape. A label a set means as atmosphere rather than as a name says so with userData.swarm.`
          );
        }
      }
    }
  } finally {
    await browser.close();
  }
}

// How much of the smaller of two plates may be covered by the other before they are two labels
// on the same pixels rather than two labels near each other. The engine works to the same
// number, so this fails when that pass stops working, not when it is merely tight.
const PLATE_OVERLAP = 0.06;
// Below this a plate's own ground is translucent enough that the room shows through the words
// it is carrying, so a label that never reaches it has been made and never shown.
const PLATE_SOLID = 0.75;
// The faintest a screen may ever be drawn and still count as shown. Below this its content is a
// ghost of itself: act three's two screens were capped at 0.29, which was the right strength
// for the flat tinted planes they used to be and left a painted dashboard barely visible.
const SCREEN_SHOWN = 0.5;
// How lit a screen in a contained set has to be at the frame its act lands on, as a share of
// the brightest it ever gets. A contained set is one the engine holds whole inside the frame,
// which means that frame is the view of it and there is no later arrival to wait for. A set the
// camera flies through may assemble as the reader travels.
const SCREEN_LIT_ON_ARRIVAL = 0.6;

// Every label that exists is readable somewhere, and no two are ever on the same pixels.
//
// Owner ruling, 2026-09-14: a thing that was made to be shown is shown. The engine used to
// resolve two plates landing on each other by zeroing the further one and never reconsidering,
// which left act three's "Agents" at opacity zero at five of six sampled depths and act two's
// "Unwatched LAN" never solid anywhere. It displaces before it eliminates now, and this is what
// stops that quietly going back to elimination.
async function checkFilmNameplates(baseUrl) {

  const routes = await filmRoutes();
  if (routes.length === 0) {
    failures.push('The chapter nameplate check found no page carrying the film body class, so it measured nothing. Either the class was renamed or the check can no longer find the chapter pages.');
    return;
  }

  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    for (const route of routes) {
      await openPage(page, `${baseUrl}${route}?still&scene-debug`, { scene: true });
      await page.evaluate(() => new Promise((done) => setTimeout(done, 1800)));
      if (!await page.evaluate(() => Boolean(window.chapterFilm))) {
        failures.push(`${route} did not publish its scene through ?scene-debug, so its nameplates could not be measured.`);
        continue;
      }
      const bands = await page.evaluate(() => [...document.querySelectorAll('main > .act')].map((act) => ({
        top: Math.round(act.getBoundingClientRect().top + window.scrollY),
        span: Number(act.dataset.stationSpan) || Math.round(act.getBoundingClientRect().height)
      })));
      // What each set asks for. A set that is a sequence says so, and says how much of itself a
      // reader has to be able to take in at once; the rest hand one subject to the next on
      // purpose, and counting their labels together would be counting that handover as a fault.
      const asks = await page.evaluate(() => window.chapterFilm.stations.map((station) => station.partsTogether || 0));
      const best = new Map();
      const stacked = [];
      const onCopy = [];
      // Per act: how many of its own labels are legible at the same time, at its best depth.
      const together = new Map();
      const owned = new Map();
      // And what the sets' screens are doing, gathered in the same sweep rather than in a
      // second one: whether anything is painted on them, the brightest they are ever drawn, and
      // how lit they are at the frame their own act lands on.
      const screens = new Map();
      for (const band of bands) {
        for (const depth of PLATE_DEPTHS) {
          await page.evaluate((to) => window.scrollTo(0, to), Math.round(band.top + band.span * depth));
          await settleFrozenFilm(page);
          // Where the page's own words are this frame, in the same pixels, so a plate landing on
          // a line of copy is caught rather than assumed away.
          const copy = await page.evaluate(() => [...document.querySelectorAll('main .act h1, main .act h2, main .act h3, main .act p, main .act li')]
            .filter((el) => {
              const r = el.getBoundingClientRect();
              return r.width >= 40 && r.bottom > 0 && r.top < window.innerHeight
                && Number(getComputedStyle(el).opacity) >= 0.12;
            })
            .map((el) => {
              const r = el.getBoundingClientRect();
              return [r.left, r.top, r.right, r.bottom];
            }));
          const seen = await page.evaluate(() => {
            const film = window.chapterFilm;
            const camera = film.camera;
            camera.updateMatrixWorld();
            const out = [];
            film.stations.forEach((station, si) => {
              if (!station.group.visible) return;
              station.group.traverse((node) => {
                if (!node.userData || !node.userData.caption || !node.material) return;
                if (node.material.opacity <= 0.08) return;
                const params = node.geometry && node.geometry.parameters;
                if (!params) return;
                const hw = (params.width || 1) / 2;
                const hh = (params.height || 1) / 2;
                node.updateWorldMatrix(true, false);
                let x0 = Infinity;
                let y0 = Infinity;
                let x1 = -Infinity;
                let y1 = -Infinity;
                let ok = true;
                for (let c = 0; c < 4; c++) {
                  const v = new (camera.position.constructor)(c === 0 || c === 3 ? -hw : hw, c < 2 ? -hh : hh, 0);
                  v.applyMatrix4(node.matrixWorld);
                  // Behind the camera projects to nonsense, so this plate is not on screen.
                  if (v.clone().applyMatrix4(camera.matrixWorldInverse).z > -0.1) { ok = false; break; }
                  v.project(camera);
                  x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x);
                  y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y);
                }
                if (!ok) return;
                if (x1 <= -1 || x0 >= 1 || y1 <= -1 || y0 >= 1) return;
                out.push({
                  act: si + 1,
                  text: node.userData.caption,
                  opacity: node.material.opacity,
                  // A label that crosses the room and leaves is bright for part of its own
                  // journey and dim for the rest of it, and which part four scroll depths land
                  // on says nothing. The sets mark these themselves.
                  transient: Boolean(node.userData.transient),
                  x0, x1, y0, y1
                });
              });
            });
            return out;
          });
          const glass = await page.evaluate(() => {
            const out = [];
            window.chapterFilm.stations.forEach((station, si) => {
              station.group.traverse((node) => {
                if (!node.userData || !node.userData.screen) return;
                let alpha = node.material ? node.material.opacity : 1;
                for (let p = node.parent; p; p = p.parent) {
                  if (p.material && p.material.transparent) alpha *= p.material.opacity;
                  if (!p.visible) alpha = 0;
                }
                if (!station.group.visible) alpha = 0;
                out.push({
                  act: si + 1,
                  name: node.userData.screen,
                  // Something painted on it, rather than a plane of flat tint with a border.
                  painted: Boolean(node.material && node.material.map),
                  contained: Boolean(station.contained),
                  lit: alpha
                });
              });
            });
            return out;
          });
          for (const pane of glass) {
            const key = `act ${pane.act} "${pane.name}"`;
            const held = screens.get(key) || { painted: pane.painted, contained: pane.contained, top: 0, arrival: null };
            held.top = Math.max(held.top, pane.lit);
            if (pane.act === bands.indexOf(band) + 1 && depth === PLATE_DEPTHS[0]) held.arrival = pane.lit;
            screens.set(key, held);
          }

          const solidHere = new Map();
          for (const plate of seen) {
            if (plate.transient) continue;
            const key = `act ${plate.act} "${plate.text}"`;
            best.set(key, Math.max(best.get(key) || 0, plate.opacity));
            if (!owned.has(plate.act)) owned.set(plate.act, new Set());
            owned.get(plate.act).add(plate.text);
            if (plate.opacity >= PLATE_SOLID) solidHere.set(plate.act, (solidHere.get(plate.act) || 0) + 1);
          }
          for (const [act, count] of solidHere) {
            together.set(act, Math.max(together.get(act) || 0, count));
          }
          for (const plate of seen) {
            const left = (plate.x0 * 0.5 + 0.5) * 1440;
            const right = (plate.x1 * 0.5 + 0.5) * 1440;
            const top = (-plate.y1 * 0.5 + 0.5) * 900;
            const bottom = (-plate.y0 * 0.5 + 0.5) * 900;
            for (const rect of copy) {
              if (right < rect[0] || left > rect[2] || bottom < rect[1] || top > rect[3]) continue;
              onCopy.push(`"${plate.text}" at ${Math.round(depth * 100)}% through act ${bands.indexOf(band) + 1}`);
              break;
            }
          }
          for (let i = 0; i < seen.length; i++) {
            for (let j = i + 1; j < seen.length; j++) {
              const a = seen[i];
              const b = seen[j];
              const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
              const h = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
              if (w <= 0 || h <= 0) continue;
              const smaller = Math.min((a.x1 - a.x0) * (a.y1 - a.y0), (b.x1 - b.x0) * (b.y1 - b.y0));
              if (smaller > 0 && w * h > smaller * PLATE_OVERLAP) {
                stacked.push(`"${a.text}" and "${b.text}" at ${Math.round(depth * 100)}% through act ${a.act}`);
              }
            }
          }
        }
      }
      if (best.size === 0) {
        failures.push(`${route} drew no nameplates at any sampled depth, so either the sets stopped labelling themselves or this check stopped finding them.`);
        continue;
      }
      for (const line of onCopy.slice(0, 4)) {
        failures.push(`${route} prints a nameplate on a line of the page's own copy: ${line}. The engine treats every block of words as somewhere a label may not sit and moves the label out of the way, so this means that is not happening.`);
      }
      for (const line of stacked.slice(0, 4)) {
        failures.push(`${route} draws two nameplates on the same pixels: ${line}. The engine displaces a plate that lands on another and hides it only when there is nowhere to put it, so this means that pass is not running.`);
      }
      for (const [act, names] of owned) {
        const share = asks[act - 1] || 0;
        if (share <= 0) continue;
        const most = together.get(act) || 0;
        const floor = Math.ceil(names.size * share);
        if (most < floor) {
          failures.push(
            `${route} act ${act} never has more than ${most} of its ${names.size} labels legible at once, floor ${floor}. The engine moves a label that lands on another out of the way and hides it only when there is nowhere to put it, so this means it is hiding them instead.`
          );
        }
      }
      if (screens.size === 0) {
        failures.push(`${route} marks none of its planes as a screen, so nothing checked what is on them. Either the sets stopped building screens or they stopped saying which ones they are.`);
      }
      for (const [key, pane] of screens) {
        if (!pane.painted) {
          failures.push(`${route} screen ${key} has nothing painted on it: its material carries no texture. A lit rectangle with a border and a nameplate over it is the loudest empty object a set can have, and both of this chapter's acts about outputs are named for what is meant to be on one.`);
        }
        if (pane.top < SCREEN_SHOWN) {
          failures.push(`${route} screen ${key} is never drawn above ${pane.top.toFixed(2)} opacity at any sampled depth, floor ${SCREEN_SHOWN}. Whatever is painted on it is a ghost of itself.`);
        }
        if (pane.contained && pane.top > 0 && pane.arrival !== null && pane.arrival / pane.top < SCREEN_LIT_ON_ARRIVAL) {
          failures.push(`${route} screen ${key} is at ${((pane.arrival / pane.top) * 100).toFixed(0)}% of its own brightest at the frame its act lands on, floor ${SCREEN_LIT_ON_ARRIVAL * 100}%. Its set is contained, so that frame is the view of it, and the screen is dark in it.`);
        }
      }
      const faint = [...best].filter(([, opacity]) => opacity < PLATE_SOLID);
      for (const [key, opacity] of faint.slice(0, 4)) {
        failures.push(`${route} nameplate ${key} never comes above ${opacity.toFixed(2)} opacity at any sampled depth, floor ${PLATE_SOLID}. Below that the room shows through the ground the words are painted on, so a label that was made is never shown.`);
      }
    }
  } finally {
    await browser.close();
  }
}

// A label is readable against what is behind it at every depth it is drawn, not only its best.
//
// A review on 2026-10-05 found act three's plates reading grey over the set, where the audit that
// looked only at each plate's best depth passed them. Owner decision 2026-10-05 to check every
// depth. Two things can take a plate under the floor: a plate drawn between PLATE_SOLID and full
// strength lets the room through its ground, and the scrim behind the copy darkens the words of
// a plate on the copy's side of the frame, which is what was measured here. Measured the way the audit
// measures a plate, ink against ground, but across the middle of the plate where the words are,
// and on the page as a reader sees it. The audit hides the page first, and with it the scrim
// that darkens the copy's side of the frame, which is where those plates were going grey: a
// plate there is read through it. The page's words are not in the way, because the engine
// keeps every plate off them and checkFilmNameplates fails if it does not. Measured on
// 2026-10-05 with the scrim at 92% and 72%: "alerts.json" 2.99:1 and "Elasticsearch" 3.60:1 in
// act three, both passing with the scrim at 40% and 20%.
//
// Read in Light mode as well as the default theme, and the second line read on its own as well as
// the plate's middle. A review of the Expression Parser page on 2026-10-29 found Light mode's
// second lines faint under a grey edge shade, where this check, reading the default theme only and
// the title's ink with the second line, had passed them.
const LABEL_CONTRAST_FLOOR = 4.5;
const LABEL_CONTRAST_THEMES = [null, 'light'];
const LABEL_CONTRAST_DEPTHS = [0, 0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.95];
// Fewer pixels than this inside a plate's middle and it is too small to measure; the size check
// owns that fault.
const LABEL_CONTRAST_PIXELS = 300;

async function checkFilmLabelContrast(baseUrl) {
  const routes = await filmRoutes();
  if (routes.length === 0) {
    failures.push('The label contrast check found no page carrying the film body class, so it measured nothing.');
    return;
  }

  const browser = await launchTestBrowser('scene');
  try {
    for (const theme of LABEL_CONTRAST_THEMES) {
      const page = await browser.newPage();
      await page.setCacheEnabled(false);
      await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
      if (theme) {
        await page.evaluateOnNewDocument((value) => { localStorage.setItem('abdullah-portfolio-theme', value); }, theme);
      }
      const themeName = theme ? ` in ${theme} mode` : '';
      for (const route of routes) {
        await openPage(page, `${baseUrl}${route}?still&scene-debug`, { scene: true });
        await page.evaluate(() => new Promise((done) => setTimeout(done, 1800)));
        if (!await page.evaluate(() => Boolean(window.chapterFilm))) {
          failures.push(`${route}${themeName} did not publish its scene through ?scene-debug, so its labels could not be read against the room.`);
          continue;
        }
        const bands = await page.evaluate(() => [...document.querySelectorAll('main > .act')].map((act) => ({
          top: Math.round(act.getBoundingClientRect().top + window.scrollY),
          span: Number(act.dataset.stationSpan) || Math.round(act.getBoundingClientRect().height)
        })));
        let measured = 0;
        const low = [];
        for (let a = 0; a < bands.length; a++) {
          for (const depth of LABEL_CONTRAST_DEPTHS) {
            await page.evaluate((to) => window.scrollTo(0, to), Math.round(bands[a].top + bands[a].span * depth));
            await settleFrozenFilm(page);
            // Every plate drawn at a strength the engine calls legible, by the middle of its
            // ground: the inner two thirds across, where the ground is opaque at full strength and
            // the words are, and the band the words sit in.
            const plates = await page.evaluate((solid) => {
              const film = window.chapterFilm;
              const camera = film.camera;
              camera.updateMatrixWorld();
              const out = [];
              film.stations.forEach((station, si) => {
                if (!station.group.visible) return;
                station.group.traverse((node) => {
                  if (!node.userData || !node.userData.caption || !node.material) return;
                  if (node.material.opacity < solid) return;
                  // Atmosphere, by the owner's ruling of 2026-09-16, and skipped by the size check
                  // for the same reason: act two's attack classes crossing the room are a swarm of
                  // words a few pixels tall, not names to read.
                  if (node.userData.swarm) return;
                  const params = node.geometry && node.geometry.parameters;
                  if (!params) return;
                  node.updateWorldMatrix(true, false);
                  let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
                  for (const [u, v] of [[-1 / 3, -0.4], [1 / 3, -0.4], [1 / 3, 0.4], [-1 / 3, 0.4]]) {
                    const p = new (camera.position.constructor)(u * (params.width || 1), v * (params.height || 1), 0);
                    p.applyMatrix4(node.matrixWorld);
                    if (p.clone().applyMatrix4(camera.matrixWorldInverse).z > -0.1) return;
                    p.project(camera);
                    x0 = Math.min(x0, (p.x * 0.5 + 0.5) * innerWidth);
                    x1 = Math.max(x1, (p.x * 0.5 + 0.5) * innerWidth);
                    y0 = Math.min(y0, (-p.y * 0.5 + 0.5) * innerHeight);
                    y1 = Math.max(y1, (-p.y * 0.5 + 0.5) * innerHeight);
                  }
                  if (x0 < 0 || y0 < 0 || x1 > innerWidth || y1 > innerHeight) return;
                  out.push({ act: si + 1, text: node.userData.caption, rect: [x0, y0, x1, y1] });
                  // The second line alone, across its own width and band.
                  if (!node.userData.sub) return;
                  const box = node.userData.subBox;
                  let s0 = Infinity; let t0 = Infinity; let s1 = -Infinity; let t1 = -Infinity;
                  for (const [u, v] of [[-box.width / 2, 0.5 - box.top], [box.width / 2, 0.5 - box.top], [box.width / 2, 0.5 - box.bottom], [-box.width / 2, 0.5 - box.bottom]]) {
                    const p = new (camera.position.constructor)(u * (params.width || 1), v * (params.height || 1), 0);
                    p.applyMatrix4(node.matrixWorld).project(camera);
                    s0 = Math.min(s0, (p.x * 0.5 + 0.5) * innerWidth);
                    s1 = Math.max(s1, (p.x * 0.5 + 0.5) * innerWidth);
                    t0 = Math.min(t0, (-p.y * 0.5 + 0.5) * innerHeight);
                    t1 = Math.max(t1, (-p.y * 0.5 + 0.5) * innerHeight);
                  }
                  out.push({ act: si + 1, text: `${node.userData.caption}" second line "`, rect: [s0, t0, s1, t1] });
                });
              });
              return out;
            }, PLATE_SOLID);
            if (!plates.length) continue;
            const shot = await page.screenshot({ encoding: 'base64' });
            const reads = await page.evaluate(async (data, rects, floorPixels) => {
              const img = new Image();
              img.src = 'data:image/png;base64,' + data;
              await img.decode();
              const canvas = document.createElement('canvas');
              canvas.width = img.width;
              canvas.height = img.height;
              const ctx = canvas.getContext('2d', { willReadFrequently: true });
              ctx.drawImage(img, 0, 0);
              const pixels = ctx.getImageData(0, 0, img.width, img.height).data;
              const channel = (v) => {
                const s = v / 255;
                return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
              };
              // Ink is the lightest tenth of the plate's middle on a dark theme and the darkest on a
              // light one, so both ends are taken and the ratio between them is the reading.
              return rects.map((rect) => {
                const values = [];
                for (let y = Math.ceil(rect[1]); y < Math.floor(rect[3]); y++) {
                  for (let x = Math.ceil(rect[0]); x < Math.floor(rect[2]); x++) {
                    const i = (y * img.width + x) * 4;
                    values.push(0.2126 * channel(pixels[i]) + 0.7152 * channel(pixels[i + 1]) + 0.0722 * channel(pixels[i + 2]));
                  }
                }
                if (values.length < floorPixels) return null;
                values.sort((p, q) => p - q);
                const tenth = Math.max(1, Math.round(values.length * 0.1));
                const mean = (from, to) => values.slice(from, to).reduce((s, v) => s + v, 0) / (to - from);
                return (mean(values.length - tenth, values.length) + 0.05) / (mean(0, tenth) + 0.05);
              });
            }, shot, plates.map((plate) => plate.rect), LABEL_CONTRAST_PIXELS);
            plates.forEach((plate, i) => {
              if (reads[i] === null) return;
              measured++;
              if (reads[i] < LABEL_CONTRAST_FLOOR) {
                low.push(`"${plate.text}" in act ${plate.act} at ${reads[i].toFixed(2)}:1, act ${a + 1} at ${Math.round(depth * 100)}%`);
              }
            });
          }
        }
        if (measured === 0) {
          failures.push(`${route}${themeName} drew no label large and strong enough to measure at any sampled depth, so the label contrast check measured nothing.`);
          continue;
        }
        if (low.length) {
          failures.push(
            `${route}${themeName} draws labels a reader cannot separate from what is behind them: ${low.slice(0, 8).join('; ')}${low.length > 8 ? `, and ${low.length - 8} more` : ''}, floor ${LABEL_CONTRAST_FLOOR}:1. Two things take a plate under it: a plate drawn below full strength lets the room through its ground, and the scrim behind the copy in film.css darkens the words of any plate on the copy's side of the frame. Anchor the label somewhere else, or look at the scrim.`
          );
        }
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
}

// A label is never drawn on a node that is not the one it names.
//
// Every plate is drawn over the set, so a node hidden behind a nearer one had its name printed
// on the nearer one. A review on 2026-10-06 found act three's Wazuh Manager carrying the plates of
// Filebeat, Logstash and Kibana, which stand behind it. The engine now hides the plate of a node
// another node stands in front of (nodeIsBehindAnother in engine.js). This asks the same question
// with different arithmetic, a segment against each other node's box, so it is not the engine
// checking itself: for each drawn plate that hangs from a node, does a solid body of another
// node lie between the camera and the middle of that node.
//
// A label that hangs from no part of its own says what it names with the end of its line. Since 2026-12-24 that is every name of three of the
// films, and this looked at none of them. So the way from the reader's eye to the end of such a line is followed through the bodies themselves,
// and the first one met has to be what the line ends on. Where a line ends in the middle of a thing, as on the Expression Parser's crates, that
// is 4.2 units before its end at most; a wagon that stands in front of another is 12 or more. Asked further into an act too, because names stay up
// for as long as an act is read.
//
// Two of Cyber Sentinel's lines go to a part that is covered, as it is on the real board: the chip is under the cooler and the pins behind it.
const OWN_NODE_DEPTHS = [0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6];
const LINE_END_DEPTHS = [...OWN_NODE_DEPTHS, 0.7, 0.8, 0.9];
const LINE_END_BEHIND = 6; // units
const LINE_ENDS_COVERED = { '/chapters/cyber-sentinel.html': ['BCM2712', '2x20 GPIO'] };

async function checkFilmPlatesOnOwnNode(baseUrl) {
  const routes = await filmRoutes();
  if (routes.length === 0) {
    failures.push('The check that labels sit on their own node found no page carrying the film body class, so it measured nothing.');
    return;
  }

  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    for (const route of routes) {
      await openPage(page, `${baseUrl}${route}?still&scene-debug`, { scene: true });
      await page.evaluate(() => new Promise((done) => setTimeout(done, 1800)));
      if (!await page.evaluate(() => Boolean(window.chapterFilm))) {
        failures.push(`${route} did not publish its scene through ?scene-debug, so where its labels sit could not be checked.`);
        continue;
      }
      const bands = await page.evaluate(() => [...document.querySelectorAll('main > .act')].map((act) => ({
        top: Math.round(act.getBoundingClientRect().top + window.scrollY),
        span: Number(act.dataset.stationSpan) || Math.round(act.getBoundingClientRect().height)
      })));
      let measured = 0;
      const misplaced = [];
      const covered = [];
      for (let a = 0; a < bands.length; a++) {
        for (const depth of LINE_END_DEPTHS) {
          await page.evaluate((to) => window.scrollTo(0, to), Math.round(bands[a].top + bands[a].span * depth));
          await settleFrozenFilm(page);
          const found = await page.evaluate(async (index, onlyLines, behind) => {
            const { Raycaster } = await import('/assets/vendor/three/three.module.min.js');
            const film = window.chapterFilm;
            const group = film.stations[index].group;
            const camera = film.camera;
            const V = camera.position.constructor;
            group.updateMatrixWorld(true);
            camera.updateMatrixWorld();
            const eye = new V().setFromMatrixPosition(camera.matrixWorld);
            // Each solid body, as its world box, with the node it belongs to: the child of the
            // set the body hangs from.
            const solids = [];
            group.traverse((n) => {
              if (!n.isMesh || !n.visible) return;
              let top = n;
              for (let p = n; p && p !== group; p = p.parent) {
                if (p.userData && (p.userData.ambient || p.userData.caption)) return;
                top = p;
              }
              const m = Array.isArray(n.material) ? n.material[0] : n.material;
              if (!m || (m.transparent && m.opacity < 0.5)) return;
              if (!n.geometry.boundingBox) n.geometry.computeBoundingBox();
              const bb = n.geometry.boundingBox;
              const lo = [Infinity, Infinity, Infinity];
              const hi = [-Infinity, -Infinity, -Infinity];
              for (let c = 0; c < 8; c++) {
                const v = new V(c & 1 ? bb.max.x : bb.min.x, c & 2 ? bb.max.y : bb.min.y, c & 4 ? bb.max.z : bb.min.z).applyMatrix4(n.matrixWorld);
                lo[0] = Math.min(lo[0], v.x); lo[1] = Math.min(lo[1], v.y); lo[2] = Math.min(lo[2], v.z);
                hi[0] = Math.max(hi[0], v.x); hi[1] = Math.max(hi[1], v.y); hi[2] = Math.max(hi[2], v.z);
              }
              solids.push({ node: top, lo, hi });
            });
            // And everything a line could go through, out of the whole scene: a film whose acts share one place has most of it outside its sets.
            const bodies = [];
            film.scene.traverseVisible((n) => {
              if (!n.isMesh) return;
              for (let p = n; p; p = p.parent) if (p.userData.ambient || p.userData.caption || p.userData.connective) return;
              const m = Array.isArray(n.material) ? n.material[0] : n.material;
              if (m && !(m.transparent && m.opacity < 0.5)) bodies.push(n);
            });
            // Does the segment from a to b pass through the box, short of b.
            const crosses = (a, b, lo, hi) => {
              let t0 = 0;
              let t1 = 0.98;
              const d = [b.x - a.x, b.y - a.y, b.z - a.z];
              const o = [a.x, a.y, a.z];
              for (let k = 0; k < 3; k++) {
                if (Math.abs(d[k]) < 1e-9) {
                  if (o[k] < lo[k] || o[k] > hi[k]) return false;
                  continue;
                }
                let u = (lo[k] - o[k]) / d[k];
                let w = (hi[k] - o[k]) / d[k];
                if (u > w) [u, w] = [w, u];
                t0 = Math.max(t0, u);
                t1 = Math.min(t1, w);
                if (t0 > t1) return false;
              }
              return true;
            };
            const out = { plates: 0, wrong: [], covered: [] };
            group.traverse((n) => {
              if (!n.userData || !n.userData.caption || !n.material) return;
              if (!n.parent) return;
              if (n.material.opacity < 0.75) return;
              // Only a plate a reader can see. Past a node the camera has flown by, its plate is
              // behind the lens, and a plate nobody sees cannot sit on the wrong object.
              const seen = new V().setFromMatrixPosition(n.matrixWorld).project(camera);
              if (seen.z > 1 || Math.abs(seen.x) > 1 || Math.abs(seen.y) > 1) return;
              const anchor = n.parent;
              const own = (s) => {
                for (let p = s.node; p; p = p.parent) if (p === anchor) return true;
                for (let p = anchor; p; p = p.parent) if (p === s.node) return true;
                return false;
              };
              // From the set as a whole, and not from one part of it.
              if (anchor === group || solids.every(own)) {
                const { names } = n.userData;
                if (!names || names.distanceTo(n.position) < 1e-3) return;
                out.plates++;
                const way = anchor.localToWorld(names.clone()).sub(eye);
                const far = way.length();
                const [met] = new Raycaster(eye, way.normalize(), 0.1, far).intersectObjects(bodies, false);
                if (met && far - met.distance > behind) out.covered.push(n.userData.caption);
                return;
              }
              if (onlyLines) return;
              out.plates++;
              const middle = new V().setFromMatrixPosition(anchor.matrixWorld);
              const blocker = solids.find((s) => !own(s) && crosses(eye, middle, s.lo, s.hi));
              if (blocker) out.wrong.push(n.userData.caption);
            });
            return out;
          }, a, !OWN_NODE_DEPTHS.includes(depth), LINE_END_BEHIND);
          measured += found.plates;
          for (const name of found.wrong) misplaced.push(`"${name}" in act ${a + 1} at ${Math.round(depth * 100)}%`);
          for (const name of found.covered) if (!LINE_ENDS_COVERED[route]?.includes(name)) covered.push(`"${name}" in act ${a + 1} at ${Math.round(depth * 100)}%`);
        }
      }
      if (measured === 0) {
        failures.push(`${route} drew no label hanging from a node of its own and none with a line at any sampled depth, so the check that labels sit on their own node measured nothing.`);
        continue;
      }
      if (covered.length) {
        failures.push(
          `${route} draws a label's line to something a reader cannot see, because another part stands in front of it: ${covered.slice(0, 6).join('; ')}. End the line on the side of the thing that is in the picture.`
        );
      }
      if (misplaced.length) {
        failures.push(
          `${route} draws a label while another node stands in front of the one it names, so the name sits on the wrong object: ${misplaced.slice(0, 6).join('; ')}. See nodeIsBehindAnother in engine.js.`
        );
      }
    }
  } finally {
    await browser.close();
  }
}

// While an act is being read, its set has a name on screen.
//
// A review on 2026-10-06 found act three's frame at half way naming nothing: the camera was up
// against the Wazuh Manager, the plates of the nodes behind it were rightly hidden, and the
// manager's own plate reached into the copy column and was faded out. A set with no name on it
// is shapes. Swarm labels and labels crossing the room do not count; they are not names.
//
// From 30% of the act, once its set has assembled. Act one opens on the page's title while its
// board builds itself, and the board's callouts arrive with the parts they name, after the first
// quarter of the act: an unnamed board at 10% is the build, not a missing name.
//
// And the names on screen are its own. A label is drawn over everything, so one that belongs to the set ahead hangs in front of this
// act's own walls: on 2026-12-23 four of act three's names stood on act two's server cabinets, and every check here passed. Asked only
// while the camera is parked, up to HELD_NAMES_DEPTH: once it has set off, the set ahead may name itself as it comes into view.
const NAMED_DEPTHS = [0.3, 0.4, 0.5];
const HELD_NAMES_DEPTH = 0.45;

async function checkFilmHoldsNamed(baseUrl) {
  const routes = await filmRoutes();
  if (routes.length === 0) {
    failures.push('The check that each act has a name on screen found no page carrying the film body class, so it measured nothing.');
    return;
  }

  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    for (const route of routes) {
      await openPage(page, `${baseUrl}${route}?still&scene-debug`, { scene: true });
      await page.evaluate(() => new Promise((done) => setTimeout(done, 1800)));
      if (!await page.evaluate(() => Boolean(window.chapterFilm))) {
        failures.push(`${route} did not publish its scene through ?scene-debug, so whether its acts carry names could not be checked.`);
        continue;
      }
      const bands = await page.evaluate(() => [...document.querySelectorAll('main > .act')].map((act) => ({
        top: Math.round(act.getBoundingClientRect().top + window.scrollY),
        span: Number(act.dataset.stationSpan) || Math.round(act.getBoundingClientRect().height)
      })));
      const unnamed = [];
      const strangers = [];
      for (let a = 0; a < bands.length; a++) {
        for (const depth of [...NAMED_DEPTHS, HELD_NAMES_DEPTH]) {
          await page.evaluate((to) => window.scrollTo(0, to), Math.round(bands[a].top + bands[a].span * depth));
          await settleFrozenFilm(page);
          const names = await page.evaluate((index) => {
            const film = window.chapterFilm;
            const camera = film.camera;
            camera.updateMatrixWorld();
            const V = camera.position.constructor;
            const drawn = (station) => {
              const found = [];
              if (!station.group.visible) return found;
              station.group.traverse((n) => {
                if (!n.userData || !n.userData.caption || !n.material) return;
                if (n.userData.swarm || n.userData.transient) return;
                if (n.material.opacity < 0.75) return;
                const at = new V().setFromMatrixPosition(n.matrixWorld).project(camera);
                if (at.z > 1 || Math.abs(at.x) > 1 || Math.abs(at.y) > 1) return;
                found.push(n.userData.caption);
              });
              return found;
            };
            return { own: drawn(film.stations[index]).length, others: film.stations.flatMap((station, i) => (i === index ? [] : drawn(station))) };
          }, a);
          if (names.own === 0 && depth !== HELD_NAMES_DEPTH) unnamed.push(`act ${a + 1} at ${Math.round(depth * 100)}%`);
          if (depth <= HELD_NAMES_DEPTH) for (const name of names.others) strangers.push(`"${name}" in act ${a + 1} at ${Math.round(depth * 100)}%`);
        }
      }
      if (strangers.length) {
        failures.push(
          `${route} draws another act's names over the set being read: ${strangers.slice(0, 6).join('; ')}. A label is drawn over everything, so a name from the set ahead hangs in front of this one. Hold it back until the camera is out of this set, as act three of Cyber Sentinel does by how far ahead its parts are.`
        );
      }
      if (unnamed.length) {
        failures.push(
          `${route} shows a set with no name on it while its act is being read: ${unnamed.join('; ')}. A plate that is hidden or faded everywhere at once leaves the reader looking at unlabelled shapes; move the plate that names what fills the frame, as act three's Wazuh Manager is with labelX.`
        );
      }
    }
  } finally {
    await browser.close();
  }
}

// The play control never takes a reader backwards, and is not offered where there is nothing
// to play.
//
// It plays the chapter by moving the scroll, and it stops itself at the bottom of the last act
// because past that the page is a comment form and a footer. Pressed from below that point it
// was scrolling the reader back up to it: measured at 932px of travel in the wrong direction,
// from a control sitting in full view at the foot of the page.
// How far apart two neighbouring acts' colours have to look.
//
// Measured as CIEDE2000 between the accents the page actually paints, not as hue degrees. Acts
// three and four were 22 degrees apart, which a hue check called different and which looked like
// one colour on screen, because the eye discriminates hue worst across exactly that
// blue to violet stretch. In perceptual terms they were 8.4 apart while the other two neighbouring
// pairs were 13.1 and 13.2. Widening act four to +42 degrees puts all three at 13.
//
// Ten, which is below what the page holds with room to move and above what a reader could not
// separate. Neighbours only: acts one and four are never on screen together.
const ACT_COLOUR_APART = 10;

function actLab([r, g, b]) {
  const lin = (v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
  const y = R * 0.2126 + G * 0.7152 + B * 0.0722;
  const z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const [fx, fy, fz] = [f(x), f(y), f(z)];
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

function actDeltaE(l1, l2) {
  const [L1, a1, b1] = l1;
  const [L2, a2, b2] = l2;
  const rad = Math.PI / 180;
  const C1 = Math.hypot(a1, b1);
  const C2 = Math.hypot(a2, b2);
  const Cb = (C1 + C2) / 2;
  const G = 0.5 * (1 - Math.sqrt(Cb ** 7 / (Cb ** 7 + 25 ** 7)));
  const ap1 = (1 + G) * a1;
  const ap2 = (1 + G) * a2;
  const Cp1 = Math.hypot(ap1, b1);
  const Cp2 = Math.hypot(ap2, b2);
  const hue = (b, ap) => {
    if (b === 0 && ap === 0) return 0;
    const h = Math.atan2(b, ap) / rad;
    return h >= 0 ? h : h + 360;
  };
  const hp1 = hue(b1, ap1);
  const hp2 = hue(b2, ap2);
  const dLp = L2 - L1;
  const dCp = Cp2 - Cp1;
  let dhp = 0;
  if (Cp1 * Cp2 !== 0) {
    dhp = hp2 - hp1;
    if (dhp > 180) dhp -= 360;
    else if (dhp < -180) dhp += 360;
  }
  const dHp = 2 * Math.sqrt(Cp1 * Cp2) * Math.sin((dhp / 2) * rad);
  const Lbp = (L1 + L2) / 2;
  const Cbp = (Cp1 + Cp2) / 2;
  let hbp = hp1 + hp2;
  if (Cp1 * Cp2 !== 0) {
    if (Math.abs(hp1 - hp2) > 180) hbp += hbp < 360 ? 360 : -360;
    hbp /= 2;
  }
  const T = 1 - 0.17 * Math.cos((hbp - 30) * rad) + 0.24 * Math.cos(2 * hbp * rad)
    + 0.32 * Math.cos((3 * hbp + 6) * rad) - 0.20 * Math.cos((4 * hbp - 63) * rad);
  const dTh = 30 * Math.exp(-(((hbp - 275) / 25) ** 2));
  const Rc = 2 * Math.sqrt(Cbp ** 7 / (Cbp ** 7 + 25 ** 7));
  const Sl = 1 + (0.015 * (Lbp - 50) ** 2) / Math.sqrt(20 + (Lbp - 50) ** 2);
  const Sc = 1 + 0.045 * Cbp;
  const Sh = 1 + 0.015 * Cbp * T;
  const Rt = -Math.sin(2 * dTh * rad) * Rc;
  return Math.sqrt((dLp / Sl) ** 2 + (dCp / Sc) ** 2 + (dHp / Sh) ** 2 + Rt * (dCp / Sc) * (dHp / Sh));
}

// Two acts a reader meets one after the other do not look like the same room.
async function checkFilmActColour(baseUrl) {
  const routes = await filmRoutes();
  if (routes.length === 0) {
    failures.push('The chapter act colour check found no page carrying the film body class, so it measured nothing.');
    return;
  }

  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    for (const route of routes) {
      await openPage(page, `${baseUrl}${route}?still&scene-debug`, { scene: true });
      await page.evaluate(() => new Promise((done) => setTimeout(done, 1800)));
      const bands = await page.evaluate(() => [...document.querySelectorAll('main > .act')].map((act, i) => ({
        act: i + 1,
        top: Math.round(act.getBoundingClientRect().top + window.scrollY),
        span: Number(act.dataset.stationSpan) || Math.round(act.getBoundingClientRect().height)
      })));
      if (bands.length < 2) {
        failures.push(route + ' carries the film body class and has fewer than two acts, so the act colour check measured nothing.');
        continue;
      }

      const accents = [];
      for (const band of bands) {
        await page.evaluate((to) => window.scrollTo(0, to), Math.round(band.top + band.span * 0.3));
        await settleFrozenFilm(page);
        const rgb = await page.evaluate(() => {
          const probe = document.createElement('span');
          probe.style.color = getComputedStyle(document.body).getPropertyValue('--scene-accent').trim();
          document.body.appendChild(probe);
          const c = getComputedStyle(probe).color;
          probe.remove();
          const parts = c.match(/\d+/g);
          return parts ? parts.slice(0, 3).map(Number) : null;
        });
        if (!rgb) {
          failures.push(route + ' act ' + band.act + ' does not paint a --scene-accent, so its colour could not be measured.');
          accents.push(null);
          continue;
        }
        accents.push({ act: band.act, lab: actLab(rgb) });
      }

      if (accents.some((a) => !a)) continue;
      for (let i = 0; i + 1 < accents.length; i++) {
        const apart = actDeltaE(accents[i].lab, accents[i + 1].lab);
        if (apart < ACT_COLOUR_APART) {
          failures.push(
            route + ' acts ' + accents[i].act + ' and ' + accents[i + 1].act + ' are ' + apart.toFixed(1)
            + ' apart to an eye, floor ' + ACT_COLOUR_APART + '. Two acts a reader meets one after the other read as one room, '
            + 'and hue degrees will not show it: the eye separates blues worst.'
          );
        }
      }
    }
  } finally {
    await browser.close();
  }
}

// How far two of a set's solid bodies may be into each other before one is standing inside the
// other, in the set's own units, and how solid a thing has to be to be asked about at all.
//
// The owner found act two's Wazuh Manager rotating through the last cabinet of the front row while
// every check here was green. Nothing asked. checkFilmTrafficPaths asks whether a bead passes
// through a body; the framing checks ask what one object does to the frame. Two bodies at one
// address was nobody's question, and the whole of a cabinet 21 units across was inside the manager
// for the second half of that act.
//
// Two units, because sets stand things against each other on purpose: a lit strip lies on a rack
// face, a unit stands proud of one. Those share a plane, not a volume. Four units of thickness to
// count as a body at all, for the same reason.
const BODY_CLASH = 2;
const BODY_SOLID = 4;
// How many depths of each act to sweep. A body that turns sweeps a wider box at forty five degrees
// than square on, and act two's manager grows from nothing across its act, so one frame is not a
// reading.
const BODY_DEPTHS = 13;

// Two boxes, each in its own orientation, by separating axis. Never along the world axes: act one's
// board is tilted, so a world aligned box around it is a slab of mostly air containing every
// component standing on it, and that form of this check reported fifteen clashes in act one of
// which all fifteen were the box rather than the board.
function bodyOverlap(A, B) {
  const dot = (u, v) => u.x * v.x + u.y * v.y + u.z * v.z;
  const t = { x: B.centre.x - A.centre.x, y: B.centre.y - A.centre.y, z: B.centre.z - A.centre.z };
  const axes = [...A.axes, ...B.axes];
  for (const a of A.axes) {
    for (const b of B.axes) {
      const c = { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x };
      const len = Math.hypot(c.x, c.y, c.z);
      if (len > 1e-6) axes.push({ x: c.x / len, y: c.y / len, z: c.z / len });
    }
  }
  let least = Infinity;
  for (const axis of axes) {
    const ra = A.half[0] * Math.abs(dot(axis, A.axes[0]))
      + A.half[1] * Math.abs(dot(axis, A.axes[1]))
      + A.half[2] * Math.abs(dot(axis, A.axes[2]));
    const rb = B.half[0] * Math.abs(dot(axis, B.axes[0]))
      + B.half[1] * Math.abs(dot(axis, B.axes[1]))
      + B.half[2] * Math.abs(dot(axis, B.axes[2]));
    const gap = ra + rb - Math.abs(dot(axis, t));
    if (gap <= 0) return 0;
    if (gap < least) least = gap;
  }
  return least;
}

// No set draws one solid body inside another.
async function checkFilmBodyClash(baseUrl) {
  const routes = await filmRoutes();
  if (routes.length === 0) {
    failures.push('The chapter body clash check found no page carrying the film body class, so it measured nothing.');
    return;
  }

  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    for (const route of routes) {
      await openPage(page, `${baseUrl}${route}?scene-debug`, { scene: true });
      await page.evaluate(() => new Promise((done) => setTimeout(done, 1800)));
      await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });
      if (!await page.evaluate(() => Boolean(window.chapterFilm))) {
        failures.push(route + ' did not publish its scene through ?scene-debug, so its bodies could not be measured.');
        continue;
      }
      const bands = await page.evaluate(() => [...document.querySelectorAll('main > .act')].map((act, i) => ({
        act: i + 1,
        top: Math.round(act.getBoundingClientRect().top + window.scrollY),
        span: Number(act.dataset.stationSpan) || Math.round(act.getBoundingClientRect().height)
      })));
      if (bands.length === 0) {
        failures.push(route + ' carries the film body class and has no acts, so the body clash check measured nothing.');
        continue;
      }

      let measured = 0;
      const caught = [];
      for (const band of bands) {
        let drawnInAct = 0;
        for (let d = 0; d < BODY_DEPTHS; d++) {
          const depth = d / (BODY_DEPTHS - 1);
          await page.evaluate((to) => window.scrollTo(0, to), Math.round(band.top + band.span * depth));
          await page.evaluate(() => new Promise((done) => {
            let n = 0;
            const tick = () => (++n > 40 ? done() : requestAnimationFrame(tick));
            requestAnimationFrame(tick);
          }));
          const { bodies, drawn } = await page.evaluate(([index, solid]) => {
            const film = window.chapterFilm;
            if (!film.stations[index]) return { bodies: [], drawn: 0 };
            let drawn = 0;
            const g = film.stations[index].group;
            const s = g.scale.x || 1;
            const out = [];
            const obbOf = (bb, m, child, label) => {
              const e = m.elements;
              const c = { x: (bb.min.x + bb.max.x) / 2, y: (bb.min.y + bb.max.y) / 2, z: (bb.min.z + bb.max.z) / 2 };
              const centre = {
                x: (e[0] * c.x + e[4] * c.y + e[8] * c.z + e[12] - g.position.x) / s,
                y: (e[1] * c.x + e[5] * c.y + e[9] * c.z + e[13] - g.position.y) / s,
                z: (e[2] * c.x + e[6] * c.y + e[10] * c.z + e[14] - g.position.z) / s
              };
              const axes = [];
              const half = [];
              const reach = [(bb.max.x - bb.min.x) / 2, (bb.max.y - bb.min.y) / 2, (bb.max.z - bb.min.z) / 2];
              for (let a = 0; a < 3; a++) {
                const col = { x: e[a * 4] / s, y: e[a * 4 + 1] / s, z: e[a * 4 + 2] / s };
                const len = Math.hypot(col.x, col.y, col.z);
                if (len < 1e-9) return null;
                axes.push({ x: col.x / len, y: col.y / len, z: col.z / len });
                half.push(reach[a] * len);
              }
              if (Math.min(half[0], half[1], half[2]) * 2 < solid) return null;
              return { child, label, centre, axes, half };
            };
            g.children.forEach((child, ci) => {
              if (!child.visible) return;
              child.updateWorldMatrix(true, true);
              child.traverse((n) => {
                if (!n.isMesh && !n.isInstancedMesh) return;
                if (!n.geometry) return;
                // Air and labels are skipped one by one, with anything hung inside them. Skipping the whole part a label hangs in
                // skipped the body it names too: a name hung from one of the Expression Parser's weights took that weight out of the
                // check (2026-10-28).
                let skip = false;
                for (let p = n; p && p !== g; p = p.parent) {
                  if (!p.visible || (p.userData && (p.userData.ambient || p.userData.caption))) skip = true;
                }
                if (skip) return;
                // A material that is switched off draws nothing, so it is not a body: the stand-in for an act not yet built is one.
                if (n.material && n.material.visible === false) return;
                if (n.material && n.material.opacity !== undefined && n.material.opacity < 0.05) return;
                drawn++;
                if (!n.geometry.boundingBox) n.geometry.computeBoundingBox();
                if (!n.geometry.boundingBox) return;
                n.updateWorldMatrix(true, false);
                if (n.isInstancedMesh) {
                  for (let k = 0; k < n.count; k++) {
                    const m = new n.matrixWorld.constructor();
                    n.getMatrixAt(k, m);
                    const b = obbOf(n.geometry.boundingBox, m.clone().premultiply(n.matrixWorld), ci, child.type + ' copy ' + k);
                    if (b) out.push(b);
                  }
                } else {
                  const b = obbOf(n.geometry.boundingBox, n.matrixWorld, ci, child.name || (child.type + ' ' + n.type));
                  if (b) out.push(b);
                }
              });
            });
            return { bodies: out, drawn };
          }, [band.act - 1, BODY_SOLID]);

          drawnInAct += drawn;
          measured += bodies.length;
          for (let a = 0; a < bodies.length; a++) {
            for (let b = a + 1; b < bodies.length; b++) {
              // Each child of a set is one model, compared with the others and never with its own parts: a Blender model is many
              // meshes inside one another by design. So separate objects have to be separate children of the set. Comparing every
              // mesh under one child was tried on 2026-10-28 and reported the home lab's desk models' own construction as 26 clashes.
              if (bodies[a].child === bodies[b].child) continue;
              const deep = bodyOverlap(bodies[a], bodies[b]);
              if (deep < BODY_CLASH) continue;
              caught.push('act ' + band.act + ' at ' + Math.round(depth * 100) + '%: "' + bodies[a].label
                + '" and "' + bodies[b].label + '" are ' + deep.toFixed(1) + ' units into each other');
            }
          }
        }
        // Thin things count here, which are no bodies to the test above: the first act of Linear Regression is all paper.
        if (drawnInAct === 0) {
          failures.push(route + ' act ' + band.act + ' draws nothing that is there at any depth, only air, labels and moving dots, so its set is missing and nothing of it could be measured.');
        }
      }

      if (measured === 0) {
        failures.push(route + ' carries the film body class and published no solid bodies at any depth, so the body clash check measured nothing.');
        continue;
      }
      if (caught.length) {
        const shown = [...new Set(caught)].slice(0, 5);
        failures.push(
          route + ' draws solid bodies inside each other at ' + caught.length + ' sampled pairs: ' + shown.join('; ')
          + '. A body standing inside another is two models at one address, and a body that turns sweeps through the one it is inside.'
        );
      }
    }
  } finally {
    await browser.close();
  }
}

async function checkFilmPlayControl(baseUrl) {

  const routes = await filmRoutes();
  if (routes.length === 0) {
    failures.push('The chapter play control check found no page carrying the film body class, so it measured nothing. Either the class was renamed or the check can no longer find the chapter pages.');
    return;
  }

  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    for (const route of routes) {
      await openPage(page, `${baseUrl}${route}`, { autoplay: true });
      if (!await sceneGoesLive(page)) {
        failures.push(`${route} never started its scene, so its play control was not pressed.`);
        continue;
      }
      // A scene that took ten seconds to come up has left the reader idle for ten seconds, and the film is playing by itself. A move of the
      // mouse stops that and starts the ten seconds again.
      await page.mouse.move(700, 450);
      await page.evaluate(() => new Promise((done) => setTimeout(done, 1500)));
      const has = await page.evaluate(() => Boolean(document.querySelector('.film-play')));
      if (!has) {
        failures.push(`${route} has no play control, so this check measured nothing. It is one of the pieces this form carries and it was built.`);
        continue;
      }
      // Two controls that do different things may not wear one costume.
      //
      // The opening screen carries both: a bare triangle and an uppercase mono word that opens
      // a video, and a bare triangle and an uppercase mono word that plays the film. They were
      // the same icon, the same type treatment and the same accent, so a reader could not tell
      // which was which until they pressed one.
      // Compared as pixels, because every other way of asking this measured the wrong thing.
      // One triangle is a background with a clip-path, the other is three borders on a
      // zero-sized box, so their computed styles differ completely while a reader sees one
      // shape; a check built on those styles passes whatever the page looks like. What a reader
      // has is the rendered mark, so that is what gets compared.
      //
      // Found as the part of its control that is hidden from a screen reader, and not by the name of its class. With the class of the one given
      // to the other the two are the same triangle, and a search by name finds nothing to compare.
      const boxes = await page.evaluate(() => {
        const at = (selector) => {
          const el = document.querySelector(selector);
          if (!el) return null;
          const r = el.getBoundingClientRect();
          if (r.width < 4 || r.height < 4) return null;
          return { x: Math.round(r.left), y: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height) };
        };
        const marks = { film: at('.film-play [aria-hidden="true"]') };
        if (document.querySelector('[data-video-id]')) marks.video = at('.video-play [aria-hidden="true"]');
        return marks;
      });
      const unmarked = Object.keys(boxes).filter((name) => !boxes[name]);
      if (unmarked.length > 0) {
        failures.push(`${route} has no mark this check can find on its ${unmarked.join(' or its ')} control (the part with aria-hidden, 4px or more), so whether a reader can tell the two controls apart was not measured.`);
      } else if (boxes.video) {
        const shots = {};
        for (const [name, clip] of Object.entries(boxes)) {
          shots[name] = await page.screenshot({ clip, encoding: 'base64' });
        }
        // Both scaled to one small grid before comparing, so this is about shape rather than
        // about one mark being a couple of pixels bigger than the other.
        const alike = await page.evaluate(async ([a, b]) => {
          const grid = 12;
          const read = async (data) => {
            const img = new Image();
            img.src = 'data:image/png;base64,' + data;
            await img.decode();
            const c = document.createElement('canvas');
            c.width = grid;
            c.height = grid;
            const ctx = c.getContext('2d', { willReadFrequently: true });
            ctx.drawImage(img, 0, 0, grid, grid);
            const px = ctx.getImageData(0, 0, grid, grid).data;
            const out = [];
            for (let i = 0; i < px.length; i += 4) {
              out.push(px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114);
            }
            const lo = Math.min(...out);
            const hi = Math.max(...out);
            const span = Math.max(1, hi - lo);
            return out.map((v) => (v - lo) / span);
          };
          const one = await read(a);
          const two = await read(b);
          let diff = 0;
          for (let i = 0; i < one.length; i++) diff += Math.abs(one[i] - two[i]);
          return Math.round((1 - diff / one.length) * 100);
        }, [shots.film, shots.video]);
        if (alike >= 88) {
          failures.push(`${route} draws the mark on its video control and the mark on its film play control ${alike}% alike as pixels. They sit on the same opening screen in the same colour and the same type and they do different things, so the shape is all a reader has to tell them apart.`);
        }
      }

      // The foot of the page, which is past the last act and past anything the film plays. The mouse first, as above: the two pictures take
      // a while without a graphics card.
      await page.mouse.move(760, 500);
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight - window.innerHeight));
      await page.evaluate(() => new Promise((done) => setTimeout(done, 600)));
      const offered = await page.evaluate(() => {
        const el = document.querySelector('.film-play');
        const style = window.getComputedStyle(el);
        const box = el.getBoundingClientRect();
        return style.display !== 'none'
          && style.visibility !== 'hidden'
          && Number(style.opacity) > 0.05
          && box.width > 0
          && box.height > 0;
      });
      if (offered) {
        failures.push(`${route} still offers its play control below the last act, where there is nothing left to play. A control that is visible is a control a reader will press.`);
      }
      const moved = await page.evaluate(async () => {
        const before = window.scrollY;
        document.querySelector('.film-play').click();
        await new Promise((done) => setTimeout(done, 900));
        return Math.round(window.scrollY - before);
      });
      if (moved < -2) {
        failures.push(`${route} play control scrolls the reader ${Math.abs(moved)}px back up the page when it is pressed from below the last act. Pressing play should never move a reader backwards.`);
      }

      // And from the top, where a reader actually presses it: does the page move at all.
      //
      // This check used to press play only from below the last act, where the right answer is
      // that nothing happens, and never once from a position where something should. So it was
      // green for the whole time the control did nothing, on every run, while the owner pressed
      // the button and watched the page sit still.
      //
      // What it did was real and invisible. portfolio-v2.css sets scroll-behavior: smooth on the
      // root, and the control calls window.scrollTo once a frame toward a target about four
      // pixels further on. Each call starts a fresh smooth scroll animation and the next frame
      // replaces it before it has travelled, so a run of 240px a second moved the page zero. A
      // single scrollTo on that page reaches 6px after 50ms and its target after 750ms; the same
      // call repeated every frame reaches nothing.
      //
      // Sixty pixels in a second, which a working control clears by a factor of four and a dead
      // one cannot reach. Not tied to the speed, so retuning the speed cannot quietly disable it.
      const PLAY_CARRIES = 60;
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.evaluate(() => new Promise((done) => setTimeout(done, 700)));
      const carried = await page.evaluate(async () => {
        const from = window.scrollY;
        document.querySelector('.film-play').click();
        await new Promise((done) => setTimeout(done, 1000));
        return { from: Math.round(from), to: Math.round(window.scrollY) };
      });
      // And the reader can take it back with a key, not only with the wheel.
      //
      // Pressing play leaves the button focused, so every keystroke afterwards arrived with the
      // button as its target, and the exemption that stops the control cancelling its own click
      // waved all of them through. The arrow keys scrolled while the film played over the top of
      // them. Wheel and pointer were fine the whole time, which is why nothing caught it.
      // Pressed on the control while the control holds focus, because that is the state a mouse
      // click leaves behind and it is the whole reason the fault was invisible. A key dispatched
      // at the window instead has the window as its target, takes the ordinary path, and passes
      // whether the page is right or wrong: this check was written that way first and proved
      // nothing.
      const gaveWay = await page.evaluate(async () => {
        const el = document.querySelector('.film-play');
        el.focus();
        await new Promise((done) => setTimeout(done, 200));
        (document.activeElement || el).dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
        await new Promise((done) => setTimeout(done, 700));
        const after = window.scrollY;
        await new Promise((done) => setTimeout(done, 700));
        return { still: Math.round(window.scrollY - after), focused: document.activeElement === el };
      });
      if (!gaveWay.focused) {
        failures.push(`${route} play control cannot take keyboard focus, so whether a key stops the film could not be measured.`);
      }
      if (gaveWay.still > 8) {
        failures.push(
          `${route} keeps playing after the reader presses a key: the page moved another ${gaveWay.still}px. `
          + 'Anything the reader does has to take the film back off them, and a key is the one that is easy to miss, '
          + 'because pressing play leaves the control focused and every keystroke then arrives on the control.'
        );
      }
      await page.evaluate(() => { const el = document.querySelector('.film-play'); if (el && el.textContent.trim() === 'Stop') el.click(); });

      const travelled = carried.to - carried.from;
      if (travelled < PLAY_CARRIES) {
        failures.push(
          `${route} play control moves the page ${travelled}px in a second when pressed from the top, floor ${PLAY_CARRIES}px. `
          + 'A control that says it plays the chapter and leaves the reader where they were is a dead button. '
          + 'Check scroll-behavior on the root: a per frame scrollTo cannot outrun a smooth scroll animation it restarts every frame.'
        );
      }
    }
  } finally {
    await browser.close();
  }
}

// The film plays itself when the reader is idle. Owner ruling, 2026-10-18, for every film page.
//
// Scroll stays the way to move. After ten seconds with no input the film plays from where the reader is, any mouse movement stops a
// film that started itself, it goes round from the end of the last act to the first, and it never starts with the settings panel's
// Autoplay set to Off or under the operating system's reduced motion. Each of those is a case here, run against the real page and read
// from the scroll position over real seconds, because the fault each one exists for is a page that moves when it should not or stands
// still when it should move, and only time shows either. The Off and reduced motion cases each get a browser context of their own: the
// site saves the Autoplay choice, and a choice left behind would make the next page tested start with it already made.
//
// It costs about a minute a film page, most of it the ten seconds of waiting each case needs.
const AUTOPLAY_IDLE_SECONDS = 10;
const AUTOPLAY_MOVED_PX = 100;

async function checkFilmAutoplay(baseUrl) {
  const routes = await filmRoutes();
  if (routes.length === 0) {
    failures.push('The autoplay check found no page carrying the film body class, so it measured nothing.');
    return;
  }

  const browser = await launchTestBrowser('scene');
  const wait = (page, seconds) => page.evaluate((ms) => new Promise((done) => setTimeout(done, ms)), seconds * 1000);
  const scrollTo = (page, y) => page.evaluate((to) => {
    document.documentElement.style.scrollBehavior = 'auto';
    window.scrollTo(0, to);
    document.documentElement.style.scrollBehavior = '';
  }, y);
  const actTops = (page) => page.evaluate(() => [...document.querySelectorAll('main > .act')].map((act) => Math.round(act.getBoundingClientRect().top + window.scrollY)));
  // A page is still moving for a moment after a scroll: the 3D scene goes live (body.scene-live), the copy takes its
  // column beside it, the page re-wraps and the browser shifts the scroll to keep its place. On a slow start that lands
  // after the first second, and a fixed one second wait read it as the film playing itself (moved 6px, 2026-10-23).
  // So the first reading waits until scroll and page height have held still for a second, up to 15s. Autoplay starts
  // after ten idle seconds and loops, so it never holds still and is still caught by the reading after it.
  const settle = (page) => page.evaluate(async () => {
    const deadline = performance.now() + 15000;
    let last = '';
    let since = performance.now();
    while (performance.now() < deadline) {
      const now = `${Math.round(window.scrollY)}/${document.documentElement.scrollHeight}`;
      if (now !== last) { last = now; since = performance.now(); }
      else if (performance.now() - since >= 1000) return;
      await new Promise((done) => setTimeout(done, 100));
    }
  });
  const playEnd = (page) => page.evaluate(() => {
    const acts = document.querySelectorAll('main > .act');
    const last = acts[acts.length - 1];
    return Math.round(last.getBoundingClientRect().top + window.scrollY + last.offsetHeight - window.innerHeight);
  });
  const openWithAutoplay = async (page, url) => {
    await openPage(page, url, { autoplay: true });
    if (!await sceneGoesLive(page)) throw new Error(`${new URL(url).pathname} never started its scene, so whether it plays by itself was not measured.`);
  };
  async function fresh(context, url) {
    const page = await context.newPage();
    await page.setCacheEnabled(false);
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    await openWithAutoplay(page, url);
    await page.mouse.move(700, 450);
    return page;
  }
  try {
    for (const route of routes) {
      const url = `${baseUrl}${route}`;

      // Idle: it starts by itself, from where the reader is.
      {
        const context = await browser.createBrowserContext();
        const page = await fresh(context, url);
        const tops = await actTops(page);
        if (tops.length < 2) {
          failures.push(`${route} has fewer than two acts, so the autoplay check measured nothing.`);
          await context.close();
          continue;
        }
        await scrollTo(page, tops[0] + 200);
        // Where the page is one second after that, two seconds before the film may play and a second and a half after it should. Read in one
        // call and by the page's own clock: on a machine busy painting each call can take a second by itself, and three made ten out of eight.
        const [from, early, later] = await page.evaluate(async (seconds) => {
          const start = performance.now();
          const read = [];
          for (const at of seconds) {
            await new Promise((done) => setTimeout(done, start + at * 1000 - performance.now()));
            read.push(window.scrollY);
          }
          return read;
        }, [1, AUTOPLAY_IDLE_SECONDS - 2, AUTOPLAY_IDLE_SECONDS + 1.5]);
        if (Math.abs(early - from) > 2) {
          failures.push(`${route} moved ${early - from}px within ${AUTOPLAY_IDLE_SECONDS - 2} seconds of the reader's last input. The film must wait ${AUTOPLAY_IDLE_SECONDS} seconds of idleness before it plays itself.`);
        }
        if (later - from < AUTOPLAY_MOVED_PX) {
          failures.push(`${route} did not play itself after ${AUTOPLAY_IDLE_SECONDS} idle seconds: it moved ${later - from}px by ${(AUTOPLAY_IDLE_SECONDS + 1.5).toFixed(1)} seconds. See the idle autoplay in film.js.`);
        }

        // A mouse movement stops it at once.
        await page.mouse.move(760, 500, { steps: 4 });
        const stoppedAt = await page.evaluate(() => window.scrollY);
        await wait(page, 1.5);
        const stillAt = await page.evaluate(() => window.scrollY);
        if (Math.abs(stillAt - stoppedAt) > 2) {
          failures.push(`${route} kept playing for ${stillAt - stoppedAt}px after the mouse moved. A film that started itself stops the moment the reader moves.`);
        }

        // The loop: idle near the end of the last act, and the film comes round to the first act.
        const end = await playEnd(page);
        await scrollTo(page, end - 240);
        await wait(page, AUTOPLAY_IDLE_SECONDS + 4);
        const after = await page.evaluate(() => window.scrollY);
        if (after >= tops[1]) {
          failures.push(`${route} did not go round: idle near the end of the last act, the page was at ${after}px ${AUTOPLAY_IDLE_SECONDS + 4} seconds later, past act two's top at ${tops[1]}px. Played by itself, the film returns to the first act after the last.`);
        }
        await context.close();
      }

      // The settings panel's Autoplay choice set to Off.
      {
        const context = await browser.createBrowserContext();
        const page = await fresh(context, url);
        const select = await page.$('[data-autoplay-select]');
        if (!select) {
          failures.push(`${route} has no Autoplay choice in its settings panel, so a reader cannot turn the film's autoplay off.`);
        } else {
          await page.evaluate(() => { const s = document.querySelector('[data-autoplay-select]'); s.value = 'off'; s.dispatchEvent(new Event('change')); });
          await scrollTo(page, (await actTops(page))[0] + 200);
          await settle(page);
          const from = await page.evaluate(() => window.scrollY);
          await wait(page, AUTOPLAY_IDLE_SECONDS + 1);
          const at = await page.evaluate(() => window.scrollY);
          if (Math.abs(at - from) > 2) {
            failures.push(`${route} played itself with Autoplay set to Off in the settings panel (moved ${at - from}px).`);
          }
        }
        await context.close();
      }

      // The operating system's reduced motion.
      {
        const context = await browser.createBrowserContext();
        const page = await context.newPage();
        await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
        await page.setCacheEnabled(false);
        await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
        await openWithAutoplay(page, url);
        await scrollTo(page, (await actTops(page))[0] + 200);
        await settle(page);
        const from = await page.evaluate(() => window.scrollY);
        await wait(page, AUTOPLAY_IDLE_SECONDS + 1);
        const at = await page.evaluate(() => window.scrollY);
        if (Math.abs(at - from) > 2) {
          failures.push(`${route} played itself under the operating system's reduced motion setting (moved ${at - from}px).`);
        }
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
}

// Playing, a film never stands still, and everything in it is there for long enough to be read.
//
// It used to hold at each act for as long as the act's words take to read, and this check held it to that: up to 25 seconds in which the page
// did not move. The owner, 2026-12-24: "the autoplay gets extremely slow BETWEEN ACTS to a point it seems like its not even playing", and of
// the names in the scenes, for a reader who scrolls: "it feels too quick". Since then a film does not hold, and the time to read is in how tall
// its acts are, where a reader who scrolls has it too. Every film is played from its first act to the end of its last, and five things asked:
//
//   pace     no second of it goes slower or faster than PLAY_TRAVEL
//   picture  something in it is always moving: it is looked at twice a second, and PLAY_STILL.looks times in a row with less than
//            PLAY_STILL.share of it changed is a film that seems to have stopped. The page went on, and in the second act of Linear Regression the
//            picture stood for two seconds while a name was being read
//   words    an act's words stand still for PLAY_READ of the time it takes to read them all
//   names    a name in the scene, once it is up, stays for PLAY_NAME_LEAST of the window's height: over three seconds, about eight turns of a wheel
//   spot     a film's names come one at a time and at one spot of the window, and while an act is read there is always one
//
// The picture is drawn at a quarter of its size, which is enough to see that it moves and costs a sixteenth.
//
// NAMED_IN_PLACE has the acts whose names may stand on the things they name instead, by the owner's leave that day: all of Cyber Sentinel's, which
// stay on its machines for as long as those are in the picture, and the sums of the Expression Parser's second act, which come in pairs, one
// beside each of its two trains, because the one is only wrong because of the other. The other four are asked of those too.
const PLAY_TRAVEL = [200, 280]; // px a second, in a window 900px tall
const PLAY_STILL = { looks: 2, share: 0.003, change: 10 }; // the change is how much of 255 a dot has to change to count
const PLAY_DRAWN = 0.25; // of its size
const PLAY_WORDS_PER_SECOND = 4;
const PLAY_READ = 0.6;
const PLAY_READ_SLACK = 0.1; // seconds
const PLAY_NAME_LEAST = 0.78; // of the window's height
const PLAY_SPOT_MOVED = 4; // px
const PLAY_UNNAMED_MOST = 0.1; // of the window's height: the scene glides after the scroll, and is this far behind it when an act begins
const PLAY_EVERY = 3; // frames, of the sixty in a second
const NAMED_IN_PLACE = {
  '/chapters/cyber-sentinel.html': { 1: 'any', 2: 'any', 3: 'any', 4: 'any' },
  '/chapters/expression-parser.html': { 2: 'pairs' }
};

// Runs in the page, under a held clock. Plays on for a second, and says for one frame in PLAY_EVERY where the page is, where the words of each act
// are in the window, and which names are in the picture, each with where it stands in the window. At each half of the second also how much of the
// picture has `changed` since the last time, as a share of it.
function readWhilePlaying(every, change) {
  const { camera, stations } = window.chapterFilm;
  const pins = [...document.querySelectorAll('main > .act')].map((act) => act.querySelector('.act-pin'));
  const canvas = document.getElementById('chapter-scene');
  window.lookedAt ??= { pen: new OffscreenCanvas(canvas.width, canvas.height).getContext('2d', { willReadFrequently: true }), dots: null };
  const spot = camera.position.clone();
  const read = [];
  for (let frame = every; frame <= 60; frame += every) {
    const look = frame % 30 === 0;
    window.heldClock.run(every, look);
    let changed = null;
    if (look) {
      const { pen, dots: before } = window.lookedAt;
      pen.drawImage(canvas, 0, 0);
      const { data } = pen.getImageData(0, 0, canvas.width, canvas.height);
      if (before) {
        changed = 0;
        for (let i = 0; i < data.length; i += 4) if ([0, 1, 2].some((c) => Math.abs(data[i + c] - before[i + c]) > change)) changed += 4 / data.length;
      }
      window.lookedAt.dots = data;
    }
    camera.updateMatrixWorld();
    const names = [];
    stations.forEach(({ group }, i) => group.traverseVisible((node) => {
      const { caption, sub, swarm, transient } = node.userData;
      if (!caption || swarm || transient || !(node.material.opacity >= 0.5)) return;
      spot.setFromMatrixPosition(node.matrixWorld).project(camera);
      if (spot.z > 1 || Math.abs(spot.x) > 1 || Math.abs(spot.y) > 1) return;
      names.push({ act: i + 1, words: sub ? caption + ', ' + sub : caption, x: ((spot.x + 1) * innerWidth) / 2, y: ((1 - spot.y) * innerHeight) / 2 });
    }));
    read.push({ at: window.scrollY, words: pins.map((pin) => pin.getBoundingClientRect().top), names, changed });
  }
  return { read, playing: document.body.classList.contains('is-playing') };
}

async function checkFilmPlaysThrough(baseUrl) {
  const routes = await filmRoutes();
  if (routes.length === 0) {
    failures.push('The check of what a film shows while it plays found no page carrying the film body class, so it measured nothing.');
    return;
  }

  const tall = 900;
  const second = 60 / PLAY_EVERY;
  const browser = await launchTestBrowser('scene');
  try {
    for (const route of routes) {
      // A page for each: the clock is held by a script that would run twice in a page that opens a second film.
      const page = await browser.newPage();
      await page.setCacheEnabled(false);
      await page.setViewport({ width: 1440, height: tall, deviceScaleFactor: PLAY_DRAWN });
      await openPage(page, `${baseUrl}${route}?scene-debug`, { scene: true, heldClock: true });
      if (!await page.evaluate(() => Boolean(window.chapterFilm && document.querySelector('.film-play')))) {
        failures.push(`${route} has no play control or did not publish its scene through ?scene-debug, so what it shows while it plays was not measured.`);
        continue;
      }
      const acts = await page.evaluate(() => [...document.querySelectorAll('main > .act')].map((act) => ({
        top: act.getBoundingClientRect().top + window.scrollY,
        words: act.innerText.split(/\s+/).filter(Boolean).length
      })));
      const rides = await filmRides(page);
      const end = await page.evaluate(() => {
        window.heldClock.run(60, false);
        document.querySelector('.film-play').click();
        return Math.floor([...document.querySelectorAll('main > .act')].at(-1).getBoundingClientRect().bottom + window.scrollY - window.innerHeight);
      });

      // A second at a time, with the page told in between where it has got to: its words arrive by an observer, and names keep clear of them.
      const played = [];
      for (let playing = true; playing && played.length < (end / PLAY_TRAVEL[0] + 5) * second;) {
        const part = await page.evaluate(readWhilePlaying, PLAY_EVERY, PLAY_STILL.change);
        played.push(...part.read);
        playing = part.playing;
        await page.evaluate(() => window.heldClock.settle());
      }
      const ended = played.findIndex(({ at }) => at >= end - 1);
      if (ended >= 0) played.length = ended + 1;
      const actAt = (at) => acts.filter(({ top }) => top <= at + 1).length || 1;

      const paces = played.slice(second).map(({ at }, i) => ({ px: Math.round(at - played[i].at), act: actAt(played[i].at) }));
      const slowest = paces.reduce((a, b) => (b.px < a.px ? b : a));
      const fastest = paces.reduce((a, b) => (b.px > a.px ? b : a));
      if (slowest.px < PLAY_TRAVEL[0] || fastest.px > PLAY_TRAVEL[1]) {
        failures.push(`${route} does not play at one pace: ${slowest.px}px a second at its slowest, in act ${slowest.act}, and ${fastest.px}px a second, in act ${fastest.act}, at its fastest, outside ${PLAY_TRAVEL[0]} to ${PLAY_TRAVEL[1]}. A film that slows down reads as one that has stopped playing: see PLAY_SPEED in assets/js/film.js.`);
      }
      if (ended < 0) {
        failures.push(`${route} does not play to the end of its last act: in the time that takes at ${PLAY_TRAVEL[0]}px a second it got to ${Math.round(played.at(-1).at)}px of ${end}px. See stepPlay in assets/js/film.js.`);
        continue;
      }

      const looks = played.filter(({ changed }) => changed !== null);
      const stood = looks.map((_, i) => looks.slice(i, i + PLAY_STILL.looks))
        .find((row) => row.length === PLAY_STILL.looks && row.every(({ changed }) => changed < PLAY_STILL.share));
      if (looks.length < 20) failures.push(`${route} was looked at ${looks.length} times while it played, so whether its picture moves was not measured.`);
      if (stood) {
        failures.push(`${route} shows a picture that stands still while the film plays: ${PLAY_STILL.looks} times in a row, half a second apart, no more than ${(Math.max(...stood.map(({ changed }) => changed)) * 100).toFixed(2)}% of it changed, from ${Math.round(stood[0].at)}px down the page, in act ${actAt(stood[0].at)}, floor ${PLAY_STILL.share * 100}%. Let the camera drift while it waits.`);
      }

      const unread = acts.map(({ words }, i) => {
        const still = played.filter((now, n) => n > 0 && Math.abs(now.words[i] - played[n - 1].words[i]) < 0.5 && Math.abs(now.words[i]) < tall).length / second;
        return { act: i + 1, words, still, takes: words / PLAY_WORDS_PER_SECOND };
      }).filter(({ still, takes }) => still < takes * PLAY_READ - PLAY_READ_SLACK);
      if (unread.length) {
        failures.push(`${route} plays past words before a reader can take them in: ${unread.map(({ act, words, still, takes }) => `act ${act}'s ${words} words stand still for ${still.toFixed(1)}s of the ${takes.toFixed(1)}s it takes to read them`).join('; ')}, floor ${PLAY_READ * 100}%. Make the act taller, in the film's own stylesheet.`);
      }

      const named = NAMED_IN_PLACE[route] ?? {};
      const up = new Map();
      const brief = [];
      const goes = ({ words, act, first, last }) => {
        if (last - first < PLAY_NAME_LEAST * tall) brief.push(`"${words}" in act ${act} after ${Math.round(last - first)}px`);
      };
      const crowded = new Set();
      const moved = new Set();
      let spot = null;
      const unnamed = acts.map(() => ({ from: null, most: 0 }));
      for (const { at, names } of played) {
        const there = new Set(names.map(({ act, words }) => `${act} ${words}`));
        for (const [key, name] of up) if (!there.has(key)) { goes(name); up.delete(key); }
        for (const { act, words } of names) {
          const key = `${act} ${words}`;
          if (!up.has(key)) up.set(key, { act, words, first: at });
          up.get(key).last = at;
        }

        const asked = names.filter(({ act }) => named[act] !== 'any');
        const pair = asked.length === 2 && asked.every(({ act }) => named[act] === 'pairs');
        if (asked.length > 1 && !pair) crowded.add(asked.map(({ words }) => `"${words}"`).join(' with '));
        if (asked.length === 1) {
          const [{ words, x, y }] = asked;
          spot ??= { words, x, y };
          const off = Math.hypot(x - spot.x, y - spot.y);
          if (off > PLAY_SPOT_MOVED) moved.add(`"${words}" stands ${Math.round(off)}px from where "${spot.words}" does`);
        }

        const act = actAt(at);
        const gap = unnamed[act - 1];
        const read = named[act] !== 'any' && at >= acts[act - 1].top && at <= (rides[act - 1]?.from ?? end);
        if (!read || asked.length) gap.from = null;
        else gap.most = Math.max(gap.most, at - (gap.from ??= at));
      }
      for (const name of up.values()) goes(name);
      if (up.size === 0) failures.push(`${route} has no name in the picture at the end of its last act, so how long its names stay cannot have been measured rightly.`);
      if (brief.length) {
        failures.push(`${route} takes names away before a reader has had them: ${brief.slice(0, 6).join('; ')}, floor ${Math.round(PLAY_NAME_LEAST * tall)}px. Start the next name of that act later, or make the act taller.`);
      }
      if (crowded.size) {
        failures.push(`${route} has several names in the picture at once: ${[...crowded].slice(0, 4).join('; ')}. A reader who goes by looks at one: see oneAtATime in assets/js/scene/names.js.`);
      }
      if (moved.size) {
        failures.push(`${route} does not keep its names at one spot of the window: ${[...moved].slice(0, 4).join('; ')}. See say in assets/js/scene/names.js.`);
      }
      const bare = unnamed.map(({ most }, i) => ({ act: i + 1, most })).filter(({ most }) => most > PLAY_UNNAMED_MOST * tall);
      if (bare.length) {
        failures.push(`${route} names nothing for a while in the middle of an act: ${bare.map(({ act, most }) => `${Math.round(most)}px of act ${act}`).join('; ')}, ceiling ${PLAY_UNNAMED_MOST * tall}px. Let each name stay until the next one takes over.`);
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
}

async function checkStaticReferences() {
  const files = await walkFiles(repoRoot);
  for (const file of files) {
    const content = await readFile(file, 'utf8');
    for (const reference of extractReferences(content, file)) {
      const localPath = localPathFromUrl(reference.value);
      if (!localPath) continue;
      const target = await resolveFileTarget(localPath, file);
      if (!target.ok) {
        const sourcePath = toDisplayPath(file);
        const targetPath = toDisplayPath(target.filePath);
        failures.push(`${sourcePath} references missing ${reference.value} (${target.reason || targetPath})`);
      }
    }
  }
}

function routeToFile(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }

  const normalized = decoded.endsWith('/') ? `${decoded}index.html` : decoded;
  const filePath = resolve(repoRoot, `.${normalized}`);
  return isInsideRepo(filePath) ? filePath : null;
}

// swaps: site paths answered with another file of the repository, for a check that needs the site with one file exchanged.
// swaps: files that are handed out in place of others. late: how many milliseconds everything under a path is held back, as on a slow connection.
function startStaticServer(swaps = {}, late = {}) {
  const server = createServer(async (request, response) => {
    const url = new URL(request.url || '/', 'http://127.0.0.1');
    const filePath = routeToFile(swaps[url.pathname] || url.pathname);
    for (const [folder, held] of Object.entries(late)) if (url.pathname.startsWith(folder)) await new Promise((go) => setTimeout(go, held));
    if (!filePath) {
      response.writeHead(400);
      response.end('Bad request');
      return;
    }

    try {
      const info = await stat(filePath);
      if (!info.isFile()) throw new Error('not a file');
      const type = mimeTypes.get(extname(filePath).toLowerCase()) || 'application/octet-stream';
      if (plantedEdits(filePath).length > 0) {
        response.writeHead(200, { 'content-type': type });
        response.end(await readFile(filePath, 'utf8'));
        return;
      }
      response.writeHead(200, { 'content-length': info.size, 'content-type': type });
      createReadStream(filePath).pipe(response);
    } catch {
      response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      response.end('Not found');
    }
  });

  return new Promise((resolveStart, rejectStart) => {
    server.once('error', rejectStart);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolveStart({ server, baseUrl: `http://127.0.0.1:${address.port}` });
    });
  });
}

async function smokeTestRoutes(baseUrl) {
  for (const item of smokeRoutes) {
    const response = await fetch(`${baseUrl}${item.route}`);
    if (!response.ok) {
      failures.push(`Smoke route ${item.route} returned HTTP ${response.status}`);
    }
  }
}

// A port nothing is listening on: the system picks it for a server that is closed again at once.
function findFreePort() {
  return new Promise((resolvePort, rejectPort) => {
    const probe = createServer();
    probe.once('error', rejectPort);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolvePort(port));
    });
  });
}

// npm run dev:site, the server pages are looked at on before they are pushed. An error thrown out of its request handler
// ends the process, so one mistyped address can take the preview away from every open page. Two addresses it cannot read
// are asked for, because they fail in different places: /%E0 cannot be decoded, and // is not an address at all.
//
// The server's text is read here and run from standard input, in the folder it lives in, so that --prove can hand it a
// doctored copy. Starting the file by name would always run the one on disk.
async function checkPreviewServerKeepsServing() {
  const text = await readFile(resolve(repoRoot, 'tools/serve-site.mjs'), 'utf8');
  const port = await findFreePort();
  const child = spawn(process.execPath, ['--input-type=module', '-'], { cwd: scriptDir, env: { ...process.env, PORT: String(port) } });
  let said = '';
  child.stderr.on('data', (chunk) => { said += chunk; });
  // A server that ends before it has read its text breaks this pipe. That is reported below as a server that did not
  // start; without a listener here it would end the whole site check.
  child.stdin.once('error', () => {});
  const ended = new Promise((done) => { child.once('close', done); child.once('error', done); });
  const started = new Promise((done) => {
    child.stdout.on('data', (chunk) => { said += chunk; done(true); });
    child.once('close', () => done(false));
    child.once('error', (error) => { said += error.message; done(false); });
    setTimeout(() => done(false), 15000).unref();
  });
  // The status, or null when the connection was dropped or refused.
  const statusOf = (address) => fetch(`http://127.0.0.1:${port}${address}`, { signal: AbortSignal.timeout(5000) }).then((response) => response.status, () => null);
  try {
    child.stdin.end(text);
    if (!await started || await statusOf('/robots.txt') !== 200) {
      failures.push(`The local preview server (tools/serve-site.mjs) did not start and serve /robots.txt, so it was not tested with an address it cannot read. It said: ${said.match(/^\w*Error\b.*$/m)?.[0] || said.trim().slice(0, 200) || 'nothing'}`);
      return;
    }
    for (const address of ['/%E0', '//']) {
      const status = await statusOf(address);
      const next = await statusOf('/robots.txt');
      if (status === 400 && next === 200) continue;
      failures.push(`The local preview server (tools/serve-site.mjs) answered ${address} with ${status ?? 'nothing'} and the request after it with ${next ?? 'nothing'}. An address it cannot read gets 400, and the server goes on serving.`);
      if (next !== 200) return;
    }
  } finally {
    child.kill();
    await ended;
  }
}

// Every page a check opens may load from the local copy of the site and from nowhere else.
// Without this the browser runs the page exactly as a visitor's would: it asks the live Supabase
// project for comments, fetches a library from a CDN, and once a page has been open about six
// seconds the visitor counter records a visit in the production data. A check measures the files
// in this repository; it should neither depend on nor write to anything outside it.
//
// Puppeteer's rule for interception: once it is on, every request stalls until it is continued or
// aborted, so both branches end in one of the two. What was refused is kept per page, so a check
// can ask what a page tried to reach.
const guardedPages = new WeakMap();

async function guardPage(page, origin) {
  if (guardedPages.has(page)) return;
  const refused = [];
  guardedPages.set(page, refused);
  await page.setRequestInterception(true);
  page.on('request', (request) => {
    if (request.isInterceptResolutionHandled()) return;
    const target = request.url();
    if (target === origin || target.startsWith(`${origin}/`) || /^(data|blob|about):/.test(target)) {
      request.continue();
      return;
    }
    refused.push(target);
    request.abort('blockedbyclient');
  });
}

function refusedRequests(page) {
  return guardedPages.get(page) || [];
}

// How every browser check opens a page. It waits for what the checks actually depend on: the
// load event, the web fonts (copy wraps differently without them, and the frame fit check is
// a measurement of wrapping), and, for a chapter opened with ?scene-debug, the scene handle.
//
// It used to wait for networkidle2, and that cannot be relied on for a page drawing WebGL
// without a GPU, which is what every CI runner is. Measured on this page with Chrome's GPU
// switched off: every request had finished inside half a second, and Chrome still had not
// reported the network idle after 30. With WebGL off as well it reported idle at 1.1s. CI
// timed out in the first browser check on every push from 2026-09-18 on, so none of the checks
// after it ever ran there.
//
// A scene that never publishes is not swallowed here: the wait ends, and each check's own test
// of window.chapterFilm reports the failure in its own words.
// After a jump on a frozen film (?still), waits until the scene has stopped changing.
//
// Every check that reads a frozen film used to wait a fixed 40 or 50 frames here, for a camera that with ?still has no glide and
// lands in one frame. Measured on 2026-12-19 at 13 depths of every act of all four films, in the default theme and in Light: the
// picture of the page 10 frames after a jump matched the picture at 50 frames at all 416 places, give or take the two or three
// pixels two pictures of a settled page differ by. At 3 frames it did not: a fifth of the places were still being drawn, by up
// to 107,841 pixels, because labels are placed and the scene is faded behind the copy over a few frames after the camera lands.
//
// So not a smaller fixed number either. The page is watched: how far it is scrolled, its camera, every part's visibility and strength,
// every label's slot and place. The wait ends when none of that has changed for FROZEN_SETTLE.steady frames in a row and at least
// FROZEN_SETTLE.least frames have passed.
//
// A film still changing after FROZEN_SETTLE.most frames is not at the place it was asked for, so nothing read from it counts and the
// check stops. On 2026-12-24 a wait that ran out in silence had left the page 30 to 60px short of that place and still scrolling, and
// checkFilmActsMove took the last of the scroll for something in the act that moves by itself.
const FROZEN_SETTLE = { least: 12, steady: 6, most: 50 };

async function settleFrozenFilm(page) {
  const settled = await page.evaluate(({ least, steady, most }) => new Promise((done) => {
    const film = window.chapterFilm;
    const round = (value) => Math.round(value * 1e4) / 1e4;
    const state = () => {
      if (!film) return '';
      const out = [window.scrollY, ...film.camera.matrixWorld.elements.map(round), round(film.camera.fov)];
      film.scene.traverse((node) => {
        out.push(node.visible ? 1 : 0);
        if (node.material && node.material.opacity !== undefined) out.push(round(node.material.opacity));
        if (node.userData && node.userData.caption) out.push(node.userData.plateSlot === undefined ? -1 : node.userData.plateSlot, round(node.position.x), round(node.position.y), round(node.position.z));
      });
      return out.join(',');
    };
    let frame = 0;
    let same = 0;
    let last = null;
    const tick = () => {
      frame++;
      const now = state();
      same = now === last ? same + 1 : 0;
      last = now;
      // With no scene to watch the wait is the full one, as it was.
      if (film && frame >= least && same >= steady) done(true);
      else if (frame >= most) done(!film);
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }), FROZEN_SETTLE);
  if (!settled) throw new Error(`${new URL(page.url()).pathname} was still changing ${FROZEN_SETTLE.most} frames after a jump with its clock held, at ${await page.evaluate(() => Math.round(window.scrollY))}px.`);
}

// A film page plays itself after ten idle seconds, and a check holding one for a measurement is idle. On a fast machine most
// measurements end inside the ten seconds; on GitHub's they do not, the page starts scrolling under the check, and it measures a
// moving page or waits for a stillness that never comes. Seen there on 2026-12-17 in checkFilmJumpLanding, and reproduced here by
// making that check wait eleven seconds before its first jump. So a page opened here has Autoplay set to Off, the way a reader sets
// it in the settings panel, unless the check is about the film playing and asks for it with autoplay: true.
const pagesWithAutoplayOff = new WeakSet();

// How long a page is given to load, and its film to come up. Both take a few seconds at most by themselves. On a machine with no graphics card
// and several checks at work a load has taken more than thirty, and a check that gives up on it has measured nothing.
const PAGE_PATIENCE_MS = 120000;

async function openPage(page, url, { scene = false, autoplay = false, heldClock = false, painted = false } = {}) {
  await guardPage(page, new URL(url).origin);
  if (new URL(url).pathname.startsWith('/chapters/') || isHomePage(url)) {
    scenePages.add(page);
    await page.evaluateOnNewDocument(givePaintingSwitch, painted);
  }
  if (heldClock) await page.evaluateOnNewDocument(holdPageClock);
  if (!autoplay && !pagesWithAutoplayOff.has(page)) {
    pagesWithAutoplayOff.add(page);
    await page.evaluateOnNewDocument(() => { try { localStorage.setItem('abdullah-portfolio-autoplay', 'off'); } catch (error) { /* no storage: autoplay stays on */ } });
  }
  await page.goto(url, { waitUntil: 'load', timeout: PAGE_PATIENCE_MS });
  const loaded = Date.now();
  // A frozen film is read by jumping from place to place, and the root scrolls smoothly, so each jump would be a scroll the browser
  // animates for the better part of a second.
  if (new URL(url).searchParams.has('still')) await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });
  try {
    await page.evaluate(() => document.fonts.ready.then(() => true));
    if (!scene) return;
    try {
      // Asked once a frame. A page whose frames are held has none until the check runs one, so there it is asked every 100ms.
      await page.waitForFunction(() => Boolean(window.chapterFilm), { timeout: PAGE_PATIENCE_MS, polling: heldClock ? 100 : 'raf' });
    } catch (error) {
      if (error?.name !== 'TimeoutError') throw error;
    }
  } finally {
    spent.sceneWaitMs += Date.now() - loaded;
  }
}

// Waits until the film on a page has its scene up, and says whether it has. While the scene is built the page stands still, for a second here
// and for many on a machine without a graphics card, so a check that goes by the clock, or clicks something, begins after this. A browser
// without WebGL never starts one and is not waited for.
async function sceneGoesLive(page) {
  if (!await page.evaluate(() => Boolean(document.createElement('canvas').getContext('webgl2')))) return false;
  try {
    await page.waitForFunction(() => document.body.classList.contains('scene-live'), { timeout: PAGE_PATIENCE_MS });
    return true;
  } catch (error) {
    if (error?.name !== 'TimeoutError') throw error;
    return false;
  }
}

// Runs in a page with a scene, a film or the home page, before its own scripts, and puts a switch on its painting. It works out every frame as ever, and paints one when a
// picture is taken of it or a check draws it with chapterFilm.render(), and none in between. With openPage's `painted` it paints them all, for
// the check that is about a film running. No number a check reads is changed by this, because a film never reads back what it has painted.
//
// It is there for GitHub's machines, which have no graphics card, so the processor paints. Measured on 2026-12-24 on the machine these checks
// were written on: painted in software a frame takes 121 to 343ms, by film, and the checks had 21,618 frames painted for one film alone, nearly
// all of them while they waited or read where things are. That day GitHub stopped a run at its limit of six hours.
//
// A picture has two frames painted, the second of which begins once the first has been handed over, and then the canvas is left as it is until
// the picture is there. The browser does not wait for a slow painter: it goes on asking for frames, and a picture waits until all of them are
// painted. That made one picture of the Home Lab take up to 17 seconds in software, and 1.6 with the canvas left alone.
//
// Left alone means that it keeps its size as well. The house on the home page draws itself with fewer dots when its frames are slow, as the two
// painted ones are, and a canvas that gets another size is empty: on 2026-12-27 a check compared the house with an empty picture that way. The
// new size waits until the picture is there.
function givePaintingSwitch(painted) {
  if (window.painting) {
    window.painting.on = painted;
    return;
  }
  const frame = window.requestAnimationFrame.bind(window);
  let held = false;
  const waiting = [];
  const painting = window.painting = {
    on: painted,
    get held() { return held; },
    set held(asked) {
      held = asked;
      if (!held) for (const resize of waiting.splice(0)) resize();
    },
    stand() {
      const before = painting.on;
      painting.on = true;
      return new Promise((done) => frame(() => frame(() => { painting.held = true; painting.on = before; done(); })));
    }
  };
  for (const name of ['clear', 'drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
    const paint = WebGL2RenderingContext.prototype[name];
    WebGL2RenderingContext.prototype[name] = function paintIfAsked(...given) {
      if (!painting.held && (painting.on || name === 'clear')) paint.apply(this, given);
    };
  }
  const scenes = new WeakSet();
  const { getContext } = HTMLCanvasElement.prototype;
  HTMLCanvasElement.prototype.getContext = function noteScene(kind, ...given) {
    const context = getContext.call(this, kind, ...given);
    if (context && /webgl/.test(kind)) scenes.add(this);
    return context;
  };
  for (const side of ['width', 'height']) {
    const own = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, side);
    Object.defineProperty(HTMLCanvasElement.prototype, side, {
      ...own,
      set(size) {
        const resize = () => own.set.call(this, size);
        if (held && scenes.has(this)) waiting.push(resize); else resize();
      }
    });
  }
  // The page hands its film out by this name once it is made.
  let film;
  Object.defineProperty(window, 'chapterFilm', {
    get: () => film,
    set(made) {
      film = made;
      const { render } = film;
      film.render = () => {
        const before = painting.on;
        painting.on = true;
        render();
        painting.on = before;
      };
    }
  });
}

// The pages with that switch.
const scenePages = new WeakSet();

const isHomePage = (url) => ['/', '/index.html'].includes(new URL(url).pathname);

// Runs in a page before its own scripts, for openPage's heldClock. It takes the clock, the date and the frames away from the page
// and moves them only when the check calls heldClock.run, so every load of a film goes through the same moments. Left to itself no
// load does: the scenery drifts with the time, the labels re-read the page's words on a timer and are placed by what they find, and
// a monitor in the home lab shows the visitor's own time of day.
//
// The frames a run passes through are worked out and not painted, only the last one is, and not that one either for a check that reads
// where things are and not how they look: see givePaintingSwitch.
function holdPageClock() {
  let clock = 0;
  let waiting = [];
  let lastId = 0;
  const browserFrame = window.requestAnimationFrame.bind(window);
  const RealDate = window.Date;
  const began = new RealDate(2026, 0, 1, 12, 0).getTime();
  window.Date = class extends RealDate {
    constructor(...given) { super(...(given.length > 0 ? given : [began + clock])); }
    static now() { return began + clock; }
  };
  performance.now = () => clock;
  window.requestAnimationFrame = (call) => { waiting.push([++lastId, call]); return lastId; };
  window.cancelAnimationFrame = (id) => { waiting = waiting.filter(([other]) => other !== id); };
  window.heldClock = {
    run(count, paint = true) {
      for (let i = 1; i <= count; i++) {
        window.painting.on = paint && i === count;
        clock += 1000 / 60;
        const due = waiting;
        waiting = [];
        for (const [, call] of due) call(clock);
      }
    },
    // Waits until the page has been told where the reader has scrolled to. Its copy arrives through an IntersectionObserver, and the
    // engine fades the scene behind the copy that has arrived, so a frame run too early would be another frame. The browser tells all
    // observers of one frame in one go, but in no fixed order: on 2026-12-24 this one heard before the page's own in 10 of 18 arrivals.
    // So the wait ends a task later, when all of them have heard.
    settle: () => new Promise((done) => browserFrame(() => {
      const heard = new IntersectionObserver(() => { heard.disconnect(); setTimeout(done); });
      heard.observe(document.documentElement);
    }))
  };
}

// The browser the checks drive. CHROME_PATH names it. On Windows nothing else is tried: a
// search of the system there lands on the Chrome the owner is using, and a test run must
// never drive that. CI runs on Linux, where the image's own Chrome is the test browser.
// tools/check-play.mjs follows the same rule.
function findChromeExecutable() {
  const named = process.env.CHROME_PATH;
  if (named) return fileExistsSync(named) ? named : undefined;
  if (process.platform === 'win32') return undefined;
  return [
    '/usr/bin/google-chrome',
    '/usr/bin/chromium-browser',
    '/usr/bin/chromium',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  ].find((candidate) => fileExistsSync(candidate));
}

// How a check has its pages drawn. The flags are part of what a check measures, so each kind
// keeps exactly the flags its checks were written and tuned with:
//   plain   the browser's defaults: page structure, text and behaviour
//   steady  software drawing with a fixed colour profile, so two captures of one screen differ
//           only where something changed: the pixel comparisons of ordinary pages
//   scene   WebGL drawn by whatever the machine has: its graphics card, or software where there is none, as on a CI
//           runner. The film checks were tuned with it
//   software  WebGL drawn in software and 2D canvases painted on the processor, where two drawings of one moment come out the
//           same in every pixel. The other kinds do not promise that: see checkFilmEngineMatchesReference
const BROWSER_DRAWING = {
  plain: [],
  steady: ['--disable-gpu', '--force-color-profile=srgb'],
  scene: ['--enable-unsafe-swiftshader', '--use-gl=angle'],
  software: ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader', '--disable-accelerated-2d-canvas']
};

// The one place a check opens a browser. main() has already refused to run a browser check
// when there is no browser, so a missing one here is a fault in the gate, not a skipped check.
// What the run has spent so far on the three things every browser check does. Loads and pictures are counted only under --timings. The run is long, and
// which checks make it long cannot be read off the code: it depends on how many browsers a check starts, how many pages it loads
// and how many pictures it takes, and those are counted here at the one place each of them happens.
const spent = { launches: 0, launchMs: 0, loads: 0, loadMs: 0, sceneWaitMs: 0, shots: 0, shotMs: 0 };

// Every page a check opens is prepared here, whichever way the check asked the browser for it.
//
// Pictures are encoded for speed. A full screen took about 520ms to encode and takes about 160ms this way, and the run takes
// two thousand of them. The encoder changes no pixel: on a fixed page, twelve full screen pictures taken with the two encoders
// in an irregular order were identical in every one of 5,184,000 colour values (2026-12-19). A clipped picture is not exactly
// repeatable in this browser with either encoder, by one step of 255 in about 3% of its values, and that is the same between
// two encoders as between two pictures from one. A check that asks for an encoding by name still gets what it asks for.
//
// A film, and the house on the home page, is painted for its picture and stands still until it is taken: see givePaintingSwitch.
//
// Under --timings each page load and each picture is also counted and timed.
function preparePage(page) {
  const takePicture = page.screenshot.bind(page);
  page.screenshot = async (options = {}) => {
    // A check that takes several pictures of one moment holds the canvas itself, and then it is not painted anew for each.
    const stood = scenePages.has(page) && await page.evaluate(() => !window.painting.held && window.painting.stand().then(() => true));
    const picture = await takePicture({ optimizeForSpeed: true, ...options });
    if (stood) await page.evaluate(() => { window.painting.held = false; });
    return picture;
  };
  // The home page is opened by checks that only read its words, and not all of them open it with openPage. Its house is left unpainted for all of them.
  const goThere = page.goto.bind(page);
  page.goto = async (url, ...given) => {
    if (isHomePage(url) && !scenePages.has(page)) {
      scenePages.add(page);
      await page.evaluateOnNewDocument(givePaintingSwitch, false);
    }
    return goThere(url, ...given);
  };
  if (!args.has('--timings')) return page;
  for (const [method, count, ms] of [['goto', 'loads', 'loadMs'], ['screenshot', 'shots', 'shotMs']]) {
    const original = page[method].bind(page);
    page[method] = async (...passed) => {
      const started = Date.now();
      try {
        return await original(...passed);
      } finally {
        spent[count]++;
        spent[ms] += Date.now() - started;
      }
    };
  }
  return page;
}

function prepareEveryPage(browser) {
  const newPage = browser.newPage.bind(browser);
  browser.newPage = async (...given) => preparePage(await newPage(...given));
  const createBrowserContext = browser.createBrowserContext.bind(browser);
  browser.createBrowserContext = async (...given) => {
    const context = await createBrowserContext(...given);
    const newContextPage = context.newPage.bind(context);
    context.newPage = async (...asked) => preparePage(await newContextPage(...asked));
    return context;
  };
}

async function launchTestBrowser(drawing, extraArgs = []) {
  if (!(drawing in BROWSER_DRAWING)) throw new Error(`launchTestBrowser was asked for "${drawing}" drawing; it knows ${Object.keys(BROWSER_DRAWING).join(', ')}.`);
  const executablePath = findChromeExecutable();
  if (!executablePath) throw new Error('A browser check was started with no test browser. Set CHROME_PATH.');
  const { default: puppeteer } = await import('puppeteer-core');
  const started = Date.now();
  const browser = await puppeteer.launch({ executablePath, headless: true, args: ['--no-sandbox', '--disable-setuid-sandbox', ...BROWSER_DRAWING[drawing], ...extraArgs] });
  spent.launches++;
  spent.launchMs += Date.now() - started;
  prepareEveryPage(browser);
  return browser;
}

function fileExistsSync(filePath) {
  return Boolean(filePath && existsSync(filePath));
}

async function captureScreenshots(baseUrl) {

  const outputDir = resolve(repoRoot, '.codex-tmp', 'site-screenshots');
  await mkdir(outputDir, { recursive: true });
  const browser = await launchTestBrowser('plain');

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 1200, deviceScaleFactor: 1 });
    const pages = [
      ['home', '/'],
      ['projects', '/projects.html'],
      ['cv', '/cv.html'],
      ['play', '/play/']
    ];
    for (const [name, route] of pages) {
      await guardPage(page, baseUrl);
      await page.goto(`${baseUrl}${route}`, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await new Promise((resolveDelay) => setTimeout(resolveDelay, 2500));
      await page.screenshot({ path: join(outputDir, `${name}.png`), fullPage: true });
    }
  } finally {
    await browser.close();
  }
}

// How much of the scene may be drawn behind the page's own words.
//
// A wireframe behind a paragraph passes a contrast check and still reads as busy: act three's
// cylinder rings through its four step captions, act two's cabinet edges through its copy. The
// engine fades whatever the scene draws behind a block of copy (clearBehindText in engine.js),
// and the page's scrim darkens the same region. This holds both to it.
//
// Measured as the extra edge the scene puts inside each rendered line of text, as a share of the
// edge the letters carry themselves: the frame with the scene's contents drawn against the same
// frame with them hidden, so the room's colour, the scrim and the glyphs are identical in both
// and the difference is the scene and nothing else. Hiding the canvas instead takes the room's
// ground away and measures the letters on a different backdrop.
//
// The ceiling is a line drawn through two measurements, not a derived number: the worst line in
// a sweep of four acts read 0.043 with the scene drawn at full strength behind the
// words, and 0.009 with the fade and the darker scrim. It sits between them.
//
// A lit body behind light words takes edge away rather than adding it, so a line washed out is
// held to a ceiling of its own, drawn the same way through two measurements (2026-10-30): the
// Expression Parser's act one closed in until a pale wagon sat behind a stat card's words, and
// that line read -0.163; the home lab's act four of that time, looked at and accepted by the
// owner, put a faded lamp's glow behind "~/lab/outcome" and read -0.030.
const TEXT_EDGE_CEILING = 0.02;
const TEXT_WASH_CEILING = 0.08;
const TEXT_EDGE_DEPTHS = [0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6];
// An act that holds past the last depth above is sampled on through its own hold at this step.
// Act one of the Expression Parser once held to 75% and closed in over the last part of it, and with
// depths stopping at 60% the train crossing the stat cards at 72 to 76% was never sampled. Not a
// longer fixed list: past an act's hold the next set flies in behind the words, and that is the
// flight, which checkFilmTransitWeight judges.
const TEXT_EDGE_HOLD_STEP = 0.05;
// With motion off the words are not held beside their set: they scroll over it, so a set that keeps clear of them while they are held can
// still stand behind them. Act three of the Expression Parser did, on 2026-12-23: its last step's words ran across two wagons and the edge
// of a board, up to 0.246 of a line's own edge, and nothing here looked. So every act is looked at that way too, at these depths.
const TEXT_EDGE_STILL_DEPTHS = [0.1, 0.2, 0.3, 0.45];

// No line of the page's copy has much of the scene drawn behind it, with motion on or off.
async function checkFilmTextClear(baseUrl) {
  const routes = await filmRoutes();
  if (routes.length === 0) {
    failures.push('The chapter text clearance check found no page carrying the film body class, so it measured nothing.');
    return;
  }

  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    for (const [route, motionOff] of routes.flatMap((path) => [[path, false], [path, true]])) {
      const shown = `${route}${motionOff ? ' with motion off' : ''}`;
      const stillHint = motionOff ? ' With motion off the words scroll over the set, so what they pass over has to fade the whole time: see goesBehindWords in assets/js/scene/expression-parser/yard.js.' : '';
      await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: motionOff ? 'reduce' : 'no-preference' }]);
      await openPage(page, `${baseUrl}${route}?still&scene-debug`, { scene: true });
      await page.evaluate(() => new Promise((done) => setTimeout(done, 1800)));
      if (!await page.evaluate(() => Boolean(window.chapterFilm))) {
        failures.push(`${shown} did not publish its scene through ?scene-debug, so the copy could not be measured against it.`);
        continue;
      }
      const bands = await page.evaluate(() => [...document.querySelectorAll('main > .act')].map((act, i) => ({
        act: i + 1,
        top: Math.round(act.getBoundingClientRect().top + window.scrollY),
        span: Number(act.dataset.stationSpan) || Math.round(act.getBoundingClientRect().height)
      })));

      const holds = await page.evaluate(() => window.chapterFilm.stations.map((s) => (typeof s.hold === 'number' ? s.hold : null)));
      let lines = 0;
      let worst = null;
      let washed = null;
      for (const [b, band] of bands.entries()) {
        const depths = motionOff ? TEXT_EDGE_STILL_DEPTHS : [...TEXT_EDGE_DEPTHS];
        const last = TEXT_EDGE_DEPTHS[TEXT_EDGE_DEPTHS.length - 1];
        for (let step = 1; !motionOff && holds[b] && last + step * TEXT_EDGE_HOLD_STEP <= holds[b] + 1e-9; step++) {
          depths.push(Math.round((last + step * TEXT_EDGE_HOLD_STEP) * 100) / 100);
        }
        for (const depth of depths) {
          await page.evaluate((to) => window.scrollTo(0, to), Math.round(band.top + band.span * depth));
          await settleFrozenFilm(page);
          // One box per rendered line, tight to the glyphs. A block box runs the full width of
          // its column however short the words are, and would count empty room as text.
          const boxes = await page.evaluate(() => {
            const header = document.querySelector('.site-header');
            const headerBottom = header ? header.getBoundingClientRect().bottom : 0;
            const found = [];
            // The stat cards' words and the step numbers are set in strong and span, and are copy
            // a reader reads like any other line.
            for (const el of document.querySelectorAll('main .act h1, main .act h2, main .act h3, main .act p, main .act li, main .act .stat-card > *, main .act .case-step > span')) {
              const r = el.getBoundingClientRect();
              if (r.width < 40 || r.height < 10 || r.bottom < headerBottom || r.top > window.innerHeight) continue;
              const pin = el.closest('.act-pin');
              if (pin && !pin.classList.contains('is-arrived')) continue;
              let opacity = 1;
              for (let n = el; n && n !== document.documentElement; n = n.parentElement) opacity *= Number(getComputedStyle(n).opacity);
              if (opacity < 0.85) continue;
              const run = document.createRange();
              run.selectNodeContents(el);
              for (const line of run.getClientRects()) {
                if (line.width < 24 || line.height < 8 || line.top < headerBottom || line.bottom > window.innerHeight) continue;
                found.push({
                  text: el.textContent.trim().slice(0, 34),
                  rect: [Math.round(line.left), Math.round(line.top), Math.round(line.right), Math.round(line.bottom)]
                });
              }
            }
            return found;
          });
          if (boxes.length === 0) continue;
          const withScene = await page.screenshot({ encoding: 'base64' });
          await page.evaluate(() => {
            window.chapterFilm.scene.traverse((node) => {
              if (node === window.chapterFilm.scene || !node.visible) return;
              node.visible = false;
              node.userData.hiddenForTextCheck = true;
            });
          });
          await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
          const withoutScene = await page.screenshot({ encoding: 'base64' });
          await page.evaluate(() => {
            window.chapterFilm.scene.traverse((node) => {
              if (node.userData && node.userData.hiddenForTextCheck) {
                node.visible = true;
                node.userData.hiddenForTextCheck = false;
              }
            });
          });
          const added = await page.evaluate(async (a, b, rects) => {
            const read = async (data) => {
              const img = new Image();
              img.src = 'data:image/png;base64,' + data;
              await img.decode();
              const canvas = document.createElement('canvas');
              canvas.width = img.width;
              canvas.height = img.height;
              const ctx = canvas.getContext('2d', { willReadFrequently: true });
              ctx.drawImage(img, 0, 0);
              return ctx.getImageData(0, 0, img.width, img.height);
            };
            const energy = (image, x0, y0, x1, y1) => {
              let total = 0;
              let counted = 0;
              for (let y = Math.max(0, y0); y < Math.min(image.height, y1); y++) {
                for (let x = Math.max(1, x0); x < Math.min(image.width, x1); x++) {
                  const i = (y * image.width + x) * 4;
                  const j = i - 4;
                  total += Math.abs(image.data[i] - image.data[j]) + Math.abs(image.data[i + 1] - image.data[j + 1]) + Math.abs(image.data[i + 2] - image.data[j + 2]);
                  counted += 3;
                }
              }
              return counted ? total / counted : 0;
            };
            const live = await read(a);
            const bare = await read(b);
            return rects.map((box) => {
              const own = energy(bare, ...box.rect);
              return { text: box.text, share: own > 0 ? (energy(live, ...box.rect) - own) / own : null };
            });
          }, withScene, withoutScene, boxes);
          for (const row of added) {
            if (row.share === null) continue;
            lines++;
            if (!worst || row.share > worst.share) worst = { ...row, act: band.act, depth };
            if (!washed || row.share < washed.share) washed = { ...row, act: band.act, depth };
          }
        }
      }
      if (lines === 0) {
        failures.push(`${shown} showed no line of copy at any sampled depth, so the text clearance check measured nothing.`);
        continue;
      }
      if (worst.share > TEXT_EDGE_CEILING) {
        failures.push(
          `${shown} puts ${worst.share.toFixed(3)} of a line's own edge inside "${worst.text}" (act ${worst.act} at ${Math.round(worst.depth * 100)}%), ceiling ${TEXT_EDGE_CEILING}, over ${lines} lines. The scene is being drawn behind the copy at full strength: see clearBehindText in engine.js and the scrim in film.css.${stillHint}`
        );
      }
      if (washed.share < -TEXT_WASH_CEILING) {
        failures.push(
          `${shown} washes out ${(-washed.share).toFixed(3)} of a line's own edge in "${washed.text}" (act ${washed.act} at ${Math.round(washed.depth * 100)}%), ceiling ${TEXT_WASH_CEILING}, over ${lines} lines. A lit body of the set sits behind the words: a contained set keeps its bodies whole behind copy (clearBehindText in engine.js), so keep the set out of the copy's column while the copy is on screen.${stillHint}`
        );
      }
    }
  } finally {
    await browser.close();
  }
}

// How far from its locking point a jump to an act may leave it, in CSS pixels.
//
// A pinned act locks with its top at the top of the window. The site's own stylesheet stops
// in-page jumps 82px short to keep headings clear of the fixed header, and on this page that
// left every act rail jump and every deep link 82px low: the copy and the camera moved into
// place only on the reader's next scroll. Two pixels is rounding, not a tolerance.
const JUMP_LANDING = 2;

// Every way of jumping to an act lands it where it locks: the act rail and a link from outside.
async function checkFilmJumpLanding(baseUrl) {
  const routes = await filmRoutes();
  if (routes.length === 0) {
    failures.push('The chapter jump landing check found no page carrying the film body class, so it measured nothing.');
    return;
  }

  const browser = await launchTestBrowser('scene');
  // Waits until the page has stopped scrolling, by condition rather than by a fixed time: a
  // smooth scroll on a slow machine takes longer than any number written here would allow.
  const stillScrolling = (page) => page.waitForFunction(() => new Promise((done) => {
    let last = window.scrollY;
    let same = 0;
    const tick = () => {
      same = window.scrollY === last ? same + 1 : 0;
      last = window.scrollY;
      if (same >= 20) done(true); else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }), { timeout: 15000 });
  const where = (page, id) => page.evaluate((target) => {
    const act = document.getElementById(target);
    return act ? Math.round(act.getBoundingClientRect().top) : null;
  }, id);
  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    for (const route of routes) {
      await openPage(page, `${baseUrl}${route}?scene-debug`, { scene: true });
      await stillScrolling(page);
      const ids = await page.evaluate(() => [...document.querySelectorAll('.film-act-nav a')].map((link) => link.getAttribute('href').slice(1)));
      if (ids.length === 0) {
        failures.push(`${route} has no act rail, so the jump landing check measured nothing.`);
        continue;
      }
      const leftOut = await page.evaluate((inRail) => [...document.querySelectorAll('main > .act')].flatMap((act, i) => (inRail.includes(act.id) ? [] : [i + 1])), ids);
      if (leftOut.length) {
        failures.push(`${route} leaves act ${leftOut.join(' and act ')} out of the rail, so no reader can jump there and the running head does not say where they are. The rail takes the acts that have an id and a data-act-name.`);
      }
      const missed = [];
      const misnamed = [];
      for (const id of ids) {
        await page.evaluate((target) => document.querySelector(`.film-act-nav a[href="#${target}"]`).click(), id);
        await stillScrolling(page);
        const top = await where(page, id);
        if (top === null || Math.abs(top) > JUMP_LANDING) missed.push(`the rail's #${id} leaves the act at ${top}px`);
        // Where the jump lands, the running head and the lit rail dot name the act landed on. Taking the act whose middle was
        // nearest the screen's middle named the act before a long one for its first screens, on the very frame a jump lands on.
        const named = await page.evaluate((target) => {
          const act = document.getElementById(target);
          const lit = document.querySelector('.film-act-nav a[aria-current="true"]');
          const spine = document.querySelector('.film-spine span');
          return {
            name: act ? act.dataset.actName || '' : '',
            lit: lit ? lit.getAttribute('href').slice(1) : null,
            spine: spine ? spine.textContent : ''
          };
        }, id);
        if (named.lit !== id) misnamed.push(`the rail lights #${named.lit} at #${id}`);
        if (named.name && !named.spine.endsWith(named.name)) misnamed.push(`the running head reads "${named.spine}" at #${id}`);
      }
      if (misnamed.length) {
        failures.push(`${route} names the wrong act where a jump lands: ${misnamed.join('; ')}. The reader is told they are somewhere they are not.`);
      }
      // A link from outside, opened fresh, the way a reader arrives from another page.
      const last = ids[ids.length - 1];
      await openPage(page, `${baseUrl}${route}?scene-debug#${last}`, { scene: true });
      await stillScrolling(page);
      const linked = await where(page, last);
      if (linked === null || Math.abs(linked) > JUMP_LANDING) missed.push(`opening #${last} leaves the act at ${linked}px`);
      if (missed.length) {
        failures.push(
          `${route} stops a jump short of where the act locks: ${missed.join('; ')}, ceiling ${JUMP_LANDING}px. The copy and the camera then only arrive on the reader's next scroll. Look for a scroll-padding-top or scroll-margin-top that offsets the jump.`
        );
      }
    }
  } finally {
    await browser.close();
  }
}

// The demo video opens centred over the page and gives the page back when it closes.
//
// It used to play inside the button's own box, which on the Cyber Sentinel page is the bottom
// left of a pinned frame, and once it ended YouTube's end screen stayed there until a reload.
// YouTube itself is blocked here like every other outside request, so the player never loads:
// what is checked is the window it plays in. The end of the video is YouTube telling the page
// so, and that boundary is faked with an object shaped like YouTube's own player API.
const VIDEO_CENTRE_TOLERANCE = 0.02;
const VIDEO_MIN_WIDTH_SHARE = 0.6;

async function checkVideoDialog(baseUrl) {
  const videos = [];
  for (const file of (await walkFiles(repoRoot)).filter((f) => extname(f).toLowerCase() === '.html')) {
    const shown = toDisplayPath(file);
    if (shown.startsWith('classic/') || shown.startsWith('play/')) continue;
    const onPage = (await readFile(file, 'utf8')).replace(/<!--[\s\S]*?-->/g, '').split('data-video-id=').length - 1;
    for (let which = 0; which < onPage; which++) videos.push({ route: '/' + shown, which, name: `/${shown}${onPage > 1 ? ` video ${which + 1}` : ''}` });
  }
  if (videos.length === 0) {
    failures.push('The video dialog check found no page with a video on it, so it measured nothing.');
    return;
  }
  const films = await filmRoutes();
  // Marks the one of a page's videos that is being tested, after every load of it.
  const pickVideo = (page, which) => page.evaluate((n) => { document.querySelectorAll('[data-video-id]')[n].dataset.videoUnderTest = ''; }, which);

  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    for (const { route, which, name } of videos) {
      const problems = [];
      await openPage(page, `${baseUrl}${route}`);
      await pickVideo(page, which);
      // The words take their column beside the scene once it is up, and the button with them.
      if (films.includes(route)) await sceneGoesLive(page);
      // A real click, so the button takes focus the way it does for a reader, and focus coming
      // back to it afterwards means something.
      const hasButton = await page.evaluate(() => {
        const button = document.querySelector('[data-video-under-test] .video-play');
        // Instant: the site scrolls smoothly, and a click aimed while the button is still moving misses it.
        if (button) button.scrollIntoView({ block: 'center', behavior: 'instant' });
        return Boolean(button);
      });
      // And until it has stopped moving: the chapter settles its camera after load, which can
      // carry the page, and a click aimed at where the button was lands on nothing.
      if (hasButton) {
        await page.waitForFunction(() => new Promise((done) => {
          const button = document.querySelector('[data-video-under-test] .video-play');
          let last = button.getBoundingClientRect().top;
          let same = 0;
          const tick = () => {
            const now = button.getBoundingClientRect().top;
            same = now === last ? same + 1 : 0;
            last = now;
            if (same >= 10) done(true); else requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }), { timeout: 15000 });
        await page.click('[data-video-under-test] .video-play');
      }
      const opened = !hasButton ? null : await page.evaluate(async () => {
        const button = document.querySelector('[data-video-under-test] .video-play');
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        const dialog = document.querySelector('dialog.video-dialog');
        if (!dialog || !dialog.open) return { open: false };
        const box = dialog.getBoundingClientRect();
        return {
          open: true,
          dx: Math.abs(box.left + box.width / 2 - innerWidth / 2) / innerWidth,
          dy: Math.abs(box.top + box.height / 2 - innerHeight / 2) / innerHeight,
          width: box.width / innerWidth,
          locked: getComputedStyle(document.documentElement).overflow === 'hidden',
          buttonKept: document.contains(button)
        };
      });
      if (!opened) {
        problems.push('has a video block with no button in it');
      } else if (!opened.open) {
        problems.push('does not open the video in a dialog when its button is pressed');
      } else {
        if (opened.dx > VIDEO_CENTRE_TOLERANCE || opened.dy > VIDEO_CENTRE_TOLERANCE) {
          problems.push(`opens the video ${Math.round(opened.dx * 100)}% across and ${Math.round(opened.dy * 100)}% down from the middle of the window, tolerance ${VIDEO_CENTRE_TOLERANCE * 100}%`);
        }
        if (opened.width < VIDEO_MIN_WIDTH_SHARE) {
          problems.push(`opens the video ${Math.round(opened.width * 100)}% of the window wide, floor ${VIDEO_MIN_WIDTH_SHARE * 100}%`);
        }
        if (!opened.locked) problems.push('lets the page scroll behind the open video');
        if (!opened.buttonKept) problems.push('replaces the button with the player, so there is nothing to return to');
        await page.keyboard.press('Escape');
        // The dialog's close event is queued, not run inside close(), so give it a frame.
        const closed = await page.evaluate(async () => {
          await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
          const dialog = document.querySelector('dialog.video-dialog');
          const button = document.querySelector('[data-video-under-test] .video-play');
          return {
            closed: !dialog.open,
            emptied: !dialog.querySelector('.video-dialog-frame').firstChild,
            focusBack: document.activeElement === button
          };
        });
        if (!closed.closed) problems.push('does not close the video on Escape');
        if (!closed.emptied) problems.push('keeps the player in the page after the video is closed, so it can play on unseen');
        if (!closed.focusBack) problems.push('does not give focus back to the button after the video closes');
      }

      // The end of the video. A fresh page, with YouTube's player API standing in for itself.
      await openPage(page, `${baseUrl}${route}`);
      await pickVideo(page, which);
      const ended = await page.evaluate(async () => {
        let events = null;
        window.YT = {
          PlayerState: { ENDED: 0 },
          Player: class {
            constructor(element, options) { events = options.events; }
            destroy() {}
            getIframe() { return null; }
          }
        };
        const button = document.querySelector('[data-video-under-test] .video-play');
        if (!button) return null;
        button.click();
        for (let i = 0; i < 30 && !events; i++) await new Promise((done) => setTimeout(done, 20));
        const dialog = document.querySelector('dialog.video-dialog');
        if (!events || !dialog) return { reached: false };
        events.onStateChange({ data: 0 });
        return { reached: true, closed: !dialog.open, buttonKept: document.contains(button) };
      });
      if (ended && !ended.reached) problems.push('never handed the video to the player, so the end of the video could not be checked');
      if (ended && ended.reached && !ended.closed) problems.push('stays open after the video ends');
      if (ended && ended.reached && !ended.buttonKept) problems.push('does not leave the button in place after the video ends');

      for (const problem of problems) failures.push(`${name} ${problem}.`);
    }
  } finally {
    await browser.close();
  }
}

// What the fade behind the page's words leaves alone. Owner decision 2026-10-05: a screen keeps
// its content, and a set that declares itself contained keeps its solid bodies whole, because
// the closing act's Kibana title and act one's board corner both faded with the copy they
// passed behind. Everything else in a set still fades, and this asks that too, so a pass that
// simply stopped fading anything would not pass here.
async function checkFilmTextClearKeepsWhole(baseUrl) {
  const routes = await filmRoutes();
  if (routes.length === 0) {
    failures.push('The check of what the text fade keeps whole found no page carrying the film body class, so it measured nothing.');
    return;
  }

  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    for (const route of routes) {
      await openPage(page, `${baseUrl}${route}?still&scene-debug`, { scene: true });
      if (!await page.evaluate(() => Boolean(window.chapterFilm))) {
        failures.push(`${route} did not publish its scene through ?scene-debug, so what the text fade keeps whole could not be checked.`);
        continue;
      }
      const found = await page.evaluate(() => {
        const out = { screensFaded: [], bodiesFaded: [], screens: 0, bodies: 0, sceneryFaded: 0, scenery: 0, screensNotFaded: [], bodiesNotFaded: [] };
        const faded = (node) => [].concat(node.material).some((m) => m && m.userData && m.userData.clearsBehindText);
        window.chapterFilm.stations.forEach((station, si) => {
          station.group.traverse((node) => {
            if (!node.material || (node.userData && node.userData.caption)) return;
            let ambient = false;
            for (let n = node; n && n !== station.group.parent; n = n.parent) {
              if (n.userData && n.userData.ambient) ambient = true;
            }
            // A screen its set marks fadesBehindText is meant to fade like the rest of the set (owner ruling, 2026-10-18), and must.
            if (node.userData && node.userData.screen && node.userData.fadesBehindText) {
              if (!faded(node)) out.screensNotFaded.push(`act ${si + 1} "${node.userData.screen}"`);
            } else if (node.userData && node.userData.screen) {
              out.screens++;
              if (faded(node)) out.screensFaded.push(`act ${si + 1} "${node.userData.screen}"`);
            // A contained set's body its set marks fadesBehindText is meant to fade too (owner ruling, 2026-10-19), and must; every
            // other body of a contained set stays whole as before.
            } else if (station.contained && node.isMesh && !ambient && node.userData && node.userData.fadesBehindText) {
              if (!faded(node)) out.bodiesNotFaded.push(`act ${si + 1} ${node.type}`);
            } else if (station.contained && node.isMesh && !ambient) {
              out.bodies++;
              if (faded(node)) out.bodiesFaded.push(`act ${si + 1} ${node.type}`);
            } else if (ambient) {
              out.scenery++;
              if (faded(node)) out.sceneryFaded++;
            }
          });
        });
        return out;
      });
      if (found.screens === 0) failures.push(`${route} marks no screens, so whether the text fade leaves them whole was not checked.`);
      if (found.bodies === 0) failures.push(`${route} has no contained set with a solid body, so whether the text fade leaves them whole was not checked.`);
      for (const item of found.screensNotFaded.slice(0, 4)) {
        failures.push(`${route} marks ${item} to fade behind the page's words and it does not. See fadesBehindText in prepareMaterials in engine.js.`);
      }
      for (const item of found.bodiesNotFaded.slice(0, 4)) {
        failures.push(`${route} marks ${item} of a contained set to fade behind the page's words and it does not. See fadesBehindText in prepareMaterials in engine.js.`);
      }
      for (const item of found.screensFaded.slice(0, 4)) {
        failures.push(`${route} fades ${item} behind the page's words. A screen's content stays whole: see prepareMaterials in engine.js.`);
      }
      if (found.bodiesFaded.length) {
        failures.push(`${route} fades ${found.bodiesFaded.length} solid bodies of a contained set behind the page's words (${found.bodiesFaded.slice(0, 4).join(', ')}). A set meant to be seen whole keeps its bodies whole: see prepareMaterials in engine.js.`);
      }
      if (found.scenery > 0 && found.sceneryFaded === 0) {
        failures.push(`${route} fades none of its ${found.scenery} pieces of scenery behind the page's words, so the fade is not running at all.`);
      }
    }
  } finally {
    await browser.close();
  }
}

// A set is seen close to square while its act is read, not from its side.
//
// The camera stands on the track left of each set and turns toward it, which is how the sets
// keep the right of the frame while the copy keeps the left, and each set is built turned to
// meet it. Act two was not: its room stood square to the track and was seen 38 to 41 degrees
// off its face, so its racks and its manager showed their left sides and read as pointing at
// the copy. Owner decision 2026-10-05: turn that set, and leave the camera, which had been
// changed for every act at once and made the other three read as turned the other way.
//
// Measured at the depths an act is read from, before the camera goes into the set: the angle
// between the way the set's front faces and the way to the camera, about the vertical axis.
// Act two reads 41 degrees as committed and 19 turned; the others 12 to 26.
const SQUARE_DEPTHS = [0, 0.1, 0.2, 0.3];
const SQUARE_CEILING = 30;

async function checkFilmSetsFaceReader(baseUrl) {
  const routes = await filmRoutes();
  if (routes.length === 0) {
    failures.push('The check that sets face the reader found no page carrying the film body class, so it measured nothing.');
    return;
  }

  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    for (const route of routes) {
      await openPage(page, `${baseUrl}${route}?still&scene-debug`, { scene: true });
      await page.evaluate(() => new Promise((done) => setTimeout(done, 1800)));
      if (!await page.evaluate(() => Boolean(window.chapterFilm))) {
        failures.push(`${route} did not publish its scene through ?scene-debug, so whether its sets face the reader could not be checked.`);
        continue;
      }
      const bands = await page.evaluate(() => [...document.querySelectorAll('main > .act')].map((act) => ({
        top: Math.round(act.getBoundingClientRect().top + window.scrollY),
        span: Number(act.dataset.stationSpan) || Math.round(act.getBoundingClientRect().height)
      })));
      let measured = 0;
      const turned = [];
      for (let i = 0; i < bands.length; i++) {
        let worst = 0;
        let worstAt = 0;
        for (const depth of SQUARE_DEPTHS) {
          await page.evaluate((to) => window.scrollTo(0, to), Math.round(bands[i].top + bands[i].span * depth));
          await settleFrozenFilm(page);
          const off = await page.evaluate((index) => {
            const film = window.chapterFilm;
            const group = film.stations[index].group;
            const camera = film.camera;
            group.updateMatrixWorld(true);
            // The middle of the set's own geometry, leaving out scenery and labels.
            let x0 = Infinity; let x1 = -Infinity; let z0 = Infinity; let z1 = -Infinity;
            const V = camera.position.constructor;
            group.traverse((node) => {
              if (!node.geometry || !(node.isMesh || node.isLine || node.isLineSegments)) return;
              for (let p = node; p && p !== group.parent; p = p.parent) {
                if (p.userData && (p.userData.ambient || p.userData.caption)) return;
              }
              if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
              const bb = node.geometry.boundingBox;
              for (let c = 0; c < 8; c++) {
                const v = new V(c & 1 ? bb.max.x : bb.min.x, c & 2 ? bb.max.y : bb.min.y, c & 4 ? bb.max.z : bb.min.z)
                  .applyMatrix4(node.matrixWorld);
                x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z);
              }
            });
            if (x0 === Infinity) return null;
            const toCamera = Math.atan2(camera.position.x - (x0 + x1) / 2, camera.position.z - (z0 + z1) / 2);
            // The way the set's front faces: its own +z, turned by its own rotation about y.
            const front = new V(0, 0, 1).transformDirection(group.matrixWorld);
            const faces = Math.atan2(front.x, front.z);
            return Math.abs(faces - toCamera) * 180 / Math.PI;
          }, i);
          if (off === null) continue;
          measured++;
          if (off > worst) { worst = off; worstAt = depth; }
        }
        if (worst > SQUARE_CEILING) {
          turned.push(`act ${i + 1} is seen ${worst.toFixed(0)} degrees off its face at ${Math.round(worstAt * 100)}%`);
        }
      }
      if (measured === 0) {
        failures.push(`${route} has no set geometry at any depth this check reads, so it measured nothing.`);
        continue;
      }
      if (turned.length) {
        failures.push(
          `${route} shows a set from its side while its act is read: ${turned.join('; ')}, ceiling ${SQUARE_CEILING}. Seen like that a set reads as pointing at the copy. Turn the set toward the camera in its own file, as act two's room is, rather than moving the camera for every act.`
        );
      }
    }
  } finally {
    await browser.close();
  }
}

// During a flight, the set the camera is heading for is louder than the streaks around it.
//
// The streaks stretch and brighten with the camera's speed so travel reads as travel. A review
// found them the brightest thing in the transit frames, with the incoming set small and drowned
// in them, and the owner chose on 2026-10-05 to cap how bright they get. Measured the way the
// landing weight is: inside the incoming set's own part of the frame, how much the set changes
// the picture against how much the streaks do, each drawn alone against the empty room.
const TRANSIT_LEAD = 2;
const TRANSIT_DEPTHS = [0.7, 0.8];
// And over the whole frame, once the flight is most of the way there. A second review read the
// transit frames as a warp-speed burst with the arriving set lost in it while the measure above
// passed: inside its own part of the frame the set led, and across the frame the streaks carried
// up to twenty times its weight. At 80% of a flight the set now carries 2.2 times the streaks'
// weight across the frame; it carried 0.37 before the streaks were shortened and dimmed.
const TRANSIT_WHOLE_DEPTH = 0.8;
const TRANSIT_WHOLE_LEAD = 1.5;
// The depths above were chosen for an act that holds its camera for the engine's default share of the act, 0.46 (HOLD in
// engine.js), so 0.7 and 0.8 are 44% and 63% of the way through its flight. An act that asks for a longer hold is still being read
// at 80% of itself: the Offensive Security Home Lab's act three holds to 87%, and at its 80% the ride has not begun. So each
// act is measured at the same share of its own flight; an act with the default hold is measured exactly where it was before.
const TRANSIT_DESIGNED_HOLD = 0.46;
// A lit film draws no streaks, and all four films are lit since 2026-12-24. Cyber Sentinel only has them switched off by that, and they are switched
// on here for the pictures, as a weight to hold its arriving set against: one that is lost in the haze loses to them. The other three have none to
// switch on, and next to nothing any set wins, one that cannot be seen included. So there it has to change the picture by this much once the
// flight is most of the way there, added up over the picture's dots and their three colours. The least on 2026-12-25 was 341,000, on the
// Expression Parser's first ride.
const TRANSIT_SEEN = 100000;
const transitDepthFor = (depth, hold) => hold + ((depth - TRANSIT_DESIGNED_HOLD) / (1 - TRANSIT_DESIGNED_HOLD)) * (1 - hold);

async function checkFilmTransitWeight(baseUrl) {
  const routes = await filmRoutes();
  if (routes.length === 0) {
    failures.push('The transit weight check found no page carrying the film body class, so it measured nothing.');
    return;
  }

  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    for (const route of routes) {
      await openPage(page, `${baseUrl}${route}?still&scene-debug`, { scene: true });
      await page.evaluate(() => new Promise((done) => setTimeout(done, 1800)));
      if (!await page.evaluate(() => Boolean(window.chapterFilm && window.chapterFilm.pause))) {
        failures.push(`${route} did not publish its scene through ?scene-debug, so its transit frames could not be weighed.`);
        continue;
      }
      const bands = await page.evaluate(() => [...document.querySelectorAll('main > .act')].map((act) => ({
        top: Math.round(act.getBoundingClientRect().top + window.scrollY),
        span: Number(act.dataset.stationSpan) || Math.round(act.getBoundingClientRect().height)
      })));
      let measured = 0;
      const drowned = [];
      const unseen = [];
      // Each set's own hold, where it asks for one.
      const holds = await page.evaluate(() => window.chapterFilm.stations.map((s) => (typeof s.hold === 'number' ? s.hold : null)));
      // Every act with a set after it. The last act has no flight.
      for (let a = 0; a < bands.length - 1; a++) {
        for (const depth of TRANSIT_DEPTHS) {
          const at = transitDepthFor(depth, holds[a] === null || holds[a] === undefined ? TRANSIT_DESIGNED_HOLD : holds[a]);
          await page.evaluate((to) => window.scrollTo(0, to), Math.round(bands[a].top + bands[a].span * at));
          await settleFrozenFilm(page);
          // What of the arriving set the film itself is drawing here. Linear Regression puts some of its sets there only as their act begins.
          const isThere = await page.evaluate((next) => {
            let drawn = 0;
            window.chapterFilm.stations[next].group.traverse((node) => {
              if (!node.isMesh) return;
              for (let p = node; p; p = p.parent) if (!p.visible || (p.userData && (p.userData.ambient || p.userData.caption))) return;
              drawn++;
            });
            return drawn > 0;
          }, a + 1);
          // Freeze the loop, then draw one layer at a time: nothing, the incoming set, the streaks.
          const shots = {};
          for (const layer of ['none', 'set', 'streaks']) {
            await page.evaluate(([show, next]) => {
              const film = window.chapterFilm;
              film.pause();
              film.scene.children.forEach((child) => {
                const isStation = film.stations.some((s) => s.group === child);
                if (isStation) child.visible = show === 'set' && child === film.stations[next].group;
                else if (child.userData && child.userData.streaks) child.visible = show === 'streaks';
                else if (child.isMesh || child.isLine || child.isPoints || child.isGroup) child.visible = false;
              });
              film.render();
            }, [layer, a + 1]);
            shots[layer] = await page.screenshot({ encoding: 'base64' });
          }
          const box = await page.evaluate((next) => {
            const film = window.chapterFilm;
            const camera = film.camera;
            const group = film.stations[next].group;
            let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
            group.updateMatrixWorld(true);
            group.traverse((node) => {
              if (!node.geometry || (!node.isMesh && !node.isLine && !node.isLineSegments)) return;
              for (let p = node; p && p !== group.parent; p = p.parent) {
                if (p.userData && (p.userData.ambient || p.userData.caption)) return;
              }
              if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
              const bb = node.geometry.boundingBox;
              for (let c = 0; c < 8; c++) {
                const v = bb.min.clone();
                if (c & 1) v.x = bb.max.x;
                if (c & 2) v.y = bb.max.y;
                if (c & 4) v.z = bb.max.z;
                v.applyMatrix4(node.matrixWorld);
                if (v.clone().applyMatrix4(camera.matrixWorldInverse).z > -0.1) continue;
                v.project(camera);
                x0 = Math.min(x0, (v.x * 0.5 + 0.5) * innerWidth);
                x1 = Math.max(x1, (v.x * 0.5 + 0.5) * innerWidth);
                y0 = Math.min(y0, (-v.y * 0.5 + 0.5) * innerHeight);
                y1 = Math.max(y1, (-v.y * 0.5 + 0.5) * innerHeight);
              }
            });
            if (x0 === Infinity) return null;
            return [Math.max(0, x0), Math.max(0, y0), Math.min(innerWidth, x1), Math.min(innerHeight, y1)];
          }, a + 1);
          // Hand the loop back before anything else is measured.
          await page.evaluate(() => {
            const film = window.chapterFilm;
            film.scene.children.forEach((child) => { child.visible = true; });
            if (film.resume) film.resume();
          });
          if (!box || box[2] - box[0] < 4 || box[3] - box[1] < 4) continue;
          const ink = await page.evaluate(async (empty, set, streaks, rect) => {
            const read = async (data) => {
              const img = new Image();
              img.src = 'data:image/png;base64,' + data;
              await img.decode();
              const canvas = document.createElement('canvas');
              canvas.width = img.width;
              canvas.height = img.height;
              const ctx = canvas.getContext('2d', { willReadFrequently: true });
              ctx.drawImage(img, 0, 0);
              return ctx.getImageData(0, 0, img.width, img.height);
            };
            const base = await read(empty);
            const sum = async (data) => {
              const shot = await read(data);
              let total = 0;
              for (let y = Math.floor(rect[1]); y < Math.ceil(rect[3]); y++) {
                for (let x = Math.floor(rect[0]); x < Math.ceil(rect[2]); x++) {
                  const i = (y * shot.width + x) * 4;
                  total += Math.abs(shot.data[i] - base.data[i]) + Math.abs(shot.data[i + 1] - base.data[i + 1]) + Math.abs(shot.data[i + 2] - base.data[i + 2]);
                }
              }
              return total;
            };
            return { set: await sum(set), streaks: await sum(streaks) };
          }, shots.none, shots.set, shots.streaks, box);
          measured++;
          if (ink.streaks === 0 && isThere && depth === TRANSIT_WHOLE_DEPTH && ink.set < TRANSIT_SEEN) {
            unseen.push(`act ${a + 1} at ${Math.round(at * 100)}%, where it changes the picture by ${Math.round(ink.set)}`);
          }
          const lead = ink.streaks > 0 ? ink.set / ink.streaks : Infinity;
          if (lead < TRANSIT_LEAD) drowned.push(`act ${a + 1} at ${Math.round(at * 100)}%, the set leads by ${lead.toFixed(2)}`);
          if (depth === TRANSIT_WHOLE_DEPTH) {
            const whole = await page.evaluate(async (empty, set, streaks) => {
              const read = async (data) => {
                const img = new Image();
                img.src = 'data:image/png;base64,' + data;
                await img.decode();
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext('2d', { willReadFrequently: true });
                ctx.drawImage(img, 0, 0);
                return ctx.getImageData(0, 0, img.width, img.height).data;
              };
              const base = await read(empty);
              const sum = async (data) => {
                const shot = await read(data);
                let total = 0;
                for (let i = 0; i < shot.length; i += 4) {
                  total += Math.abs(shot[i] - base[i]) + Math.abs(shot[i + 1] - base[i + 1]) + Math.abs(shot[i + 2] - base[i + 2]);
                }
                return total;
              };
              return { set: await sum(set), streaks: await sum(streaks) };
            }, shots.none, shots.set, shots.streaks);
            const across = whole.streaks > 0 ? whole.set / whole.streaks : Infinity;
            if (across < TRANSIT_WHOLE_LEAD) drowned.push(`act ${a + 1} at ${Math.round(at * 100)}%, across the whole frame the set carries ${across.toFixed(2)} of the streaks' weight, floor ${TRANSIT_WHOLE_LEAD}`);
          }
        }
      }
      if (measured === 0) {
        failures.push(`${route} showed no incoming set in any transit frame, so the transit weight check measured nothing.`);
        continue;
      }
      if (drowned.length) {
        failures.push(
          `${route} lets its streaks outweigh the set a flight is heading for: ${drowned.join('; ')}. Inside the set's own part of the frame the floor is ${TRANSIT_LEAD} times. The streaks are there to make travel read as travel, not to be the subject; see the streak opacity in engine.js.`
        );
      }
      if (unseen.length) {
        failures.push(
          `${route} flies to a set that cannot be seen when the flight is most of the way there: ${unseen.join('; ')}, floor ${TRANSIT_SEEN}. The reader rides into nothing. Thin the haze of the film's flights (flightFog in its stage options).`
        );
      }
    }
  } finally {
    await browser.close();
  }
}

// Labels hold still while the reader does.
//
// With the reader holding a scroll position, the sets still move on their own: the board sways,
// the manager turns. Every frame the engine decided afresh whether each label showed and where,
// against sharp lines with no margin, so a label near any of them flickered or jumped: act one's
// "2x20 GPIO" was hidden for two thirds of a twelve second hold and changed state in it. Owner
// decision 2026-10-05: a check that counts changes while held still. Margins, a hold and fades in
// the engine were tried and undone the same day, because holding or fading a label the rules had
// taken away drew it overlapping or cut; what fixed the GPIO label was moving it to where nothing
// covers it. Live, not frozen, because the fault only exists in motion.
const LABEL_CHANGES_PER_SECOND = 0.05;
const LABEL_HOLD_SECONDS = 8;
// How long the camera is given to come to rest at a held position before the check says it never did.
const LABEL_REST_LIMIT_MS = 120000;
// At rest means the camera's place, turn and lens unchanged for this many frames in a row.
const LABEL_REST_FRAMES = 30;
const LABEL_HOLD_DEPTHS = [[1, 0.5], [2, 0.4], [3, 0.3], [4, 0.5]];

async function checkFilmLabelSteadiness(baseUrl) {
  const routes = await filmRoutes();
  if (routes.length === 0) {
    failures.push('The label steadiness check found no page carrying the film body class, so it measured nothing.');
    return;
  }

  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    // Held still for eleven seconds a depth, longer than the ten idle seconds after which the film plays itself. openPage turns
    // autoplay off for that.
    for (const route of routes) {
      await openPage(page, `${baseUrl}${route}?scene-debug`, { scene: true });
      if (!await page.evaluate(() => Boolean(window.chapterFilm))) {
        failures.push(`${route} did not publish its scene through ?scene-debug, so its labels could not be watched.`);
        continue;
      }
      const restless = [];
      let watched = 0;
      for (const [act, depth] of LABEL_HOLD_DEPTHS) {
        const ok = await page.evaluate(([index, at]) => {
          const target = [...document.querySelectorAll('main > .act')][index];
          if (!target) return false;
          const top = target.getBoundingClientRect().top + window.scrollY;
          const span = Number(target.dataset.stationSpan) || target.getBoundingClientRect().height;
          document.documentElement.style.scrollBehavior = 'auto';
          window.scrollTo(0, Math.round(top + span * at));
          return true;
        }, [act - 1, depth]);
        if (!ok) continue;
        // Until the damped camera has arrived and stopped, so what is left is the sets' own motion
        // and nothing the reader did. By the camera itself, not by the clock: it arrives over a
        // number of frames, and this used to wait three seconds, which is plenty of frames here and
        // too few on GitHub's machine. There the count began with the camera still gliding in, and
        // every label that came up as it arrived was counted as one that flickered: "Kali" and
        // "Metasploitable" once each on 2026-12-17, the same two a 250ms wait produces here.
        const rested = await page.evaluate(([minimum, limit, restFrames]) => new Promise((done) => {
          const camera = window.chapterFilm.camera;
          const read = () => [...camera.position.toArray(), ...camera.quaternion.toArray(), camera.fov];
          const start = performance.now();
          let last = read();
          let still = 0;
          const tick = () => {
            const now = read();
            still = now.every((value, i) => Math.abs(value - last[i]) < 1e-4) ? still + 1 : 0;
            last = now;
            const waited = performance.now() - start;
            if (still >= restFrames && waited >= minimum) done(true);
            else if (waited > limit) done(false);
            else requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }), [3000, LABEL_REST_LIMIT_MS, LABEL_REST_FRAMES]);
        if (!rested) {
          failures.push(`${route} act ${act} at ${Math.round(depth * 100)}%: the camera was still moving ${LABEL_REST_LIMIT_MS / 1000} seconds after the page was scrolled there, so whether its labels hold still could not be measured.`);
          continue;
        }
        const changes = await page.evaluate((seconds) => new Promise((done) => {
          const film = window.chapterFilm;
          const last = new Map();
          const counts = new Map();
          const names = new Map();
          const start = performance.now();
          const tick = () => {
            film.scene.traverse((node) => {
              if (!node.userData || !node.userData.caption || node.userData.swarm || node.userData.transient) return;
              if (!node.material) return;
              const state = (node.material.opacity > 0.02 ? 'shown' : 'hidden') + ':' + (node.userData.plateSlot === undefined ? 'home' : node.userData.plateSlot);
              // By the plate itself, not its name: two acts can each name a part the same.
              const key = node.uuid;
              const before = last.get(key);
              if (before !== undefined && before !== state) counts.set(key, (counts.get(key) || 0) + 1);
              last.set(key, state);
              names.set(key, node.userData.caption);
            });
            if (performance.now() - start < seconds * 1000) requestAnimationFrame(tick);
            else done({ labels: last.size, counts: [...counts.entries()].map(([key, n]) => [names.get(key), n]) });
          };
          requestAnimationFrame(tick);
        }), LABEL_HOLD_SECONDS);
        watched += changes.labels;
        const total = changes.counts.reduce((sum, [, n]) => sum + n, 0);
        const rate = total / LABEL_HOLD_SECONDS;
        if (rate > LABEL_CHANGES_PER_SECOND) {
          const worst = changes.counts.sort((a, b) => b[1] - a[1]).slice(0, 3).map(([name, n]) => `"${name}" ${n}`).join(', ');
          restless.push(`act ${act} at ${Math.round(depth * 100)}% changed labels ${rate.toFixed(2)} times a second (${worst})`);
        }
      }
      if (watched === 0) {
        failures.push(`${route} showed no labels at any held position, so the label steadiness check measured nothing.`);
        continue;
      }
      if (restless.length) {
        failures.push(
          `${route} lets labels appear, vanish or jump while the reader holds still: ${restless.join('; ')}, ceiling ${LABEL_CHANGES_PER_SECOND} a second. A label near another plate, the copy column or the type floor crosses that line as its set sways; move its anchor to where nothing reaches it, as act one's 2x20 GPIO was.`
        );
      }
    }
  } finally {
    await browser.close();
  }
}

// Share of two same-sized screenshots' pixels that differ by more than 6 of 255 on any channel,
// decoded in the page so the check needs no image library.
async function shareOfPixelsChanged(page, first, second) {
  return page.evaluate(async (a, b) => {
    const load = (data) => new Promise((done) => {
      const image = new Image();
      image.onload = () => done(image);
      image.src = 'data:image/png;base64,' + data;
    });
    const [one, two] = await Promise.all([load(a), load(b)]);
    const read = (image) => {
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext('2d');
      context.drawImage(image, 0, 0);
      return context.getImageData(0, 0, canvas.width, canvas.height).data;
    };
    const x = read(one);
    const y = read(two);
    let changed = 0;
    for (let i = 0; i < x.length; i += 4) {
      if (Math.abs(x[i] - y[i]) > 6 || Math.abs(x[i + 1] - y[i + 1]) > 6 || Math.abs(x[i + 2] - y[i + 2]) > 6) changed++;
    }
    return changed / (x.length / 4);
  }, first, second);
}

// Leaves only the 3D canvas visible, so the page's own animation, the cursor trail and the grain,
// is not counted as the film moving.
async function showOnlyTheCanvas(page, canvas = '#chapter-scene') {
  await page.addStyleTag({ content: `body * { visibility: hidden !important } ${canvas} { visibility: visible !important }` });
}

// The words nobody can read at any depth. Walks the page a quarter screen at a time with transitions
// off, so a step needs a few frames and not the 700ms dissolve, and records whether each piece of
// copy is drawn solid and wide enough at some step. A piece that is faded at one depth is working as
// designed; a piece that is never solid is a word nobody will read.
//
// A piece is anything with words of its own: a heading, a paragraph, what a card says, a tag, a line of code.
async function copyNobodyCanRead(page, { within = 'main .act', except = null } = {}) {
  return page.evaluate(async (holders, leftOut) => {
    const style = document.createElement('style');
    style.textContent = '*, *::before, *::after { transition: none !important }';
    document.head.appendChild(style);
    document.documentElement.style.scrollBehavior = 'auto';
    const hasWords = (el) => [...el.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
    const items = [...document.querySelectorAll(holders)].flatMap((holder) => [...holder.querySelectorAll('*')])
      .filter((el) => !leftOut || !el.closest(leftOut))
      .filter((el) => hasWords(el) || (el.matches('h1, h2, h3, p, li') && el.textContent.trim()))
      .map((el) => ({
        el,
        text: el.textContent.trim().slice(0, 40),
        // A tag may be one letter, and is as wide as it.
        least: el.matches('h1, h2, h3, p, li') ? 40 : Math.min(40, 4 * el.textContent.trim().length),
        seen: false
      }));
    const frames = (count) => new Promise((done) => {
      let n = 0;
      const tick = () => (++n >= count ? done() : requestAnimationFrame(tick));
      requestAnimationFrame(tick);
    });
    const solid = ({ el, least }) => {
      const box = el.getBoundingClientRect();
      if (box.width < least || box.height === 0 || box.bottom < 0 || box.top > innerHeight) return false;
      let opacity = 1;
      for (let node = el; node && node !== document.documentElement; node = node.parentElement) {
        const own = getComputedStyle(node);
        if (own.visibility === 'hidden' || own.display === 'none') return false;
        opacity *= Number(own.opacity);
      }
      return opacity >= 0.9;
    };
    const step = Math.round(innerHeight / 4);
    const end = document.documentElement.scrollHeight - innerHeight;
    for (let y = 0; y <= end + step; y += step) {
      window.scrollTo(0, Math.min(y, end));
      await frames(4);
      for (const item of items) if (!item.seen && solid(item)) item.seen = true;
    }
    return items.filter((item) => !item.seen).map((item) => item.text);
  }, within, except);
}

// What a film holds up to be read is drawn whole, and nothing it is laid over shows through it.
//
// The letter on a wagon is printed on a sheet a few hundredths of a unit off the wagon's side. Seen from across a yard the two are at the
// same depth as far as a depth buffer can tell, and the side comes through the letter: on 2026-12-23 the Expression Parser's R4 was an R
// and part of a 4 as its train left, and the * on a crate was speckled from where it is read. Which dots are lost changes with every
// pixel of scroll, so a picture of one moment can miss it.
//
// So one frozen frame is drawn twice, with a depth range fine enough to tell everything apart and with one coarser than the film's own,
// and the two are compared inside each screen. A sheet pulled forward by steps of whatever the depth can hold (polygonOffset) comes out
// the same in both; one that only lies close does not. Measured when this was written, in the share of a screen's dots that change: up to
// 28% on a crate with the fault, and at most 7% on any screen without it, which is the hairlines round it and the edges of type.
//
// Only a film drawn lit is held to it, which every film is since 2026-12-24.
//
// A board that turns up a slat for each of its lines is whole as well: a line that is not due shows the slat's blank side. Two of the
// Expression Parser's lay flat until they were due, on 2026-12-23, and each board read as a stack of empty shelves. The film marks such a
// board with userData.slats, and no more than one of them, the one being turned, may be further than SLAT_FLAT off the board's own face.
const SLAT_FLAT = 45; // degrees
const SCREEN_DEPTHS = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9];
const SCREEN_COARSER = 4;
// Where the near end of the finer range is, in units. Nothing in a film but dust comes this close to the camera.
const SCREEN_FINE_NEAR = 4;
const SCREEN_CHANGED = 24; // of 255
const SCREEN_BROKEN = 0.12;
// Smaller than this on the page, in px, a screen is not read.
const SCREEN_LEAST = [12, 10];

async function checkFilmScreensWhole(baseUrl) {
  const routes = await filmRoutes();
  let lit = 0;

  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    for (const route of routes) {
      await openPage(page, `${baseUrl}${route}?still&scene-debug`, { scene: true });
      if (!await page.evaluate(() => Boolean(window.chapterFilm))) {
        failures.push(`${route} did not publish its scene through ?scene-debug, so whether its screens are drawn whole could not be measured.`);
        continue;
      }
      if (!await page.evaluate(() => window.chapterFilm.lit)) continue;
      lit++;
      const bands = await page.evaluate(() => [...document.querySelectorAll('main > .act')].map((act, i) => ({
        act: i + 1,
        top: Math.round(act.getBoundingClientRect().top + window.scrollY),
        span: Number(act.dataset.stationSpan) || Math.round(act.getBoundingClientRect().height)
      })));

      let readings = 0;
      const broken = [];
      const holes = [];
      for (const band of bands) {
        for (const depth of SCREEN_DEPTHS) {
          await page.evaluate((to) => window.scrollTo(0, to), Math.round(band.top + band.span * depth));
          await settleFrozenFilm(page);
          const { rows, holed } = await page.evaluate(({ coarser, fineNear, changed, least, flat }) => {
            const film = window.chapterFilm;
            const { camera } = film;
            const canvas = document.getElementById('chapter-scene');
            const copy = document.createElement('canvas');
            [copy.width, copy.height] = [innerWidth, innerHeight];
            const pen = copy.getContext('2d', { willReadFrequently: true });
            const own = camera.near;
            const drawnWith = (near) => {
              camera.near = near;
              camera.updateProjectionMatrix();
              film.render();
              pen.clearRect(0, 0, copy.width, copy.height);
              pen.drawImage(canvas, 0, 0, copy.width, copy.height);
              return pen.getImageData(0, 0, copy.width, copy.height).data;
            };
            const coarse = drawnWith(own / coarser);
            const fine = drawnWith(fineNear);
            drawnWith(own);
            camera.updateMatrixWorld();

            const out = [];
            const corner = camera.position.clone();
            film.stations.forEach((station) => station.group.traverse((node) => {
              if (!node.userData.screen || !node.geometry) return;
              for (let up = node; up; up = up.parent) if (!up.visible) return;
              node.updateWorldMatrix(true, false);
              node.geometry.computeBoundingBox();
              const { min, max } = node.geometry.boundingBox;
              let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
              for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) {
                corner.set(x, y, z).applyMatrix4(node.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
                if (corner.z > -camera.near) return;
                corner.applyMatrix4(camera.projectionMatrix);
                const [px, py] = [((corner.x + 1) / 2) * innerWidth, ((1 - corner.y) / 2) * innerHeight];
                [left, top, right, bottom] = [Math.min(left, px), Math.min(top, py), Math.max(right, px), Math.max(bottom, py)];
              }
              [left, top] = [Math.max(0, Math.floor(left)), Math.max(0, Math.floor(top))];
              [right, bottom] = [Math.min(innerWidth, Math.ceil(right)), Math.min(innerHeight, Math.ceil(bottom))];
              if (right - left < least[0] || bottom - top < least[1]) return;
              let dots = 0;
              for (let y = top; y < bottom; y++) {
                for (let x = left; x < right; x++) {
                  const i = (y * copy.width + x) * 4;
                  if (Math.max(Math.abs(coarse[i] - fine[i]), Math.abs(coarse[i + 1] - fine[i + 1]), Math.abs(coarse[i + 2] - fine[i + 2])) > changed) dots++;
                }
              }
              out.push({ screen: node.userData.screen, share: dots / ((right - left) * (bottom - top)) });
            }));
            const boards = [];
            film.stations.forEach((station) => station.group.traverse((node) => {
              const { slats } = node.userData;
              if (!slats) return;
              for (let up = node; up; up = up.parent) if (!up.visible) return;
              const lying = slats.filter((slat) => Math.abs(corner.set(0, 0, 1).applyQuaternion(slat.quaternion).z) < Math.cos((flat * Math.PI) / 180)).length;
              if (lying > 1) boards.push({ lying, of: slats.length });
            }));
            return { rows: out, holed: boards };
          }, { coarser: SCREEN_COARSER, fineNear: SCREEN_FINE_NEAR, changed: SCREEN_CHANGED, least: SCREEN_LEAST, flat: SLAT_FLAT });
          readings += rows.length;
          for (const { lying, of } of holed) holes.push(`${lying} of the ${of} lines of a board in act ${band.act} at ${Math.round(depth * 100)}%`);
          for (const { screen, share } of rows) if (share > SCREEN_BROKEN) broken.push({ screen, share, at: `act ${band.act} at ${Math.round(depth * 100)}%` });
        }
      }

      if (readings === 0) {
        failures.push(`${route} is drawn lit and shows nothing marked as a screen at any sampled depth, so whether its screens are drawn whole was not measured.`);
        continue;
      }
      if (holes.length) {
        failures.push(`${route} holds up a board its reader can see through: ${holes.slice(0, 3).join('; ')} lie flat. A line that is not due shows the blank side of its slat: see slatBoard in assets/js/scene/expression-parser/signs.js.`);
      }
      if (broken.length) {
        const worst = broken.sort((a, b) => b.share - a.share).slice(0, 5).map(({ screen, share, at }) => `"${screen}" in ${at}, ${Math.round(share * 100)}% of it`);
        failures.push(
          `${route} lets what lies under a screen show through it at ${broken.length} of ${readings} readings: ${worst.join('; ')}. The two are too close for the depth of the drawing to tell apart from there, so the words break up and flicker as the reader scrolls. Pull the screen forward harder than what it lies on, with its material's polygonOffsetUnits.`
        );
      }
    }
    if (lit === 0) failures.push('The check that screens are drawn whole found no film drawn lit, so it measured nothing.');
  } finally {
    await browser.close();
  }
}

// A film runs from its first frame to its last act and throws nothing.
//
// An error inside a frame ends that frame and not the film, because the next one is asked for before anything is drawn. The reader gets
// a flicker or a dead part, and no picture shows it. On 2026-12-23 Cyber Sentinel was found to throw on the first frame of every load:
// that frame carries a time from before the film was built, and its cable's lights were asked where they are at a time under nought.
// Every check here passed it, because they hold the clock at nought or look at what is drawn.
//
// So each film is opened as a visitor opens it, with its clock running, and scrolled from the top to the end of its last act. What a page
// catches and writes to the console as an error counts too: a scene that cannot start says so there. What the browser writes there
// because this gate refused a request off the site does not.
//
// Then it is opened again part of the way down, in the middle of what is read of every act and of every ride, which is where a reload puts
// a reader. The first frame is then one that no scroll from the top begins with. On 2026-12-23 the Expression Parser's first ride asked
// where its train stands before anything had said, and the scene was one flat colour for as long as the page was open. The barest of these
// places in the four films has 27 colours.
const RUN_STEP = 240;
const RUN_FRAMES = 3;
const OPENED_FRAMES = 10;
const OPENED_COLOURS_LEAST = 8; // with 32 steps to a channel, in a picture 144 by 90

async function checkFilmRunsClean(baseUrl) {
  const routes = await filmRoutes();
  if (routes.length === 0) {
    failures.push('The check that films run without an error found no page carrying the film body class, so it ran nothing.');
    return;
  }

  const browser = await launchTestBrowser('scene');
  try {
    for (const route of routes) {
      const page = await browser.newPage();
      try {
        await page.setCacheEnabled(false);
        await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
        const errors = [];
        page.on('pageerror', (error) => errors.push(String(error.message || error).slice(0, 160)));
        page.on('console', (message) => {
          if (message.type() === 'error' && !message.text().includes('ERR_BLOCKED_BY_CLIENT')) errors.push(message.text().slice(0, 160));
        });
        const address = `${baseUrl}${route}?scene-debug`;
        await openPage(page, address, { painted: true });
        if (await sceneGoesLive(page) && await page.evaluate(() => Boolean(window.chapterFilm))) {
          const end = await page.evaluate(() => {
            document.documentElement.style.scrollBehavior = 'auto';
            const last = [...document.querySelectorAll('main > .act')].pop();
            return Math.round(last.getBoundingClientRect().bottom + window.scrollY);
          });
          // One step to a call: the browser has three minutes to answer each, and without a graphics card it takes longer than that to
          // paint the Home Lab from its top to its end.
          const goTo = (place, frames) => page.evaluate(async (y, count) => {
            window.scrollTo(0, y);
            for (let i = 0; i < count; i++) await new Promise((done) => requestAnimationFrame(done));
            return Math.round(window.scrollY);
          }, place, frames);
          for (let y = 0; y < end; y += RUN_STEP) await goTo(y, RUN_FRAMES);
          const short = Math.max(0, end - await goTo(end, 60));
          if (short > 2) failures.push(`${route} could not be scrolled to the end of its last act (it stopped ${short}px short), so the film was not run to its end.`);
        } else {
          failures.push(`${route} never started its scene, so whether it runs without an error was not measured${errors.length ? `; the page says "${errors[0]}"` : ''}.`);
          continue;
        }
        if (errors.length) {
          failures.push(`${route} throws while it runs: ${errors.length} error${errors.length === 1 ? '' : 's'}, first "${errors[0]}". The film goes on after one, so nothing on the page says so; open it with the browser's console up.`);
        }

        const places = await filmPlaces(page, [0.5], 0.5);
        await page.evaluateOnNewDocument(() => window.addEventListener('DOMContentLoaded', () => {
          document.documentElement.style.scrollBehavior = 'auto';
          window.scrollTo(0, Number(sessionStorage.getItem('opened-at')));
        }));
        for (const { where, to } of places) {
          errors.length = 0;
          await page.evaluate((y) => sessionStorage.setItem('opened-at', y), to);
          await openPage(page, address, { scene: true, painted: true });
          const shown = await page.evaluate(async (frames) => {
            const film = window.chapterFilm;
            if (!film) return null;
            for (let i = 0; i < frames; i++) await new Promise((done) => requestAnimationFrame(done));
            const copy = document.createElement('canvas');
            [copy.width, copy.height] = [144, 90];
            const pen = copy.getContext('2d', { willReadFrequently: true });
            film.render();
            pen.drawImage(document.getElementById('chapter-scene'), 0, 0, copy.width, copy.height);
            const { data } = pen.getImageData(0, 0, copy.width, copy.height);
            const colours = new Set();
            for (let i = 0; i < data.length; i += 4) colours.add(((data[i] >> 3) << 10) | ((data[i + 1] >> 3) << 5) | (data[i + 2] >> 3));
            return { at: window.scrollY, colours: colours.size };
          }, OPENED_FRAMES);
          if (!shown || Math.abs(shown.at - to) > 100) {
            failures.push(`${route} opened at ${where} ${shown ? `was at ${Math.round(shown.at)}px and not at ${Math.round(to)}px` : 'never started its scene'}, so whether it shows its scene there was not measured.`);
          } else if (shown.colours < OPENED_COLOURS_LEAST) {
            failures.push(`${route} shows an empty scene when it is opened at ${where}, which is where a reload puts a reader: ${shown.colours} colour${shown.colours === 1 ? '' : 's'}, floor ${OPENED_COLOURS_LEAST}. Its first frame asks a set for something that only an earlier frame would have given it.`);
          }
          if (errors.length) failures.push(`${route} throws when it is opened at ${where}: "${errors[0]}".`);
        }
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
}

// Something in every act moves while the reader holds still.
//
// A film that moves only as it is scrolled is a photograph whenever its reader stops to read. On 2026-12-23 the Expression Parser had been
// redrawn and three of its four acts stood dead still: the light that ran along the rails had gone, and every check passed, because the film
// did move, in act one and under the wheel.
//
// So each act is put where its words are read and held there, and its sets are told that time goes by while the engine draws its frames as it
// always does, lamps and all. The camera does not move, or this would count that. What is measured is the share of the picture that changes
// from one half second to the next: 0.001 to 0.004% in the acts that stood still, and 0.1% or more in every act of the four films.
const ACT_READ_AT = [0.2, 0.4];
const ACT_MOMENTS = [7, 7.5, 8, 8.5, 9]; // seconds
const ACT_DOT_MOVED = 12; // of 255
const ACT_MOVES_LEAST = 0.0002;

async function checkFilmActsMove(baseUrl) {
  const routes = await filmRoutes();
  if (routes.length === 0) {
    failures.push('The check that every act moves found no page carrying the film body class, so it measured nothing.');
    return;
  }

  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    for (const route of routes) {
      await openPage(page, `${baseUrl}${route}?still&scene-debug`, { scene: true });
      if (!await page.evaluate(() => Boolean(window.chapterFilm))) {
        failures.push(`${route} did not publish its scene through ?scene-debug, so whether its acts move could not be measured.`);
        continue;
      }
      const bands = await page.evaluate(() => {
        for (const station of window.chapterFilm.stations) {
          const own = station.update;
          station.update = (time, ...told) => { station.drawn = true; own.call(station, window.toldTime === undefined ? time : window.toldTime, ...told); };
        }
        return [...document.querySelectorAll('main > .act')].map((act, i) => ({
          act: i + 1,
          top: Math.round(act.getBoundingClientRect().top + window.scrollY),
          span: Number(act.dataset.stationSpan) || Math.round(act.getBoundingClientRect().height)
        }));
      });

      for (const band of bands) {
        let most = -1;
        for (const depth of ACT_READ_AT) {
          await page.evaluate((to) => { window.toldTime = undefined; window.scrollTo(0, to); }, Math.round(band.top + band.span * depth));
          await settleFrozenFilm(page);
          const share = await page.evaluate(async ({ i, moments, moved }) => {
            const film = window.chapterFilm;
            film.stations[i].drawn = false;
            const canvas = document.getElementById('chapter-scene');
            const copy = document.createElement('canvas');
            [copy.width, copy.height] = [innerWidth, innerHeight];
            const pen = copy.getContext('2d', { willReadFrequently: true });
            const drawnAt = async (time) => {
              window.toldTime = time;
              // Enough frames of the engine's own for a lamp the set has moved to be on the faces it lights.
              for (let f = 0; f < 3; f++) await new Promise((next) => requestAnimationFrame(next));
              film.render();
              pen.clearRect(0, 0, copy.width, copy.height);
              pen.drawImage(canvas, 0, 0, copy.width, copy.height);
              return pen.getImageData(0, 0, copy.width, copy.height).data;
            };
            let dots = 0;
            let before = await drawnAt(moments[0]);
            for (const time of moments.slice(1)) {
              const after = await drawnAt(time);
              for (let d = 0; d < after.length; d += 4) {
                if (Math.max(Math.abs(after[d] - before[d]), Math.abs(after[d + 1] - before[d + 1]), Math.abs(after[d + 2] - before[d + 2])) > moved) dots++;
              }
              before = after;
            }
            return film.stations[i].drawn ? dots / (moments.length - 1) / (copy.width * copy.height) : -1;
          }, { i: band.act - 1, moments: ACT_MOMENTS, moved: ACT_DOT_MOVED });
          most = Math.max(most, share);
        }
        if (most < 0) {
          failures.push(`${route} act ${band.act} was never drawn while its words were read, so whether it moves was not measured.`);
        } else if (most < ACT_MOVES_LEAST) {
          failures.push(`${route} act ${band.act} stands still while its reader does: at most ${(most * 100).toFixed(4)}% of the picture changes in half a second, floor ${(ACT_MOVES_LEAST * 100).toFixed(2)}%. Give its set something that moves by the clock and belongs to what the act is about.`);
        }
      }
    }
  } finally {
    await browser.close();
  }
}

// The rides of a film, one for every act but its last: the place on the page where the act lets its reader go, and the place where the next
// act begins.
async function filmRides(page) {
  return page.evaluate((usualHold) => {
    const acts = [...document.querySelectorAll('main > .act')];
    const topOf = (act) => act.getBoundingClientRect().top + window.scrollY;
    return acts.slice(0, -1).map((act, i) => {
      const { hold } = window.chapterFilm.stations[i];
      const span = Number(act.dataset.stationSpan) || act.getBoundingClientRect().height;
      return { act: i + 1, from: topOf(act) + span * (typeof hold === 'number' ? hold : usualHold), to: topOf(acts[i + 1]) };
    });
  }, TRANSIT_DESIGNED_HOLD);
}

// Places on the page of a film, each { where, to }: these shares of what is read of every act, and this share of every ride.
async function filmPlaces(page, shares, rideAt) {
  const read = await page.evaluate((parts, usualHold) => [...document.querySelectorAll('main > .act')].flatMap((act, i) => {
    const { hold } = window.chapterFilm.stations[i];
    const span = (Number(act.dataset.stationSpan) || act.getBoundingClientRect().height) * (typeof hold === 'number' ? hold : usualHold);
    return parts.map((share) => ({ where: `act ${i + 1} at ${Math.round(share * 100)}% of its reading`, to: act.getBoundingClientRect().top + window.scrollY + span * share }));
  }), shares, TRANSIT_DESIGNED_HOLD);
  return [...read, ...(await filmRides(page)).map(({ act, from, to }) => ({ where: `the ride out of act ${act}`, to: from + (to - from) * rideAt }))];
}

// At how many places a ride is looked at. The last is where the reader arrives.
const RIDE_PLACES = 12;

async function goToRidePlace(page, ride, place) {
  await page.evaluate((to) => window.scrollTo(0, to), Math.round(ride.from + ((ride.to - ride.from) * place) / RIDE_PLACES));
  await settleFrozenFilm(page);
}

// Puts in the page what a film's roads, and what stands on them, are read with.
//   drawnAlone(parts)                        the dots of the picture with only these parts of the scene drawn
//   strength(picture, bare, matrix, places)  how strongly something is drawn: how far its dots are from the bare ground's, of 255, on average
//                                            over places, each [x, y, z] in the units of what `matrix` stands in the world. Null with more than
//                                            a tenth of them out of the picture
function giveRoadReaders() {
  const ALONE = 7; // a drawing layer nothing else uses
  const copy = document.createElement('canvas');
  const pen = copy.getContext('2d', { willReadFrequently: true });
  window.drawnAlone = (parts) => {
    const { camera, render } = window.chapterFilm;
    [copy.width, copy.height] = [innerWidth, innerHeight];
    for (const part of parts) part.layers.enable(ALONE);
    camera.layers.set(ALONE);
    render();
    pen.drawImage(document.getElementById('chapter-scene'), 0, 0, innerWidth, innerHeight);
    camera.layers.set(0);
    for (const part of parts) part.layers.disable(ALONE);
    return pen.getImageData(0, 0, innerWidth, innerHeight).data;
  };
  window.strength = (picture, bare, matrix, places) => {
    const { camera } = window.chapterFilm;
    const point = camera.position.clone();
    let [sum, inside] = [0, 0];
    for (const place of places) {
      point.set(...place).applyMatrix4(matrix).project(camera);
      const [x, y] = [Math.round(((point.x + 1) / 2) * innerWidth), Math.round(((1 - point.y) / 2) * innerHeight)];
      if (Math.abs(point.z) > 1 || x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
      inside++;
      for (const dot of [0, 1, 2].map((channel) => (y * innerWidth + x) * 4 + channel)) sum += Math.abs(picture[dot] - bare[dot]) / 3;
    }
    return inside < places.length * 0.9 ? null : sum / inside;
  };
}

// A road that runs from set to set is one road: it does not change colour where one part of it meets the next.
//
// Each set has a lamp of its own, and the road between two sets is laid apart from both. On 2026-12-23 a set's lamp lit that set's part of
// the Expression Parser's line and stopped where the part ended, so the road changed colour along a hard edge across the track, twice on
// every ride. Every check passed, because each looks at a set once its reader is there.
//
// So the roads are drawn by themselves and a rail is read for a few units either side of each join while the reader rides over it. A
// straight line through the readings on one side says what the colour comes to at the join, and the two sides have to agree: they were 17 to
// 44 of 255 apart with the fault, and are 4 at most without it. The rail and not the stones, because the stones are uneven on purpose. A
// join so far off that the rail is thinner than a dot is left out: what is read there is which dots the rail happens to fall on.
const ROAD_STEP_MOST = 10; // of 255
const ROAD_READ = { from: 0.5, to: 8, every: 0.25, least: 24 }; // units either side of a join, and how many readings make a side
const ROAD_NEAR = 2; // px of the picture that one unit away from the reader takes

// Runs in the page. For each end of the road that lies between set i and the next: how far apart its two sides are, or null where the join
// is out of the picture or too far off.
function readRoadJoins(i, { from, to, every, least }, near) {
  const { scene, camera, stations } = window.chapterFilm;
  const { onward, main, group } = stations[i];
  const roads = [];
  scene.traverse((node) => { if (node.userData.road) roads.push(node); });
  const rail = roads[0].userData.road;
  const data = window.drawnAlone(roads);

  group.updateMatrixWorld(true);
  const [spot, behind, ahead] = [0, 1, 2].map(() => camera.position.clone());
  const onPicture = (point) => {
    point.applyMatrix4(group.matrixWorld).project(camera);
    return point.z > 1 ? null : [((point.x + 1) / 2) * innerWidth, ((1 - point.y) / 2) * innerHeight];
  };
  // The brightest dot at the rail's place, s along the line: its top, and not the dark either side of it.
  const railAt = (s) => {
    onward.line.on(s - 0.5, behind);
    onward.line.on(s + 0.5, ahead);
    onward.line.on(s, spot);
    const [x, z] = [behind.z - ahead.z, ahead.x - behind.x];
    const long = Math.hypot(x, z) * (z < 0 ? -1 : 1);
    const at = onPicture(spot.set(spot.x + (x / long) * rail.beside, rail.above, spot.z + (z / long) * rail.beside));
    if (!at) return null;
    const [px, py] = at.map(Math.round);
    if (px < 2 || py < 2 || px > innerWidth - 3 || py > innerHeight - 3) return null;
    let brightest = null;
    for (const down of [-1, 0, 1]) {
      for (const across of [-1, 0, 1]) {
        const dot = ((py + down) * innerWidth + px + across) * 4;
        const colour = [data[dot], data[dot + 1], data[dot + 2]];
        if (!brightest || colour[0] + colour[1] + colour[2] > brightest[0] + brightest[1] + brightest[2]) brightest = colour;
      }
    }
    return brightest;
  };
  const drawnSize = (s) => {
    const here = onPicture(onward.line.on(s, spot));
    const further = onPicture(onward.line.on(s, ahead).setZ(ahead.z - 1));
    return here && further ? Math.hypot(here[0] - further[0], here[1] - further[1]) : 0;
  };
  const colourAtJoin = (readings, channel) => {
    const mean = (of) => readings.reduce((sum, reading) => sum + of(reading), 0) / readings.length;
    const [off, tone] = [mean((reading) => reading.off), mean((reading) => reading.colour[channel])];
    const slope = mean(({ off: o, colour }) => (o - off) * (colour[channel] - tone)) / mean(({ off: o }) => (o - off) ** 2);
    return tone - slope * off;
  };
  const stepAt = (join) => {
    if (drawnSize(join) < near) return null;
    const [before, after] = [-1, 1].map((side) => {
      const readings = [];
      for (let off = from; off <= to; off += every) {
        const colour = railAt(join + side * off);
        if (colour) readings.push({ off, colour });
      }
      return readings;
    });
    if (before.length < least || after.length < least) return null;
    return Math.max(...[0, 1, 2].map((channel) => Math.abs(colourAtJoin(before, channel) - colourAtJoin(after, channel))));
  };
  return { leaving: stepAt(main.length), arriving: stepAt(onward.shift) };
}

async function checkFilmRoadOneColour(baseUrl) {
  const routes = await filmRoutes();
  let withRoads = 0;

  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    for (const route of routes) {
      await openPage(page, `${baseUrl}${route}?still&scene-debug`, { scene: true });
      if (!await page.evaluate(() => Boolean(window.chapterFilm))) {
        failures.push(`${route} did not publish its scene through ?scene-debug, so whether a road in it is one colour could not be measured.`);
        continue;
      }
      const hasRoad = await page.evaluate(() => {
        let found = false;
        window.chapterFilm.scene.traverse((node) => { if (node.userData.road) found = true; });
        return found;
      });
      if (!hasRoad) continue;
      withRoads++;
      await page.evaluate(giveRoadReaders);
      // Without the page's words, whose fade would lie over the road too.
      await page.addStyleTag({ content: 'main .act * { opacity: 0 !important; transition: none !important }' });

      for (const ride of await filmRides(page)) {
        if (!await page.evaluate((i) => Boolean(window.chapterFilm.stations[i].onward), ride.act - 1)) {
          failures.push(`${route} has a road and none of it leads from act ${ride.act} to act ${ride.act + 1}, so its joins on that ride were not measured.`);
          continue;
        }
        const steps = { leaving: [], arriving: [] };
        for (let place = 1; place < RIDE_PLACES; place++) {
          await goToRidePlace(page, ride, place);
          const read = await page.evaluate(readRoadJoins, ride.act - 1, ROAD_READ, ROAD_NEAR);
          for (const join of Object.keys(steps)) if (read[join] !== null) steps[join].push(read[join]);
        }
        for (const [join, found] of Object.entries(steps)) {
          const where = join === 'leaving' ? `leaves the set of act ${ride.act}` : `comes into the set of act ${ride.act + 1}`;
          if (found.length === 0) {
            failures.push(`${route} never shows the place where its road ${where} from near enough to read a rail, so whether the road is one colour there was not measured.`);
          } else if (Math.max(...found) > ROAD_STEP_MOST) {
            failures.push(`${route} changes the colour of its road by ${Math.round(Math.max(...found))} of 255 along a hard edge where it ${where}, ceiling ${ROAD_STEP_MOST}. The road on one side of that place has light the other side does not: see update and onRoad in lineBetweenYards, in assets/js/scene/expression-parser/yard.js.`);
          }
        }
      }
    }
    if (withRoads === 0) failures.push('The check that a road is one colour from set to set found no film with a road in it, so it measured nothing.');
  } finally {
    await browser.close();
  }
}

// What lies on the ground under a wagon goes with the wagon: the road it stands on, and its shadow.
//
// Whatever lies on a set's ground fades near the page's words, and a wagon does not once its reader is beside it. On 2026-12-23 a wagon in act
// three of the Expression Parser stood on bare ground for it, its rails and its shadow wiped away under it. In act two a train that is ruled
// out went pale over shadows as black as before, and far off on the pale themes every wagon did, because the fog was not on its shadow. Every
// check passed, because none looks at what is under a thing.
//
// So a wagon, the road under it and its shadow are each drawn by themselves, and read where they lie. How strongly one is drawn is how far its
// dots are from the bare ground's, of 255. In Light mode, where what lies on the ground shows most. A wagon fainter than WAGON_SEEN is not
// there to a reader. A film marks a road with userData.road, a wagon with userData.wagon, and the wagons a shadow is under, one for each of
// its instances, with userData.shadowsOf.
const WAGON_SEEN = 8;
const WAGON_READ_AT = [0.3, 0.6, 0.9]; // of the part of an act that is read
const WAGON_RIDE_AT = 0.5; // of a ride

// Runs in the page. For every wagon that stands in the picture: whose set it is of, and how strongly it, the road under it and its shadow are
// drawn, with null for one that is not all in the picture. For one with something written on it also its own `body`, beside what is written,
// on the side the reader sees.
function readUnderWagons() {
  const { scene, stations, camera } = window.chapterFilm;
  const { drawnAlone, strength } = window;
  const [roads, shadows] = [[], []];
  scene.traverse((node) => {
    if (node.userData.road) roads.push(node);
    if (node.userData.shadowsOf) shadows.push(node);
  });
  const wagons = shadows.flatMap((shadow) => shadow.userData.shadowsOf.map((whole, place) => {
    const parts = [];
    let [body, written] = [null, null];
    whole.traverse((part) => {
      if (part.isMesh) parts.push(part);
      if (part.userData.wagon) body = part;
      if (part.userData.screen) written = part;
    });
    return { shadow, place, parts, body, written };
  }));
  const bare = drawnAlone([]);
  const [road, shadow, wagon] = [roads, shadows, wagons.flatMap(({ parts }) => parts)].map(drawnAlone);

  const spread = (from, to, count) => Array.from({ length: count }, (_, i) => from + ((to - from) * (i + 0.5)) / count);
  const { beside, above } = roads[0].userData.road;
  const besideWriting = (written) => {
    written.geometry.computeBoundingBox();
    const { min, max } = written.geometry.boundingBox;
    const off = (z) => camera.position.clone().set(0, 0, z).applyMatrix4(written.matrixWorld).distanceTo(camera.position);
    const z = off(min.z) < off(max.z) ? min.z : max.z;
    return [min.x, max.x].flatMap((x) => spread(0.27, 0.51, 4).flatMap((off) => spread(min.y, max.y, 9).map((y) => [x + Math.sign(x) * off, y, z])));
  };
  return wagons.flatMap(({ shadow: under, place, body, written }) => {
    for (let up = body; up; up = up.parent) if (!up.visible) return [];
    body.updateWorldMatrix(true, false);
    under.updateWorldMatrix(true, false);
    const lies = under.matrixWorld.clone();
    under.getMatrixAt(place, lies);
    lies.premultiply(under.matrixWorld);
    body.geometry.computeBoundingBox();
    const { min, max } = body.geometry.boundingBox;
    const height = max.y - min.y;
    let set = 0;
    for (let up = body; up; up = up.parent) set = Math.max(set, stations.findIndex(({ group }) => group === up) + 1);
    return [{
      name: `"${body.userData.wagon}" of act ${set}`,
      wagon: strength(wagon, bare, body.matrixWorld, spread(min.x * 0.8, max.x * 0.8, 16).flatMap((x) => spread(min.y + height * 0.25, min.y + height * 0.8, 9).map((y) => [x, y, 0]))),
      road: strength(road, bare, body.matrixWorld, spread(min.x, max.x, 24).flatMap((x) => spread(-beside, beside, 9).map((z) => [x, above, z]))),
      shadow: strength(shadow, bare, lies, spread(-0.3, 0.3, 16).flatMap((x) => spread(-0.25, 0.25, 9).map((z) => [x, 0, z]))),
      ...(written ? { body: strength(wagon, bare, written.matrixWorld, besideWriting(written)) } : {})
    }];
  });
}

// Goes through every film with a road, in Light mode, and has the page `read` each place in turn: a function that runs in the page and gives
// back a list of { name, and numbers }, a number null where it could not be read. Once for each of `passes`: with the page's words on it, true,
// or without them. Hands judge(route, readings) all that was read in every pass, as { name, where, by: the numbers of each pass }. `what` says
// what is read, for a failure.
async function readRoads(baseUrl, { read, what, passes }, judge) {
  let withRoads = 0;
  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    await page.evaluateOnNewDocument(() => localStorage.setItem('abdullah-portfolio-theme', 'light'));
    for (const route of await filmRoutes()) {
      await openPage(page, `${baseUrl}${route}?still&scene-debug`, { scene: true });
      if (!await page.evaluate(() => Boolean(window.chapterFilm))) {
        failures.push(`${route} did not publish its scene through ?scene-debug, so ${what} could not be measured.`);
        continue;
      }
      const hasRoad = await page.evaluate(() => {
        let found = false;
        window.chapterFilm.scene.traverse((node) => { if (node.userData.road) found = true; });
        return found;
      });
      if (!hasRoad) continue;
      withRoads++;
      await page.evaluate(giveRoadReaders);

      const places = await filmPlaces(page, WAGON_READ_AT, WAGON_RIDE_AT);
      const seen = new Map();
      for (const [pass, words] of passes.entries()) {
        await page.evaluate((shown) => {
          document.getElementById('words-for-the-check')?.remove();
          const style = document.createElement('style');
          style.id = 'words-for-the-check';
          style.textContent = `main .act * { transition: none !important; ${shown ? '' : 'opacity: 0 !important;'} }`;
          document.head.append(style);
        }, words);
        for (const [i, { where, to }] of places.entries()) {
          await page.evaluate((y) => window.scrollTo(0, y), Math.round(to));
          await settleFrozenFilm(page);
          for (const [k, { name, ...strengths }] of (await page.evaluate(read)).entries()) {
            const key = `${i} ${k} ${name}`;
            if (!seen.has(key)) seen.set(key, { name, where, by: [] });
            seen.get(key).by[pass] = strengths;
          }
        }
      }
      const readings = [...seen.values()].filter(({ by }) => passes.every((_, pass) => by[pass] && Object.values(by[pass]).every((strength) => strength !== null)));
      if (readings.length === 0) failures.push(`${route} has a road, and ${what} was found at none of the ${places.length} places looked at, so it was not measured. A film marks what is read with userData.road, wagon and shadowsOf: see assets/js/scene/expression-parser/.`);
      judge(route, readings);
    }
    if (withRoads === 0) failures.push(`The check of ${what} found no film with a road in it, so it measured nothing.`);
  } finally {
    await browser.close();
  }
}

// The road and the shadow under a wagon are drawn as whole as the wagon, however near the page's words it stands. With the fault they were
// down to 8% under a wagon drawn whole; without it no part falls more than 0.15 short of its wagon, and that on a ride, where all of it fades.
const UNDER_SHORT_MOST = 0.3;

async function checkFilmGroundUnderWagons(baseUrl) {
  await readRoads(baseUrl, { read: readUnderWagons, what: 'what lies under a wagon', passes: [false, true] }, (route, readings) => {
    const short = [];
    for (const { name, where, by: [without, shown] } of readings) {
      if (without.wagon < WAGON_SEEN) continue;
      const whole = shown.wagon / without.wagon;
      for (const [part, what] of [['road', 'the road'], ['shadow', 'the shadow']]) {
        if (without[part] < WAGON_SEEN) continue;
        const left = shown[part] / without[part];
        if (whole - left > UNDER_SHORT_MOST) short.push({ by: whole - left, says: `${what} under ${name} is ${Math.round(left * 100)}% there and the wagon ${Math.round(whole * 100)}%, ${where}` });
      }
    }
    if (short.length === 0) return;
    short.sort((a, b) => b.by - a.by);
    failures.push(`${route} wipes away the ground under a wagon it draws whole, next to the page's words, at ${short.length} of the places read: ${short.slice(0, 3).map(({ says }) => says).join('; ')}. The fade behind the words has to leave what lies under a wagon as whole as the wagon: see wholeUnderWagons in assets/js/scene/expression-parser/yard.js.`);
  });
}

// No shadow is drawn much more strongly than the wagon that casts it: one that goes pale, because it is ruled out or far off, takes its shadow
// with it. A shadow is 0.9 to 1.5 times as strong as its wagon at every place read, and up to 2.5 times under a train that is ruled out and
// leaves its shadow behind.
//
// And while its own act is read a wagon stands out from the ground, at its strongest, or by day the train washes out. The body of a van was 64
// of 255 off the ground on 2026-12-23 and read as a pale box on pale stones; it is 88 at the least now, which is 2.4 to 1 as contrast is counted.
const SHADOW_OVER_WAGON_MOST = 2;
const WAGON_STANDS_OUT = 75; // of 255

async function checkFilmShadowsGoWithWagons(baseUrl) {
  await readRoads(baseUrl, { read: readUnderWagons, what: 'what lies under a wagon', passes: [false] }, (route, readings) => {
    const strongest = new Map();
    for (const { name, where, by: [{ body }] } of readings) {
      const [, act] = name.match(/act (\d+)$/);
      if (body !== undefined && where.startsWith(`act ${act} at`)) strongest.set(name, Math.max(body, strongest.get(name) || 0));
    }
    const pale = [...strongest].filter(([, body]) => body < WAGON_STANDS_OUT).sort((a, b) => a[1] - b[1]);
    if (strongest.size === 0) failures.push(`${route} has a road, and no wagon with anything written on it was found while its own act is read, so whether they stand out by day was not measured.`);
    if (pale.length) {
      failures.push(`${route} washes out ${pale.length} of its ${strongest.size} wagons in Light mode: ${pale.slice(0, 3).map(([name, body]) => `the body of ${name} is ${Math.round(body)} of 255 off the ground at its strongest`).join('; ')}, floor ${WAGON_STANDS_OUT}. Darken it: see wagonTones in assets/js/scene/expression-parser/wagons.js.`);
    }
    const over = readings
      .map(({ name, where, by: [{ wagon, shadow }] }) => ({ name, where, wagon, times: shadow / Math.max(wagon, 1) }))
      .filter(({ wagon, times }) => wagon >= WAGON_SEEN && times > SHADOW_OVER_WAGON_MOST)
      .sort((a, b) => b.times - a.times);
    if (over.length === 0) return;
    failures.push(`${route} draws a shadow more strongly than what casts it, at ${over.length} of the places read: ${over.slice(0, 3).map(({ name, where, times }) => `under ${name} ${times.toFixed(1)} times as strongly, ${where}`).join('; ')}, ceiling ${SHADOW_OVER_WAGON_MOST}. A wagon that goes pale takes its shadow with it: see sinks in assets/js/scene/expression-parser/wagons.js, and shade in yard.js for the fog.`);
  });
}

// The line the train runs on is drawn whole where another road leaves it or joins it.
//
// At a set of points a rail of the other road crosses between the line's own. On 2026-12-23 that rail went pale with the road act two of the
// Expression Parser rules out, and between the line's rails it was a white hole. Every check passed, because each reads a rail and not what
// lies between the two.
//
// So the roads are drawn by themselves and read between the rails, LINE_READ.long units of the line at a time, which is two sleepers and the
// gaps beside them. Each such stretch is held against the line a little way off, from LINE_READ.off[0] to off[1] units, on the side where it is
// drawn the more weakly. It was 61 to 66% as strong with the fault, and is 89% at the least without it. Where the line there is fainter than
// LINE_READ.least, of 255, it lies so far off that the fog alone takes more than that from one place to the next, and it is left out.
const LINE_READ = { long: 5.1, every: 2.5, off: [12.5, 22.5], least: 20 };
const LINE_LEFT_LEAST = 0.8;

// Runs in the page. For each set's part of the line: its weakest stretch, as a share of the line either side of it, and how far along it is.
// Both are null for a line that is out of the picture.
function readBetweenRails({ long, every, off, least }) {
  const { scene, stations, camera } = window.chapterFilm;
  const { drawnAlone, strength } = window;
  const roads = [];
  scene.traverse((node) => { if (node.userData.road) roads.push(node); });
  const { beside, above } = roads[0].userData.road;
  const [bare, road] = [drawnAlone([]), drawnAlone(roads)];
  const [behind, ahead, spot] = [0, 1, 2].map(() => camera.position.clone());
  const mean = (values) => values.reduce((sum, value) => sum + value, 0) / values.length;
  return stations.flatMap(({ main, group }, i) => {
    if (!main) return [];
    group.updateWorldMatrix(true, false);
    const stretches = [];
    for (let from = 0; from + long <= main.length; from += every) {
      const places = [];
      for (let k = 0; k < 20; k++) {
        const s = from + (long * (k + 0.5)) / 20;
        main.on(s - 0.5, behind);
        main.on(s + 0.5, ahead);
        main.on(s, spot);
        const size = Math.hypot(ahead.x - behind.x, ahead.z - behind.z);
        const [rx, rz] = [(behind.z - ahead.z) / size, (ahead.x - behind.x) / size];
        for (let a = -3; a <= 3; a++) places.push([spot.x + rx * beside * (a / 3.5), above, spot.z + rz * beside * (a / 3.5)]);
      }
      stretches.push(strength(road, bare, group.matrixWorld, places));
    }
    const near = (k, side) => {
      const found = [];
      for (let away = off[0]; away <= off[1]; away += every) found.push(stretches[k + side * Math.round(away / every)]);
      return found.some((value) => value === null || value === undefined) ? null : mean(found);
    };
    let weakest = { line: null, at: null };
    stretches.forEach((value, k) => {
      const sides = [near(k, -1), near(k, 1)].filter((side) => side !== null && side >= least);
      if (value === null || sides.length === 0) return;
      const line = value / Math.min(...sides);
      if (weakest.line === null || line < weakest.line) weakest = { line, at: k * every };
    });
    return [{ name: `act ${i + 1}`, ...weakest }];
  });
}

async function checkFilmLineWhole(baseUrl) {
  await readRoads(baseUrl, { read: `(${readBetweenRails})(${JSON.stringify(LINE_READ)})`, what: 'its line between the rails', passes: [false] }, (route, readings) => {
    const weak = readings.map(({ name, where, by: [{ line, at }] }) => ({ name, where, line, at })).filter(({ line }) => line < LINE_LEFT_LEAST).sort((a, b) => a.line - b.line);
    if (weak.length === 0) return;
    failures.push(`${route} draws a hole in its line where another road leaves it or joins it, at ${weak.length} of the places read: ${weak.slice(0, 3).map(({ name, where, line, at }) => `the line of ${name} is ${Math.round(line * 100)}% as strong ${Math.round(at)} units along it as it is either side, ${where}`).join('; ')}, floor ${LINE_LEFT_LEAST * 100}%. The points belong to the line, so a road that goes pale does it from where it has left it: see partsFrom at sinks in assets/js/scene/expression-parser/wagons.js.`);
  });
}

// Every road runs into another one, ends at a buffer stop, or ends where no reader sees it.
//
// On 2026-12-23 two side roads of the Expression Parser's first yard ended beside the roads they were to run into, 1.2 and 0.2 units off: a
// square end of ballast and two cut rails, in plain sight on the ride out. Each swung over to a distance, and the road it was to meet was
// already swinging away from there. Every check passed, because each looks along a road and not at where it stops.
//
// So every end of every road in a set is held against the other roads there: how far it lies from the middle of the nearest, in units, and the
// angle between the two. The ends on the site lie 0.05 units off at most, and 5.5 degrees, which is a curve drawn in straight pieces. An end
// that the road between two sets carries on is not one. The film says which roads a track holds with userData.road.lines, and marks a buffer
// stop with userData.endsRoad.
const ROAD_MEETS = { off: 0.1, turn: 8 };

// Runs in the page. Every end of a road in every set, with whether it is in the picture, 0 or 1.
function readRoadEnds() {
  const { stations, camera } = window.chapterFilm;
  const point = () => camera.position.clone();
  const [spot, behind, ahead, there] = [point(), point(), point(), point()];
  const heading = (line, s) => {
    line.on(s - 0.5, behind);
    line.on(s + 0.5, ahead);
    const long = Math.hypot(ahead.x - behind.x, ahead.z - behind.z);
    return [(ahead.x - behind.x) / long, (ahead.z - behind.z) / long];
  };
  return stations.flatMap(({ group, main, onward }, i) => {
    group.updateWorldMatrix(true, true);
    const [lines, stops] = [[], []];
    group.traverse((node) => {
      if (node.userData.road) lines.push(...node.userData.road.lines);
      if (node.userData.endsRoad) stops.push(node.position.clone());
    });
    return lines.flatMap((line, k) => [0, line.length].flatMap((s) => {
      if (line === main && (s === 0 ? i > 0 && stations[i - 1].onward : onward)) return [];
      line.on(s, spot);
      if (stops.some((stop) => Math.hypot(stop.x - spot.x, stop.z - spot.z) < 1)) return [];
      const [hx, hz] = heading(line, s);
      let nearest = { off: Infinity, turn: 90 };
      for (const other of lines) {
        if (other === line) continue;
        for (let t = 0; t <= other.length; t += 0.05) {
          other.on(t, there);
          const off = Math.hypot(there.x - spot.x, there.z - spot.z);
          if (off >= nearest.off) continue;
          const [ox, oz] = heading(other, t);
          nearest = { off, turn: (Math.acos(Math.min(1, Math.abs(hx * ox + hz * oz))) * 180) / Math.PI };
        }
      }
      // From one edge of its ballast to the other, five units either side of its middle.
      let shown = true;
      for (let up = group; up; up = up.parent) shown = shown && up.visible;
      const seen = shown && [-5, 0, 5].some((across) => {
        there.set(spot.x - hz * across, 0.5, spot.z + hx * across).applyMatrix4(group.matrixWorld).project(camera);
        return Math.abs(there.x) <= 1 && Math.abs(there.y) <= 1 && Math.abs(there.z) <= 1;
      });
      return [{ name: `the ${s === 0 ? 'near' : 'far'} end of road ${k + 1} in act ${i + 1}`, ...nearest, seen: Number(seen) }];
    }));
  });
}

async function checkFilmRoadsMeet(baseUrl) {
  await readRoads(baseUrl, { read: readRoadEnds, what: 'an end of a road', passes: [false] }, (route, readings) => {
    const loose = new Map();
    for (const { name, where, by: [{ off, turn, seen }] } of readings) {
      if (seen && (off > ROAD_MEETS.off || turn > ROAD_MEETS.turn) && !loose.has(name)) loose.set(name, { where, off, turn });
    }
    if (loose.size === 0) return;
    const said = [...loose].slice(0, 3).map(([name, { where, off, turn }]) => `${name} lies ${off.toFixed(1)} units from the nearest other road and ${Math.round(turn)} degrees off the way it runs, ${where}`);
    failures.push(`${route} shows ${loose.size} ${loose.size === 1 ? 'road' : 'roads'} ending in nothing: ${said.join('; ')}. A road runs into another, ends at a buffer stop or ends out of the picture: see road and bufferStop in assets/js/scene/expression-parser/yard.js.`);
  });
}

// On the way to a set, nothing in it that is there to be read goes by half behind the page's words.
//
// Boards stand on the reader's side of a set. On the way there they go by behind the words that are still on the page, and the fade that
// keeps those words readable wipes away whatever part of a board lies there. On 2026-12-23 the Expression Parser showed a piece of a board
// hanging in the yard for up to a quarter of a ride, and every check passed, because each looks at a set once its reader is there.
//
// Measured as how much of a screen lies where the fade takes at least half of it: up to 58 and 85% of two of the boards with that fault, and
// 12% at most of any screen in the two films drawn lit then. All of it hidden is right too, because then there is no piece to see. A screen that
// takes less of the picture than RIDE_SCREEN_LEAST is a wagon or a far off thing, and goes by behind words as the rest of the set does.
//
// Only a film drawn lit is held to it, as with what is written on a screen above.
const RIDE_SCREEN_LEAST = 0.005; // of the picture
const RIDE_SCREEN_THERE = 0.5; // opacity
const RIDE_SCREEN_PIECE = [0.25, 0.95]; // of a screen, behind the words
const RIDE_WORDS_REACH = 60; // px round a block of words, half as far as the engine's fade goes

// Runs in the page. Every screen in the picture that is large enough and solid enough to be seen: how much of what is in the picture is behind
// words, how much of the whole is off the picture, and whether it is on a wagon.
function readScreensOnRide(reach, least, solid) {
  const { stations, camera } = window.chapterFilm;
  const words = [...document.querySelectorAll('main .act h1, main .act h2, main .act h3, main .act p, main .act li, main .act .stat-card, main .act .case-step')]
    .filter((block) => Number(getComputedStyle(block).opacity) >= 0.12)
    .map((block) => block.getBoundingClientRect())
    .filter((box) => box.width >= 40 && box.bottom > 0 && box.top < innerHeight);
  const behindWords = (x, y) => words.some((box) => Math.hypot(Math.max(box.left - x, x - box.right, 0), Math.max(box.top - y, y - box.bottom, 0)) < reach);
  const CUTS = 12;
  const out = [];
  const point = camera.position.clone();
  stations.forEach((station, set) => station.group.traverse((node) => {
    if (!node.userData.screen || !node.isMesh) return;
    for (let up = node; up; up = up.parent) if (!up.visible) return;
    if (Math.max(...[].concat(node.material).map((material) => (material.transparent ? material.opacity : 1))) < solid) return;
    const { index, attributes: { position } } = node.geometry;
    const corner = (i) => {
      point.fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(node.matrixWorld).project(camera);
      return Math.abs(point.z) > 1 ? null : [((point.x + 1) / 2) * innerWidth, ((1 - point.y) / 2) * innerHeight];
    };
    let [whole, shown, covered] = [0, 0, 0];
    for (let i = 0; i < (index || position).count; i += 3) {
      const [a, b, c] = [corner(i), corner(i + 1), corner(i + 2)];
      if (!a || !b || !c) continue;
      const area = ((c[0] - a[0]) * (b[1] - a[1]) - (b[0] - a[0]) * (c[1] - a[1])) / 2;
      if (area <= 0) continue; // seen from behind
      let spots = 0;
      let [inPicture, under] = [0, 0];
      for (let p = 0; p < CUTS; p++) {
        for (let q = 0; q < CUTS - p; q++) {
          const [s, t] = [(p + 1 / 3) / CUTS, (q + 1 / 3) / CUTS];
          const [x, y] = [0, 1].map((k) => a[k] + (b[k] - a[k]) * s + (c[k] - a[k]) * t);
          spots++;
          if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue;
          inPicture++;
          if (behindWords(x, y)) under++;
        }
      }
      whole += area;
      shown += (area * inPicture) / spots;
      covered += (area * under) / spots;
    }
    let onWagon = false;
    for (let up = node; up; up = up.parent) onWagon = onWagon || Boolean(up.userData.wagon);
    if (shown >= least * innerWidth * innerHeight) out.push({ set: set + 1, screen: node.userData.screen, behind: covered / shown, cut: 1 - shown / whole, onWagon });
  }));
  return out;
}

async function checkFilmScreensClearOnRides(baseUrl) {
  const routes = await filmRoutes();
  let lit = 0;

  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    for (const route of routes) {
      await openPage(page, `${baseUrl}${route}?still&scene-debug`, { scene: true });
      if (!await page.evaluate(() => Boolean(window.chapterFilm))) {
        failures.push(`${route} did not publish its scene through ?scene-debug, so whether its screens go by behind the words could not be measured.`);
        continue;
      }
      if (!await page.evaluate(() => window.chapterFilm.lit)) continue;
      lit++;
      let seen = 0;
      for (const ride of await filmRides(page)) {
        const pieces = new Map();
        for (let place = 1; place <= RIDE_PLACES; place++) {
          await goToRidePlace(page, ride, place);
          const screens = await page.evaluate(readScreensOnRide, RIDE_WORDS_REACH, RIDE_SCREEN_LEAST, RIDE_SCREEN_THERE);
          seen += screens.length;
          for (const { set, screen, behind } of screens) {
            if (behind < RIDE_SCREEN_PIECE[0] || behind > RIDE_SCREEN_PIECE[1]) continue;
            const name = `"${screen}" of act ${set}`;
            pieces.set(name, [...(pieces.get(name) || []), behind]);
          }
        }
        if (pieces.size === 0) continue;
        const named = [...pieces].map(([name, behind]) => `${name} at ${behind.length} of ${RIDE_PLACES} places, up to ${Math.round(Math.max(...behind) * 100)}% of it`);
        failures.push(`${route} shows only a piece of what is there to be read, the rest of it behind the page's words, on the way from act ${ride.act} to act ${ride.act + 1}: ${named.slice(0, 4).join('; ')}. Bring it up as the reader arrives, as comesAndGoes does in assets/js/scene/expression-parser/signs.js, or keep it clear of the words.`);
      }
      if (seen === 0) failures.push(`${route} shows no screen large enough to read at any place on its rides, arrivals included, so whether one goes by behind the words was not measured.`);
    }
    if (lit === 0) failures.push('The check that screens go by clear of the words found no film drawn lit, so it measured nothing.');
  } finally {
    await browser.close();
  }
}

// With motion off the page's words are not held beside the scene. They scroll up over it, and nothing that is there to be read is in their way.
//
// What stands behind words fades, all but a screen, which is kept whole. The other checks of words and screens read the page with motion on, and
// in one window. On 2026-12-24 Linear Regression's data file stood where the last figure of act one goes by with motion off: in a 1280x720 window
// two lines of type ran over its large characters, and nothing said so.
//
// Measured along the middle of every line of words, at places a sixth of a window apart down to the end of the last act: how many px of it have a
// screen behind them that does not fade.
const OVER_SCREEN_WINDOWS = [[1440, 900], [1280, 720]];
const OVER_SCREEN_STEP = 1 / 6; // of a window
const OVER_SCREEN_MOST = 12; // px of a line

// Runs in the page. Every line of words that has such a screen behind it, and over how many px.
function readWordsOverScreens(solid) {
  const { stations, camera } = window.chapterFilm;
  const point = camera.position.clone();
  // One that its set has fade behind the words is in nobody's way, as long as it takes all of that fade: see behindText in engine.js.
  const fadesNow = ({ userData, material }) => userData.fadesBehindText && (material.userData.behindText?.value ?? 1) === 1;
  const screens = [];
  stations.forEach((station, set) => station.group.traverse((node) => {
    if (!node.isMesh || !node.userData.screen || fadesNow(node)) return;
    for (let up = node; up; up = up.parent) if (!up.visible) return;
    if (Math.max(...[].concat(node.material).map((material) => (material.transparent ? material.opacity : 1))) < solid) return;
    const { index, attributes: { position } } = node.geometry;
    const corner = (i) => {
      point.fromBufferAttribute(position, index ? index.getX(i) : i).applyMatrix4(node.matrixWorld).project(camera);
      return Math.abs(point.z) > 1 ? null : [((point.x + 1) / 2) * innerWidth, ((1 - point.y) / 2) * innerHeight];
    };
    const faces = [];
    for (let i = 0; i < (index || position).count; i += 3) {
      const [a, b, c] = [corner(i), corner(i + 1), corner(i + 2)];
      // One seen from behind has nothing on it to be read.
      if (a && b && c && (c[0] - a[0]) * (b[1] - a[1]) > (b[0] - a[0]) * (c[1] - a[1])) faces.push([a, b, c]);
    }
    if (faces.length > 0) screens.push({ name: `"${node.userData.screen}" of act ${set + 1}`, faces });
  }));
  const inside = ([a, b, c], x, y) => [[a, b], [b, c], [c, a]].every(([p, q]) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]) <= 0);

  const under = document.querySelector('.site-header').getBoundingClientRect().bottom;
  const over = [];
  let lines = 0;
  const range = document.createRange();
  for (const act of document.querySelectorAll('main > .act')) {
    const words = document.createTreeWalker(act, NodeFilter.SHOW_TEXT);
    while (words.nextNode()) {
      const says = words.currentNode.textContent.trim().replace(/\s+/g, ' ').slice(0, 28);
      if (!says) continue;
      range.selectNodeContents(words.currentNode);
      for (const { left, right, top, bottom } of range.getClientRects()) {
        const y = (top + bottom) / 2;
        if (right - left < 4 || y < under || y > innerHeight) continue;
        lines++;
        for (const { name, faces } of screens) {
          let crossed = 0;
          for (let x = Math.ceil(left); x < right; x++) if (faces.some((face) => inside(face, x, y))) crossed++;
          if (crossed > 0) over.push({ says, screen: name, crossed });
        }
      }
    }
  }
  return { lines, screens: screens.length, over };
}

async function checkFilmScreensClearWithMotionOff(baseUrl) {
  const routes = await filmRoutes();
  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
    let screensSeen = 0;
    for (const route of routes) {
      for (const [width, height] of OVER_SCREEN_WINDOWS) {
        const window_ = `a ${width}x${height} window`;
        await page.setViewport({ width, height, deviceScaleFactor: 1 });
        await openPage(page, `${baseUrl}${route}?still&scene-debug`, { scene: true });
        if (!await page.evaluate(() => Boolean(window.chapterFilm))) {
          failures.push(`${route} did not publish its scene through ?scene-debug, so what its words scroll over with motion off could not be measured in ${window_}.`);
          continue;
        }
        const end = await page.evaluate(() => [...document.querySelectorAll('main > .act')].at(-1).getBoundingClientRect().bottom + window.scrollY);
        const worst = new Map();
        let lines = 0;
        for (let at = 0; at < end; at += height * OVER_SCREEN_STEP) {
          await page.evaluate((to) => window.scrollTo(0, to), Math.round(at));
          await settleFrozenFilm(page);
          const read = await page.evaluate(readWordsOverScreens, RIDE_SCREEN_THERE);
          lines += read.lines;
          screensSeen += read.screens;
          for (const { says, screen, crossed } of read.over) {
            const name = `"${says}" over ${screen}`;
            if (crossed > OVER_SCREEN_MOST) worst.set(name, Math.max(crossed, worst.get(name) || 0));
          }
        }
        if (lines === 0) failures.push(`${route} showed no line of words with motion off in ${window_}, so what they scroll over was not measured.`);
        if (worst.size === 0) continue;
        const said = [...worst].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([name, crossed]) => `${crossed}px of ${name}`);
        failures.push(`${route} runs its words over what is there to be read in its scene with motion off, in ${window_}: ${said.join('; ')}, ceiling ${OVER_SCREEN_MOST}px. Stand the camera where it is clear of the words, as CLEAR does in assets/js/scene/linear-regression-assembly/01-program.js, or let it fade behind them.`);
      }
    }
    if (screensSeen === 0) failures.push('The check of what words scroll over with motion off found no screen in any film, so it measured nothing.');
  } finally {
    await browser.close();
  }
}

// Where the reader rides beside a train, each ride is worth taking: it is seen from a side of its own, it shows the one train they ride beside,
// and no board goes off the edge of the picture with its words cut through.
//
// A review of the Expression Parser found all three on 2026-12-23, with every check passing. Its three rides were one shot played three times.
// The train that act two compares the first with stood there in full view from the first third of the ride to it, before anything had said there
// would be two. And the boards stayed up as their reader left, so the picture's edge ran through a table.
//
//   seen from   the angle between the ways two rides are looked along, half way: 13 to 36 degrees, and 4 with act one's views given to act three
//   one train   lettered wagons that belong to the next yard, in the picture in the first two thirds of a ride: one at most, a van that waits
//               there, and five with the fault
//   boards      how much of a board is off the picture: none of any, and over 80% of two with the fault
const RIDES_APART_LEAST = 8; // degrees
const RIDE_ALONE_UNTIL = 8; // of RIDE_PLACES
const RIDE_BOARD_CUT = 0.05;

// Runs in the page. The way the camera looks, and the text of every lettered wagon of set `next` that is in the picture.
function readRide(next) {
  const { stations, camera } = window.chapterFilm;
  const point = camera.position.clone();
  const looks = camera.getWorldDirection(camera.position.clone()).toArray();
  const early = [];
  stations[next].group.traverse((node) => {
    if (!node.userData.wagon) return;
    let written = false;
    node.traverse((part) => { written = written || Boolean(part.userData.screen); });
    if (!written) return;
    for (let up = node; up; up = up.parent) if (!up.visible) return;
    node.geometry.computeBoundingBox();
    node.geometry.boundingBox.getCenter(point).applyMatrix4(node.matrixWorld).project(camera);
    if (Math.abs(point.x) < 1 && Math.abs(point.y) < 1 && Math.abs(point.z) < 1) early.push(node.userData.wagon);
  });
  return { looks, early };
}

async function checkFilmRides(baseUrl) {
  const routes = await filmRoutes();
  let withRides = 0;

  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    for (const route of routes) {
      await openPage(page, `${baseUrl}${route}?still&scene-debug`, { scene: true });
      if (!await page.evaluate(() => Boolean(window.chapterFilm))) {
        failures.push(`${route} did not publish its scene through ?scene-debug, so what its rides show could not be measured.`);
        continue;
      }
      if (!await page.evaluate(() => window.chapterFilm.stations.some((station) => station.ride))) continue;
      withRides++;
      const halfWay = [];
      let boards = 0;
      for (const ride of await filmRides(page)) {
        const way = `on the way from act ${ride.act} to act ${ride.act + 1}`;
        const cut = new Map();
        let early = [];
        for (let place = 1; place <= RIDE_PLACES; place++) {
          await goToRidePlace(page, ride, place);
          const read = await page.evaluate(readRide, ride.act);
          if (place === RIDE_PLACES / 2) halfWay.push({ act: ride.act, looks: read.looks });
          if (place <= RIDE_ALONE_UNTIL && read.early.length > early.length) early = read.early;
          for (const { set, screen, cut: off, onWagon } of await page.evaluate(readScreensOnRide, RIDE_WORDS_REACH, RIDE_SCREEN_LEAST, RIDE_SCREEN_THERE)) {
            if (onWagon) continue;
            boards++;
            const name = `"${screen}" of act ${set}`;
            if (off > RIDE_BOARD_CUT) cut.set(name, Math.max(off, cut.get(name) || 0));
          }
        }
        if (early.length > 1) {
          failures.push(`${route} shows ${early.length} of the next yard's own wagons (${early.join(' ')}) ${way} before the reader is two thirds of the way there, so there is a second train beside the one they ride with. Bring them in over the last of the ride: see BACKS_IN in assets/js/scene/expression-parser/02-junction.js.`);
        }
        if (cut.size) {
          failures.push(`${route} cuts a board through with the edge of the picture ${way}: ${[...cut].slice(0, 3).map(([name, off]) => `${Math.round(off * 100)}% of ${name} is off it`).join('; ')}. Take it away as the reader leaves: see comesAndGoes in assets/js/scene/expression-parser/signs.js.`);
        }
      }
      if (boards === 0) failures.push(`${route} shows no board at any place on its rides, arrivals included, so whether one is cut by the edge of the picture was not measured.`);
      for (const [i, one] of halfWay.entries()) {
        for (const other of halfWay.slice(i + 1)) {
          const apart = (Math.acos(Math.min(1, one.looks.reduce((sum, value, k) => sum + value * other.looks[k], 0))) * 180) / Math.PI;
          if (!(apart >= RIDES_APART_LEAST)) {
            failures.push(`${route} rides out of act ${one.act} and out of act ${other.act} as one shot: half way they are seen ${apart.toFixed(1)} degrees apart, floor ${RIDES_APART_LEAST}. Give each ride views of its own: see rideBeside in assets/js/scene/expression-parser/yard.js.`);
          }
        }
      }
    }
    if (withRides === 0) failures.push('The check of what the rides of a film show found no film whose reader rides beside a train, so it measured nothing.');
  } finally {
    await browser.close();
  }
}

// The camera glides. However small a step of the scroll is, what is in the picture moves about as far in it as in the steps beside it.
//
// On 2026-12-24 the owner found a draft of the Home Lab cutting from its second act to its third, as if the camera had been put back to a
// start: over 11px of scroll it went 14 units, where the steps beside it went 0.3. The ride ended in one place and the act began in another.
// Every check passed, because each looks at moments of its own and none at the way from one to the next.
//
// The whole film is read every GLIDE_STEP px. The steps that stand out most from the two beside them are then halved again and again, down to
// GLIDE_CLOSE px, always keeping the half in which the picture moves further. In a glide the movement shrinks with the step, and a leap is all
// still there. It is measured as how far things GLIDE_DEPTH units before the camera move in the picture, the most of three places in it, less
// what they move in the step before or the step after:
//
//   glides   0.6px at most, on the Expression Parser, whose reader rides beside a train; 0.05px on the Home Lab, less on the other two
//   leaps    1002px, with the Home Lab's rides ending where they began
//
// Measured on 2026-12-24 at 1440x900.
const GLIDE_STEP = 40; // px of scroll
const GLIDE_CLOSE = 2; // px of scroll
const GLIDE_DEPTH = 80; // units
const GLIDE_SUSPECTS = 10; // steps looked at closely, in each film
const GLIDE_MOST = 8; // px in the picture

// Runs in the page, under a held clock. How far things in the picture move between each of these places of the scroll and the next, in px. The
// camera goes by the scroll alone, so nothing has to be painted and the page's observers need not have been told.
function readPictureMoves(places, depth) {
  const { camera } = window.chapterFilm;
  const spot = camera.position.clone();
  const moves = [];
  let marks = null;
  for (const place of places) {
    window.scrollTo(0, place);
    window.heldClock.run(marks ? 1 : 3, false);
    camera.updateMatrixWorld();
    if (marks) {
      moves.push(Math.max(...marks.map(({ x, y, at }) => {
        spot.copy(at).project(camera);
        return Math.hypot(((spot.x - x) * innerWidth) / 2, ((spot.y - y) * innerHeight) / 2);
      })));
    }
    const far = spot.set(0, 0, -depth).applyMatrix4(camera.projectionMatrix).z;
    marks = [[-0.5, 0.5], [0, 0], [0.5, -0.5]].map(([x, y]) => ({ x, y, at: spot.clone().set(x, y, far).unproject(camera) }));
  }
  return moves;
}

async function checkFilmCameraGlides(baseUrl) {
  const routes = await filmRoutes();
  if (routes.length === 0) {
    failures.push('The check that cameras glide found no page carrying the film body class, so it measured nothing.');
    return;
  }

  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    for (const route of routes) {
      // Frozen, because the camera then stands where the scroll puts it. In a film that runs it comes after the scroll, and a leap is behind it.
      await openPage(page, `${baseUrl}${route}?still&scene-debug`, { scene: true, heldClock: true });
      if (!await page.evaluate(() => Boolean(window.chapterFilm))) {
        failures.push(`${route} did not publish its scene through ?scene-debug, so whether its camera glides could not be measured.`);
        continue;
      }
      const { tops, end } = await page.evaluate(() => {
        const boxes = [...document.querySelectorAll('main > .act')].map((act) => act.getBoundingClientRect());
        return { tops: boxes.map((box) => box.top + window.scrollY), end: Math.floor(boxes.at(-1).bottom + window.scrollY - window.innerHeight) };
      });
      const moves = (places) => page.evaluate(readPictureMoves, places, GLIDE_DEPTH);
      const places = Array.from({ length: Math.ceil(end / GLIDE_STEP) + 1 }, (_, i) => Math.min(end, i * GLIDE_STEP));
      const steps = await moves(places);
      if (!(Math.max(...steps) > 1)) {
        failures.push(`${route} never moved its camera from the top of the page to the end of its last act, so whether it glides was not measured.`);
        continue;
      }
      const standsOut = (i) => steps[i] - Math.max(steps[i - 1] ?? 0, steps[i + 1] ?? 0);
      const suspects = steps.map((_, i) => i).sort((a, b) => standsOut(b) - standsOut(a)).slice(0, GLIDE_SUSPECTS);
      let worst = { leap: -Infinity };
      for (const i of suspects) {
        let [from, to] = [places[i], places[i + 1]];
        while (to - from > GLIDE_CLOSE) {
          const middle = Math.round((from + to) / 2);
          const [first, second] = await moves([from, middle, to]);
          if (first > second) to = middle; else from = middle;
        }
        const [before, here, after] = await moves([2 * from - to, from, to, 2 * to - from]);
        const beside = Math.max(before, after);
        if (here - beside > worst.leap) worst = { leap: here - beside, here, beside, from, to };
      }
      if (worst.leap <= GLIDE_MOST) continue;
      const act = tops.filter((top) => top <= worst.from).length;
      const share = (worst.from - tops[act - 1]) / ((tops[act] ?? end) - tops[act - 1]);
      failures.push(`${route} cuts its camera where it should glide: ${Math.round(share * 100)}% of the way through act ${act}, over ${worst.to - worst.from}px of scroll, what is in the picture moves ${Math.round(worst.here)}px, and ${worst.beside.toFixed(1)}px in the step beside it, ceiling ${GLIDE_MOST}px more. A ride has to end where the next act's camera begins: see ride and camera in assets/js/scene/engine.js and in the film's own folder.`);
    }
  } finally {
    await browser.close();
  }
}

// A reader can ask for less motion in two ways: the operating system's setting, which the film has
// always honoured, and the site's own Motion menu, which sets body[data-motion] and which the film
// ignored, so choosing Off there left every set moving. Measured on 2026-10-06: with Off chosen 4.7%
// of the canvas still changed in 1.2 seconds, the same as the default; with the OS setting, 0%.
//
// The default case is the control. A canvas that is quiet in every case would pass on a page where
// nothing ever moved, so the default has to be seen moving first. Calm is not tested because the film
// treats it as Full: owner ruling, 2026-10-06, Calm has no defined meaning for a 3D scene and
// inventing one is new design. With the OS setting on, every piece of copy also has to be readable.
const MOTION_SEEN_SHARE = 0.01;
const MOTION_QUIET_SHARE = 0.0005;
const MOTION_WINDOW_MS = 1200;
// A change in the menu takes a few seconds to land, because the sets ease to their finished look
// first: measured, 21% of the canvas changing 1.4 seconds after the change and 0% from 4.9 seconds.
// So the menu case gets this many windows to go still, and the last one is judged. A film that never
// goes still fails; one that takes a moment to stop does not.
const MOTION_SETTLE_TRIES = 8;

async function checkFilmMotionOff(baseUrl) {
  const routes = await filmRoutes();
  if (routes.length === 0) {
    failures.push('The motion off check found no page carrying the film body class, so it measured nothing.');
    return;
  }

  const browser = await launchTestBrowser('scene');
  try {
    const cases = [
      { name: 'the default', os: false, menu: false },
      { name: "the operating system's reduced motion setting", os: true, menu: false },
      { name: "the site's Motion menu set to Off", os: false, menu: true }
    ];
    for (const route of routes) {
      const problems = [];
      const moved = {};
      for (const one of cases) {
        // Its own browser context, so what one case saves is gone before the next one starts. The site keeps
        // the reader's Motion choice in localStorage, and the menu case chooses Off: in a shared context the
        // next page opened began with Off already chosen, so its default case read as a page that never moves.
        const context = await browser.createBrowserContext();
        const page = await context.newPage();
        try {
          await page.setCacheEnabled(false);
          await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
          if (one.os) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
          await openPage(page, `${baseUrl}${route}`, { autoplay: true });
          if (!await sceneGoesLive(page)) {
            problems.push(`never started its scene with ${one.name}`);
            continue;
          }
          if (one.menu) {
            const chosen = await page.evaluate(() => {
              const select = document.querySelector('[data-motion-select]');
              if (!select) return false;
              select.value = 'off';
              select.dispatchEvent(new Event('change', { bubbles: true }));
              return document.body.dataset.motion === 'off';
            });
            if (!chosen) {
              problems.push('has no working Motion menu to set to Off');
              continue;
            }
          }
          await page.evaluate(() => new Promise((done) => {
            document.documentElement.style.scrollBehavior = 'auto';
            window.scrollTo(0, 0);
            let n = 0;
            const tick = () => (++n >= 90 ? done() : requestAnimationFrame(tick));
            requestAnimationFrame(tick);
          }));
          await showOnlyTheCanvas(page);
          const tries = one.menu ? MOTION_SETTLE_TRIES : 1;
          for (let attempt = 0; attempt < tries; attempt++) {
            const first = await page.screenshot({ encoding: 'base64' });
            await new Promise((done) => setTimeout(done, MOTION_WINDOW_MS));
            const second = await page.screenshot({ encoding: 'base64' });
            moved[one.name] = await shareOfPixelsChanged(page, first, second);
            if (moved[one.name] <= MOTION_QUIET_SHARE) break;
          }
          if (one.os) {
            // The motion measurement hid everything but the canvas; read the copy on a fresh load.
            await openPage(page, `${baseUrl}${route}`, { autoplay: true });
            const unread = await copyNobodyCanRead(page);
            if (unread.length) {
              problems.push(`shows no readable copy for ${unread.length} pieces with the operating system's reduced motion setting on, first "${unread[0]}"`);
            }
          }
        } finally {
          await page.close();
          await context.close();
        }
      }
      const control = moved[cases[0].name];
      if (control !== undefined && control < MOTION_SEEN_SHARE) {
        problems.push(`never moves in its default state (${(control * 100).toFixed(2)}% of the canvas changed in ${MOTION_WINDOW_MS}ms, floor ${MOTION_SEEN_SHARE * 100}%), so the quiet cases prove nothing`);
      }
      for (const one of cases.slice(1)) {
        const share = moved[one.name];
        if (share !== undefined && share > MOTION_QUIET_SHARE) {
          problems.push(`keeps moving with ${one.name}: ${(share * 100).toFixed(2)}% of the canvas changed in ${MOTION_WINDOW_MS}ms, ceiling ${MOTION_QUIET_SHARE * 100}%`);
        }
      }
      if (problems.length) {
        failures.push(`${route} does not give a reader who asks for less motion a still film: ${problems.join('; ')}. The film reads the OS query and body[data-motion]; see mountFilm in assets/js/scene/engine.js.`);
      }
    }
  } finally {
    await browser.close();
  }
}

// The film is a layer over a page that already works, so a browser with no WebGL has to get that
// page. The chapter's wiring file asks for a context before it imports the engine, so the scene
// should never start, the body should never claim it has, and every word should still be readable.
// Without a check, the promise in docs/scroll_film/SCROLL_FILM_PLAN.md was only a local audit.
async function checkFilmWithoutWebGL(baseUrl) {
  const routes = await filmRoutes();
  if (routes.length === 0) {
    failures.push('The no WebGL check found no page carrying the film body class, so it measured nothing.');
    return;
  }

  const browser = await launchTestBrowser('plain');
  try {
    for (const route of routes) {
      const problems = [];
      const page = await browser.newPage();
      try {
        await page.setCacheEnabled(false);
        await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
        const errors = [];
        page.on('pageerror', (error) => errors.push(String(error.message || error).slice(0, 120)));
        await page.evaluateOnNewDocument(() => {
          const original = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
            if (/webgl/i.test(String(type))) return null;
            return original.call(this, type, ...rest);
          };
        });
        await openPage(page, `${baseUrl}${route}`);
        await new Promise((done) => setTimeout(done, 1500));
        const live = await page.evaluate(() => document.body.classList.contains('scene-live'));
        if (live) problems.push('claims its scene is live when the browser has no WebGL');
        if (errors.length) problems.push(`throws ${errors.length} uncaught error${errors.length === 1 ? '' : 's'}, first "${errors[0]}"`);
        const unread = await copyNobodyCanRead(page);
        if (unread.length) problems.push(`shows no readable copy for ${unread.length} pieces, first "${unread[0]}"`);
      } finally {
        await page.close();
      }
      if (problems.length) {
        failures.push(`${route} does not stand on its own without WebGL: ${problems.join('; ')}.`);
      }
    }
  } finally {
    await browser.close();
  }
}

// The words on a film's labels are painted into pictures once, when its sets are built. Painted before their letters have arrived they keep a
// substitute for as long as the page is open. And a film that waits for its letters must not wait for ever: a visitor whose blocker stops web
// fonts never gets them.
//
// Both were live until 2026-12-27. Cyber Sentinel painted 344 words in a substitute on a slow connection, which came out when it lost that race in
// one of the two loads that checkFilmEngineMatchesReference compares. The other three films had no scene at all where fonts are blocked.
const FILM_LETTERS = '/assets/fonts/';
const FILM_LETTERS_LATE = ['archivo', 'ibm-plex-mono']; // each late by itself: with both late a film that waits for one of them has the other by then too
const FILM_LETTERS_LATE_MS = 2500;

// Runs in the page before its own scripts: counts the words painted on canvases, and those whose letters had not arrived. A film that could not
// start says why in the console, or in a promise nobody caught.
function watchFilmLetters() {
  const seen = window.filmLetters = { painted: 0, early: [], stopped: '' };
  const paint = CanvasRenderingContext2D.prototype.fillText;
  CanvasRenderingContext2D.prototype.fillText = function noteLetters(words, ...given) {
    seen.painted++;
    if (!document.fonts.check(this.font, words)) seen.early.push(words);
    return paint.call(this, words, ...given);
  };
  const tell = console.error;
  console.error = (...given) => {
    if (/could not start/.test(String(given[0]))) seen.stopped = given.map(String).join(' ');
    tell(...given);
  };
  window.addEventListener('unhandledrejection', ({ reason }) => { seen.stopped = String(reason); });
}

async function checkFilmLetters(baseUrl) {
  const routes = await filmRoutes();
  if (routes.length === 0) {
    failures.push('The film letters check found no page carrying the film body class, so it measured nothing.');
    return;
  }
  const files = await readdir(resolve(repoRoot, FILM_LETTERS.slice(1)));
  const unknown = FILM_LETTERS_LATE.filter((family) => !files.some((name) => name.startsWith(family)));
  if (unknown.length) {
    failures.push(`${FILM_LETTERS} has no file that begins with ${unknown.join(' or ')}, so whether the films wait for their letters was not measured.`);
    return;
  }
  const slow = await Promise.all(FILM_LETTERS_LATE.map((family) => startStaticServer({}, { [FILM_LETTERS + family]: FILM_LETTERS_LATE_MS })));
  const browser = await launchTestBrowser('scene');
  try {
    for (const route of routes) for (const site of [...slow, null]) {
      const blocked = !site;
      const page = await browser.newPage();
      try {
        await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
        if (blocked) {
          await page.setRequestInterception(true);
          page.on('request', (request) => { if (!request.isInterceptResolutionHandled() && new URL(request.url()).pathname.startsWith(FILM_LETTERS)) request.abort('blockedbyclient'); });
        }
        await page.evaluateOnNewDocument(watchFilmLetters);
        await openPage(page, `${blocked ? baseUrl : site.baseUrl}${route}?scene-debug`);
        await page.waitForFunction(() => window.chapterFilm || window.filmLetters.stopped, { timeout: PAGE_PATIENCE_MS }).catch((error) => { if (error?.name !== 'TimeoutError') throw error; });
        const { film, painted, early, stopped } = await page.evaluate(() => ({ film: Boolean(window.chapterFilm), ...window.filmLetters }));
        if (!film) failures.push(`${route} has no scene where ${blocked ? "a visitor's browser blocks web fonts" : 'the web fonts arrive late'}${stopped ? `: ${stopped.slice(0, 160)}` : ''}. A face that does not arrive has to stop nothing; see how its file in assets/js/scene/ loads them.`);
        else if (painted === 0) failures.push(`${route} painted no words on its labels, so whether it waits for their letters was not measured.`);
        else if (!blocked && early.length) failures.push(`${route} paints ${early.length} of ${painted} words on its labels before their letters have arrived, first "${early[0]}": on a slow connection they keep a substitute. Its file in assets/js/scene/ has to load every face before the sets are built.`);
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
    await Promise.all(slow.map(({ server }) => new Promise((closed) => server.close(closed))));
  }
}

// A browser can take a page's graphics context away and give it back: a GPU reset, memory pressure,
// a tab left idle. three.js registers its own handlers, and the scene was measured on 2026-10-06 to
// come back whole: while lost 100% of the canvas differed from before, once restored 0%.
// The lost state is the control. A restore that passes because the loss never blanked anything would
// prove nothing, so the canvas must differ by at least half while lost. A frozen frame is used so
// that the frame before and the frame after are the same frame.
const CONTEXT_LOST_SHARE = 0.5;
const CONTEXT_RESTORED_SHARE = 0.0005;

async function checkFilmContextRecovery(baseUrl) {
  const routes = await filmRoutes();
  if (routes.length === 0) {
    failures.push('The context recovery check found no page carrying the film body class, so it measured nothing.');
    return;
  }

  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    const frames = (count) => page.evaluate((n) => new Promise((done) => {
      let seen = 0;
      const tick = () => (++seen >= n ? done() : requestAnimationFrame(tick));
      requestAnimationFrame(tick);
    }), count);
    for (const route of routes) {
      await openPage(page, `${baseUrl}${route}?still&scene-debug`, { scene: true });
      const problems = [];
      const live = await page.evaluate(() => document.body.classList.contains('scene-live'));
      if (!live) {
        failures.push(`${route} never started its scene, so its context recovery was not measured.`);
        continue;
      }
      await page.evaluate(() => window.scrollTo(0, Math.round(document.documentElement.scrollHeight * 0.18)));
      await frames(90);
      await showOnlyTheCanvas(page);
      const before = await page.screenshot({ encoding: 'base64' });
      const lost = await page.evaluate(() => {
        const gl = document.getElementById('chapter-scene').getContext('webgl2');
        const extension = gl.getExtension('WEBGL_lose_context');
        if (!extension) return false;
        window.__loseContext = extension;
        extension.loseContext();
        return gl.isContextLost();
      });
      if (!lost) {
        failures.push(`${route} could not have its WebGL context taken away in the test browser, so its recovery was not measured.`);
        continue;
      }
      await new Promise((done) => setTimeout(done, 600));
      const during = await page.screenshot({ encoding: 'base64' });
      await page.evaluate(() => window.__loseContext.restoreContext());
      await frames(90);
      await new Promise((done) => setTimeout(done, 1500));
      const after = await page.screenshot({ encoding: 'base64' });
      const blanked = await shareOfPixelsChanged(page, before, during);
      const back = await shareOfPixelsChanged(page, before, after);
      if (blanked < CONTEXT_LOST_SHARE) {
        problems.push(`was not blanked by losing the context (${(blanked * 100).toFixed(1)}% changed, floor ${CONTEXT_LOST_SHARE * 100}%), so the recovery proves nothing`);
      }
      if (back > CONTEXT_RESTORED_SHARE) {
        problems.push(`does not come back after the context is restored: ${(back * 100).toFixed(2)}% of the canvas still differs from before, ceiling ${CONTEXT_RESTORED_SHARE * 100}%`);
      }
      if (problems.length) failures.push(`${route} does not survive losing its WebGL context: ${problems.join('; ')}.`);
    }
  } finally {
    await browser.close();
  }
}

// Every film is drawn by the same files, assets/js/scene/engine.js, kit.js and lit.js, so one edit to them can change films nobody was
// working on. The other film checks each measure one property, and pass a film that has simply come out looking different. This one
// draws each film with the live engine and again with the copy in tools/film-engine-reference, everything else the same, and
// compares the two pixel for pixel.
//
// It allows no difference at all, which holds for three reasons, each measured on 2026-12-23 by loading one film several times with
// one engine:
//   the page's clock and date are held, see holdPageClock, so both drawings are of the same moments;
//   the scene is drawn in software. On a graphics card two loads differed by up to 202 pixels of 1,296,000, each by 1 or 2 of 255;
//   the words on labels and boards, which are 2D canvases, are painted on the processor. On the browser's accelerated path about
//   half of the Expression Parser's 31 came out different on each load, enough to move 1 to 5 pixels of a frame by 1 of 255.
//
// Rejected: comparing against stored pictures. Two systems draw the same letters differently, and a tolerance wide enough for that
// would hide the changes this is for. Drawing both sides in one run needs none, on any machine.
const REFERENCE_ENGINE = {
  '/assets/js/scene/engine.js': '/tools/film-engine-reference/engine.js',
  '/assets/js/scene/kit.js': '/tools/film-engine-reference/kit.js',
  '/assets/js/scene/lit.js': '/tools/film-engine-reference/lit.js'
};
// Where in each act the film is looked at, as shares of the act, and how many frames it runs on the way to each: ten, because the
// engine reads the page's words again every 140ms and each moment should be drawn behind its own. The camera trails the scroll, so
// most of these are of a camera on the move. Light mode is switched on without leaving the page, which also covers the rebuild of
// every set that a theme change makes.
const FILM_LOOK = { shares: [0.1, 0.3, 0.5, 0.65, 0.8, 0.95], lightShares: [0.3, 0.75], framesPerMoment: 10, square: 90 };

// Runs in the page. Scrolls to one moment of one act, runs the film to it and reads the canvas back before the browser takes the
// frame away. A moment is, for every square of the frame, a number that changes if any pixel in it does, and its mean brightness,
// which is only for saying how large a difference is.
async function readFilmMoment(act, share, look) {
  const section = document.querySelectorAll('main > .act')[act];
  const top = section.getBoundingClientRect().top + window.scrollY;
  window.scrollTo(0, Math.round(top + (Number(section.dataset.stationSpan) || section.offsetHeight) * share));
  await window.heldClock.settle();
  window.heldClock.run(look.framesPerMoment);

  const canvas = document.getElementById('chapter-scene');
  const gl = canvas.getContext('webgl2');
  const width = gl.drawingBufferWidth;
  const height = gl.drawingBufferHeight;
  const pixels = new Uint8Array(width * height * 4);
  gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  const whole = new Int32Array(pixels.buffer);
  const across = Math.ceil(width / look.square);
  const count = across * Math.ceil(height / look.square);
  const squares = new Int32Array(count).fill(17);
  const light = new Float64Array(count);
  for (let y = 0, i = 0; y < height; y++) {
    const row = Math.floor(y / look.square) * across;
    for (let x = 0; x < width; x++, i++) {
      const square = row + Math.floor(x / look.square);
      squares[square] = Math.imul(squares[square] ^ whole[i], 0x01000193);
      light[square] += pixels[i * 4] + pixels[i * 4 + 1] + pixels[i * 4 + 2];
    }
  }
  return {
    squares: [...squares],
    light: [...light].map((sum) => sum / (look.square * look.square * 3)),
    page: `opacity ${canvas.style.opacity}, accent ${document.body.style.getPropertyValue('--scene-accent')}, words of ${document.querySelectorAll('main .act-pin.is-arrived').length} acts there`,
    unread: gl.getError() !== gl.NO_ERROR
  };
}

// Every moment of one film. Asked for one at a time, because a browser call that runs for three minutes is given up on, and a whole
// film in one call would be on its way there on a slow machine.
async function readFilmLook(browser, url) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error?.message || error)));
  const moments = [];
  try {
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    await openPage(page, url, { scene: true, heldClock: true });
    await page.waitForNetworkIdle({ idleTime: 500, timeout: 20000 }).catch(() => {});
    await page.addStyleTag({ content: 'html { scroll-behavior: auto !important; } *, *::before, *::after { animation: none !important; transition: none !important; }' });
    const acts = await page.evaluate(() => (window.chapterFilm ? document.querySelectorAll('main > .act').length : 0));
    for (const [theme, shares] of [['', FILM_LOOK.shares], [' in Light mode', FILM_LOOK.lightShares]]) {
      if (theme) await page.evaluate(() => { document.body.dataset.theme = 'light'; });
      for (let act = 0; act < acts; act++) {
        for (const share of shares) {
          moments.push({ where: `act ${act + 1} at ${Math.round(share * 100)}%${theme}`, ...await page.evaluate(readFilmMoment, act, share, FILM_LOOK) });
        }
      }
    }
    return { moments, error: errors[0] };
  } finally {
    await page.close();
  }
}

// Why these moments cannot be compared, or null. Two empty canvases are the same in every pixel, and so are two films that never ran.
function whyLookIsUnusable({ moments, error }) {
  if (moments.length === 0) return `never started its scene${error ? ` (${error})` : ''}`;
  const unread = moments.find((moment) => moment.unread);
  if (unread) return `could not be read back from the canvas in ${unread.where}`;
  const empty = moments.find((moment) => new Set(moment.squares).size < 2);
  if (empty) return `drew an empty frame in ${empty.where}`;
  const seen = new Set(moments.map((moment) => moment.squares.join())).size;
  if (seen < moments.length * 0.9) return `drew only ${seen} different frames in ${moments.length} moments, so it was hardly running`;
  return null;
}

async function checkFilmEngineMatchesReference(baseUrl) {
  const routes = await filmRoutes();
  if (routes.length === 0) {
    failures.push('The film engine reference check found no page carrying the film body class, so it measured nothing.');
    return;
  }
  const reference = await startStaticServer(REFERENCE_ENGINE);
  const browser = await launchTestBrowser('software');
  try {
    for (const route of routes) {
      const live = await readFilmLook(browser, `${baseUrl}${route}?scene-debug`);
      const kept = await readFilmLook(browser, `${reference.baseUrl}${route}?scene-debug`);
      const unusable = [['the live engine', live], ['the copy in tools/film-engine-reference', kept]]
        .map(([engine, look]) => [engine, whyLookIsUnusable(look)]).filter(([, why]) => why);
      if (unusable.length > 0 || live.moments.length !== kept.moments.length) {
        failures.push(`${route} was not compared with the film engine's reference copy: ${unusable.map(([engine, why]) => `with ${engine} it ${why}`).join('; ') || 'the two engines were not read at the same moments'}.`);
        continue;
      }
      const changed = [];
      live.moments.forEach((moment, i) => {
        const before = kept.moments[i];
        const squares = moment.squares.filter((number, square) => number !== before.squares[square]).length;
        if (squares === 0 && moment.page === before.page) return;
        const most = Math.max(...moment.light.map((mean, square) => Math.abs(mean - before.light[square])));
        changed.push({ where: moment.where, squares, of: moment.squares.length, most, page: moment.page === before.page ? '' : `, and the page has ${moment.page} where it had ${before.page}` });
      });
      if (changed.length === 0) continue;
      const worst = changed.reduce((a, b) => (b.most > a.most || (b.most === a.most && b.squares > a.squares) ? b : a));
      failures.push(`${route} is drawn differently by assets/js/scene/engine.js, kit.js and lit.js than by the copies in tools/film-engine-reference, at ${changed.length} of ${live.moments.length} moments. The largest change is in ${worst.where}: ${worst.squares} of ${worst.of} squares of the frame, one of them by ${worst.most.toFixed(2)} of 255 on average${worst.page}. A look option has to leave every film as it was until a film turns it on. If all films are meant to change and the owner has approved how they look, tools/film-engine-reference/README.md says how to replace the copies.`);
    }
  } finally {
    await browser.close();
    await new Promise((resolveClose) => reference.server.close(resolveClose));
  }
}

// The engine takes a stage object so a chapter can be staged differently from the first one. Its
// defaults are the first chapter's values, and an option it does not know, or a value of the wrong
// kind, has to stop the scene from mounting: ignoring a misspelt option would stage a chapter as the
// first one without anyone being told. A page with no acts makes a valid call return null without
// mounting anything, which is what lets this ask the engine without a scene.
async function checkFilmStageOptions(baseUrl) {

  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await openPage(page, `${baseUrl}/robots.txt`);
    const results = await page.evaluate(async () => {
      const { mountFilm } = await import('/assets/js/scene/engine.js');
      const canvas = document.createElement('canvas');
      const attempt = (stage) => {
        try { return { returned: String(mountFilm({ canvas, buildStations: () => [], stage })) }; }
        catch (error) { return { threw: error.message }; }
      };
      return {
        accepted: {
          'no options': attempt(undefined),
          'empty options': attempt({}),
          'every option set': attempt({ fov: 30, fog: 0.001, flightFog: 0.0005, glide: true, streaks: 0, logRows: false, hueShifts: [0, 0], roomLift: [0], offsets: [10], lifts: [0], cable: 0x123456, lit: true, aside: [12, 0], between: () => null })
        },
        refused: {
          'an option the engine does not know': attempt({ fogg: 0.001 }),
          'a field of view of 5': attempt({ fov: 5 }),
          'streaks above 1': attempt({ streaks: 2 }),
          'logRows that is not a boolean': attempt({ logRows: 'no' }),
          'an empty offsets list': attempt({ offsets: [] }),
          'offsets holding a string': attempt({ offsets: [1, '2'] }),
          'a negative fog': attempt({ fog: -1 }),
          'a negative flight fog': attempt({ flightFog: -1 }),
          'a glide that is not a boolean': attempt({ glide: 'yes' }),
          'a cable that is not a colour': attempt({ cable: true }),
          'a lit that is a list': attempt({ lit: [true] }),
          'an aside holding a string': attempt({ aside: ['12'] }),
          'a between that is not a function': attempt({ lit: true, between: true }),
          'a between on a film that is not lit': attempt({ between: () => null })
        }
      };
    });
    for (const [name, result] of Object.entries(results.accepted)) {
      if (result.returned !== 'null') {
        failures.push(`The engine did not accept ${name} for the stage (${result.threw ? 'it threw: ' + result.threw : 'it returned ' + result.returned}). A page that passes nothing has to be staged as the first chapter always was.`);
      }
    }
    for (const [name, result] of Object.entries(results.refused)) {
      if (!result.threw) {
        failures.push(`The engine accepted ${name} for the stage. A bad stage option has to stop the scene from mounting, or a chapter is staged as the first one without anyone being told.`);
      }
    }
  } finally {
    await browser.close();
  }
}

// The home page is neither a film nor a page of words alone. Its words stand beside a house that assets/js/scene/home/ draws, and the scroll
// takes the visitor through it, stop by stop. In a narrow window, without a script or without WebGL it is an ordinary page, and fetches none
// of the house. The checks below look at both.

// Gives a check the home page as visitors without the house get it: neither its script nor the stylesheet that lays the page out around it arrives.
async function refuseHouse(page) {
  await page.setRequestInterception(true);
  page.on('request', (request) => {
    if (!request.isInterceptResolutionHandled() && /\/assets\/(?:js\/scene\/home\.js|css\/home-house\.css)$/.test(request.url())) request.abort();
  });
}

// Waits until the house stands and the cat is in it. Says nothing once they are there, and what is wrong if they do not come. It takes a page
// opened with ?scene-debug.
async function whyNoHouse(page) {
  try {
    await page.waitForFunction(() => Boolean(window.homeHouse?.cat) || document.getElementById('with-the-house').disabled, { timeout: PAGE_PATIENCE_MS });
  } catch (error) {
    if (error?.name !== 'TimeoutError') throw error;
  }
  return page.evaluate((seconds) => {
    document.documentElement.style.scrollBehavior = 'auto';
    if (window.homeHouse?.cat) return '';
    if (document.getElementById('with-the-house').disabled) return 'the page went back to being its words alone';
    return `after ${seconds} s ${window.homeHouse?.house ? 'the house stood without the cat' : 'there was no house'}`;
  }, PAGE_PATIENCE_MS / 1000);
}

// What the home page says of him has to agree with the CV, and its timeline runs from his childhood to his job (owner ruling, 2026-12-26).
// A new job is an edit of three places: the first screen, the timeline's last line and the CV. The first of them is easy to forget.
async function checkHomeStory() {
  const home = await readFile(resolve(repoRoot, 'index.html'), 'utf8');
  const cv = (await readFile(resolve(repoRoot, 'cv.html'), 'utf8')).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const first = home.match(/<section class="[^"]*\bhome-door\b[\s\S]*?<p class="home-facts">([^<]+)<\/p>/)?.[1].trim();
  const [, title, employer] = first?.match(/^(.+) at ([^,]+),/) ?? [];
  const lines = [...home.matchAll(/<li(?: class="home-post")?><time>([^<]+)<\/time><span>([^<]+)<\/span><\/li>/g)].map(([, date, what]) => ({ date, what }));
  if (!title || lines.length < 10) {
    failures.push(`The home page's story could not be read: its first screen says "${first ?? 'nothing'}" where it names the job, and its timeline has ${lines.length} lines.`);
    return;
  }

  const job = `${title} - ${employer}`;
  if (!cv.includes(job)) failures.push(`The home page's first screen says he is "${first}", and the CV does not have "${job}". Change both together.`);
  const present = lines.find(({ date }) => /Present$/.test(date));
  if (present && present.what !== job) failures.push(`The home page's first screen says he is "${first}", and its timeline has him as "${present.what}" today. Change both together.`);

  // A line stands at the moment it began: "2018 - 2020" at 2018, "09/2023 - 07/2025" at September 2023. Two lines of one year are only put in
  // order where both say their month.
  const began = ({ date }) => {
    const [, month, year] = date.match(/^(?:(\d{2})\/)?(\d{4})/) ?? [];
    return { year: Number(year), month: month ? Number(month) : null };
  };
  for (let i = 1; i < lines.length; i++) {
    const [before, now] = [began(lines[i - 1]), began(lines[i])];
    if (now.year < before.year || (now.year === before.year && before.month && now.month && now.month < before.month)) {
      failures.push(`The home page's timeline goes back in time: "${lines[i].date} ${lines[i].what}" stands under "${lines[i - 1].date} ${lines[i - 1].what}".`);
    }
  }
}

// The house comes up, every stop shows the room it is about, each room can be opened from the picture of the whole house, and nothing throws.
//
// The page is opened as a visitor opens it and gone down stop by stop, with every frame painted, because a shader that does not compile says
// so only then. What a page writes to the console as an error counts, and so does a file it asks this site for and does not get.
//
// Then it is opened again part of the way down, where a reload puts a visitor, and from the start of the house on every frame is held up for a tenth of
// a second. Where the processor draws, a frame holds up the page's own thread like that. The cat is built in pieces with a frame after each, and
// while a piece was 8 ms long whatever a frame took, she took 195 frames. In the hall, whose frames are the slow ones, GitHub's machine waited
// for her for two minutes and gave up (2026-12-27). A computer with a graphics card did not notice, so the frames are counted. Since then the
// coat grows on a thread of its own; that opening has none, because a browser without such threads still builds her on the page's own.
//
// A slow computer gets a picture with fewer dots (pace.js), and a canvas that gets another size is empty until something is drawn on it. Drawn only
// on the next frame, that was a blink with every change (2026-12-27, found when a check on GitHub took its picture in just that moment).
//
// A room is picked from the picture of the house, and the camera has to go to that room and to no other on the way: the owner found that a
// click led to another page (2026-12-27), and the first version of the ride there went past every room in between.
const HOUSE_SEEN_AT = [0.15, 0.95]; // of the time the camera stays with a stop
const HOUSE_FRAMES = 150; // at most, for the camera to arrive: it glides after the scroll, and flies for up to two seconds after a jump
const HOUSE_COLOURS_LEAST = 12; // with 32 steps to a channel, in a picture 144 by 90
const HOUSE_FRAME_HELD_MS = 100;
const HOUSE_FRAMES_TO_CAT = 80; // at most, from the start of the house to the cat being in it, because both are made at the same time: 27 to 30, with a graphics card and without, and 110 with one when the pieces stay small
const CAT_JUMPS_LEAST = 20; // on her ways down the page and back up, 26 on 2026-12-28
const HOUSE_PICKED = ['study', 'garage']; // the rooms that are picked with the mouse: one close to the picture of the house on the page, one far down it

// Given to the page: goes to a place on it, waits for the camera, and says which stop that is and how many colours the picture has.
async function seeHouse(place, stop, most) {
  window.scrollTo(0, place);
  const house = window.homeHouse;
  for (let i = 0; i < most && !(i > 2 && house.w?.here.name === stop && !house.w.going && !house.flying); i++) await new Promise((done) => requestAnimationFrame(done));
  const copy = document.createElement('canvas');
  [copy.width, copy.height] = [144, 90];
  const pen = copy.getContext('2d', { willReadFrequently: true });
  // A frame that throws has thrown in the page's own frames as well, which is where it is counted.
  try { house.draw(performance.now()); } catch { /* counted there */ }
  pen.drawImage(house.renderer.domElement, 0, 0, copy.width, copy.height);
  const { data } = pen.getImageData(0, 0, copy.width, copy.height);
  const colours = new Set();
  for (let i = 0; i < data.length; i += 4) colours.add(((data[i] >> 3) << 10) | ((data[i + 1] >> 3) << 5) | (data[i + 2] >> 3));
  return { here: house.w.here.name, colours: colours.size };
}

// Given to the page: the rooms' names as they hang on the picture of the house, and whether a click in the middle of a room opens that room.
function readRooms() {
  return [...document.querySelectorAll('[data-room]')].map((link) => {
    const [room, name] = [link.getBoundingClientRect(), link.firstElementChild.getBoundingClientRect()];
    const style = getComputedStyle(link);
    return {
      name: link.textContent.trim(),
      shown: style.visibility === 'visible' && Number(style.opacity) > 0.9 && name.left >= 0 && name.top >= 0 && name.right <= innerWidth && name.bottom <= innerHeight,
      opens: document.elementFromPoint(room.x + room.width / 2, room.y + room.height / 2)?.closest('[data-room]') === link,
      leads: document.querySelector(`[data-stop="${link.dataset.room}"]`)?.id === link.getAttribute('href').slice(1) && link.getAttribute('href').startsWith('#') ? '' : link.getAttribute('href'),
      room: link.dataset.room,
      middle: [room.x + room.width / 2, room.y + room.height / 2],
      at: [name.left, name.top, name.right, name.bottom]
    };
  });
}

// Given to the page: has it draw every one of its pictures, from the best to the lightest and back, and counts the frames that leave the canvas
// empty. What is drawn is solid everywhere, so a dot one can see through is one that nothing was drawn on.
async function countEmptyFrames() {
  const { renderer, pace } = window.homeHouse;
  const gl = renderer.getContext();
  const levels = [1, 2, 3, 4, 5, 6, 7, 5, 0];
  let [empty, drawn, looked] = [0, renderer.info.render.frame, 0];
  for (let i = 0; looked < levels.length * 3 && i < 600; i++) {
    await new Promise((done) => requestAnimationFrame(done));
    if (renderer.info.render.frame === drawn) continue;
    drawn = renderer.info.render.frame;
    if (looked % 3 === 0) pace.start(levels[looked / 3]);
    looked++;
    const dot = new Uint8Array(4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.readPixels(gl.drawingBufferWidth >> 1, gl.drawingBufferHeight >> 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot);
    if (dot[3] === 0) empty++;
  }
  return { empty, looked };
}

// Given to the page: writes down at which stops the camera is from now on, frame by frame; and waits until it has come to rest at one. Meanwhile the
// page scrolls the way its own stylesheets say: whyNoHouse has it jump everywhere, which would hide a page that glides past every room.
function watchCamera() {
  document.documentElement.style.scrollBehavior = '';
  window.cameraPast = [];
  requestAnimationFrame(function look() {
    window.cameraWatch = requestAnimationFrame(look);
    const { here, next, going } = window.homeHouse.w;
    window.cameraPast.push(going > 0.5 ? next.name : here.name);
  });
}
async function whereCamera(goal, most) {
  const house = window.homeHouse;
  for (let i = 0; i < most && !(i > 3 && house.w.here.name === goal && !house.w.going && !house.flying); i++) await new Promise((done) => requestAnimationFrame(done));
  cancelAnimationFrame(window.cameraWatch);
  document.documentElement.style.scrollBehavior = 'auto';
  const ends = [window.cameraPast[0], goal];
  return { here: house.w.here.name, address: `${location.pathname}${location.hash}`, past: [...new Set(window.cameraPast)].filter((name) => !ends.includes(name)) };
}

// Every script and every large file of the house has to be asked for in home.js as soon as the page knows that it wants the house.
//
// A browser learns of a script only from the one that names it, and of a file only from the script that fetches it, and waits for the line each
// time. Asked for one after the other they take 7.0 seconds on a phone until the house stands, all at once 2.6. A name
// that is missing in the list still comes, only late, and nobody notices.
//
// "Play as Cassie" is the other way round. Its scripts and models are nearly six megabytes, in folders called play, and whoever only reads the page must
// not fetch any of them: they are for a click on the button (handover.js).
const HOUSE_SCRIPTS = 'assets/js/scene/home';
const GAME_FILES = ['house.json', 'house.bin.gz', 'house-leaves.bin.gz', 'light-lamps.webp', 'light-sky.webp', 'light-sun.webp', 'light-screens.webp', 'city.json', 'city.bin.gz', 'city-lamps.webp', 'city-sky.webp', 'city-sun.webp', 'lamps.json', 'probes.json', 'rounds.json', 'trails.json'];
async function checkHomeAsksForAll() {
  const readText = (path) => readFile(resolve(repoRoot, path), 'utf8');
  const home = await readText('assets/js/scene/home.js');
  const list = (name) => {
    const found = home.match(new RegExp(`\\b${name} = (\\[(?:[^;]|\\n)*?\\])(?:;|, [A-Z]+ =)`))?.[1];
    if (!found) { failures.push(`assets/js/scene/home.js has no list called ${name} any more, so what the house asks for early was not compared with what it needs.`); return []; }
    return JSON.parse(found.replace(/\bFACE\b/g, '"face-dots.webp"'));
  };
  const asked = new Set([...list('SCRIPTS').map((name) => `${HOUSE_SCRIPTS}/${name}.js`), ...list('LIBRARY').map((name) => `assets/vendor/three/${name}`)]);
  const needed = new Set();
  const follow = async (path) => {
    if (needed.has(path)) return;
    needed.add(path);
    for (const [, other] of (await readText(path)).matchAll(/\b(?:import|from)\s*["'](\.[^"']+)["']/g)) await follow(toDisplayPath(resolve(repoRoot, dirname(path), other)));
  };
  await follow(`${HOUSE_SCRIPTS}/tour.js`);
  for (const path of needed) if (!asked.has(path)) failures.push(`${path} is part of the house on the home page, but assets/js/scene/home.js does not ask for it early: a visitor waits for the line once more. Add it to SCRIPTS there.`);
  for (const path of asked) if (!needed.has(path)) failures.push(`assets/js/scene/home.js asks for ${path}, which no part of the house uses.`);
  for (const path of needed) if (path.startsWith(`${HOUSE_SCRIPTS}/play/`)) failures.push(`${path} belongs to "Play as Cassie", and the page asks for it before anybody has clicked the button: whoever only reads the page fetches the game with it. handover.js imports it at the click.`);

  needed.clear();
  await follow(`${HOUSE_SCRIPTS}/play/play.js`);
  const threads = (await Promise.all([...needed].filter((path) => path.includes('/play/')).map(readText))).flatMap((code) => [...code.matchAll(/new Worker\(new URL\("\.\/([\w-]+\.js)"/g)].map(([, name]) => name));
  for (const name of await readdir(resolve(repoRoot, HOUSE_SCRIPTS, 'play'))) if (!needed.has(`${HOUSE_SCRIPTS}/play/${name}`) && !threads.includes(name)) failures.push(`${HOUSE_SCRIPTS}/play/${name} is published, and "Play as Cassie" does not use it.`);
  const listed = (await readText(`${HOUSE_SCRIPTS}/handover.js`)).match(/\bSCRIPTS = (\[[^\]]*\]);/)?.[1];
  if (!listed) failures.push(`${HOUSE_SCRIPTS}/handover.js has no list called SCRIPTS any more, so what the click asks for was not compared with what the game needs.`);
  else {
    const [asks, uses] = [JSON.parse(listed), [...[...needed].filter((path) => path.startsWith(`${HOUSE_SCRIPTS}/play/`)).map((path) => path.slice(`${HOUSE_SCRIPTS}/play/`.length)), ...threads].map((name) => name.replace('.js', ''))];
    for (const name of uses) if (!asks.includes(name)) failures.push(`${HOUSE_SCRIPTS}/play/${name}.js is part of "Play as Cassie", but handover.js does not ask for it by itself: when it does not arrive, no later click gets it. Add it to SCRIPTS there.`);
    for (const name of asks) if (!uses.includes(name)) failures.push(`${HOUSE_SCRIPTS}/handover.js asks for play/${name}.js, which the game does not use.`);
  }
  const given = await readdir(resolve(repoRoot, 'assets/models/home/play'));
  for (const name of given) if (!GAME_FILES.includes(name)) failures.push(`assets/models/home/play/${name} is published, and "Play as Cassie" does not ask for it.`);
  for (const name of GAME_FILES) if (!given.includes(name)) failures.push(`"Play as Cassie" asks for assets/models/home/play/${name}, which is not there. assets/models/_source/home/tools/build-play.sh makes it.`);

  const files = list('FILES').flat();
  const there = (await readdir(resolve(repoRoot, 'assets/models/home'))).filter((name) => /\.(?:json|gz|webp)$/.test(name));
  for (const name of there) if (!files.includes(name)) failures.push(`assets/models/home/${name} is published, but assets/js/scene/home.js does not ask for it: it comes late, or nobody needs it.`);
  for (const name of files) if (name !== 'face-dots.webp' && !there.includes(name)) failures.push(`assets/js/scene/home.js asks for assets/models/home/${name}, which is not there.`);
}

// Moving the mouse must not send the browser through the style of the whole page.
//
// Everything on a page inherits from its root element. With the pointer's place written onto that, every move of the mouse has the
// style of every element worked out anew: 28 of 45 ms a frame on a processor four times slower than this one, 22 pictures a second instead
// of 60, on every page of the site and with every cursor.
const MOUSE_MOST = 110; // elements in one go: 21 to 52 for the trail and what the mouse passes over; 212 to 270 with the pointer's place on the root element
const MOUSE_MOVES = 16;
async function checkMouseIsCheap(baseUrl) {
  const browser = await launchTestBrowser('plain');
  try {
    // The page with the most elements. The script that follows the pointer is the same on all of them.
    const route = '/projects.html';
    const page = await browser.newPage();
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    await openPage(page, `${baseUrl}${route}`);
    for (const cursor of ['constellation', 'spotlight', 'reticle']) {
      await page.evaluate((name) => { document.body.dataset.cursor = name; }, cursor);
      await page.mouse.move(400, 300);
      await page.evaluate(async () => { for (let i = 0; i < 20; i++) await new Promise((done) => requestAnimationFrame(done)); });
      await page.tracing.start({ categories: ['devtools.timeline'] });
      for (let i = 0; i < MOUSE_MOVES; i++) {
        await page.mouse.move(420 + i * 17, 300 + i * 9);
        await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
      }
      const { traceEvents } = JSON.parse(new TextDecoder().decode(await page.tracing.stop()));
      const counts = traceEvents.filter(({ name, args }) => name === 'UpdateLayoutTree' && args?.elementCount !== undefined).map(({ args }) => args.elementCount);
      if (counts.length < MOUSE_MOVES / 2) { failures.push(`${route} had its style worked out ${counts.length} times while the mouse moved ${MOUSE_MOVES} times, so what a move costs was not measured.`); continue; }
      const heavy = counts.filter((count) => count > MOUSE_MOST);
      // One heavy moment may be the page's own doing. The same at every move is the mouse.
      if (heavy.length > MOUSE_MOVES / 4) failures.push(`${route} with the cursor "${cursor}" works out the style of up to ${Math.max(...counts)} elements when the mouse moves, ${heavy.length} times in ${MOUSE_MOVES} moves, ceiling ${MOUSE_MOST}. See updatePointer in assets/js/portfolio-v2.js.`);
    }
  } finally {
    await browser.close();
  }
}

// Runs in the page. How far a hind foot of the cat gets over her hip while she pushes off, at every jump on her ways down the page and back up. Her clock is held and nothing is drawn, so a slow computer counts the same pictures of her as a fast one.
async function watchTakeOffs() {
  const { where } = await import('/assets/js/scene/home/way.js');
  const { cat, rooms, stops: places, stop, w: { order } } = window.homeHouse;
  const stops = places();
  stop();
  for (const draws of ['cast', 'comb', 'thin']) cat.coat[draws] = () => {};
  const world = cat.mesh.matrixWorld.clone();
  const high = (bone) => world.multiplyMatrices(cat.mesh.matrixWorld, cat.coat.bones.world[cat.coat.bones.at[bone]]).elements[13];
  const jumps = [];
  let time = 60;
  for (const { name, from, to } of [...stops.slice(1), ...stops.slice(0, -1).reverse()]) {
    const w = { ...where(stops, from + (to - from) * 0.4), order };
    let jump = null;
    for (let i = 0; i < 1800 && !(i > 30 && cat.me.seat === name && cat.me.seated === 1); i++) {
      time += 1 / 60;
      cat.update({ dt: 1 / 60, time, now: time * 1000, w, moves: true, pointer: { here: false, speed: 0 }, rooms, reach: () => {}, watch: () => null, hairs: 1, unseen: () => false, high: 900 });
      if (cat.me.doing !== 'fly' || cat.me.t > 0.15) { jump = null; continue; }
      if (!jump) jumps.push(jump = { to: name, over: -Infinity });
      for (const side of ['L', 'R']) jump.over = Math.max(jump.over, high(`foot${side}`) - high(`thigh${side}`));
    }
  }
  return jumps;
}

// How often the house is drawn in a frame, before somebody has gone to another tab and come back twice, and after. Runs in the page.
async function countDrawsRoundOtherTabs() {
  const { renderer, go } = window.homeHouse;
  go(); // the page may have been stopped to be measured
  const own = renderer.render;
  let drawn = 0;
  renderer.render = (...all) => { drawn++; return own.apply(renderer, all); };
  const each = async () => {
    drawn = 0;
    for (let i = 0; i < 40; i++) await new Promise((done) => requestAnimationFrame(done));
    return drawn / 40;
  };
  const before = await each();
  for (const hidden of [true, false, true, false]) {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
    document.dispatchEvent(new Event('visibilitychange'));
  }
  delete document.hidden;
  const after = await each();
  renderer.render = own;
  return { before, after };
}

async function checkHomeRunsClean(baseUrl) {
  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await page.setCacheEnabled(false);
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    const errors = [];
    const asked = [];
    page.on('pageerror', (error) => errors.push(String(error.message || error).slice(0, 160)));
    page.on('console', (message) => {
      if (message.type() === 'error' && !message.text().includes('ERR_BLOCKED_BY_CLIENT')) errors.push(message.text().slice(0, 160));
    });
    page.on('request', (request) => asked.push(new URL(request.url()).pathname));
    page.on('response', (response) => {
      if (response.status() >= 400) errors.push(`${new URL(response.url()).pathname} answered ${response.status()}`);
    });
    const address = `${baseUrl}/?scene-debug`;
    await openPage(page, address, { painted: true });
    const missing = await whyNoHouse(page);
    if (missing) {
      failures.push(`The home page never brought up its house with the cat in it (${missing}), so nothing about it was measured${errors.length ? `; the page says "${errors[0]}"` : ''}. See assets/js/scene/home/tour.js.`);
      return;
    }

    const stops = await page.evaluate(() => window.homeHouse.stops().map(({ name, from, to }) => ({ name, from, to })));
    const look = async ({ name, from, to }, share, when) => {
      const { here, colours } = await page.evaluate(seeHouse, from + (to - from) * share, name, HOUSE_FRAMES);
      if (here !== name) failures.push(`The home page ${when} at its stop "${name}" shows the stop "${here}".`);
      else if (colours < HOUSE_COLOURS_LEAST) failures.push(`The home page ${when} at its stop "${name}" shows an empty picture: ${colours} colours, floor ${HOUSE_COLOURS_LEAST}.`);
    };
    for (const stop of stops) for (const share of HOUSE_SEEN_AT) await look(stop, share, 'gone down');

    const whole = stops.find(({ name }) => name === 'house');
    await look(whole, 0.6, 'gone back up');
    const rooms = await page.evaluate(readRooms);
    if (rooms.length < 7) failures.push(`The picture of the whole house on the home page has ${rooms.length} rooms to open, and seven places have a room.`);
    for (const room of rooms) {
      if (!room.shown) failures.push(`On the picture of the whole house on the home page, the name "${room.name}" is not there to be read.`);
      else if (!room.opens) failures.push(`On the picture of the whole house on the home page, a click in the middle of the room "${room.name}" does not open it.`);
      if (room.leads) failures.push(`On the picture of the whole house on the home page, the room "${room.name}" leads to ${room.leads} and not to that room in the house.`);
    }
    rooms.forEach((one, i) => rooms.slice(i + 1).forEach((other) => {
      if (one.at[0] < other.at[2] && other.at[0] < one.at[2] && one.at[1] < other.at[3] && other.at[1] < one.at[3]) failures.push(`On the picture of the whole house on the home page, the names "${one.name}" and "${other.name}" lie over each other.`);
    }));
    for (const { name, room, middle } of rooms.filter(({ room, leads }) => HOUSE_PICKED.includes(room) && !leads)) {
      for (const [how, goal, go] of [[`a click on "${name}"`, room, () => page.mouse.click(...middle)], ["the browser's way back", 'house', () => page.goBack({ waitUntil: 'load', timeout: PAGE_PATIENCE_MS })]]) {
        await page.evaluate(watchCamera);
        await go();
        const went = await page.evaluate(whereCamera, goal, HOUSE_FRAMES);
        if (went.here !== goal) failures.push(`On the home page ${how} ends at "${went.here}" (${went.address}) and not at "${goal}".`);
        else if (went.past.length) failures.push(`On the home page ${how} rushes past ${went.past.length} other rooms on the way, first "${went.past[0]}".`);
      }
    }
    const { empty, looked } = await page.evaluate(countEmptyFrames);
    if (looked < 27) failures.push(`The house on the home page was drawn ${looked} times in 600 frames, so whether a change of its picture leaves the canvas empty was not measured.`);
    if (empty) failures.push(`The house on the home page leaves the canvas empty for ${empty} frame${empty === 1 ? '' : 's'} when its picture gets lighter or better: a blink on a slow computer. See sharpen in assets/js/scene/home/tour.js.`);
    if (asked.some((path) => path.endsWith('/home-house.webp'))) failures.push('The home page with its house also fetches home-house.webp, the still picture for windows without room for the house, which nobody sees there.');

    const jumps = await page.evaluate(watchTakeOffs);
    if (jumps.length < CAT_JUMPS_LEAST) failures.push(`On the home page the cat jumped ${jumps.length} times on her ways down the page and back up, floor ${CAT_JUMPS_LEAST}, so how she takes off was not measured.`);
    const thrown = jumps.filter(({ over }) => !(over < 0));
    if (thrown.length) failures.push(`On the home page the cat throws a hind leg over her back when she takes off on her way to "${thrown[0].to}": it gets ${(thrown[0].over * 100).toFixed(0)} cm over her hip. See walkOn in assets/js/scene/home/gait.js.`);

    const drawn = await page.evaluate(countDrawsRoundOtherTabs);
    if (!drawn.before) failures.push('The house on the home page was not drawn in 40 frames, so whether a change of tab makes it heavier was not measured.');
    else if (drawn.after > drawn.before * 1.3) failures.push(`The house on the home page is drawn ${drawn.after.toFixed(1)} times a frame for whoever has been to another tab twice, and ${drawn.before.toFixed(1)} times before: it gets heavier with every change of tab. See go in assets/js/scene/home/tour.js.`);

    await page.evaluateOnNewDocument((held) => {
      delete window.Worker;
      window.addEventListener('DOMContentLoaded', () => {
        document.documentElement.style.scrollBehavior = 'auto';
        window.scrollTo(0, Number(sessionStorage.getItem('opened-at')));
      });
      window.framesToCat = 0;
      requestAnimationFrame(function hold() {
        if (window.homeHouse?.cat) return;
        requestAnimationFrame(hold);
        if (!window.homeHouse) return;
        window.framesToCat++;
        const over = performance.now() + held;
        while (performance.now() < over) { /* the frame is held up */ }
      });
    }, HOUSE_FRAME_HELD_MS);
    const hall = stops.find(({ name }) => name === 'hall');
    await page.evaluate((y) => sessionStorage.setItem('opened-at', y), hall.from + (hall.to - hall.from) * 0.5);
    await openPage(page, address, { painted: true });
    const missingThere = await whyNoHouse(page);
    if (missingThere) failures.push(`The home page opened part of the way down never brought up its house with the cat in it (${missingThere}).`);
    else {
      const frames = await page.evaluate(() => window.framesToCat);
      if (frames > HOUSE_FRAMES_TO_CAT) failures.push(`On the home page the cat takes ${frames} frames to be built where a frame takes ${HOUSE_FRAME_HELD_MS} ms, ceiling ${HOUSE_FRAMES_TO_CAT}: a slow computer waits minutes for her. See turn in assets/js/scene/home/warm.js.`);
      await look(hall, 0.5, 'opened');
    }

    if (errors.length) failures.push(`The home page throws while it runs: ${errors.length} error${errors.length === 1 ? '' : 's'}, first "${errors[0]}".`);
  } finally {
    await browser.close();
  }
}

// "Play as Cassie" in the page: a click on the button hands her over, she goes where she is told, and afterwards the page is what it was.
//
// The game takes the page's camera, its house and its light for as long as somebody plays, and puts a larger house and a city there instead. What it
// does not give back is not noticed in the game but afterwards: a page with the game's lens or without its own house, a menu that takes no click.
// How she moves is checked without a browser (checkCassiePlayed). Here it is whether the two fit together, and whether every shader of it compiles.
// By day the game has colours of its own, so the window is in a light theme and the phone in the dark one that everybody gets.
const PLAYED_IN = [{ name: 'in a window', width: 960, height: 600, theme: 'light' }, { name: 'on a phone', width: 393, height: 664, phone: true }];
const PLAYED_FRAMES = 150; // in which she has to have gone somewhere. For the first half second the camera still glides in, and then she gets up
const PLAYED_FAR = 0.3; // metres
// Somebody walks up to something and asks for it with the key for walking still down, as most people do: the cup on the kitchen table, the string bed in the yard. x, y, z, which way, and the key.
const PLAYED_ASKS = [{ what: 'her paw', at: [-6.2, 0.755, -1.42, 3.14], code: 'KeyF' }, { what: 'a nap', at: [6.62, 0.417, -13.62, 1.57], code: 'KeyE' }];
const PLAYED_BACK = 0.01; // so much of a picture that stands still may have changed after the graphics card was away
const PLAYED_WIDE = { width: 1400, height: 700 }; // the drawn cat of the theme Cassie only sits in the corner of a window as wide as this
// How far down words reach depends on the letters, and most themes take those the computer has. Cyber brings its own, wider than those of any system, so every machine that runs this sees the same. What the button lay on in these windows: the first screen's last line, one of its own buttons, the last dates of the timeline, the name of a room.
const PLAYED_LETTERS = 'cyber';
const PLAYED_SMALL = [{ width: 960, height: 600, stop: 'sky' }, { width: 932, height: 430, stop: 'sky' }, { width: 960, height: 740, stop: 'stairs' }, { width: 1093, height: 500, stop: 'house' }, { width: 932, height: 430, stop: 'house' }, { width: 915, height: 340, stop: 'house' }];

// Given to the page: what the game changes and has to give back.
function readPlayedPage() {
  const { scene, camera, shared, face } = window.homeHouse;
  const seen = [];
  scene.traverse((thing) => { if (thing.parent === scene || thing.isPoints) seen.push(`${thing.type} ${thing === face.points || thing.visible} ${thing.isPoints ? thing.geometry.drawRange.count : ''}`); }); // his face is gone further down the page, and the game puts the page's stars out one by one
  return {
    lens: [camera.fov, camera.near, camera.far].join(', '),
    direction: camera.rotation.toArray().slice(0, 3).join(', '),
    colours: ['uSkyHigh', 'uSkyLow', 'uSkyGlow', 'uLampTint', 'uSkyTint', 'uSunTint'].map((name) => shared[name].value.getHexString()).join(', '),
    scene: seen.join(', '),
    classes: [...document.body.classList].filter((name) => !['home-foot', 'home-hand', 'home-flying'].includes(name)).sort().join(' '),
    clicks: [...document.querySelectorAll('main, .site-header, .site-footer')].filter((part) => part.inert || getComputedStyle(part).pointerEvents === 'none').length
  };
}

// Given to the page: at which stops the button lies on words, as they are when the camera has arrived. only: the one stop to look at, where the page is left then.
async function findButtonOnWords(only) {
  const button = document.querySelector('.play-as');
  const house = window.homeHouse;
  const covered = [];
  house.measure(); // or the stops would still be where they were in the window before this one
  for (const { name, from, to } of house.stops()) {
    if (only && name !== only) continue;
    window.scrollTo(0, from + (to - from) * 0.5);
    for (let i = 0; i < 150 && !(i > 2 && house.w.here.name === name && !house.w.going && !house.flying); i++) await new Promise((done) => requestAnimationFrame(done));
    await Promise.allSettled(button.getAnimations().map((move) => move.finished)); // in a low window it makes way for the first words
    if (Number(getComputedStyle(button).opacity) < 0.05) continue;
    const box = button.getBoundingClientRect();
    for (const el of document.querySelectorAll(`[data-stop="${name}"] :is(.home-words :is(h1, h2, p, li > *, .button, button, input:not([type="hidden"]), textarea), .home-rooms span)`)) {
      if (!el.checkVisibility() || el.closest('.sr-only, .comment-note')) continue;
      const range = document.createRange();
      range.selectNodeContents(el);
      for (const line of el.matches('input, textarea, button, .button') ? [el.getBoundingClientRect()] : range.getClientRects()) {
        if (line.width && line.left < box.right && box.left < line.right && line.top < box.bottom && box.top < line.bottom) { covered.push(`"${(el.textContent.trim() || el.placeholder || el.name).slice(0, 30)}" at the stop "${name}"`); break; }
      }
    }
  }
  if (!only) window.scrollTo(0, 0);
  return covered;
}

// Given to the page while the camera is at the whole house: which of the rooms' names lie on each other, and by how much.
function findNamesOnNames() {
  const names = [...document.querySelectorAll('.home-rooms span')].filter((el) => el.checkVisibility({ visibilityProperty: true })).map((el) => ({ says: el.textContent.trim(), box: el.getBoundingClientRect() }));
  const across = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const down = (a, b) => Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return names.length < 2 ? null : names.flatMap((a, i) => names.slice(i + 1).filter((b) => across(a.box, b.box) > 0 && down(a.box, b.box) > 0).map((b) => `"${a.says}" and "${b.says}" (${across(a.box, b.box).toFixed(1)} px across, ${down(a.box, b.box).toFixed(1)} px down)`));
}

// Given to the page: in how many frames she does what she was asked for while somebody still pressed the key for walking.
async function askWhileWalking({ at: [x, y, z, turn], code }, frames) {
  const { walker, eye, swat, roam } = window.homeHouse.playing;
  const key = (type, which) => window.dispatchEvent(new KeyboardEvent(type, { code: which, bubbles: true, cancelable: true }));
  const next = () => new Promise((done) => requestAnimationFrame(done));
  swat.end(); // what she was asked for before is over
  walker.place(walker.spot(x, y, z, turn, 0.3), turn);
  eye.start(walker.me);
  for (let i = 0; i < 12; i++) await next();
  key('keydown', 'KeyW');
  for (let i = 0; i < 3; i++) await next();
  key('keydown', code);
  key('keyup', code);
  let does = 0;
  for (let i = 0; i < frames && does < 5; i++) { await next(); if (code === 'KeyF' ? swat.paws : roam.naps && walker.me.doing === 'rest' && walker.me.seated > 0.9) does++; }
  key('keyup', 'KeyW');
  return does;
}

// Given to the page: whether its pictures are painted. What she does is worked out all the same, and where only that is asked a machine without a graphics card gets through in seconds, with a second for every picture otherwise.
function paints(on) {
  const { renderer } = window.homeHouse;
  window.painted ??= renderer.render;
  renderer.render = on ? window.painted : () => {};
}

// Given to the page: waits until so many more pictures have been painted, however long that takes here.
async function morePictures(many) {
  const { render } = window.homeHouse.renderer.info;
  const { frame } = render;
  while (render.frame < frame + many) await new Promise((done) => requestAnimationFrame(done));
}

// Given to the page: she stands before the tyres in the street, and whoever presses E has her sit in them with her face to the camera. Then a cup is thrown off its table and a lamp turned off, and the pause puts both back. Says what went wrong.
async function sitAndPutBack(frames) {
  const { playing, cat, camera, shared } = window.homeHouse;
  const { walker: { me, place, spot }, eye, naps, things: { things, wake }, buttons } = playing;
  const next = async (n) => { for (let i = 0; i < n; i++) await new Promise((done) => requestAnimationFrame(done)); };
  const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true }));
  const until = async (well, n) => { for (let i = 0; i < n && !well(); i++) await next(1); return well(); };
  const wrong = [];
  // How bright what stands upright close to her is as high over her as the small picture ends from which the shade under her is read, against the same a hand's breadth higher. On 2026-12-30 every wall had a black line there. 0.93 as it is, since it gets lighter towards the top, and 0.69 with half of that mistake.
  const darkLine = () => {
    const { renderer, draw } = window.homeHouse;
    const { width, height } = renderer.domElement;
    const pixels = new Uint8Array(width * height * 4);
    const gl = renderer.getContext();
    const { render } = renderer;
    renderer.render = window.painted ?? render;
    draw(performance.now());
    renderer.render = render;
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    const [there, over] = [[], []];
    const { x, y, z } = camera.position;
    const way = camera.position.clone();
    for (let i = 4; i < width; i += 6) for (let j = 4; j < height; j += 4) {
      way.set((i / width) * 2 - 1, (j / height) * 2 - 1, 0.5).unproject(camera).sub(camera.position).normalize();
      const hit = playing.solid.ray(x, y, z, way.x, way.y, way.z, 5);
      if (!hit || Math.abs(hit.ny) > 0.3 || Math.hypot(x + way.x * hit.t - me.at[0], z + way.z * hit.t - me.at[2]) > 0.8) continue;
      const high = y + way.y * hit.t - me.at[1];
      const list = high > 0.54 && high < 0.61 ? there : high > 0.68 && high < 0.85 ? over : null; // that picture ends 0.59 m over her seat
      const at = (j * width + i) * 4;
      list?.push(pixels[at] + pixels[at + 1] + pixels[at + 2]);
    }
    const mean = (list) => list.reduce((sum, light) => sum + light, 0) / list.length;
    return Math.min(there.length, over.length) < 60 ? null : mean(there) / mean(over);
  };
  const tyres = naps.find(({ pose }) => pose === 'tyre');
  const label = document.querySelector('.play-label');
  await next(2); // whoever let go of a key a moment ago has done so
  key('keydown', 'KeyW');
  await next(3);
  key('keyup', 'KeyW');
  place(spot(tyres.spot[0], tyres.spot[1] - 0.39, tyres.spot[2] + 0.75, Math.PI / 2, 0.3), Math.PI / 2); // from there the camera would see her from the side
  eye.start(me);
  if (!(await until(() => !label.hidden && label.textContent.includes(tyres.says), 90))) return ['stands before the tyres, and nothing says that she can get in'];
  key('keydown', 'KeyE');
  await next(2);
  key('keyup', 'KeyE');
  if (!(await until(() => me.doing === 'rest' && me.seated === 1, frames))) return ['has her get into the tyres, and she does not sit down in them'];
  await next(45);
  const { world, at } = cat.coat.bones;
  const face = camera.position.clone().setFromMatrixPosition(world[at.head]).applyMatrix4(cat.mesh.matrixWorld);
  const aside = Math.atan2(face.z - camera.position.z, camera.position.x - face.x) - me.turn;
  const line = darkLine();
  if (line === null) wrong.push('has her sit in the tyres, and too little of the wall behind her is in the picture to look for a line on it');
  else if (line < 0.82) wrong.push(`has her sit in the tyres, and a dark line runs along the wall behind her (${(line * 100).toFixed(0)}% of the light over it, floor 82). See underCassie in assets/js/scene/home/shading.js`);
  if (cat.here.pose !== 'tyre') wrong.push(`has her sit in the tyres, and she lies there as if on a bed (${cat.here.pose})`);
  if (Math.cos(aside) < 0.35) wrong.push('has her sit in the tyres and does not see her face');
  const [cup] = things;
  cup.v.set(0.6, 2.5, 0.6);
  wake(cup);
  buttons.press(buttons.buttons[0]);
  const { room } = buttons.buttons[0];
  Object.defineProperty(playing.hunt, 'caught', { get: () => 2, configurable: true }); // as if she had caught two mice
  await next(40);
  const drawn = () => (playing.chalk.mesh.parent && playing.chalk.mesh.visible ? playing.chalk.mesh.count : 0);
  if (drawn() !== 2) wrong.push(`has caught two mice, and ${drawn()} paws are drawn on the wall in the yard. See shows in assets/js/scene/home/play/chalk.js`);
  if (shared.uRooms.value[room].x > 0.1) wrong.push('has a lamp turned off, and the room stays light');
  key('keydown', 'Escape');
  key('keyup', 'Escape');
  await next(2);
  if (!playing.paused) return [...wrong, 'presses Esc, and the game is over: Esc does not pause it'];
  const back = [...document.querySelectorAll('.play-pause button')].find((button) => button.textContent === 'Put everything back');
  if (!back) return [...wrong, 'pauses, and nothing there puts everything back'];
  back.click();
  const home = () => Math.hypot(cup.at.x - cup.home.x, cup.at.y - cup.home.y - cup.mid, cup.at.z - cup.home.z) < 0.01 && !cup.hops;
  if (!(await until(() => !playing.paused && home() && shared.uRooms.value[room].x > 0.9, frames))) wrong.push(`puts everything back, and ${playing.paused ? 'the game does not go on' : home() ? 'the lamp stays off' : 'the cup does not come back'}`);
  if (drawn() !== 2) wrong.push(`puts everything back, and of the two chalk paws in the yard ${drawn()} are left. They stay until the game ends`);
  window.chalkedWall = playing.chalk.mesh;
  return wrong;
}

// Given to the page: one click at something beside the water with E in the middle of it, one beside the chair in the yard, one before the net of onions and one before the balance in the store, two in a row at the cup beside the lantern in the courtyard, and one before the bell at its tree. They do what they say, and the last puts everything back. Says what went wrong.
async function clickAbout(frames) {
  const { playing, camera, shared } = window.homeHouse;
  const { walker: { me, place, spot }, eye, things, swings, buttons, drinks } = playing;
  const next = async (n) => { for (let i = 0; i < n; i++) await new Promise((done) => requestAnimationFrame(done)); };
  const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true }));
  const until = async (well) => { for (let i = 0; i < frames && !well(); i++) await next(1); return well(); };
  const tip = document.querySelector('.play-tip');
  const wrong = [];
  key('keydown', 'KeyW');
  await next(3);
  key('keyup', 'KeyW');
  await next(60); // in the first seconds of a game nothing is said
  // She stands so far aside of a thing, looking at it, and somebody clicks.
  const click = async ({ x, y, z }, dx, dz, says) => {
    const turn = Math.atan2(dz, -dx);
    const at = spot(x + dx, y, z + dz, turn, 0.3);
    if (!at) return false;
    playing.swat.end(); // what she was asked for before is over
    place(at, turn);
    eye.start(me);
    await next(24);
    const said = !says || (!tip.hidden && tip.textContent.includes(says));
    key('keydown', 'KeyF');
    await next(2);
    key('keyup', 'KeyF');
    return said;
  };
  // Her paw is at something beside the water, and in the middle of it somebody presses E: she lets go of it and drinks. On 2026-12-31 both went on together, and the game stood still for seven seconds. This comes first: the chair may fall onto what stands there.
  const { water, thing } = drinks.places.flatMap((place_) => things.things.filter(({ large, home }) => !large && Math.hypot(home.x - place_.at[0], home.z - place_.at[2]) < 1.3 && Math.abs(home.y - place_.at[1]) < 0.6).map((one) => ({ water: place_, thing: one })))[0];
  let pats = false;
  for (let k = 0; k < 8 && !pats; k++) {
    await click(thing.home, 0.4 * Math.cos(k * 0.785), 0.4 * Math.sin(k * 0.785), '');
    pats = playing.swat.busy && playing.swat.thing === thing;
  }
  playing.use(water);
  if (!pats) wrong.push('finds nothing beside the water that she could pat, so E in the middle of that was not tried');
  else if (!(await until(() => drinks.act()))) wrong.push('presses E at the water while her paw is at something beside it, and she does not drink');
  key('keydown', 'KeyW');
  await next(8);
  key('keyup', 'KeyW');
  const chair = things.larger.find(({ name }) => name === 'chair');
  if (!(await click(chair.home, 0.1, 0.8, tip.closest('body').querySelector('.play-pads').hidden ? 'knock over' : ''))) wrong.push('stands beside the chair in the yard, and nothing says that she can knock it over');
  if (!(await until(() => chair.large.upset && chair.asleep))) wrong.push('clicks beside the chair in the yard, and it stays on its feet');
  const lies = chair.at.clone().project(camera);
  if (Math.abs(lies.x) > 0.75) wrong.push(`knocks over the chair in the yard, and it comes to lie at the edge of the picture (${lies.x.toFixed(2)} of 1 aside, ceiling 0.75). See minds in assets/js/scene/home/play/eye.js`);
  const { net, beam, pans } = swings;
  const floor = net.home.y - net.long - net.over;
  if (!(await click({ x: net.home.x, y: floor, z: net.home.z }, 0.45, -0.42, 'swat'))) wrong.push('stands before the net of onions in the store, and nothing says what she can do with it');
  if (!(await until(() => Math.hypot(net.x, net.z) > 0.15))) wrong.push('clicks before the net of onions in the store, and it hangs still');
  const pan = pans[0].home;
  await click({ x: pan.x, y: floor + 0.9, z: pan.z }, 0.42, 0, '');
  if (!(await until(() => Math.abs(beam.a) > 0.2))) wrong.push('clicks before the balance in the store, and it does not move');
  // She looks at the cup, so the first click is for that and not for the lantern right beside it. The second one comes while her paw is still busy: she does it afterwards, and then it is the lantern's turn.
  const lantern = buttons.buttons.find(({ at: [, y], room, lever }) => room !== undefined && !lever && y < 0.7);
  const cup = things.things.find(({ name, home }) => name === 'cup' && Math.hypot(home.x - lantern.at[0], home.z - lantern.at[2]) < 0.4);
  await click(cup.home, 0.36, 0.03, '');
  key('keydown', 'KeyF');
  await next(2);
  key('keyup', 'KeyF');
  if (!(await until(() => Math.hypot(cup.at.x - cup.home.x, cup.at.z - cup.home.z) > 0.04))) wrong.push('clicks at the cup beside the lantern in the courtyard, and the cup stays where it is');
  if (!(await until(() => shared.uRooms.value[lantern.room].x < 0.1))) wrong.push('clicks twice in a row beside the lantern in the courtyard, and the second click is lost');
  const bell = buttons.buttons.find((button) => button.bell);
  if (!(await click({ x: bell.at[0], y: 0, z: bell.at[2] }, 0.2, 0.75, 'put everything back'))) wrong.push('stands before the bell at the tree, and nothing says what it is for');
  if (!(await until(() => things.away() === 0 && beam.still && document.querySelector('.play-note').textContent.includes('goes back')))) wrong.push(`clicks before the bell at the tree, and ${things.away()} things stay where they lie`);
  return wrong;
}

// Given to the page: one click before the two tins of cooking oil that are built in in the corner of the store. They answer, lean in the picture, and nothing leans with them. One click before the rack brings a tin down. Across the road there is what belongs there and nothing else. Then somebody jumps at the string bed in the courtyard and presses E while she is in the air: she lies down there. Says what went wrong.
async function pawAtTheStoreAndWish(frames) {
  const { playing, renderer, scene, camera } = window.homeHouse;
  const { walker: { me, place, spot }, eye, answers, city, things } = playing;
  const next = async (n) => { for (let i = 0; i < n; i++) await new Promise((done) => requestAnimationFrame(done)); };
  const press = async (code) => { for (const type of ['keydown', 'keyup']) { window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true })); await next(2); } };
  const until = async (well) => { for (let i = 0; i < frames && !well(); i++) await next(1); return well(); };
  const stand = async (x, y, z, turn) => { playing.swat.end(); place(spot(x, y, z, turn, 0.15), turn); eye.start(me); await next(24); };
  const wrong = [];
  await press('KeyW'); // whoever has just begun is shown about until a key is pressed
  await next(60);
  await stand(-3.95, 0.16, 15.02, Math.PI);
  // Everything across the road is shown by now, and so the kettle steams and every lamp has its light round it. On 2027-01-01 neither did: the sugar that runs out of its cup was among what had to be shown first.
  const points = city.group.children.filter(({ isPoints }) => isPoints);
  const steam = points.find(({ material }) => !material.uniforms.uTint);
  const { geometry, material: { uniforms, defines } } = points.find(({ material }) => material.uniforms.uPassed);
  const bulbs = Array.from({ length: geometry.attributes.position.count }, (_, i) => geometry.attributes.position.getZ(i));
  const unlit = bulbs.filter((z) => z > Number(defines.MIDDLE) && z < uniforms.uPassed.value).length;
  const lacks = [unlit && `${unlit} lamps have no light round them`, !steam.visible && 'no steam rises from the kettle'].filter(Boolean);
  if (lacks.length) wrong.push(`stands in the store, and across the road ${lacks.join(' and ')}; hidden there: ${Object.values(city.parts).filter(({ visible }) => !visible).map(({ name }) => name).join(', ') || 'nothing'}. See across in assets/js/scene/home/play/city.js`);
  await press('KeyF');
  if (!(await until(() => answers.now))) wrong.push('clicks before the two tins of oil in the corner of the store, and they do not answer');
  else {
    const { x, y, z, wide, high, deep } = answers.now;
    if (!(await until(() => !answers.now))) wrong.push('clicks at the tins of oil in the store, and they never stand still again');
    // The same moment drawn twice from close by, the tins upright and leaning.
    const { width, height } = renderer.domElement;
    const gl = renderer.getContext();
    const { uRockAt } = city.parts.acrossStoreCounter.material.uniforms;
    camera.position.set(x + 0.3, y + 1.25, z - 0.95); // from the side of the counter: she stands before them
    camera.lookAt(x, y + high / 2, z);
    camera.updateMatrixWorld();
    const drawn = (lean) => { const pixels = new Uint8Array(width * height * 4); uRockAt.value.w = lean; (window.painted ?? renderer.render).call(renderer, scene, camera); gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels); return pixels; };
    const [upright, leans] = [drawn(0), drawn(0.1)];
    uRockAt.value.w = 0;
    const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => camera.position.clone().set(x + (k & 1 ? wide : -wide), y + (k & 2 ? high : 0), z + (k & 4 ? deep : -deep)).project(camera));
    const span = (axis, size) => { const at = corners.map((corner) => (corner[axis] * 0.5 + 0.5) * size); return [Math.min(...at) - size * 0.03, Math.max(...at) + size * 0.03]; };
    const [[left, right], [low, top]] = [span('x', width), span('y', height)];
    let [there, elsewhere] = [0, 0];
    for (let i = 0; i < width * height; i++) if (Math.abs(upright[i * 4] - leans[i * 4]) + Math.abs(upright[i * 4 + 1] - leans[i * 4 + 1]) > 12) { const [px, py] = [i % width, Math.floor(i / width)]; if (px > left && px < right && py > low && py < top) there++; else elsewhere++; }
    if (there < 200) wrong.push(`hits the tins of oil in the store, and nothing moves in the picture: ${there} dots change, floor 200. See rocked in assets/js/scene/home/house.js`);
    if (elsewhere > 20) wrong.push(`hits the tins of oil in the store, and other things lean with them: ${elsewhere} dots beside them change, ceiling 20. See rocked in assets/js/scene/home/house.js`);
  }
  // What stands loose in the rack she hooks out of it.
  await stand(-2.9, 0.16, 15.35, -Math.PI / 2);
  const stood = things.things.filter(({ name, home }) => name === 'tin' && home.z > 15.9);
  await press('KeyF');
  if (!(await until(() => stood.some(({ at, mid, home }) => at.y - mid < home.y - 0.3)))) wrong.push('clicks before the rack in the store, and no tin comes down. See onShelf in assets/js/scene/home/play/play.js');
  things.tidy();
  await stand(1.4, 0, -0.12, 1.28);
  if (city.parts.spillSugar.visible) wrong.push('stands in the courtyard, and sugar lies before the tea stall although its cup has not fallen. See across in assets/js/scene/home/play/city.js');
  await press('Space');
  if (!(await until(() => me.doing === 'fly'))) wrong.push('stands before the string bed in the courtyard, and the key for jumping does not take her up, so E in the air was not tried');
  else {
    await next(2);
    const flies = me.doing === 'fly';
    await press('KeyE');
    if (!flies) wrong.push('jumps at the string bed, and is down again before E could be pressed in the air, so that was not tried');
    else if (!(await until(() => me.doing === 'rest' && me.seated > 0.9))) wrong.push('jumps at the string bed in the courtyard and presses E in the air, and she does not lie down there. See asksFor in assets/js/scene/home/play/play.js');
  }
  await press('KeyW');
  await next(20);
  return wrong;
}

// Given to the page: somebody who holds the key for walking puts another window in front, and comes back. On 2026-12-30 the game was hardly drawn any more after that, and then it ended by itself.
async function goAwayAndBack(frames) {
  const { playing } = window.homeHouse;
  const { me } = playing.walker;
  const card = document.querySelector('.play-pause');
  const key = (type) => window.dispatchEvent(new KeyboardEvent(type, { code: 'KeyW', bubbles: true, cancelable: true }));
  const next = async (n) => { for (let i = 0; i < n; i++) await new Promise((done) => requestAnimationFrame(done)); };
  const from = (at) => Math.hypot(me.at[0] - at[0], me.at[2] - at[2]);
  key('keydown');
  await next(12);
  window.dispatchEvent(new Event('blur'));
  await next(3);
  const [told, left] = [!card.hidden, [...me.at]];
  await next(frames);
  const crept = from(left);
  key('keyup');
  card.querySelector('button').click();
  await next(3);
  const goesOn = card.hidden && !playing.paused && window.homeHouse.playing === playing;
  key('keydown');
  for (let i = 0; i < 150 && from(left) < 0.3; i++) await next(1);
  key('keyup');
  await next(3);
  return { told, crept, goesOn, went: from(left) };
}

// Given to the page: more hairs for a closer look have grown, and the game is paused. early: she puts them on in the pause, when nothing combs them, and stands there without a hair. later: she has them once the game goes on.
async function thickerInThePause(paused, patience) {
  const { cat: { coat }, playing } = window.homeHouse;
  const next = () => new Promise((done) => requestAnimationFrame(done));
  const { fill } = coat;
  const most = Object.getOwnPropertyDescriptor(coat, 'most');
  let worn = false;
  const until = async (ms) => { for (const end = performance.now() + ms; performance.now() < end && !worn;) await next(); return worn; };
  coat.fill = (more) => { worn = true; fill(more); };
  Object.defineProperty(coat, 'most', { configurable: true, get: () => 0.01 }); // as if far too few had grown for this window
  await next();
  await next();
  Object.defineProperty(coat, 'most', most);
  playing.pause();
  const early = await until(paused);
  playing.goOn();
  const later = await until(patience);
  coat.fill = fill;
  return { early, later };
}

// Given to the page: she goes over an edge, and in every picture it is noted how far her head is turned aside. How often it goes back and forth by more than so many degrees until she is down.
async function shakeOfAFall([x, y, z, turn], least) {
  const { playing, cat } = window.homeHouse;
  const { walker, eye } = playing;
  const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true }));
  const next = () => new Promise((done) => requestAnimationFrame(done));
  walker.place(walker.spot(x, y, z, turn, 0.3), turn);
  eye.start(walker.me);
  eye.towards(turn, 0, 1);
  for (let i = 0; i < 20; i++) await next();
  key('keydown', 'KeyW');
  let [air, way, low, high, turns] = [0, 0, 0, 0, 0];
  for (let i = 0; i < 900 && !(air && !['fly', 'land'].includes(walker.me.doing)); i++) {
    if (i === 14) key('keydown', 'Space');
    if (i === 18) key('keyup', 'Space');
    await next();
    if (walker.me.doing !== 'fly') continue;
    const aside = (cat.here.head[0] * 180) / Math.PI;
    if (!air++) [low, high] = [aside, aside]; // she may look aside as she takes off
    if (way >= 0 && high - aside > least) { if (way > 0) turns++; [way, low] = [-1, aside]; } else if (way <= 0 && aside - low > least) { if (way < 0) turns++; [way, high] = [1, aside]; }
    if (way >= 0) high = Math.max(high, aside);
    if (way <= 0) low = Math.min(low, aside);
  }
  key('keyup', 'KeyW');
  key('keyup', 'Space');
  return { air, turns };
}

// Given to the page: what of it lies over the game, in each theme. The words of the page step back by themselves; what a theme draws over them has to be named in home-play.css.
async function findOverGame() {
  const select = document.querySelector('[data-theme-select]');
  const found = [];
  for (const { value } of [...select.options]) {
    select.value = value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
    document.dispatchEvent(new PointerEvent('pointerdown', { clientX: innerWidth / 2, clientY: innerHeight / 2, bubbles: true }));
    document.body.classList.add('home-playing');
    // Until the words have faded. A computer without a graphics card begins with that a picture or two later, so the fades are asked and not a clock.
    const fades = [...document.body.children].flatMap((el) => el.getAnimations()).filter((fade) => fade instanceof CSSTransition);
    await Promise.race([Promise.allSettled(fades.map((fade) => fade.finished)), new Promise((done) => setTimeout(done, 20000))]);
    for (const el of document.body.children) if (!el.matches('.home-canvas') && el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && Number(getComputedStyle(el).zIndex) > 3) found.push(`${el.className || el.localName} in the theme ${value}`);
    document.body.classList.remove('home-playing');
  }
  return found;
}

// The other cats go where they like, and one of them may sit wherever she is put next. So they are sent away as soon as they are there, and stand still until they are asked for.
function keepOthersAway() {
  const friends = window.homeHouse.playing?.friends;
  if (!friends) { if (window.homeHouse.playing) requestAnimationFrame(keepOthersAway); return; }
  const { update } = friends.minds;
  friends.minds.update = () => {};
  window.othersLive = () => { friends.minds.update = update; };
  for (const cat of Object.values(friends.cats)) { cat.here = false; cat.place([40, 0, 40], 0); }
}
// Waits until the other cats are there. With a cat at either side she looks at the small ball in the yard, and then at the kitten, and each time somebody clicks. Then the ginger one and the gray kitten stand before her, where one looks. Tells what is wrong with any of that.
async function amongOthers(patience, frames) {
  const { playing } = window.homeHouse;
  const frame = async (many = 1) => { for (let i = 0; i < many; i++) await new Promise((done) => requestAnimationFrame(done)); };
  const until = performance.now() + patience;
  while (!window.othersLive && performance.now() < until) await frame();
  if (!playing.friends) return 'never meets the other cats';
  const { friends: { cats, minds }, walker: { me, place, spot }, eye, things } = playing;
  for (const mind of Object.values(minds.minds)) mind.greeted = 1e9; // nobody walks up to her meanwhile
  const beside = (cat, way, far) => {
    const at = [me.at[0] + Math.cos(way) * far, me.at[1], me.at[2] - Math.sin(way) * far].map((v) => v / cat.size);
    cat.here = true;
    cat.place((cat.walker.spot(...at, way, 1) ?? at).map((v) => v * cat.size), way);
  };
  const click = async () => { for (const type of ['keydown', 'keyup']) { window.dispatchEvent(new KeyboardEvent(type, { code: 'KeyF', bubbles: true, cancelable: true })); await frame(2); } };
  const ball = things.things.find(({ name, home }) => name === 'ball' && home.z < -9);
  const { x, z } = ball.at;
  playing.swat.end();
  place(spot(x - 0.38, 0, z, 0, 0.3), 0);
  eye.start(me);
  beside(cats.gray, 0.55, 0.55);
  beside(cats.tabby, -0.55, 0.55);
  await frame(24);
  if (!playing.friends.before()) return 'has a cat at either side right before her, and neither counts as being there';
  await click();
  const meant = playing.swat.thing === ball;
  let moved = false;
  for (let i = 0; i < frames && !moved; i++) { await frame(); moved = Math.hypot(ball.at.x - x, ball.at.z - z) > 0.04; }
  if (!meant || !moved) return 'looks at the ball in the yard with a cat at either side of it, and her paw goes somewhere else';
  playing.swat.end();
  place(spot(0.6, 0, 1.4, 0, 0.5), 0);
  eye.start(me);
  beside(cats.gray, 0, 0.45);
  await frame(12);
  await click();
  if (minds.stories.kittens.what !== 'plays') return 'clicks at the kitten right before her, and it does not notice';
  window.othersLive();
  const { yaw } = eye.eye;
  const two = [cats.ginger, cats.gray];
  for (const [i, cat] of two.entries()) beside(cat, yaw + (i ? 0.4 : -0.4), 1.1);
  await frame(20);
  const hidden = two.filter((cat) => !cat.shown).map((cat) => cat.name);
  return hidden.length ? `has the ${hidden.join(' and the ')} cat right before her, and it is not drawn` : null;
}
async function checkHomePlayed(baseUrl) {
  const browser = await launchTestBrowser('scene');
  try {
    for (const { name, width, height, phone, theme } of PLAYED_IN) {
      const context = await browser.createBrowserContext();
      try {
        const page = await context.newPage();
        const errors = [];
        const asked = [];
        page.on('pageerror', (error) => errors.push(String(error.message || error).slice(0, 160)));
        page.on('console', (message) => { if ((message.type() === 'error' && !message.text().includes('ERR_BLOCKED_BY_CLIENT')) || message.text().includes('GL_INVALID_')) errors.push(message.text().slice(0, 160)); }); // what the graphics card refuses to draw is only a warning to the browser
        page.on('request', (request) => asked.push(new URL(request.url()).pathname));
        if (theme) await page.evaluateOnNewDocument((value) => localStorage.setItem('abdullah-portfolio-theme', value), theme);
        await page.setViewport({ width, height, deviceScaleFactor: 1, ...(phone && { isMobile: true, hasTouch: true }) });
        await openPage(page, `${baseUrl}/?scene-debug`, { painted: true });
        const missing = await whyNoHouse(page);
        if (missing) { failures.push(`The home page ${name} never brought up its house (${missing}), so "Play as Cassie" was not tried.`); continue; }
        const early = asked.filter((path) => /^\/assets\/.*\/play\//.test(path));
        if (early.length) failures.push(`The home page ${name} fetches ${early.length} files of "Play as Cassie" before anybody has clicked the button, first ${early[0]}.`);
        for (const size of phone ? [{ width, height }] : [{ width: 1280, height: 720 }, { width, height }]) {
          await page.setViewport({ ...size, deviceScaleFactor: 1, ...(phone && { isMobile: true, hasTouch: true }) });
          for (const words of await page.evaluate(findButtonOnWords)) failures.push(`The button "Play as Cassie" ${name} of ${size.width} x ${size.height} lies on the words ${words}. See .play-as in assets/css/home-house.css.`);
        }

        const before = await page.evaluate(readPlayedPage);
        if (phone) {
          // Turned on its side there is no room for the house, and the game may not begin on a page without it.
          await page.evaluate(() => { const own = window.fetch; const held = new Promise((go) => { window.letItCome = go; }); window.fetch = async (...all) => { if (/\/play\/probes\.json/.test(String(all[0]?.url ?? all[0]))) await held; return own(...all); }; });
          await page.tap('.play-as');
          await page.setViewport({ width: height, height: width, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
          await page.waitForFunction(() => document.querySelector('.play-as').hidden, { timeout: PAGE_PATIENCE_MS });
          await page.evaluate(() => window.letItCome());
          await page.waitForFunction(() => window.homeHouse.playing || !document.querySelector('.play-as').disabled, { timeout: PAGE_PATIENCE_MS });
          const begun = await page.evaluate(() => Boolean(window.homeHouse.playing));
          await page.setViewport({ width, height, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
          if (begun) { failures.push(`"Play as Cassie" ${name} begins although the phone was turned on its side before everything had come: the page rests then, and the game stands still. See rests in assets/js/scene/home/handover.js.`); continue; }
          await page.waitForFunction(() => !document.querySelector('.play-as').hidden, { timeout: PAGE_PATIENCE_MS });
        }
        await (phone ? page.tap('.play-as') : page.click('.play-as'));
        try {
          await page.waitForFunction(() => Boolean(window.homeHouse.playing), { timeout: PAGE_PATIENCE_MS });
        } catch (error) {
          if (error?.name !== 'TimeoutError') throw error;
          failures.push(`A click on "Play as Cassie" ${name} does not hand her over${errors.length ? `; the page says "${errors[0]}"` : ''}. See assets/js/scene/home/handover.js.`);
          continue;
        }
        await page.evaluate(keepOthersAway);
        const told = phone ? await page.touchscreen.touchStart(90, height - 160) : await page.keyboard.down('KeyW');
        if (phone) await told.move(90, height - 230);
        const other = phone && await page.touchscreen.touchStart(130, height - 120); // the ball of the hand beside the thumb changes nothing
        const went = await page.evaluate(async (frames, far) => {
          const { me } = window.homeHouse.playing.walker;
          const from = [...me.at];
          const gone = () => Math.hypot(me.at[0] - from[0], me.at[2] - from[2]);
          for (let i = 0; i < frames && gone() < far; i++) await new Promise((done) => requestAnimationFrame(done));
          return gone();
        }, PLAYED_FRAMES, PLAYED_FAR);
        if (phone) { await other.end(); await told.end(); } else await page.keyboard.up('KeyW');
        if (went < PLAYED_FAR) failures.push(`Whoever plays Cassie ${name} tells her to go, and she does not go: ${went.toFixed(2)} m in ${PLAYED_FRAMES} frames.`);

        if (!phone) {
          const meows = await page.evaluate(() => { const { saying } = window.homeHouse.cat; saying.t = 9; window.dispatchEvent(new KeyboardEvent('keydown', { key: 'm', code: 'Semicolon', bubbles: true, cancelable: true })); return saying.t < 9; });
          if (!meows) failures.push(`Whoever plays Cassie ${name} on a French keyboard presses the key marked M, and she does not meow. See codeOf in assets/js/scene/home/play/play.js.`);
          for (const ask of PLAYED_ASKS) if (await page.evaluate(askWhileWalking, ask, PLAYED_FRAMES) < 5) failures.push(`Whoever plays Cassie ${name} asks her for ${ask.what} with the key for walking still down, and nothing comes of it. See asked in assets/js/scene/home/play/play.js.`);
          const fetched = asked.filter((path) => path.startsWith('/assets/models/home/play/')).map((path) => path.split('/').at(-1));
          for (const file of await readdir(resolve(repoRoot, 'assets/models/home/play'))) if (!fetched.includes(file)) failures.push(`assets/models/home/play/${file} is published, and "Play as Cassie" ${name} never fetches it.`);
        }
        if (!phone) {
          await page.evaluate(paints, false);
          for (const what of await page.evaluate(sitAndPutBack, 260)) failures.push(`Whoever plays Cassie ${name} ${what}. See use, act and putsBack in assets/js/scene/home/play/play.js.`);
          if (!(await page.evaluate(() => Boolean(window.homeHouse.playing)))) continue; // what comes next needs a game
          for (const what of await page.evaluate(clickAbout, 420)) failures.push(`Whoever plays Cassie ${name} ${what}. See paw and tell in assets/js/scene/home/play/play.js.`);
          for (const what of await page.evaluate(pawAtTheStoreAndWish, 260)) failures.push(`Whoever plays Cassie ${name} ${what}.`);
          const { told: says, crept, goesOn, went: walked } = await page.evaluate(goAwayAndBack, 40);
          if (!says || crept > 0.02) failures.push(`Whoever plays Cassie ${name} and puts another window in front ${says ? '' : 'is not told that the game waits, and '}finds her ${crept.toFixed(2)} m further on. See pause in assets/js/scene/home/play/play.js.`);
          else if (!goesOn || walked < PLAYED_FAR) failures.push(`Whoever comes back to Cassie ${name} and clicks "Go on" finds that ${goesOn ? 'she does not move any more' : 'the game does not go on'}. See goOn in assets/js/scene/home/play/play.js.`);
          const fall = await page.evaluate(shakeOfAFall, PLAY_FALLS[0], PLAY_NODS);
          if (fall.air < 5) failures.push(`Cassie does not go down from the roof ${name}, so where she looks in a fall was not measured.`);
          else if (fall.turns) failures.push(`Cassie falls from the roof ${name} and turns her head back and forth ${fall.turns} times. See eyes in assets/js/scene/home/play/play.js.`);

          const { early, later } = await page.evaluate(thickerInThePause, 3000, PAGE_PATIENCE_MS);
          if (early) failures.push(`Whoever pauses Cassie ${name} while more hairs grow for a closer look sees her without any until the game goes on. See thick in assets/js/scene/home/cat.js.`);
          else if (!later) failures.push(`Cassie's coat does not get any thicker ${name} within ${PAGE_PATIENCE_MS / 1000} s, so whether she puts it on in a pause was not measured. See thicken in assets/js/scene/home/cat.js.`);

          // The other cats are there some seconds after her. Two of them stand before her when the card goes, so whether they come back as they were is in the comparison.
          const others = await page.evaluate(amongOthers, PAGE_PATIENCE_MS, 420);
          if (others) failures.push(`Whoever plays Cassie ${name} ${others}. See paw in assets/js/scene/home/play/play.js, and company.js beside it.`);
          await page.evaluate(paints, true);
          await page.evaluate(morePictures, 12); // several belong to one picture of the page: her shade and her hairs are pictures of their own

          // The graphics card is taken away for a moment. The picture stands still meanwhile, so it has to be the same one afterwards.
          await page.evaluate(() => { window.homeHouse.playing.pause(); document.querySelector('.play-pause').style.opacity = 0; });
          await page.evaluate(morePictures, 2);
          await new Promise((done) => setTimeout(done, 900));
          const still = await page.screenshot({ encoding: 'base64' });
          const lost = await page.evaluate(async () => { const { renderer } = window.homeHouse; const card = renderer.getContext().getExtension('WEBGL_lose_context'); if (!card) return null; window.theCard = card; card.loseContext(); await new Promise((done) => setTimeout(done, 400)); return document.querySelector('.play-pause p').textContent; });
          if (lost !== 'One moment') failures.push(lost === null ? `The graphics card could not be taken away from Cassie ${name}, so whether she comes back from that was not tried.` : `The graphics card is gone while Cassie is played ${name}, and the page says "${lost}". See holds in assets/js/scene/home/play/play.js.`);
          else {
            await page.evaluate(() => window.theCard.restoreContext());
            try {
              await page.waitForFunction(() => document.querySelector('.play-pause p').textContent === 'Paused', { timeout: 30000 });
              await page.evaluate(morePictures, 2);
              await new Promise((done) => setTimeout(done, 900));
              const changed = await shareOfPixelsChanged(page, still, await page.screenshot({ encoding: 'base64' }));
              if (changed > PLAYED_BACK) failures.push(`The graphics card was gone for a moment while Cassie was played ${name}, and ${(changed * 100).toFixed(1)}% of the picture are not what they were, ceiling ${PLAYED_BACK * 100}%. See webglcontextrestored in assets/js/scene/home/tour.js.`);
            } catch (error) {
              if (error?.name !== 'TimeoutError') throw error;
              failures.push(`The graphics card was gone for a moment while Cassie was played ${name}, and the game does not come back within 30 s. See webglcontextrestored in assets/js/scene/home/tour.js.`);
            }
          }
          await page.evaluate(() => { const card = document.querySelector('.play-pause'); card.style.opacity = ''; card.querySelector('button').click(); });
        }
        await page.evaluate(() => { const { walker } = window.homeHouse.playing; walker.place(walker.spot(-5.8, 0, -1, 1.57, 1), 1.57); }); // into the kitchen
        if (phone) await page.tap('.play-end');
        else {
          // Esc is a pause: a browser sets the mouse free with it, and also when somebody goes to another tab, and does not say which it was.
          await page.keyboard.press('Escape');
          if (!(await page.evaluate(() => window.homeHouse.playing?.paused))) failures.push(`Esc does not pause Cassie ${name}, it ends the game or does nothing. See pause in assets/js/scene/home/play/play.js.`);
          await page.keyboard.press('Escape');
        }
        await page.waitForFunction(() => !window.homeHouse.playing && !document.querySelector('.play-dip'), { timeout: PAGE_PATIENCE_MS });
        if (await page.evaluate(() => Boolean(window.chalkedWall?.parent))) failures.push(`After "Play as Cassie" ${name} the chalk paws for the mice she has caught stay on the page's wall. See close and finish in assets/js/scene/home/play/play.js.`);
        const goesOn = await page.evaluate(() => window.homeHouse.w.here.name);
        if (goesOn !== 'kitchen') failures.push(`Whoever stops playing Cassie ${name} in the kitchen finds the page at its stop "${goesOn}". See STOP_OF in assets/js/scene/home/play/play.js.`);
        const after = await page.evaluate(readPlayedPage);
        for (const [what, was] of Object.entries(before)) if (String(after[what]) !== String(was)) failures.push(`After "Play as Cassie" ${name} the home page does not get its ${what} back: it was ${was} and is ${after[what]}. See begin and end in assets/js/scene/home/tour.js.`);
        if (!phone) {
          const keeps = await page.evaluate(() => (document.activeElement === document.body ? null : document.activeElement.textContent.trim()));
          if (keeps) failures.push(`After a click on "Play as Cassie" ${name} the button "${keeps}" has the keyboard when she is given back: the old computer in the bedroom does not hear anybody any more, and Enter begins the game again. See focus in assets/js/scene/home/handover.js.`);
          await page.setViewport({ ...PLAYED_WIDE, deviceScaleFactor: 1 });
          for (const thing of await page.evaluate(findOverGame)) failures.push(`While Cassie is played ${thing} lies over the picture. It belongs to the page: hide it under .home-playing in assets/css/home-play.css.`);
          await page.evaluate((theme) => { const select = document.querySelector('[data-theme-select]'); select.value = theme; select.dispatchEvent(new Event('change', { bubbles: true })); }, PLAYED_LETTERS);
          for (const { stop, ...size } of PLAYED_SMALL) {
            await page.setViewport({ ...size, deviceScaleFactor: 1 });
            await page.evaluate(async () => { document.body.getBoundingClientRect(); await document.fonts.ready; });
            for (const words of await page.evaluate(findButtonOnWords, stop)) failures.push(`The button "Play as Cassie" ${name} of ${size.width} x ${size.height} lies on the words ${words} in the letters of the theme ${PLAYED_LETTERS}. See .play-as in assets/css/home-house.css.`);
            if (stop !== 'house') continue;
            const pairs = await page.evaluate(findNamesOnNames);
            if (!pairs) failures.push(`The rooms have no names over the whole house ${name} of ${size.width} x ${size.height}, so whether they lie on each other was not looked at.`);
            else for (const pair of pairs) failures.push(`The rooms' names ${pair} lie on each other ${name} of ${size.width} x ${size.height} in the letters of the theme ${PLAYED_LETTERS}. See .home-rooms span in assets/css/home-house.css.`);
          }
        }
        if (errors.length) failures.push(`"Play as Cassie" ${name} throws ${errors.length} error${errors.length === 1 ? '' : 's'}, first "${errors[0]}".`);
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
}

// The plain sums of the home page's house (its ways, its camera, its pace) and of the game in it, run here without a browser. A planted fault is in
// them as it is in every file read here, which is why they are not simply imported from the disk. The library is.
async function importHouseSums(name) {
  const addresses = new Map();
  const address = async (file) => {
    if (addresses.has(file)) return addresses.get(file);
    if (file.includes('/vendor/')) return pathToFileURL(file).href;
    let code = await readFile(file, 'utf8');
    for (const other of new Set([...code.matchAll(/from "(\.\.?\/[\w./-]+\.js)"/g)].map(([, found]) => found))) code = code.replaceAll(`"${other}"`, JSON.stringify(await address(resolve(dirname(file), other).replaceAll('\\', '/'))));
    code = code.replaceAll('import.meta.url', JSON.stringify(pathToFileURL(file).href)); // from where it asks for its files
    addresses.set(file, `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
    return addresses.get(file);
  };
  return import(await address(resolve(repoRoot, 'assets/js/scene/home', name).replaceAll('\\', '/')));
}

// The cat goes from every seat to every other one, and the page is scrolled down and up at three speeds with her in it: what can be seen of her
// has to be what a cat does.
//
// The owner called her way from room to room janky on 2026-12-27. She ran at up to 15 m/s, stairs included, round corners that turned faster
// than she did, and took off and landed from one frame to the next. She is quick enough at a third of that because she needs no time where nobody
// can see her, so this also makes sure that nobody ever sees her do that.
const CAT_TOP_SPEED = 5; // m/s over the ground, a cat's easy run
const CAT_FALLS = 9.5; // m/s, down the hole in the roof
const CAT_TURNS = 700; // degrees a second: 630 when she changes her mind on the run
const CAT_SLOWEST = 20; // seconds for the longest way in the house, all of it seen: 18.8 from the bedroom to the hall
const CAT_LATE = 9.5; // seconds after the visitor until she sits where they are: 8.9 on the way down the stairs of the whole house, 2 to 5 in the rooms
const CAT_SCROLLS = [400, 1400, 6000]; // px a second: an unhurried wheel, a quick one, and somebody racing through
const CAT_FRAME = 1 / 60;
const HOUSE_WINDOWS = [{ name: '', size: [1440, 900], deep: 900 }, { name: ' on a phone', size: [393, 434], deep: 664, upright: true }]; // on a phone: the picture alone, and how far down it opens between two stops
const HOUSE_PHONE = { stays: 385, travels: 475 }; // px of scroll a stop lasts there, and the way to the next one
const HOUSE_SHARES = { sky: 0.52, house: 1, stairs: 0.5, street: 1 }; // data-share in index.html, 0.62 for the others
const HOUSE_TALL = { sky: 1.12, house: 1.9, stairs: 2 }; // heights in home-house.css, in windows, 1.75 for the others

async function checkCassieWays() {
  const [{ walkway }, { traveller }, way] = [await importHouseSums('walk.js'), await importHouseSums('travel.js'), await importHouseSums('way.js')];
  const ways = walkway();
  const names = Object.keys(ways.seats);
  const found = new Set();
  const say = (what) => { if (found.size < 8) found.add(what); };
  const apart = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
  const angle = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) * 180 / Math.PI;
  const watched = (me) => ({ at: [...me.at], turn: me.turn });
  const judge = (before, me, where) => {
    const [fast, high, turns] = [apart(me.at, before.at) / CAT_FRAME, Math.abs(me.at[1] - before.at[1]) / CAT_FRAME, angle(me.turn, before.turn) / CAT_FRAME];
    if (fast > 40) say(`is somewhere else from one moment to the next, in full sight, ${where}`);
    else if (fast > CAT_TOP_SPEED) say(`runs at ${fast.toFixed(1)} m/s ${where}, ceiling ${CAT_TOP_SPEED}`);
    if (high > CAT_FALLS) say(`goes up or down at ${high.toFixed(1)} m/s ${where}, ceiling ${CAT_FALLS}`);
    if (turns > CAT_TURNS) say(`turns at ${turns.toFixed(0)} degrees a second ${where}, ceiling ${CAT_TURNS}`);
  };

  for (const from of names) for (const to of names.filter((name) => name !== from)) {
    const { me, move, settle } = traveller(ways);
    settle(from);
    let time = 0;
    while (time < CAT_SLOWEST && !(me.seat === to && me.seated === 1)) {
      const before = watched(me);
      move(CAT_FRAME, to);
      judge(before, me, `from "${from}" to "${to}"`);
      time += CAT_FRAME;
    }
    const seat = ways.seats[to];
    if (me.seat !== to || me.seated !== 1) say(`does not get from "${from}" to "${to}" within ${CAT_SLOWEST} s`);
    else if (Math.hypot(...me.at.map((v, i) => v - seat.p[i])) > 0.001 || angle(me.turn, seat.turn) > 6) say(`does not sit on her seat at "${to}" when she comes from "${from}"`);
  }

  for (const { name: where, size: [vw, vh], deep, upright } of HOUSE_WINDOWS) for (const speed of CAT_SCROLLS) {
    let top = 0;
    const stops = way.layOut(names.map((name) => {
      const one = { name, top, height: (HOUSE_TALL[name] ?? 1.75) * vh, share: HOUSE_SHARES[name] ?? 0.62, ...(upright && { from: top, to: top + HOUSE_PHONE.stays }) };
      top += upright ? HOUSE_PHONE.stays + HOUSE_PHONE.travels : one.height;
      return one;
    }), vw, vh, upright);
    const { me, move, settle } = traveller(ways);
    settle(names[0]);
    let [scroll, target] = [0, 0];
    for (const stop of [...stops.slice(1), ...stops.slice(0, -1).reverse()]) {
      const goal = stop.from + (stop.to - stop.from) * 0.35;
      for (let since = 0, time = 0; since <= CAT_LATE && time < 60; time += CAT_FRAME) {
        target += Math.sign(goal - target) * Math.min(Math.abs(goal - target), speed * CAT_FRAME);
        scroll += (target - scroll) * (1 - Math.exp(-CAT_FRAME * 9));
        const w = way.where(stops, scroll);
        const camera = way.stand(way.lookFrom(w), 0, 0, vw, vh, way.opening(stops, target, vh, deep));
        const sees = ([x, y, z], round) => way.sees(camera, [x, y + 0.3, z], round, vw, vh);
        const before = watched(me);
        move(CAT_FRAME, w.going > 0.12 ? w.next.name : w.here.name, { hidden: ([x, y, z]) => way.hides(camera, [x, y + 0.3, z], 0.3, vw, vh) });
        // Wherever she can be seen she has come from right beside it, whether she could be seen there or not.
        if (sees(me.at, 0.1)) judge(before, me, `near "${stop.name}"${where} when the page is scrolled at ${speed} px a second`);
        if (w.here !== stop || w.going) continue;
        if (me.seat === stop.name && me.seated === 1) break;
        since += CAT_FRAME;
        if (since > CAT_LATE) say(`still does not sit at "${stop.name}"${where} ${CAT_LATE} s after a visitor who scrolls at ${speed} px a second`);
      }
    }
  }
  for (const what of found) failures.push(`On the home page the cat ${what}. See assets/js/scene/home/walk.js and travel.js.`);

  // The light she stands in was worked out along her ways, a step every so many metres. After a change of her ways it belongs to other places.
  const light = JSON.parse(await readFile(resolve(repoRoot, 'assets/models/home/cat-light.json'), 'utf8'));
  const steps = Math.ceil(ways.long / light.every) + 1;
  if (light.steps !== steps) failures.push(`The light the cat walks through (assets/models/home/cat-light.json) has ${light.steps} steps, and her ways in assets/js/scene/home/walk.js need ${steps}. Bake it again: assets/models/_source/home/tools/cat-light.sh.`);
}

// "Play as Cassie", played here without a browser: the real sums (assets/js/scene/home/play/) on the real shapes of the house and the city.
//
// A game that holds her fast in places she cannot leave and lets her jump at walls she does not reach passes every check that only asks whether nothing
// bad happens. So this asks for what is promised: every ladder
// leads up and so does the tree in the yard, a click knocks a thing over, nobody gets out of the place, and wherever a player who presses keys at
// random has got her, she gets away from there.
// Whether there is any place at all that she cannot leave, and any way out, takes minutes: ways.mjs and escapes.mjs in assets/models/_source/home/tools, after a change of the shapes.
const PLAY_FRAME = 1 / 60;
const PLAY_LADDERS_LEAST = 2; // the one in the stair well and the one in the yard
const PLAY_TREE = { at: [4.1, 0, -12.3], forks: 2.4 };
// The street, the house and the yards, from the iron gate to the last house and from the yard's far wall to the houses across the road, and the store in one of them.
const PLAY_PLACE = ([x, y, z]) => y > -1 && ((x > -18.6 && x < 23.6 && z > -17.4 && z < 12.4) || (x > -4.8 && x < 0.2 && z < 16.4 && z >= 12.4));
// Edges to run off as fast as she goes, and which way: the back and the sides of the roofs, both terraces, the wing, the yard towards its far wall, the street towards the houses across it, the gate and the last house. x, y, z, dx, dz.
const PLAY_EDGES = [[-6.5, 6.6, -7.2, 0, -1], [-4.5, 6.6, -7.2, 0, -1], [0, 6.6, -7.2, 0, -1], [2.6, 6.6, -7.2, 0, -1], [7.2, 6.6, -7.2, 0, -1], [-6.5, 6.6, -4, -1, 0], [6.4, 6.6, -4, 1, 0], [-11, 3.3, -7.4, 0, -1], [-11, 3.3, -5, -1, 0], [11, 3.3, -7.4, 0, -1], [11, 3.3, -5, 1, 0], [-5, 3, -11.4, 0, -1], [-4, 3, -12.6, 1, 0], [-6, 3, -11.4, -1, 0], [8, 0, -14.6, 0, -1], [2.6, 0, -15, 0, -1], [-6, -0.1, 6, 0, 1], [-14.6, -0.1, 7, -1, 0], [20, -0.1, 7, 1, 0]];
const PLAY_THINGS = 5; // every so many of the things that stand loose
const PLAY_TWENTY = 0.66; // so much of the way things go at sixty pictures a second they have to go at twenty: 0.89 as it is, 0.44 with a paw that only touches where it is in each picture. At thirty it is 0.87 and 0.64, too close together
const PLAY_WILD = { plays: 10, seconds: 14 };
const PLAY_BACK_IN_TAB = 40; // one picture in so many of them is one for which no time has passed. Until 2026-12-30 that broke her tail, and whoever came back had a game that hardly moved and then ended by itself
const PLAY_PAWS = 0.2; // m, nine times in ten: how far a paw may move against her body in the frame in which she takes off, lands or walks on. 0.11 as she is; 0.33 with paws that reach for the ground while she still pushes off, which looks like a flash
// Where she stands with walls close about her: behind the bush in the side yard, at the way into the store, before the desk upstairs. x, y, z, and which way she looks.
const PLAY_CORNERS = [[19.61, 0, -1.15, -1.53], [-0.34, 0.16, 12.71, -0.43], [4.89, 3.36, -3.12, 1.97]];
const PLAY_OBEYS = 0.85; // so much of the way the hand turns the view it has to go in such a corner: all of it now, one per cent of it on 2026-12-29, when the camera swung back to the free side by itself
// The ends of walls, where the view of her is lost and found again as the hand turns it once round: two columns, two gates, a corner of a room, the wing.
const PLAY_COLUMNS = [[-13.63, 0, 0.18, 0], [-3.85, 0, -0.07, 0], [15.93, 0, -1.04, 0], [8.13, 3.31, -0.42, 0], [-2.17, 3, -13.77, 0], [4.6, 0, -12.05, -2.91]];
const PLAY_LEAPS = { far: 0.4, most: 10 }; // m from one frame to the next, and how often in 36 rounds: 5 times now, 17 times when it only saw a column once that stood before it
// The counter of the store: 90 cm high, with the beam of the shop front over it. She jumps down from it in every direction, with the view of her from four sides. least: jumps down; most: so many of them in which the camera may leap.
const PLAY_COUNTER = { x: [-3.8, -3.1, -2.5], y: 1.06, z: 13.3, least: 60, most: 2 };
// Narrow tops she walks along: the wall at the back of the roof, a rail of the gallery five centimetres wide, the walls of both yards. x, y, z, and which way each of them goes.
const PLAY_WALLS = [[-2, 7, -9.29, 0], [4.2, 7, -9.29, 0], [2.25, 4.19, -4.9, Math.PI / 2], [19.83, 2.35, -4.5, Math.PI / 2], [17, 2.35, -9.08, 0], [6, 1.72, -17.22, 0], [11.5, 1.72, -17.22, 0], [-1.71, 3.35, -12.6, Math.PI / 2]];
const PLAY_BACK = { within: 2, most: 1 }; // s until she faces the way back there, and how often in 47 times she may not: never now, 41 times on 2026-12-29, when she stood still for ever or was carried over the edge
const PLAY_DRINKS = { within: 4, most: 1 }; // s until she is at the water, and how often in 48 times she may not get there, or hold her head too deep: never now
const PLAY_STANDS = { shiver: 0.003, most: 2 }; // m, and how often in 140 stops on the two flights of stairs to the roof: never now, 15 times by up to 3 cm when the step under her paws and the wall beside her took turns with her
// The place she is played in, as the game has it: its own sums on the shapes of the house and the city.
async function cassiesWorld() {
  const [{ solidOf, treesOf }, { unpack }] = await Promise.all(['play/solid.js', 'house.js'].map(importHouseSums));
  const shapes = async (name) => {
    const table = JSON.parse(await readFile(resolve(repoRoot, `assets/models/home/play/${name}.json`), 'utf8'));
    const packed = gunzipSync(await readFile(resolve(repoRoot, `assets/models/home/play/${name}.bin.gz`)));
    return { table, lists: await unpack(new Uint8Array(packed).buffer, table.corners, table.triangles) };
  };
  const both = [await shapes('house'), await shapes('city')];
  return { both, solid: solidOf(treesOf(both)) };
}
// Where she can stand beside something loose, on what it stands on, and which way she looks there, the nearest first. Not where a shelf leaves her less than 40 cm of room: she does not get up into that. On the one in the garage she has 42.
function* placesBeside(roam, solid, { at, mid }) {
  const floor = solid.floor(at.x, at.y - mid + 0.05, at.z, 0.2) ?? at.y;
  for (let far = 0.3; far < 0.9; far += 0.06) for (let k = 0; k < 12; k++) {
    const turn = (k * Math.PI) / 6;
    const spot = roam.spot(at.x - far * Math.cos(turn), floor, at.z + far * Math.sin(turn), turn, 0.05);
    if (spot && Math.abs(spot[1] - floor) < 0.3 && solid.over(spot[0], spot[1] + 0.1, spot[2], 0.6) > 0.305 && solid.sees(spot[0], spot[1] + 0.3, spot[2], at.x, at.y + 0.04, at.z)) yield [spot, turn];
  }
}
// The first of those places, or null.
const placeBeside = (roam, solid, thing) => placesBeside(roam, solid, thing).next().value ?? null;
async function checkCassiePlayed() {
  const [{ growTree, solidOf, trianglesOf }, { roamer }, { swatter }, { looseThings }, { strider }, { Skeleton }, { follower }, { bent, drinker }, { Matrix4, Object3D, Quaternion, Vector3 }] = await Promise.all(['play/solid.js', 'play/roam.js', 'play/swat.js', 'play/things.js', 'play/stride.js', 'grow.js', 'play/eye.js', 'play/drink.js'].map(importHouseSums).concat(import(pathToFileURL(resolve(repoRoot, 'assets/vendor/three/three.core.min.js')).href)));
  const { both, solid } = await cassiesWorld();
  // Chance that falls the same way every time.
  let seed = 4711;
  const chance = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  const at = (point) => point.map((v) => v.toFixed(1)).join(', ');

  // Small triangles lose their surface when places become whole numbers. Beside one of them she has to stay where she is and not turn into something that is no number.
  const speck = solidOf(growTree(trianglesOf({ span: 65535, low: [0, 0, 0], parts: [{ name: 'house', start: 0, count: 6 }], marks: [] }, { place: Uint16Array.of(0, 0, 0, 9, 0, 9, 9, 0, 0, 5, 1, 5, 5, 1, 5, 6, 1, 5), what: new Uint8Array(24), ids: Uint32Array.of(0, 1, 2, 3, 4, 5) })));
  const ball = [5.02, 1.05, 5.05];
  if (![speck.push(ball, 0.1, null, true), ...ball].every(Number.isFinite)) {
    failures.push('Whoever plays Cassie disappears beside a triangle that has no surface: the push out of it is no number. See trianglesOf in assets/js/scene/home/play/solid.js.');
    return; // every question to the solid world takes a hundred times as long from there on
  }

  // Walls are thinner than a finger. What her paw presses against one stays on this side of it, with every point it has.
  const square = (a, b, c, d) => [...a, ...b, ...c, ...a, ...c, ...d];
  const paper = new Float32Array([...square([-1, 0, 1], [1, 0, 1], [1, 0, -1], [-1, 0, -1]), ...square([-1, 0, 0], [1, 0, 0], [1, 1, 0], [-1, 1, 0])]); // a floor, and across it a wall at z 0
  for (const [kind, high, wide] of [['jar', 120, 38], ['cup', 90, 40]]) for (const speed of [0.3, 1, 2.5]) {
    const stands = new Object3D();
    stands.position.set(0, 0, wide / 1000 + 0.012);
    const loose = looseThings([{ [`loose0_${kind}_${high}_${wide}`]: stands }], solidOf(growTree({ tri: paper, kind: new Uint8Array(paper.length / 9) })), { knock() {} });
    const [thing] = loose.things;
    for (let t = 0; t < 1.5; t += PLAY_FRAME) {
      loose.touch(thing.at.clone().add(new Vector3(0, 0, thing.wide + 0.01)), 0.032, new Vector3(0, 0, -speed));
      loose.update(PLAY_FRAME);
    }
    const deepest = Math.min(...thing.dots.map((dot) => dot.clone().applyQuaternion(thing.turn).add(thing.at).z));
    if (!(deepest > 0 && thing.at.y > 0)) failures.push(`A ${kind} that Cassie's paw presses against a wall at ${speed} m/s goes into it: a point of it is ${(-deepest * 100).toFixed(1)} cm behind the wall. See goes and step in assets/js/scene/home/play/things.js.`);
  }

  // Somebody stands before each ladder, holds the key for forward and presses the one for a jump once.
  const ladders = both.flatMap(({ table }) => table.marks.filter(({ what }) => what === 'holds').map(({ corners }) => corners));
  if (ladders.length < PLAY_LADDERS_LEAST) failures.push(`Where Cassie is played there are ${ladders.length} ladders, floor ${PLAY_LADDERS_LEAST}, so whether every roof can be reached was not measured.`);
  for (const [a, b, c, d] of ladders) {
    const [along, up] = [[0, 1, 2].map((k) => b[k] - a[k]), [0, 1, 2].map((k) => d[k] - a[k])];
    const out = [along[1] * up[2] - along[2] * up[1], along[0] * up[1] - along[1] * up[0]];
    const length = Math.hypot(...out);
    const foot = [0, 1, 2].map((k) => (a[k] + b[k]) / 2);
    const roam = roamer(solid);
    const way = Math.atan2(out[1], -out[0]);
    const from = roam.spot(foot[0] + (out[0] / length) * 0.7, foot[1], foot[2] + (out[1] / length) * 0.7, way, 0.25);
    if (!from) { failures.push(`Whoever plays Cassie has no room to stand before the ladder at ${at(foot)}.`); continue; }
    roam.place(from, way);
    Object.assign(roam.told, { way, much: 1 });
    let up_ = false;
    for (let t = 0; t < 14 && !up_; t += PLAY_FRAME) {
      if (Math.abs(t - 0.15) < PLAY_FRAME / 2) roam.told.jumps = true;
      roam.move(PLAY_FRAME);
      up_ = roam.me.doing === 'walk' && roam.me.at[1] > c[1] - 0.75;
    }
    if (!up_) failures.push(`Whoever plays Cassie does not get up the ladder at ${at(foot)}: after 14 s of going at it she is at ${at(roam.me.at)}. See climb and tops in assets/js/scene/home/play/leap.js.`);
  }

  // The same at the tree in the yard, from four sides.
  let climbed = 0;
  for (const turn of [0.4, 2, 3.5, 5.1]) {
    const { at: [x, y, z], forks } = PLAY_TREE;
    const roam = roamer(solid);
    const way = Math.atan2(Math.sin(turn), -Math.cos(turn));
    const from = roam.spot(x + Math.cos(turn) * 1.1, y, z + Math.sin(turn) * 1.1, way, 0.35);
    if (!from) continue;
    roam.place(from, way);
    let up = false;
    for (let t = 0; t < 14 && !up; t += PLAY_FRAME) {
      Object.assign(roam.told, { way: Math.atan2(roam.me.at[2] - z, x - roam.me.at[0]), much: 1 });
      if (Math.abs(t - 0.15) < PLAY_FRAME / 2) roam.told.jumps = true;
      roam.move(PLAY_FRAME);
      up = roam.me.doing === 'walk' && roam.me.at[1] > forks;
    }
    if (up) climbed++;
  }
  if (climbed < 3) failures.push(`Whoever plays Cassie gets up the tree in the yard from ${climbed} of 4 sides, floor 3. See mango.py in assets/models/_source/home/play and climb in assets/js/scene/home/play/leap.js.`);

  // Nobody gets out: she runs off every edge there is, straight on and to both sides, with a jump at the edge and without.
  for (const [x, y, z, dx, dz] of PLAY_EDGES) for (const [aside, jumps] of [[0, 0.75], [0, null], [0.5, 0.75], [-0.5, 0.75]]) {
    const roam = roamer(solid);
    const way = Math.atan2(-dz, dx) + aside;
    const from = roam.spot(x, y, z, way, 0.6);
    if (!from) { failures.push(`Cassie cannot stand at ${at([x, y, z])} any more, where she sets off in this check to get out of the place.`); break; }
    roam.place(from, way);
    Object.assign(roam.told, { way, much: 1, runs: true });
    let out = null;
    for (let t = 0; t < 6 && !out; t += PLAY_FRAME) {
      if (jumps && t % jumps < PLAY_FRAME) roam.told.jumps = true;
      roam.move(PLAY_FRAME);
      if (!PLAY_PLACE(roam.me.at)) out = [...roam.me.at];
    }
    if (out) failures.push(`Whoever plays Cassie gets out of the place: running from ${at(from)} she is at ${at(out)}. Something that should hold her is too low or too near; assets/models/_source/home/tools/escapes.mjs finds every such place.`);
  }

  // One click at a thing that stands loose.
  const parts = both.map(({ table }) => {
    const byName = new Map(table.parts.map((part) => [part.name, part]));
    const place = (part) => { const own = new Matrix4(); if (part.at) own.fromArray(part.at); return part.inside ? place(byName.get(part.inside)).multiply(own) : own; };
    return Object.fromEntries(table.parts.filter(({ name }) => name.startsWith('loose')).map((part) => { const mesh = new Object3D(); place(part).decompose(mesh.position, mesh.quaternion, mesh.scale); mesh.updateMatrixWorld(true); return [part.name, mesh]; }));
  });
  // It falls over, and then one sees it from below: straight up from under it the lowest face has to look down.
  const open = [];
  for (const { table, lists: { place, ids } } of both) for (const { name, start, count } of table.parts.filter((part) => /^(loose|stands)/.test(part.name))) {
    const corner = (n) => [0, 1, 2].map((k) => (place[ids[n] * 3 + k] / 65535 - 0.5) * table.span);
    const faces = Array.from({ length: count / 3 }, (_, n) => [0, 1, 2].map((k) => corner(start + n * 3 + k)));
    const wide = Number(name.split('_').at(-1)) / 1000;
    let [met, holes] = [0, 0];
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
      const [x, z] = [((i + 0.3) * wide) / 6, ((j + 0.2) * wide) / 6];
      let [looksDown, looksUp] = [Infinity, Infinity]; // m: how high the lowest face of each kind is there
      for (const [a, b, c] of faces) {
        const area = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]);
        const [v, w] = [((x - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (z - a[2])) / area, ((b[0] - a[0]) * (z - a[2]) - (x - a[0]) * (b[2] - a[2])) / area];
        if (!(v >= 0 && w >= 0 && v + w <= 1)) continue;
        const y = a[1] + v * (b[1] - a[1]) + w * (c[1] - a[1]);
        if (area > 0) looksDown = Math.min(looksDown, y); else looksUp = Math.min(looksUp, y);
      }
      if (looksDown === Infinity && looksUp === Infinity) continue;
      met++;
      if (looksUp < looksDown - 0.006) holes++;
    }
    if (holes > met * 0.1) open.push(name);
  }
  if (open.length) failures.push(`${open.length} of the things that Cassie can knock over are open below, so one looks through them when they lie on their side: ${open.join(', ')}. Their outline has to begin in its middle, see loosen.py in assets/models/_source/home/play.`);

  const things = looseThings(parts, solid, { knock() {} });
  // What stands in a shelf she hooks out of it (checkCassieShelves), the larger ones she knocks over (checkCassieKnocks).
  const tried = things.things.filter((thing) => thing.large || placeBeside(roamer(solid), solid, thing)).filter((_, i) => i % PLAY_THINGS === 0);
  let knocked = 0;
  const ways = { 20: 0, 60: 0 }; // m, all of them together, at so many pictures a second
  for (const pictures of [20, 60]) for (const thing of tried) {
    things.tidy();
    const roam = roamer(solid);
    const swat = swatter(roam, things);
    const near = placeBeside(roam, solid, thing);
    if (!near) continue;
    roam.place(...near);
    swat.begin();
    const goal = swat.thing;
    if (!goal) continue;
    const from = goal.at.clone();
    for (let t = 0; t < 6; t += 1 / pictures) { roam.told.much = 0; swat.update(1 / pictures); roam.move(1 / pictures); things.update(1 / pictures); }
    ways[pictures] += goal.at.distanceTo(from);
    if (pictures === 60 && goal.at.distanceTo(from) > 0.09) knocked++;
  }
  if (tried.length < 8) failures.push(`Only ${tried.length} things stand loose where Cassie is played, so whether her paw knocks them over was not measured.`);
  else if (knocked < tried.length * 0.8) failures.push(`Whoever plays Cassie knocks over ${knocked} of ${tried.length} things with one click at each, floor 80%. See assets/js/scene/home/play/swat.js and things.js.`);
  else if (ways[20] < ways[60] * PLAY_TWENTY) failures.push(`At twenty pictures a second Cassie's paw goes through things: they get ${ways[20].toFixed(1)} m away in all, and ${ways[60].toFixed(1)} m at sixty. See assets/js/scene/home/play/swat.js.`);

  // Somebody presses anything for a while. From where she is then she has to get away, with a key held and a jump if need be. Until then her paws are watched.
  const bones = new Skeleton(JSON.parse(await readFile(resolve(repoRoot, 'assets/models/home/cat.json'), 'utf8')));
  const changes = [];
  const starts = [[0, 0, -2], [-5.8, 0, -1], [5.8, 3.3, -1], [10.8, 0, -1], [-10.8, 3.3, -2], [-6, 6.6, -5], [16.6, 0, -4], [-16.5, -0.1, 8], [21, -0.1, 8.5], [-1.4, 0.16, 14]];
  for (let n = 0; n < PLAY_WILD.plays; n++) {
    const roam = roamer(solid);
    const { me, told } = roam;
    const begin = roam.spot(...starts[n % starts.length], chance() * 6.283, 1);
    if (!begin) { failures.push(`Cassie cannot stand at ${at(starts[n % starts.length])} any more, where a play of her begins in this check.`); continue; }
    roam.place(begin, chance() * 6.283);
    const legs = strider({ bones }, 0.38, solid);
    const turns = Array.from({ length: bones.count }, () => new Quaternion());
    let [was, doing, picture] = [null, me.doing, 0];
    for (let t = 0, turn = 0; t < PLAY_WILD.seconds; t += PLAY_FRAME) {
      if ((turn -= PLAY_FRAME) < 0) { turn = 0.2 + chance() * 1.1; told.way = chance() * 6.283; told.much = chance() < 0.85 ? 1 : 0; told.runs = chance() < 0.4; }
      if (chance() < 0.02) told.jumps = true;
      roam.move(PLAY_FRAME);
      legs.stride(me, PLAY_FRAME, turns);
      // Somebody has had another tab in front. The browser stamps the first picture with a moment before the page noted that they are back, so for that one no time has passed.
      if (++picture % PLAY_BACK_IN_TAB === 0) { roam.move(0); legs.stride(me, 0, turns); }
      if (!turns.every((turned) => turned.toArray().every(Number.isFinite))) {
        failures.push('Whoever comes back to the tab while playing Cassie finds a game that draws one picture a second from then on: her tail is no number any more after a picture for which no time has passed. See swingTail in assets/js/scene/home/play/stride.js.');
        return; // every question to the solid world takes a hundred times as long from there on
      }
      const [cos, sin] = [Math.cos(me.turn), Math.sin(me.turn)];
      const paws = legs.paws.map(({ at: paw }) => { const [x, y, z] = [paw.x - me.at[0], paw.y - me.at[1], paw.z - me.at[2]]; return [x * cos - z * sin, y, x * sin + z * cos]; });
      if (was && me.doing !== doing) changes.push(Math.max(...paws.map((paw, i) => Math.hypot(...paw.map((v, k) => v - was[i][k])))));
      [was, doing] = [paws, me.doing];
    }
    const here = [...me.at];
    if (!here.every(Number.isFinite) || !PLAY_PLACE(here)) { failures.push(`Cassie falls out of the world: played at random from ${at(begin)} she ends at ${at(here)}.`); continue; }
    let away = 0;
    for (let k = 0; k < 24 && away < 0.7; k++) {
      const start = [...me.at];
      Object.assign(told, { way: (k * Math.PI) / 6, much: 1, runs: false });
      for (let i = 0; i < 100; i++) { if (k >= 12 && i === 12) told.jumps = true; roam.move(PLAY_FRAME); }
      away = Math.max(away, Math.hypot(me.at[0] - start[0], me.at[1] - start[1], me.at[2] - start[2]));
    }
    if (away < 0.7) failures.push(`Whoever plays Cassie has her caught at ${at(here)}: no key and no jump takes her further than ${away.toFixed(2)} m from there.`);
  }
  const jump = changes.sort((a, b) => a - b)[Math.floor(changes.length * 0.9)];
  if (changes.length < 100) failures.push(`Cassie takes off and lands only ${changes.length} times in ${PLAY_WILD.plays * PLAY_WILD.seconds} s of wild play, floor 100, so whether her paws jump was not measured.`);
  else if (jump > PLAY_PAWS) failures.push(`Whoever plays Cassie sees her paws jump: when she takes off, lands or walks on, one time in ten a paw is ${(jump * 100).toFixed(0)} cm further on in the next frame, ceiling ${PLAY_PAWS * 100} cm. See inAir in assets/js/scene/home/play/stride.js.`);

  // She stands, and the hand turns the view. Gives back how far the view went and how often the camera leapt.
  const turned = ([x, y, z, look], speed, pitch) => {
    const roam = roamer(solid);
    const view = follower(solid);
    const spot = roam.spot(x, y, z, look, 0.4);
    if (!spot) { failures.push(`Cassie cannot stand at ${at([x, y, z])} any more, where the view of her is turned in this check.`); return { went: speed * 4, leaps: 0 }; }
    roam.place(spot, look);
    view.start(roam.me);
    roam.told.much = 0;
    let [went, leaps, was] = [0, 0, null];
    for (let t = -0.5; t < 4; t += PLAY_FRAME) {
      const yaw = view.eye.yaw;
      if (t >= 0) view.turn(-speed * PLAY_FRAME, t < 0.5 ? (view.eye.pitch - pitch) * 0.15 : 0);
      roam.move(PLAY_FRAME);
      const { at: place, yaw: now } = view.update(PLAY_FRAME, roam.me, 0);
      if (t >= 0) went += Math.atan2(Math.sin(now - yaw), Math.cos(now - yaw));
      if (t > 0.7 && Math.hypot(...place.map((v, k) => v - was[k])) > PLAY_LEAPS.far) leaps++;
      was = [...place];
    }
    return { went, leaps };
  };
  for (const corner of PLAY_CORNERS) for (const speed of [1.5, -1.5]) {
    const { went } = turned(corner, speed, -0.2);
    if (went / (speed * 4) < PLAY_OBEYS) failures.push(`Whoever plays Cassie in the corner at ${at(corner.slice(0, 3))} and turns the view by ${speed * 4} rad gets ${went.toFixed(1)} of it, floor ${PLAY_OBEYS * 100}%: the camera turns back against the hand. See update in assets/js/scene/home/play/eye.js.`);
  }
  const leaps = PLAY_COLUMNS.flatMap((column) => [-0.2, -0.9, 0.4].flatMap((pitch) => [1, -1].map((side) => turned(column, (side * Math.PI) / 2, pitch).leaps))).reduce((sum, n) => sum + n, 0);
  if (leaps > PLAY_LEAPS.most) failures.push(`Whoever stands with Cassie at the end of a wall and turns the view sees the camera leap: ${leaps} times by more than ${PLAY_LEAPS.far * 100} cm in one frame, ceiling ${PLAY_LEAPS.most}. See find and settle in assets/js/scene/home/play/eye.js.`);

  // She jumps down from the counter of the store, and one looks at her from ahead, from behind or from a side.
  let [downs, leapt] = [0, 0];
  for (const x of PLAY_COUNTER.x) for (let k = 0; k < 8; k++) for (const side of [0, Math.PI / 2, -Math.PI / 2, Math.PI]) {
    const roam = roamer(solid);
    const { me, told } = roam;
    const way = (k * Math.PI) / 4 + 0.2;
    const spot = roam.spot(x, PLAY_COUNTER.y, PLAY_COUNTER.z, way, 0.1);
    if (!spot) continue;
    roam.place(spot, way);
    const view = follower(solid);
    view.start(me, way + side);
    let [flies, far, was] = [false, 0, null];
    for (let t = -0.4; t < 4 && !(flies && me.doing === 'walk'); t += PLAY_FRAME) {
      Object.assign(told, { much: t < 0 ? 0 : 1, way: view.eye.yaw - side });
      roam.move(PLAY_FRAME);
      const { at: place } = view.update(PLAY_FRAME, me, 1, roam.atEdge && me.doing === 'walk' ? roam.leaps.drop(told.way) ?? 0 : 0);
      if (me.doing === 'fly') flies = true;
      if (t > 0) far = Math.max(far, Math.hypot(...place.map((v, i) => v - was[i])));
      was = [...place];
    }
    if (!flies) continue;
    downs++;
    if (far > PLAY_LEAPS.far) leapt++;
  }
  if (downs < PLAY_COUNTER.least) failures.push(`Cassie jumps down from the counter of the store only ${downs} times, floor ${PLAY_COUNTER.least}, so whether the camera leaps then was not measured.`);
  else if (leapt > PLAY_COUNTER.most) failures.push(`Whoever jumps down from the counter of the store with Cassie sees the camera leap in ${leapt} of ${downs} jumps, ceiling ${PLAY_COUNTER.most}: it climbs behind the beam of the shop front, where it loses her. See dives in assets/js/scene/home/play/eye.js.`);

  // She goes a little way on the stairs to the roof, any way there is, and stops.
  let [stops, shivers] = [0, 0];
  for (const side of [-1, 1]) for (const x of [8.55, 8.8, 9.05]) for (let z = -4.6; z > -8.3; z -= 0.3) for (let k = 0; k < 6; k++) {
    const y = solid.floor(side * x, 6.9, z, 4);
    const way = (k * Math.PI) / 3 + 0.3;
    const roam = roamer(solid);
    const { me, told } = roam;
    const spot = y === null ? null : roam.spot(side * x, y, z, way, 0.25);
    if (!spot) continue;
    roam.place(spot, way);
    for (let t = 0; t < 1.6; t += PLAY_FRAME) { Object.assign(told, { way, much: t < 0.6 ? 1 : 0 }); roam.move(PLAY_FRAME); }
    if (me.doing !== 'walk') continue;
    stops++;
    const hips = Array.from({ length: 30 }, () => { roam.move(PLAY_FRAME); return [...me.hips.at]; });
    if (Math.hypot(...[0, 1, 2].map((q) => Math.max(...hips.map((p) => p[q])) - Math.min(...hips.map((p) => p[q])))) > PLAY_STANDS.shiver) shivers++;
  }
  if (stops < 100) failures.push(`Cassie stops only ${stops} times on the stairs to the roof, floor 100, so whether she stands still there was not measured.`);
  else if (shivers > PLAY_STANDS.most) failures.push(`Whoever plays Cassie sees her shiver: she stops ${stops} times on the stairs to the roof, and ${shivers} times her hips go on moving by more than ${PLAY_STANDS.shiver * 1000} mm, ceiling ${PLAY_STANDS.most}. See stays in assets/js/scene/home/play/roam.js.`);

  // Standing still, she is put somewhere else, as at the beginning of a game: there she is then, and not back where she stood.
  const stood = roamer(solid);
  for (const [x, y, z, way] of PLAY_CORNERS) {
    const spot = stood.spot(x, y, z, way, 0.4);
    if (!spot) continue;
    stood.place(spot, way);
    for (let t = 0; t < 1; t += PLAY_FRAME) stood.move(PLAY_FRAME);
    const off = Math.hypot(...stood.me.at.map((v, k) => v - spot[k]));
    if (off > 0.3) failures.push(`Cassie is put at ${at(spot)} and is ${off.toFixed(1)} m from there a second later: she goes back to where she stood before. See place and stays in assets/js/scene/home/play/roam.js.`);
  }

  // On the narrow top of a wall somebody presses back, while she stands there, walks or runs.
  let [asked, astray] = [0, 0];
  for (const [x, y, z, along] of PLAY_WALLS) for (const [goes, runs] of [[0, false], [0.6, false], [0.6, true]]) for (const way of [along, along + Math.PI]) {
    const roam = roamer(solid);
    const { me, told } = roam;
    const before = goes * (runs ? 2.7 : 0.8); // m she gets on meanwhile
    const spot = roam.spot(x - Math.cos(way) * before, y, z + Math.sin(way) * before, way, 0.12);
    if (!spot) continue;
    roam.place(spot, way);
    for (let t = 0; t < 0.3 + goes; t += PLAY_FRAME) { Object.assign(told, { way, much: t < 0.3 ? 0 : 1, runs }); roam.move(PLAY_FRAME); }
    asked++;
    let back = false;
    for (let t = 0; t < PLAY_BACK.within && !back && me.at[1] > y - 0.25; t += PLAY_FRAME) {
      Object.assign(told, { way: way + Math.PI, much: 1 });
      roam.move(PLAY_FRAME);
      back = me.doing === 'walk' && Math.cos(me.turn - way) < -0.85;
    }
    if (!back) astray++;
  }
  if (asked < 40) failures.push(`Cassie finds room on the tops of the walls only ${asked} times, floor 40, so whether she turns round there was not measured.`);
  else if (astray > PLAY_BACK.most) failures.push(`Whoever presses back on the narrow top of a wall does not get Cassie round: ${astray} of ${asked} times she only stands there or falls off, ceiling ${PLAY_BACK.most}. See pivots and careful in assets/js/scene/home/play/roam.js.`);

  // Somebody asks her to drink. Gives back what she does at the water a second after she has begun, or null when she does not get to it.
  const drinking = (world, all, i, [x, y, z], turn) => {
    const roam = roamer(world);
    const { me, told } = roam;
    const spot = roam.spot(x, y, z, turn, 0.3);
    if (!spot) return undefined;
    roam.place(spot, turn);
    let since = null; // s she has been drinking
    const drinks = drinker(roam, all, { lap() {} }, () => { since = 0; });
    drinks.begin(drinks.places[i]);
    for (let t = 0; t < PLAY_DRINKS.within + 1.2 && !(since > 1.2); t += PLAY_FRAME) {
      told.much = 0;
      drinks.update(PLAY_FRAME, false);
      roam.move(PLAY_FRAME);
      drinks.act();
      if (since !== null) since += PLAY_FRAME;
    }
    if (!(since > 1.2)) return null;
    // Her shoulders are right before the rim, nothing makes her lower, and her neck goes down as far as the water asks for from where her paws are.
    const { at: water } = drinks.places[i];
    const [far, sinks] = [Math.hypot(me.chest.at[0] - water[0], me.chest.at[2] - water[2]), bent(water[1] - me.chest.at[1], me.chest.at[1] - me.hips.at[1]).sink];
    return me.low < 0.005 && Math.abs(far - 0.25) < 0.04 && Math.abs(drinks.act().sink - sinks) < 0.02 ? 'well' : 'badly';
  };
  // From all round the bucket and the pan.
  let [sent, dry, wrong] = [0, 0, 0];
  for (const [i, { at: [x, y, z], over }] of both.flatMap(({ table }) => table.marks.filter(({ what }) => what === 'drinks')).entries()) for (let k = 0; k < 24; k++) {
    const [angle, away] = [(k * Math.PI) / 12, 0.5 + 0.2 * (k % 3)];
    const got = drinking(solid, both, i, [x + Math.cos(angle) * away, y - over, z + Math.sin(angle) * away], k * 2.4);
    if (got === undefined) continue;
    sent++;
    if (!got) dry++;
    else if (got === 'badly') wrong++;
  }
  // Two small worlds with a trough in them. Under a board, like the bucket under the spout of the pump, she would have to duck if she went on over the rim, and to drink she must not. And from a box she comes down with one hop, on to the edge of a slab, where her hips sink after her shoulders already stand.
  const box = (x0, x1, y0, y1, wide) => [
    ...square([x0, y1, wide], [x1, y1, wide], [x1, y1, -wide], [x0, y1, -wide]), ...square([x0, y0, -wide], [x1, y0, -wide], [x1, y0, wide], [x0, y0, wide]),
    ...square([x0, y0, wide], [x1, y0, wide], [x1, y1, wide], [x0, y1, wide]), ...square([x1, y0, -wide], [x0, y0, -wide], [x0, y1, -wide], [x1, y1, -wide]),
    ...square([x1, y0, wide], [x1, y0, -wide], [x1, y1, -wide], [x1, y1, wide]), ...square([x0, y0, -wide], [x0, y0, wide], [x0, y1, wide], [x0, y1, -wide])
  ];
  const ground = square([-3, 0, 3], [3, 0, 3], [3, 0, -3], [-3, 0, -3]);
  for (const [where, boxes, water, from] of [
    ['under a board', [box(-0.15, 0.15, 0, 0.25, 0.15), box(-0.6, 0.6, 0.62, 0.64, 0.6)], 0.22, [-1, 0, 0]],
    ['on a slab, coming down from a box', [box(-0.4, 0.4, 0, 0.1, 0.5), box(-0.15, 0.15, 0.1, 0.32, 0.15), box(-1.9, -1.1, 0, 0.6, 0.4)], 0.3, [-1.5, 0.6, 0]]
  ]) {
    const tri = new Float32Array([...ground, ...boxes.flat()]);
    const got = drinking(solidOf(growTree({ tri, kind: new Uint8Array(tri.length / 9) })), [{ table: { marks: [{ what: 'drinks', at: [0, water, 0], over: water }] } }], 0, from, 0);
    if (got !== 'well') failures.push(`Whoever has Cassie drink at a trough ${where} sees ${got ? 'her hold her head too deep, too high or beside it' : 'that she never gets to it'}. See act and update in assets/js/scene/home/play/drink.js, atWater and duck in roam.js.`);
  }
  if (sent < 40) failures.push(`Cassie finds room round the water only ${sent} times, floor 40, so whether she drinks was not measured.`);
  if (dry > PLAY_DRINKS.most) failures.push(`Whoever asks Cassie to drink sees her do something else: ${dry} of ${sent} times she is not at the water after ${PLAY_DRINKS.within} s, ceiling ${PLAY_DRINKS.most}. See update in assets/js/scene/home/play/drink.js.`);
  if (wrong > PLAY_DRINKS.most) failures.push(`Whoever watches Cassie drink sees her hold her head too deep or too high: ${wrong} of ${sent} times, ceiling ${PLAY_DRINKS.most}. See act in assets/js/scene/home/play/drink.js.`);
}

// What she does in places where only a straight way in the middle had ever been tried: beside the banister, at the foot of a wall, behind a bed. Six pairs of
// eyes found these on 2026-12-30, after every check above had passed.
const PLAY_STAIR = { x: -9.1, from: -5, to: -5.45, up: Math.PI / 2 }; // the stairs to the roof on the left, close by their wall: two steps of them, a start on every centimetre
const PLAY_SETS_OFF = { within: 1.2, far: 0.4 }; // s, m. At one start in 45 she never got away, the edge of the step after the next one before her forehead
const PLAY_LEGS = 0.42; // m a paw may be over the floor under its end of her on the way down: 0.34 now, 0.78 when a hind leg stood up over her back
const PLAY_HANGS = [[3.57, 0, -16.42, 1.59], [-5.9, 6.6, -0.24, 2.07], [0.6, 0, -16.4, 1.57], [-8.82, 3.3, -1.01, 1.57]]; // under an edge she pulls herself up to, and which way she looks: the yard's wall, the pavilion on the roof, the terrace
const PLAY_HEAD = 3; // pictures in which her head may be inside of what she hangs on, of 33: none now, up to 15 with her back to it
const PLAY_FRONTS = [[13.5, -1.2], [-13.5, -1.95], [6.5, -1.95], [-12.5, -2.35], [-6.88, -1.92], [-6.8, -1.92]]; // where on the road she sets off towards the shops across it, and which way
const PLAY_LEDGES = { most: 3 }; // of the 24 jumps to the bedroom's window sill, how many may end in climbing up and slipping off again: one now, six when she turned her nose to the pane
const PLAY_FLIGHTS = [[0.92, 1.47, -5.55, -Math.PI / 2, 0], [1.4, 1.1, -5.55, -Math.PI / 2, 0], [5, 2.88, -2.13, 0.32, 3], [-7.73, 6.18, -3.65, 4.57, 3], [13.1, 2.88, -1.32, 5.13, 3], [-2.09, 3.12, -5.7, -1.0708, 0], [-2.15, 3.12, -5.7, -1.0708, 0]]; // x, y, z, which way, and how many jumps on it: off the stairs between two bars of the banister, and from the top of a shelf up against the ceiling
const PLAY_AIR = 0.35; // s she may be in the air without moving: 0.55 when only her shoulders, her hips and her head felt what they flew against, up to 2.35 when a ceiling did not press her down
const PLAY_RAILINGS = [[-1.6, 2.22, -5.23, 2.49, true], [-7.86, 2.82, -0.25, 4.54, false], [13.04, 2.91, -0.29, 4.91, true], [-4.06, 2.87, -0.13, 5.48, true]]; // railings she jumps off: x, y, z, which way, and whether she runs
const PLAY_BELLY = { deep: 0.04, most: 3, least: 60 }; // m her middle may be in the railing, and in how many pictures of one jump: none now, 11 to 19 when only her shoulders, her hips and her head felt what they flew against; pictures in the air on all of these jumps together that there have to be at least
const PLAY_FLOWN = 100; // pictures in the air on all of these flights together that there have to be at least, or nothing was measured: 177 now
// Four more pairs of eyes, a few hours later on the same day, looked at what had been mended until then.
const PLAY_LOW = [[6.62, 0.9, -3.17, 0], [10.47, 0.82, -3.48, 0], [9.22, 4.22, -4.47, 5.11], [-4.83, 8.56, -0.51, 5.5]]; // edges she walks down over although something stands a step behind them: x, y, z, which way
const PLAY_BUMPS = [[13.48, -0.1, 10.03, 1.59, 22], [6.48, 0, -11.22, 4.22, 33], [-7.52, 0, 0.28, 0.91, 35], [8.73, 0, -0.97, 0.35, 37], [6.98, 6.6, -0.22, 1.37, 31]]; // where a jump on the run ends under something: x, y, z, which way, and in which picture she jumps. She stayed in the air at one height for 1.3 to 3.5 s
const PLAY_POLES = { x: [11.05, 11.15, 11.25, 12.85, 13], z: [-9.6, -9.55], middle: 12.03 }; // beside the ladder behind the house. Before, one jump in eight at its side ended with her holding on to a pole for good
const PLAY_ROOTS = [[2.93, -12.05, 0.14, 30], [2.94, -11.97, 0.21, 42], [2.75, -11.93, 0.21, 48], [3.18, -11.49, 0.7, 48], [4.29, -11.13, 1.82, 54], [4.74, -11.12, 2.16, 48], [4.67, -13.33, 4.19, 42], [4.67, -13.33, 4.19, 60]]; // x, z and which way she goes to the tree, and after how many pictures on it she is told to go back down: over a root, where she came down with her shoulders in the wood and stayed, 28 times in 1080
const PLAY_RUNUPS = [[-10, 3.3, -6, 0.52, 18], [10.5, 3.3, -5.6, 3.14, 18], [-2, 0, 1.5, 2.09, 18], [3, 0, -1, 1.05, 30], [8.7, 0, -1, 1.57, 18], [6, -0.1, 7, 4.71, 18], [2, 0, -14, 4.71, 30]]; // jumps on the run: x, y, z, which way, and in which picture she jumps
const PLAY_TWITCH = { hips: 0.09, paw: 0.19 }; // m her hips may sink, and a paw may go beside her, from one picture to the next: 0.05 and 0.17 now, 0.15 and 0.28 when she crouched for a jump on the run all at once and a paw went wherever it was meant for
const PLAY_TAIL = 0.10; // m the tip of her tail may move beside her from one picture to the next on the stairs: 0.04 now, 0.22 when the tail bent against the steps
// On 2026-12-30 she shook her head in every fall, as if she were afraid of the ground. She looked at a place right under her own nose, and every turn of her head put it on the other side: back and forth in 34 of 34 falls.
const PLAY_FALLS = [[1.35, 6.94, -9.18, 1.84], [8.36, 6.5, 0.68, 4.58], [-9.12, 3.17, 0.78, 5.66], [-5.02, 6.3, -14.26, 6.06], [2.51, 3.3, -6.38, 3.08], [1.04, 3.3, -6.91, 5.63]]; // edges, high and low: x, y, z, which way
const PLAY_NODS = 8; // degrees her head has to go one way before it counts that it goes the other
// The same day her shadow swung about and was gone in places. It fell away from all lamps together, and between two of them that way turned at 100 to 280 degrees a second, or came from below. Where she walks, at 1.2 m/s, and how her shadow has to be there.
const PLAY_WALKS = [[[-13, 0.43, 8], [19, 0.43, 8]], [[-13, 0.58, 11.4], [19, 0.58, 11.4]], [[-12, 0.43, 2], [13, 0.43, 2]], [[-1, 0.43, -12.5], [12, 0.43, -12.5]], [[-6, 0.43, -1.5], [6, 0.43, -1.5]]];
const PLAY_SHADOW = { turns: 95, steep: 0.2, there: 0.75 }; // degrees a second it may turn while one sees it (right under a lamp 75), how high its lamp stands at least, as a sine, and for how much of the way it is to be seen (84 to 92 % now)
async function checkCassieMoves() {
  const [{ roamer }, { strider }, { Skeleton }, { drinker }, { Quaternion }] = await Promise.all(['play/roam.js', 'play/stride.js', 'grow.js', 'play/drink.js'].map(importHouseSums).concat(import(pathToFileURL(resolve(repoRoot, 'assets/vendor/three/three.core.min.js')).href)));
  const { both, solid } = await cassiesWorld();
  const bones = new Skeleton(JSON.parse(await readFile(resolve(repoRoot, 'assets/models/home/cat.json'), 'utf8')));
  const at = (point) => point.map((v) => v.toFixed(1)).join(', ');
  // Puts her there. Where there is no room any more nothing is measured, and that is a failure as well.
  const stands = (x, y, z, turn, far = 0.25) => {
    const roam = roamer(solid);
    const spot = roam.spot(x, y, z, turn, far);
    if (!spot) { failures.push(`Cassie cannot stand at ${at([x, y, z])} any more, where this check watches how she moves.`); return null; }
    roam.place(spot, turn);
    return roam;
  };
  const goes = (roam, way, more = {}) => { Object.assign(roam.told, { way, much: 1, runs: false, ...more }); roam.move(PLAY_FRAME); };
  const drawn = () => ({ legs: strider({ bones }, 0.38, solid), turns: Array.from({ length: bones.count }, () => new Quaternion()) });

  // She stands somewhere on a stair, and somebody goes on.
  let [starts, stuck] = [0, 0];
  for (let z = PLAY_STAIR.from; z > PLAY_STAIR.to; z -= 0.01) {
    const roam = roamer(solid);
    const { me, told } = roam;
    roam.place([PLAY_STAIR.x, solid.floor(PLAY_STAIR.x, 6.9, z, 4) ?? 0, z], PLAY_STAIR.up);
    for (let t = 0; t < 0.4; t += PLAY_FRAME) { told.much = 0; roam.move(PLAY_FRAME); }
    const from = [...me.at];
    const gone = () => Math.hypot(me.at[0] - from[0], me.at[2] - from[2]) > PLAY_SETS_OFF.far;
    for (let t = 0; t < PLAY_SETS_OFF.within && !gone(); t += PLAY_FRAME) goes(roam, PLAY_STAIR.up);
    starts++;
    if (!gone()) stuck++;
  }
  if (starts < 40) failures.push(`Cassie sets off only ${starts} times on the stairs to the roof, floor 40, so whether she can was not measured.`);
  else if (stuck) failures.push(`Cassie stands on a stair and somebody goes on, but from ${stuck} of ${starts} places she does not set off. See headOut in assets/js/scene/home/play/roam.js.`);

  // Up the stairs in the courtyard, held to one side or the other: the banister and the wall lead her on.
  let [sides, arrived] = [0, 0];
  for (const off of [-35, -25, -15, 15, 25, 35]) for (const runs of [false, true]) {
    const roam = stands(2.9, 0, -5.6, Math.PI);
    if (!roam) break;
    for (let t = 0; t < 8 && roam.me.at[1] < 1.3; t += PLAY_FRAME) goes(roam, Math.PI + (off * Math.PI) / 180, { runs });
    sides++;
    if (roam.me.at[1] >= 1.3) arrived++;
  }
  if (arrived < sides) failures.push(`Whoever goes up the courtyard's stairs a little to one side gets ${arrived} of ${sides} times to the landing: Cassie stays standing beside the banister or the wall. See round in assets/js/scene/home/play/roam.js.`);

  // Down the stairs, walking and running, seen from the side.
  let [highest, whips] = [0, 0];
  for (const [x, y, z, turn] of [[-8.75, 6.6, -8.7, -Math.PI / 2], [-2.7, 3.3, -5.6, 0]]) for (const runs of [false, true]) {
    const roam = stands(x, y, z, turn, 0.5);
    if (!roam) continue;
    const { me } = roam;
    const { legs, turns } = drawn();
    let last = null;
    for (let t = 0; t < 2.5; t += PLAY_FRAME) {
      goes(roam, turn, { runs });
      bones.solve(turns, bones.poses.stand.sizes, legs.stride(me, PLAY_FRAME, turns));
      if (me.doing === 'walk') highest = Math.max(highest, ...legs.paws.map((paw, i) => paw.at.y - (i % 2 === 0 ? me.hips : me.chest).at[1]));
      const tip = Array.from(bones.world[bones.at.tail6].elements).slice(12, 15).map((v) => v * 0.38);
      if (last && t > 0.3) whips = Math.max(whips, Math.hypot(...tip.map((v, k) => v - last[k])));
      last = tip;
    }
  }
  if (whips > PLAY_TAIL) failures.push(`On the way down the stairs the tip of Cassie's tail jumps ${(whips * 100).toFixed(0)} cm from one picture to the next, ceiling ${PLAY_TAIL * 100} cm. See swings and TAIL in assets/js/scene/home/play/stride.js.`);
  if (highest > PLAY_LEGS) failures.push(`On the way down the stairs one of Cassie's paws is ${(highest * 100).toFixed(0)} cm over the step under her, ceiling ${PLAY_LEGS * 100} cm: it stands up over her back. See stepOn in assets/js/scene/home/play/stride.js.`);

  // She sits on her bed already when somebody has her nap there: she gets up first, or she would sleep sitting.
  const sits = stands(8, 0, -13.5, 0);
  if (sits) {
    const { me, told } = sits;
    for (let t = 0; t < 7; t += PLAY_FRAME) { told.much = 0; sits.move(PLAY_FRAME); }
    const sat = me.seated;
    told.stays = { turn: 1 };
    let least = 1;
    for (let t = 0; t < 2.5; t += PLAY_FRAME) { told.much = 0; sits.move(PLAY_FRAME); least = Math.min(least, me.seated); }
    if (sat < 1 || me.seated < 1) failures.push('Cassie does not sit down in the yard when nobody presses anything, so whether she gets up for a nap was not measured. See SITS_AFTER in assets/js/scene/home/play/roam.js.');
    else if (least > 0) failures.push('Whoever has Cassie nap where she already sits sees her go on sitting there. See stayed in assets/js/scene/home/play/roam.js.');
  }

  // Up to an edge over her head: until she is over it her head stays before the wall.
  for (const [x, y, z, turn] of PLAY_HANGS) {
    const roam = stands(x, y, z, turn, 0.1);
    if (!roam) continue;
    const { me, told } = roam;
    const { legs, turns } = drawn();
    let [hangs, inside] = [0, 0];
    for (let i = 0; i < 150; i++) {
      told.much = 0;
      if (i === 6) told.jumps = true;
      roam.move(PLAY_FRAME);
      bones.solve(turns, bones.poses.stand.sizes, legs.stride(me, PLAY_FRAME, turns));
      if (me.doing !== 'hang') continue;
      const [cos, sin] = [Math.cos(me.turn), Math.sin(me.turn)];
      const [neck, head] = ['neck', 'head'].map((name) => { const e = bones.world[bones.at[name]].elements; return [me.at[0] + 0.38 * (e[12] * cos + e[14] * sin), me.at[1] + 0.38 * e[13], me.at[2] + 0.38 * (e[14] * cos - e[12] * sin)]; });
      const long = Math.hypot(...head.map((v, k) => v - neck[k]));
      hangs++;
      if (!solid.sees(...neck, ...head.map((v, k) => v + ((v - neck[k]) / long) * 0.04))) inside++;
    }
    if (hangs < 20) failures.push(`Cassie does not pull herself up at ${at([x, y, z])} any more, so whether her head goes into the wall there was not measured.`);
    else if (inside > PLAY_HEAD) failures.push(`Where Cassie pulls herself up at ${at([x, y, z])} her head is in the wall in ${inside} of ${hangs} pictures, ceiling ${PLAY_HEAD}. See GRIP and goes in assets/js/scene/home/play/leap.js, upright in stride.js.`);
  }

  // Up the tree from twelve sides. The trunk is round its middle: whatever of her is nearer to that than the bark before it is in the wood.
  let [climbs, inWood] = [0, 0];
  for (let k = 0; k < 12; k++) {
    const [cx, , cz] = PLAY_TREE.at;
    const turn = (k * Math.PI) / 6;
    const roam = roamer(solid);
    const spot = roam.spot(cx - Math.cos(turn) * 1.3, 0, cz + Math.sin(turn) * 1.3, turn, 0.3);
    if (!spot || spot[1] > 0.3) continue;
    roam.place(spot, turn);
    const { me, told } = roam;
    const deep = ({ at: [x, y, z] }, high) => {
      const [dx, dz] = [x - cx, z - cz];
      const far = Math.hypot(dx, dz) || 0.001;
      const bark = solid.ray(cx + dx / far, y + high, cz + dz / far, -dx / far, 0, -dz / far, 1);
      return bark ? 1 - bark.t - far : -1;
    };
    let [up, pictures] = [false, 0];
    for (let i = 0; i < 420 && !(up && me.doing === 'walk'); i++) {
      if (i === 18) told.jumps = true;
      goes(roam, turn, { forth: 1 });
      if (me.doing !== 'climb' && me.doing !== 'hang') continue;
      up = true;
      const most = Math.max(deep(me.hips, 0.3), deep(me.chest, 0.28));
      if (me.at[1] < 2.1 && most > 0.02 && most < 0.3) pictures++;
    }
    if (up) climbs++;
    if (pictures > 6) inWood++;
  }
  if (climbs < 8) failures.push(`Cassie gets on to the tree in the yard from ${climbs} of 12 sides, floor 8, so whether she goes into its trunk was not measured.`);
  else if (inWood > 1) failures.push(`Climbing the tree in the yard Cassie disappears in its trunk: ${inWood} of ${climbs} times for more than a tenth of a second, ceiling 1. See hook in assets/js/scene/home/play/leap.js.`);

  // And down again with the key for back. At its foot she hops off and goes, over its roots as well.
  let [descents, stays] = [0, 0];
  for (const [x, z, turn, long] of PLAY_ROOTS) {
    const roam = stands(x, 0.4, z, turn, 0.3);
    if (!roam) continue;
    const { me, told } = roam;
    for (let [i, climbed] = [0, 0]; i < 240 && climbed < long; i++) {
      if (i === 18) told.jumps = true;
      goes(roam, turn, { forth: 1 });
      if (me.doing === 'climb') climbed++;
    }
    if (me.doing !== 'climb') continue;
    descents++;
    let away = false;
    for (let t = 0; t < 5 && !away; t += PLAY_FRAME) {
      goes(roam, turn + Math.PI, { forth: -1 });
      away = Math.hypot(me.at[0] - PLAY_TREE.at[0], me.at[2] - PLAY_TREE.at[2]) > 1.2;
    }
    if (!away) stays++;
  }
  if (descents < 6) failures.push(`Cassie climbs down the tree in the yard only ${descents} of ${PLAY_ROOTS.length} times, floor 6, so whether she gets away from it was not measured.`);
  else if (stays) failures.push(`Whoever has Cassie climb down the tree in the yard sees her stay at its foot: ${stays} of ${descents} times she is not away after five seconds. See climb in assets/js/scene/home/play/leap.js.`);

  // A ladder is climbed from its front. Whoever jumps at the side of it comes down again and walks on.
  let [tries, clings] = [0, 0];
  for (const x of PLAY_POLES.x) for (const z of PLAY_POLES.z) for (const aside of [-0.1, 0, 0.1]) {
    const way = (x < PLAY_POLES.middle ? 0 : Math.PI) + aside;
    const roam = roamer(solid);
    const spot = roam.spot(x, 0, z, way, 0.03);
    if (!spot) continue;
    roam.place(spot, way);
    let pictures = 0;
    for (let i = 0; i < 300; i++) {
      if (i === 6) roam.told.jumps = true;
      goes(roam, way, { forth: 1 });
      if (roam.me.doing === 'climb' && roam.me.at[1] < 0.8) pictures++;
    }
    tries++;
    if (pictures > 150) clings++;
  }
  if (tries < 20) failures.push(`Cassie finds room beside the ladder behind the house only ${tries} of 30 times, floor 20, so whether she gets away from its side was not measured.`);
  else if (clings) failures.push(`Whoever has Cassie jump at the side of the ladder behind the house sees her hold on to it at its foot and go neither up nor down, ${clings} of ${tries} times. See trunk, catches and climb in assets/js/scene/home/play/leap.js.`);

  // Along the bed in the courtyard with one key held. Between its head and the wall there is no room for her.
  let dives = 0;
  for (const x of [0.9, 1.2, 1.5, 1.8]) for (const [z, way] of [[-1.4, 0], [-1.2, 0.2], [-1.5, -0.2]]) {
    const roam = stands(x, 0.42, z, way);
    if (!roam) continue;
    let [flights, was] = [0, 'walk'];
    for (let t = 0; t < 5; t += PLAY_FRAME) { goes(roam, way); if (roam.me.doing === 'fly' && was !== 'fly') flights++; was = roam.me.doing; }
    dives = Math.max(dives, flights);
  }
  if (dives > 2) failures.push(`Walking along the bed in the courtyard Cassie dives behind its head and comes up again, ${dives} times in five seconds, ceiling 2. See FITS in assets/js/scene/home/play/leap.js.`);

  // Down over an edge although something stands a step behind it: a slot is only what she would not come out of again.
  for (const [x, y, z, way] of PLAY_LOW) {
    const roam = stands(x, y, z, way, 0.15);
    if (!roam) continue;
    const high = roam.me.at[1];
    for (let t = 0; t < 5 && roam.me.at[1] > high - 0.35; t += PLAY_FRAME) goes(roam, way);
    if (roam.me.at[1] > high - 0.35) failures.push(`Whoever has Cassie go down at ${at([x, y, z])} sees her stand at the edge: with the key held for five seconds she is still up there. See drop in assets/js/scene/home/play/leap.js.`);
  }

  // From the bed on to the window sill, with the key held on. How often her height turns round within three seconds while she stays on one spot.
  const restless = (film) => {
    let worst = 0;
    for (let first = 0; first + 180 <= film.length; first += 15) {
      const part = film.slice(first, first + 180);
      const wide = (k) => Math.max(...part.map((p) => p[k])) - Math.min(...part.map((p) => p[k]));
      if (wide(0) > 0.55 || wide(2) > 0.55) continue;
      let [turned, side, last] = [0, 0, part[0][1]];
      for (const [, y] of part) {
        const next = y > last + 0.09 ? 1 : y < last - 0.09 ? -1 : 0;
        if (next && next !== side) { if (side) turned++; side = next; }
        if (next || (side > 0 && y > last) || (side < 0 && y < last)) last = y;
      }
      worst = Math.max(worst, turned);
    }
    return worst;
  };
  let [sills, scrabbles] = [0, 0];
  for (const x of [6.9, 7.1, 7.3, 7.5, 7.7]) for (const z of [-1.7, -2, -2.3]) for (const way of [1.4, 1.57, 1.74]) {
    const roam = stands(x, 3.87, z, way, 0.8);
    if (!roam) continue;
    const film = [];
    for (let i = 0; i < 330; i++) { if (i === 15) roam.told.jumps = true; goes(roam, way); film.push([...roam.me.at]); }
    if (!film.some(([, y, deep]) => y > 4.2 && deep < -3.4)) continue;
    sills++;
    if (restless(film) >= 3) scrabbles++;
  }
  if (sills < 15) failures.push(`Cassie gets on to the bedroom's window sill only ${sills} times, floor 15, so whether she stays there was not measured.`);
  else if (scrabbles > PLAY_LEDGES.most) failures.push(`Whoever has Cassie jump to the bedroom's window sill and holds the key sees her slip off and climb up again: ${scrabbles} of ${sills} times, ceiling ${PLAY_LEDGES.most}. See cramped in assets/js/scene/home/play/roam.js.`);

  // Across the road and on against the shops. After seven seconds nobody gets any further, and her legs have to know it.
  for (const [x, way] of PLAY_FRONTS) {
    const roam = stands(x, -0.1, 8.5, way, 0.4);
    if (!roam) continue;
    const { me } = roam;
    let [path, last] = [0, [...me.chest.at]];
    for (let t = 0; t < 10; t += PLAY_FRAME) {
      goes(roam, way, { runs: true });
      if (t > 7) path += Math.hypot(me.chest.at[0] - last[0], me.chest.at[2] - last[2]);
      last = [...me.chest.at];
    }
    if (path > 0.1 || me.speed > 0.1) failures.push(`Pressed on against the shops at ${at(me.at)} Cassie runs on the spot: ${me.speed.toFixed(1)} m/s after ten seconds, and her shoulders have gone ${(path * 100).toFixed(0)} cm to and fro in the last three. See stays and turns in assets/js/scene/home/play/roam.js.`);
  }

  // Seen picture by picture nothing of her twitches when she jumps on the run: not her hips, which go down for it, and not her paws, whose places change under them.
  let [sinks, swings] = [0, 0];
  for (const [x, y, z, way, jump] of PLAY_RUNUPS) {
    const roam = stands(x, y, z, way, 0.4);
    if (!roam) continue;
    const { me, told } = roam;
    const { legs, turns } = drawn();
    let last = null;
    for (let i = 0; i < 90; i++) {
      if (i === jump) told.jumps = true;
      goes(roam, way, { runs: true });
      bones.solve(turns, bones.poses.stand.sizes, legs.stride(me, PLAY_FRAME, turns));
      const now = ['root', 'handL', 'handR', 'footL', 'footR'].map((name) => Array.from(bones.world[bones.at[name]].elements).slice(12, 15).map((v) => v * 0.38));
      if (last && i > 5) {
        sinks = Math.max(sinks, last[0][1] - now[0][1]);
        swings = Math.max(swings, ...now.slice(1).map((paw, k) => Math.hypot(...paw.map((v, j) => v - last[k + 1][j]))));
      }
      last = now;
    }
  }
  if (sinks > PLAY_TWITCH.hips) failures.push(`When Cassie jumps on the run her hips drop ${(sinks * 100).toFixed(0)} cm from one picture to the next, ceiling ${PLAY_TWITCH.hips * 100} cm. See SINKS in assets/js/scene/home/play/leap.js.`);
  if (swings > PLAY_TWITCH.paw) failures.push(`When Cassie jumps on the run one of her paws jumps ${(swings * 100).toFixed(0)} cm from one picture to the next, ceiling ${PLAY_TWITCH.paw * 100} cm. See SWINGS in assets/js/scene/home/play/stride.js.`);

  // In the air she never stops.
  let flown = 0;
  for (const [x, y, z, way, jumps] of PLAY_FLIGHTS) {
    const roam = stands(x, y, z, way, 0.1);
    if (!roam) continue;
    const { me, told } = roam;
    let [still, longest, last] = [0, 0, [...me.at]];
    for (let i = 0; i < 210; i++) {
      if ([36, 108, 168].slice(0, jumps).includes(i)) told.jumps = true;
      goes(roam, way);
      if (me.doing === 'fly') flown++;
      still = me.doing === 'fly' && Math.hypot(...me.at.map((v, k) => v - last[k])) < 0.004 ? still + PLAY_FRAME : 0;
      longest = Math.max(longest, still);
      last = [...me.at];
    }
    if (longest > PLAY_AIR) failures.push(`From ${at([x, y, z])} Cassie flies against something and hangs in the air for ${longest.toFixed(2)} s, ceiling ${PLAY_AIR} s. See fly and wayOut in assets/js/scene/home/play/leap.js.`);
  }
  if (flown < PLAY_FLOWN) failures.push(`On the flights of this check Cassie is in the air in only ${flown} pictures, floor ${PLAY_FLOWN}, so whether she hangs there was not measured.`);

  // And her belly stays out of what she jumps off.
  let leapt = 0;
  for (const [x, y, z, way, runs] of PLAY_RAILINGS) {
    const roam = stands(x, y, z, way, 0.1);
    if (!roam) continue;
    const { me, told } = roam;
    let inside = 0;
    for (let i = 0; i < 80; i++) {
      if (i === 20) told.jumps = true;
      goes(roam, way, { runs });
      if (me.doing !== 'fly') continue;
      leapt++;
      const middle = [0, 1, 2].map((k) => (me.chest.at[k] + me.hips.at[k]) / 2 + (k === 1 ? 0.275 : 0));
      if (solid.push(middle, 0.088) > PLAY_BELLY.deep) inside++;
    }
    if (inside > PLAY_BELLY.most) failures.push(`Cassie jumps off a railing at ${at([x, y, z])} and her belly goes through it for ${inside} pictures, ceiling ${PLAY_BELLY.most}. See fly in assets/js/scene/home/play/leap.js.`);
  }
  if (leapt < PLAY_BELLY.least) failures.push(`Jumping off railings Cassie is in the air in only ${leapt} pictures, floor ${PLAY_BELLY.least}, so whether her belly goes through them was not measured.`);

  // Nor does she stay at one height there, sliding along under something or in the floor.
  for (const [x, y, z, way, jump] of PLAY_BUMPS) {
    const roam = stands(x, y, z, way, 0.3);
    if (!roam) continue;
    const { me, told } = roam;
    let [level, longest, height] = [0, 0, me.at[1]];
    for (let i = 0; i < 260; i++) {
      if (i === jump) told.jumps = true;
      goes(roam, way, { runs: true });
      if (me.doing !== 'fly' || Math.abs(me.at[1] - height) > 0.035) [level, height] = [0, me.at[1]];
      else level += PLAY_FRAME;
      longest = Math.max(longest, level);
    }
    if (longest > PLAY_AIR) failures.push(`Running from ${at([x, y, z])} Cassie jumps against something and stays in the air for ${longest.toFixed(2)} s, neither higher nor lower, ceiling ${PLAY_AIR} s. See fly and keeps in assets/js/scene/home/play/leap.js.`);
  }

  // She falls, and looks at the place where she will come down. Her head goes there once and does not swing.
  const { looksDown } = await importHouseSums('play/leap.js');
  const wrapped = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));
  let [falls, shakes, lowest] = [0, 0, 0];
  for (const [x, y, z, turn] of PLAY_FALLS) {
    const roam = stands(x, y, z, turn);
    if (!roam) break;
    const { me, told } = roam;
    let [air, way, low, high, turns] = [0, 0, 0, 0, 0];
    for (let i = 0; i < 200 && !(air && !['fly', 'land'].includes(me.doing)); i++) {
      if (i === 14) told.jumps = true;
      goes(roam, turn);
      if (!['gather', 'push', 'fly'].includes(me.doing)) continue;
      if (me.doing === 'fly') air++;
      const [to, down] = looksDown(me);
      const aside = (wrapped(to - me.turn) * 180) / Math.PI;
      lowest = Math.min(lowest, down);
      if (way >= 0 && high - aside > PLAY_NODS) { if (way > 0) turns++; [way, low] = [-1, aside]; } else if (way <= 0 && aside - low > PLAY_NODS) { if (way < 0) turns++; [way, high] = [1, aside]; }
      if (way >= 0) high = Math.max(high, aside);
      if (way <= 0) low = Math.min(low, aside);
    }
    if (air < 12) continue;
    falls++;
    if (turns) shakes++;
  }
  if (falls < 5) failures.push(`Cassie goes down from only ${falls} of ${PLAY_FALLS.length} edges, floor 5, so where she looks in a fall was not measured.`);
  else if (shakes) failures.push(`In ${shakes} of ${falls} falls Cassie turns her head back and forth, as if she did not know where she comes down. See looksDown in assets/js/scene/home/play/leap.js.`);
  else if (lowest > -0.6) failures.push(`Cassie falls seven metres and never looks further down than ${((-lowest * 180) / Math.PI).toFixed(0)} degrees, floor 35. See looksDown in assets/js/scene/home/play/leap.js.`);

  // One lamp throws her shadow, a real one that she can see.
  const { lampOverHer } = await importHouseSums('play/shadow.js');
  const lamps = JSON.parse(await readFile(resolve(repoRoot, 'assets/models/home/play/lamps.json'), 'utf8'));
  let [quick, flat, seen, asked] = [0, 1, 0, 0];
  for (const [from, to] of PLAY_WALKS) {
    const update = lampOverHer(lamps, solid);
    const steps = Math.round(Math.hypot(...from.map((v, i) => to[i] - v)) / (1.2 * PLAY_FRAME));
    let was = null;
    for (let i = 0; i <= steps; i++) {
      const { way, loud } = update(...from.map((v, k) => v + ((to[k] - v) * i) / steps), PLAY_FRAME);
      const turn = Math.atan2(way.z, way.x);
      asked++;
      if (loud > 0.08) {
        seen++;
        flat = Math.min(flat, way.y);
        if (was !== null && way.y < 0.99) quick = Math.max(quick, (Math.abs(wrapped(turn - was)) * 180) / Math.PI / PLAY_FRAME * Math.hypot(way.x, way.z));
      }
      was = loud > 0.08 ? turn : null;
    }
  }
  if (quick > PLAY_SHADOW.turns) failures.push(`Cassie's shadow swings about while she walks: ${quick.toFixed(0)} degrees a second, ceiling ${PLAY_SHADOW.turns}. See assets/js/scene/home/play/shadow.js.`);
  if (flat < PLAY_SHADOW.steep) failures.push(`The lamp that throws Cassie's shadow stands as low as ${((Math.asin(flat) * 180) / Math.PI).toFixed(0)} degrees over her or even under her, floor ${((Math.asin(PLAY_SHADOW.steep) * 180) / Math.PI).toFixed(0)}: no shadow on the ground comes from that. See LOW in assets/js/scene/home/play/shadow.js.`);
  if (seen / asked < PLAY_SHADOW.there) failures.push(`Cassie walks through the street, the yard and the house without a lamp's shadow for ${(100 - (100 * seen) / asked).toFixed(0)}% of the way, ceiling ${100 - 100 * PLAY_SHADOW.there}%. See assets/js/scene/home/play/shadow.js.`);

  // She drinks until she has had enough: her tongue goes out, again and again, and then she looks up and is done.
  const [{ at: [x, y, z], over }] = both.flatMap(({ table }) => table.marks.filter(({ what }) => what === 'drinks'));
  // From beside it, and from the top of the wall over it, where she has to hop down first.
  for (const [thirsty, hops] of [[stands(x + 0.8, y - over, z, Math.PI, 0.5), false], [stands(x + 0.38, y + 0.32, z - 0.51, -0.74, 0.1), true]]) {
    if (!thirsty) { failures.push(`Cassie cannot stand ${hops ? 'on the wall over' : 'beside'} the water at ${at([x, y, z])}, so whether she drinks there was not tried.`); continue; }
    let [laps, tongue, done, crouched] = [0, 0, false, false];
    const drinks = drinker(thirsty, both, { lap() { laps++; } }, () => {});
    drinks.begin(drinks.places[0]);
    for (let t = 0; t < 20 && !done; t += PLAY_FRAME) {
      thirsty.told.much = 0;
      drinks.update(PLAY_FRAME, false);
      thirsty.move(PLAY_FRAME);
      const act = drinks.act();
      tongue = Math.max(tongue, act?.tongue ?? 0);
      crouched ||= thirsty.me.doing === 'gather';
      done = laps > 0 && !act;
    }
    if (hops && !crouched) failures.push('From the top of a wall Cassie shoots off to the water without crouching. See hop in assets/js/scene/home/play/leap.js.');
    if (laps < 10 || tongue < 0.9 || !done) failures.push(`Cassie does not drink as she should${hops ? ' when she has to hop down to the water' : ''}: ${laps} laps, floor 10, her tongue ${(tongue * 100).toFixed(0)}% out, floor 90%${done ? '' : ', and after twenty seconds she is still at it'}. See act and update in assets/js/scene/home/play/drink.js.`);
  }
}

// How she goes over from one thing into the next while somebody goes on pressing. Until 2026-12-31 the rest of a step was thrown away at every change, a landing stopped her and pulled her down, a leap at something that got away ended in a standstill, she ran into walls and stopped dead at every edge, stood before a platform for ever because she took its lid for a ceiling, and went up and down stairs in jolts.
// Somebody who played her for a minute saw her stop hard some 25 times, and seven times after that. x, y, z and which way, how fast she is when it begins (m/s), what is pressed and for how many seconds. slowest: m/s she has to keep all the time from the second one on that is given with it; jolt: by how much the speed of her hips, her chest or her head may change from one picture to the next (m/s), and brake: by how much that of all of her.
const PLAY_FLOWS = [
  { says: 'runs through the yard and leaps twice', at: [-0.6, 0, -15.8, 0], fast: 0, does: [['runs', 1.2], ['leaps', 0.75], ['leaps', 1]], slowest: [3.7, 1.15], jolt: 1.4, lands: 2 },
  { says: 'trots through the yard and leaps', at: [-0.6, 0, -15.8, 0], fast: 0, does: [['walks', 2], ['leaps on', 1.4]], slowest: [1.5, 2], jolt: 1.4, lands: 1 },
  { says: 'runs at a mouse that gets away', at: [-0.6, 0, -15.8, 0], fast: 4.7, does: [['runs', 0.3], ['misses', 1.4]], slowest: [2.2, 0.1], jolt: 1.8, lands: 1 },
  { says: 'walks at the platform before the shops, up, along it and down again', at: [15.6, 0, 11.75, Math.PI], fast: 1, does: [['walks', 4]], slowest: [0.6, 0.1], brake: 0.6, up: 0.3, lands: 2 },
  { says: 'runs at the platform before the shops, up, along it and down again', at: [15.7, 0, 11.75, Math.PI], fast: 4.7, does: [['runs', 1.45]], slowest: [2.2, 0.1], up: 0.3, lands: 2 },
  { says: 'runs along the kitchen counter and off its end', at: [6, 0.9, -3, Math.PI], fast: 4, does: [['runs', 1.05]], slowest: [3.6, 0.1], down: 0.8, lands: 1 },
  { says: "runs at the yard's far wall", at: [8, 0, -13.4, Math.PI / 2], fast: 4.7, does: [['runs', 1.2]], brake: 0.9 },
  { says: 'runs at the open edge upstairs', at: [1, 3.3, -7, Math.PI], fast: 4.7, does: [['runs', 0.9]], brake: 0.9, stays: 3.2 },
  { says: 'runs at the railing upstairs', at: [1, 3.3, -9.8, Math.PI], fast: 4.7, does: [['runs', 0.9]], brake: 0.9, stays: 3.2 },
  { says: 'walks at the gap between the bed on the roof and its wall, which is narrower than she is long', at: [-1.56, 7.01, -8.18, 1.35], fast: 1, does: [['walks', 1.4]], jolt: 1.4, stays: 6.9, lands: 1 },
  { says: 'leaps onto the narrow top of a wall on the roof and stands across it', at: [1.536, 6.6, -8.273, 0.194], fast: 0, does: [['runs', 0.24], ['leaps', 0.9]], brake: 1.3, up: 0.3, lands: 1 },
  { says: 'walks up the stairs in the courtyard', at: [2.85, 0, -6.2, Math.PI], fast: 1, does: [['walks', 3.4]], jolt: 1.35, up: 1.4 },
  { says: 'runs down the stairs in the courtyard', at: [-0.2, 1.65, -6.1, 0], fast: 4.7, does: [['runs', 1.1]], jolt: 1.9, down: 1.2, lands: 0 }
];
// Running down both flights of them from many places, x from and to, y, z, and as fast as this when it begins: how often she flies off them. 0 of 140 now, 86 when she looked over two stairs at once and measured from her body.
const PLAY_DOWNS = { from: [[-0.25, 0.35, 1.65, -6.1], [-3, -2.45, 3.3, -6.15]], fast: [1, 3, 4.7], most: 2, least: 60 };
const PLAY_HOPS = { every: 2, away: 0.75, stops: 0.9, jolt: 3.4, least: 8 }; // every so many of her places to lie down she is sent to from so far away (m): by how much she may get slower at once (m/s), 0.6 now and up to 1.9 when she came down like a stone, and how much her hips, her chest or her head may be jolted, 2.9 now and up to 5.4 when she shot off without crouching
// Pounced with something in between she is caught on it in the air and pushes herself off. Until 2026-12-31 she then came down on a mouse that was no longer there, and the game stood still. The last of them is at the trunk of the tree: right over the ground she took hold of it, and hung there with her hips in the earth. x, y, z and which way, how far off what she pounces at is (m), and how fast she comes (m/s).
const PLAY_BLOCKED = [[8.155, 0.001, -10.891, 5.748, 1.75, 1.4], [4.925, 3.322, -1.119, 2.692, 1.48, 4.7], [-9.217, -0.092, 10.456, 5.197, 1.61, 4.7], [3.876, 0, -0.453, 1.956, 1.29, 1.4], [16.07, 0.001, -8.005, 1.725, 1.3, 1.4], [0.566, 0.001, -15.228, 3.538, 1.5, 4.7], [4.64, -0.02, -12.79, 3.52, 0.79, 1.4]];
// Jumps with something close beside her or before her: x, y, z and which way, after how many pictures the key comes, and whether she runs. Until 2026-12-31 she was somewhere else from one picture to the next in most of them, up to 29 cm away: what pushed her aside did so all at once, and what held her back did not hold the jump. In others she had run past the place, and turned round in the air.
const PLAY_SHOVED = {
  from: [
    [4.23, 0, -10.68, 5.71, 39, 1], [2.45, 0, -1, 0.06, 1, 1], [-12.7, 0, 2.41, 5.05, 38, 0], [17.87, 0, 3.89, 3.12, 24, 1], [-4.31, 0, -0.4, 5.55, 28, 1], [-2.11, 3.3, -10.32, 3.8, 21, 1], [-7.74, 0, 1.12, 2.38, 29, 1], [5.61, 0.16, -13.34, 0.26, 3, 0],
    [6.02, 0.16, -12.79, 2.05, 26, 0], [-12.74, 0, 3.43, 2.68, 4, 0], [-1.42, 0, -11.93, 2.17, 34, 1], [12.33, 0, -9.71, 3.03, 5, 1], [-3.14, 0, 0.02, 2.07, 34, 1], [-2.73, 3.3, -2.56, 0.25, 26, 0], [-1.8, 0, -3.85, 4.46, 30, 0], [3.51, 0, -17.06, 3.22, 24, 1],
    [12.19, 0, -0.19, 2.66, 36, 1], [-1.94, 0, -1.92, 1.69, 33, 1], [6.77, 0, 10.85, 3.31, 38, 1], [-3.68, 6.6, -9.05, 6.17, 22, 1], [-9.89, 0, 1.22, 1.85, 19, 1]
  ],
  apart: 0.06, // m her shoulders may go further in one picture than in the one before it and in the one after it: 0.03 now
  back: 0.07, // m a picture by which she may turn back at once: 0.06 now
  turns: 1.1 // radians she may still face away from the place when she pushes off: 1 now, where she has no room to turn, and up to 2.8 when she ran past it
};
// Jumps on the run for which she has to pull up or go back a step first, as above, and how far a paw may be from under her shoulders or her hips meanwhile (m): 0.24 now, up to 0.38 when all four stayed where they were.
const PLAY_BIDES = { from: [[9.09, 0, -16.35, 2.88, 30], [5.62, 0.16, -2.39, 2.72, 33], [-7.26, 3.3, -11.04, 5.35, 32], [-12.63, 0, -1.29, 0.25, 23]], paw: 0.28, least: 40 };
const PLAY_SWIPES = { slowest: 0.75, most: 1.3 }; // m/s: how slow she gets at the most when she swipes at nothing while she walks, and what counts as slowing down for it
async function checkCassieFlows() {
  const [{ roamer, BOWS }, { strider }, { swatter }, { PERCHES }, { Skeleton }, { Quaternion }] = await Promise.all(['play/roam.js', 'play/stride.js', 'play/swat.js', 'play/perches.js', 'grow.js'].map(importHouseSums).concat(import(pathToFileURL(resolve(repoRoot, 'assets/vendor/three/three.core.min.js')).href)));
  const { solid } = await cassiesWorld();
  const bones = new Skeleton(JSON.parse(await readFile(resolve(repoRoot, 'assets/models/home/cat.json'), 'utf8')));
  const from = ([x, y, z, way], fast) => {
    const roam = roamer(solid);
    const { me } = roam;
    roam.place([x, solid.floor(x, y + 0.4, z, 0.8) ?? y, z], way);
    me.speed = fast;
    for (const end of [me.chest, me.hips]) [end.v[0], end.v[2]] = [Math.cos(way) * fast, -Math.sin(way) * fast];
    return roam;
  };
  const at = (point) => point.map((v) => v.toFixed(1)).join(', ');
  // Where her hips, her chest and her head are, once she has been moved, or whatever else is named.
  const drawn = (me, names = ['root', 'chest', 'head']) => {
    const legs = strider({ bones }, 0.38, solid);
    const turns = Array.from({ length: bones.count }, () => new Quaternion());
    return () => {
      bones.solve(turns, bones.poses.stand.sizes, legs.stride(me, PLAY_FRAME, turns));
      const [c, n] = [Math.cos(me.turn), Math.sin(me.turn)];
      return names.map((name) => { const [a, b, d] = Array.from(bones.world[bones.at[name]].elements).slice(12, 15).map((v) => v * 0.38); return [me.at[0] + a * c + d * n, me.at[1] + b, me.at[2] - a * n + d * c]; });
    };
  };
  const speedsOf = (now, last) => now.map((point, k) => point.map((v, i) => (v - last[k][i]) / PLAY_FRAME));
  const joltOf = (goes, went) => Math.max(...goes.map((v, k) => Math.hypot(...v.map((q, i) => q - went[k][i]))));
  for (const { says, at, fast, does, slowest, jolt, brake, up, down, stays, lands } of PLAY_FLOWS) {
    const roam = from(at, fast);
    const { me, told, leaps } = roam;
    const posed = drawn(me);
    const way = at[3];
    let [t, slow, hardest, worst, touched, high, was, speeds] = [0, Infinity, 0, 0, 0, me.at[1], [...me.at], null];
    let [low, joints, doing, before] = [me.at[1], null, me.doing, fast];
    for (const [what, long] of does) for (let i = 0; i < Math.round(long / PLAY_FRAME); i++) {
      if (i === 0 && what.startsWith('leaps')) told.jumps = true;
      if (i === 0 && what === 'misses') { const [x, y, z] = me.at; leaps.pounce(() => [x + 2 * Math.cos(way), y, z - 2 * Math.sin(way)], 0.11, false); }
      Object.assign(told, { way, much: 1, runs: !['walks', 'leaps on'].includes(what) });
      roam.move(PLAY_FRAME);
      t += PLAY_FRAME;
      const now = posed();
      const speed = Math.hypot(me.at[0] - was[0], me.at[2] - was[2]) / PLAY_FRAME;
      const goes = joints && speedsOf(now, joints);
      if (t > 0.05) hardest = Math.max(hardest, before - speed);
      if (slowest && t > slowest[1]) slow = Math.min(slow, speed);
      // Pushing off she throws herself up, and that is as sudden as it is meant to be.
      if (speeds && t > 0.1 && !['gather', 'push'].includes(me.doing) && !['gather', 'push'].includes(doing)) worst = Math.max(worst, joltOf(goes, speeds));
      if (me.doing === 'land' && doing !== 'land') touched++;
      [high, low, was, joints, speeds, doing, before] = [Math.max(high, me.at[1]), Math.min(low, me.at[1]), [...me.at], now, goes, me.doing, speed];
    }
    const more = [];
    if (slowest && slow < slowest[0]) more.push(`she slows down to ${slow.toFixed(1)} m/s though the key is held, floor ${slowest[0]}`);
    if (brake && hardest > brake) more.push(`she loses ${hardest.toFixed(1)} m/s from one picture to the next, ceiling ${brake}`);
    if (jolt && worst > jolt) more.push(`a jolt goes through her, ${worst.toFixed(1)} m/s from one picture to the next, ceiling ${jolt}`);
    if (up && high < at[1] + up) more.push(`she does not get up there: ${(high - at[1]).toFixed(2)} m, floor ${up}`);
    if (down && low > at[1] - down) more.push(`she does not get down there: ${(at[1] - low).toFixed(2)} m, floor ${down}`);
    if (stays && low < stays) more.push('she goes over it');
    if (lands !== undefined && touched !== lands) more.push(`she comes down from the air ${touched} times and not ${lands}`);
    if (more.length) failures.push(`When Cassie ${says}, ${more.join('; ')}. See spare and walk in assets/js/scene/home/play/roam.js, land in leap.js and slows.js.`);
  }

  let [downs, flown] = [0, 0];
  for (const [x0, x1, y, z] of PLAY_DOWNS.from) for (let x = x0; x <= x1; x += 0.03) for (const fast of PLAY_DOWNS.fast) {
    if (!roamer(solid).spot(x, y, z, 0, 0.02)) continue;
    const roam = from([x, y, z, 0], fast);
    let flies = false;
    for (let i = 0; i < 90; i++) { Object.assign(roam.told, { way: 0, much: 1, runs: true }); roam.move(PLAY_FRAME); flies ||= roam.me.doing === 'fly'; }
    downs++;
    if (flies) flown++;
  }
  if (downs < PLAY_DOWNS.least) failures.push(`Cassie runs down the stairs only ${downs} times, floor ${PLAY_DOWNS.least}, so whether she flies off them was not measured.`);
  else if (flown > PLAY_DOWNS.most) failures.push(`Running down the stairs in the courtyard Cassie flies off the stairs ${flown} of ${downs} times, ceiling ${PLAY_DOWNS.most}. See ahead in assets/js/scene/home/play/roam.js.`);

  // Told to lie down somewhere, she crouches, hops there and comes to rest: she does not shoot off, and does not stop like a stone.
  let [hops, stops, jolts] = [0, 0, 0];
  for (const place of PERCHES.filter((_, i) => i % PLAY_HOPS.every === 0)) {
    const roam = roamer(solid);
    const { me, told, leaps } = roam;
    const [x, y, z] = place.spot;
    let stands = null;
    for (let k = 0; k < 24 && !stands; k++) { const a = k * 0.785; stands = roam.spot(x + PLAY_HOPS.away * Math.cos(a), y - 0.35 * Math.floor(k / 8), z + PLAY_HOPS.away * Math.sin(a), Math.atan2(Math.sin(a), -Math.cos(a)), 0.2); }
    if (!stands) continue;
    roam.place(stands, Math.atan2(stands[2] - z, x - stands[0]));
    const posed = drawn(me);
    let [joints, speeds, was, before] = [null, null, [...me.at], 0];
    for (let i = 0; i < 130; i++) {
      if (i === 12) { leaps.hop(place.spot, place.turn, true, leaps.bow(place.spot, BOWS) ?? undefined); told.stays = { turn: place.turn, at: place.spot }; }
      told.much = 0;
      roam.move(PLAY_FRAME);
      const now = posed();
      const goes = joints && speedsOf(now, joints);
      const speed = Math.hypot(me.at[0] - was[0], me.at[2] - was[2]) / PLAY_FRAME;
      if (i > 4) [stops, jolts] = [Math.max(stops, before - speed), Math.max(jolts, joltOf(goes, speeds))];
      [joints, speeds, was, before] = [now, goes, [...me.at], speed];
    }
    if (me.doing === 'rest') hops++;
  }
  if (hops < PLAY_HOPS.least) failures.push(`Cassie lies down at only ${hops} of the places she is sent to, floor ${PLAY_HOPS.least}, so how she gets there was not measured.`);
  if (stops > PLAY_HOPS.stops) failures.push(`Sent to a place to lie down Cassie stops there like a stone: ${stops.toFixed(1)} m/s from one picture to the next, ceiling ${PLAY_HOPS.stops}. See eases in assets/js/scene/home/play/leap.js.`);
  if (jolts > PLAY_HOPS.jolt) failures.push(`Sent to a place to lie down Cassie shoots off, ${jolts.toFixed(1)} m/s from one picture to the next, ceiling ${PLAY_HOPS.jolt}. See hop in assets/js/scene/home/play/leap.js.`);

  let caughtOn = 0;
  for (const [x, y, z, way, far, fast] of PLAY_BLOCKED) {
    const { me, told, leaps, place, move } = roamer(solid);
    place([x, y, z], way);
    me.speed = fast;
    const goes = () => { Object.assign(told, { way, much: 1, runs: fast > 3 }); move(PLAY_FRAME); };
    for (let i = 0; i < 6; i++) goes();
    const goal = [me.at[0] + far * Math.cos(way), me.at[1], me.at[2] - far * Math.sin(way)];
    leaps.pounce(() => goal, 0.11, true);
    let [slips, stood] = [0, false];
    try { for (let i = 0; i < 150; i++) { goes(); slips = Math.max(slips, leaps.slips); stood ||= me.doing === 'walk'; } } catch (error) { failures.push(`Cassie pounces at ${at(goal)} with something in between, and the game stops: ${error.message}. See keeps and land in assets/js/scene/home/play/leap.js.`); break; }
    if (slips) caughtOn++;
    if (!stood) failures.push(`Cassie pounces at ${at(goal)} with something in between, and 2.5 s later she has not been on her feet again. See keeps in assets/js/scene/home/play/leap.js.`);
  }
  if (caughtOn < 4) failures.push(`Cassie is caught on something in the air in only ${caughtOn} of ${PLAY_BLOCKED.length} pounces, floor 4, so how she gets away from it was not measured.`);

  // Whatever pushes her or holds her while she jumps does so bit by bit, she never sets off before she knows where to, and she faces the place.
  let shoved = 0;
  for (const [x, y, z, way, key, runs] of PLAY_SHOVED.from) {
    const roam = roamer(solid);
    const { me, told } = roam;
    const spot = roam.spot(x, y, z, way, 0.2);
    if (!spot) continue;
    roam.place(spot, way);
    let [was, goes, went, apart, back, turns, blind, off] = [[...me.chest.at], [0, 0], [0, 0], 0, 0, 0, false, false];
    for (let i = 0; i < key + 110 && !(off && i > key + 12 && me.doing === 'walk'); i++) {
      Object.assign(told, { way, much: 1, runs: Boolean(runs) });
      if (i === key) told.jumps = true;
      const crouched = me.doing === 'gather';
      roam.move(PLAY_FRAME);
      const next = [me.chest.at[0] - was[0], me.chest.at[2] - was[2]];
      if (i > key + 1) {
        apart = Math.max(apart, Math.hypot(...goes) - Math.max(Math.hypot(...went), Math.hypot(...next)));
        if (goes[0] * next[0] + goes[1] * next[1] < 0) back = Math.max(back, Math.hypot(next[0] - goes[0], next[1] - goes[1]));
      }
      if (['push', 'fly'].includes(me.doing)) {
        off = true;
        blind ||= me.jump?.kind === 'seek';
        if (crouched && me.jump?.aim && !me.jump.hang) turns = Math.abs(Math.atan2(Math.sin(me.jump.way - me.turn), Math.cos(me.jump.way - me.turn)));
      }
      [went, goes, was] = [goes, next, [...me.chest.at]];
    }
    if (off) shoved++;
    const more = [];
    if (apart > PLAY_SHOVED.apart) more.push(`she is ${Math.round(apart * 100)} cm further from one picture to the next, ceiling ${PLAY_SHOVED.apart * 100}`);
    if (back > PLAY_SHOVED.back) more.push(`she turns back by ${Math.round(back * 100)} cm from one picture to the next, ceiling ${PLAY_SHOVED.back * 100}`);
    if (turns > PLAY_SHOVED.turns) more.push(`she pushes off facing ${Math.round((turns * 180) / Math.PI)} degrees away from where she jumps to, ceiling ${Math.round((PLAY_SHOVED.turns * 180) / Math.PI)}`);
    if (blind) more.push('she sets off without a place to jump to');
    if (more.length) failures.push(`Cassie jumps at ${at([x, y, z])}, facing ${way}, with something in her way, and ${more.join(' and ')}. See slides, follows and push in assets/js/scene/home/play/leap.js.`);
  }
  if (shoved < PLAY_SHOVED.from.length - 3) failures.push(`Cassie leaves the ground in only ${shoved} of ${PLAY_SHOVED.from.length} jumps with something in her way, floor ${PLAY_SHOVED.from.length - 3}, so how it moves her was not measured.`);

  // Crouching for longer than usual she takes her paws along.
  let crouches = 0;
  for (const [x, y, z, way, key] of PLAY_BIDES.from) {
    const roam = roamer(solid);
    const { me, told } = roam;
    const spot = roam.spot(x, y, z, way, 0.2);
    if (!spot) continue;
    roam.place(spot, way);
    const paws = drawn(me, ['handL', 'handR', 'padL', 'padR']);
    let furthest = 0;
    for (let i = 0; i < key + 60 && !['push', 'fly'].includes(me.doing); i++) {
      Object.assign(told, { way, much: 1, runs: true });
      if (i === key) told.jumps = true;
      roam.move(PLAY_FRAME);
      const now = paws();
      if (me.doing !== 'gather') continue;
      crouches++;
      furthest = Math.max(furthest, ...now.map((paw, k) => { const under = k < 2 ? me.chest.at : me.hips.at; return Math.hypot(paw[0] - under[0], paw[2] - under[2]); }));
    }
    if (furthest > PLAY_BIDES.paw) failures.push(`Cassie runs at something at ${at([x, y, z])} and has to go back before she can jump, and one of her paws stays ${Math.round(furthest * 100)} cm behind, ceiling ${PLAY_BIDES.paw * 100}. See planted in assets/js/scene/home/play/stride.js.`);
  }
  if (crouches < PLAY_BIDES.least) failures.push(`Where Cassie has to go back before she can jump she crouches for only ${crouches} pictures in all, floor ${PLAY_BIDES.least}, so whether she takes her paws along was not measured.`);

  // What she has caught lies under her forepaws when she stands, and what she swipes at in passing, which is nothing, does not stop her.
  for (const far of [0.6, 1.2, 1.8]) {
    const roam = from([-0.6, 0, -15.8, 0], 0);
    const [x, y, z] = roam.me.at;
    roam.leaps.pounce(() => [x + far, y, z], 0.11, true);
    for (let i = 0; i < 70; i++) { roam.told.much = 0; roam.move(PLAY_FRAME); }
    const off = Math.abs(x + far - roam.me.chest.at[0] - 0.11);
    if (off > 0.05) failures.push(`Cassie leaps ${far} m and catches something, and it lies ${(off * 100).toFixed(0)} cm from where her forepaws are, ceiling 5. See rests in assets/js/scene/home/play/leap.js.`);
  }
  {
    const roam = from([-0.6, 0, -15.8, 0], 0);
    const { me, told } = roam;
    const swat = swatter(roam, { near: () => null });
    for (let i = 0; i < 120; i++) { Object.assign(told, { way: 0, much: 1, runs: false }); roam.move(PLAY_FRAME); }
    swat.begin(true);
    let [slow, out] = [Infinity, 0];
    for (let i = 0; i < 60; i++) { Object.assign(told, { way: 0, much: swat.passes ? 0.65 : 1, runs: false }); const paw = swat.update(PLAY_FRAME); out = Math.max(out, paw?.share ?? 0); roam.move(PLAY_FRAME); slow = Math.min(slow, me.speed); }
    if (slow < PLAY_SWIPES.slowest) failures.push(`Cassie swipes at nothing while she walks and slows down to ${slow.toFixed(1)} m/s, floor ${PLAY_SWIPES.slowest}. See passes in assets/js/scene/home/play/swat.js.`);
    if (out < 0.99 || slow > PLAY_SWIPES.most) failures.push(`Cassie walks on and does not swipe: her paw goes ${Math.round(out * 100)} % of the way. See passes in assets/js/scene/home/play/swat.js.`);
  }
}


// What she can do besides going about, since 2026-12-30: places where she makes herself comfortable, things she scratches, presses and rides on, wet paws, and everything back in its place.
const PLAY_REST = { least: 24, touches: 0.02, hovers: 0.1, sunk: 0.02, inside: 0.012, thing: 0.05 }; // places there are at least; the share of her skin that has to be close to what she lies on; shares of what she lies on that may hover over it (0.07 on the narrow seat of the motorbike) or be sunk in, and of her skin that may be behind something; m a loose thing may stand in her: 0.032 now, a glass on the cane stool that she shoves off
const PLAY_SETTLES = { within: 3.2, off: 0.015, gets: 0.45, out: 1, before: 0.08, strays: 0.03 }; // s until she lies there, m she may lie beside the place, and how far away one of the four ways has to take her afterwards; s until every one of them has taken her out of a tyre, 0.5 now and up to 3 without a hop; m beside it that she lay before, in both directions, and m that she may get away from it again once she has landed there: under 0.001 now, 0.11 on 2026-12-30
const PLAY_AGAIN = { glides: 0.045, off: 0.03, steep: 0.09, tail: 0.09 }; // m all of her may get on in one picture on her way to a place: 0.04 now, 0.11 when she glided there; m she may get away from her place when somebody sends her back to it while she is getting up: nothing now, 0.55 then; how much steeper or flatter she may lie from one picture to the next as she hops off (m between her shoulders and her hips): 0.06 now, 0.32 when she was level at once; m the tip of her tail may get on in one picture while she sits down on the plastic chair, turned round with it against the back: 0.05 now, 0.12 when it changed sides at once (0.24 in the game). All of it on 2026-12-31
const PLAY_SETTLING = 0.055; // m a joint of her back or her head may get on from one picture to the next while she comes down from a hop and lies down: 0.036 now, 0.20 to 0.31 on every bed until 2026-12-30, when all of her jumped level at once
const PLAY_CLAWS = { least: 6, stands: 0.09, paw: 0.05, within: 6.5, shifts: 0.03, called: 0.04, hops: [4.02, -0.02, -11.89, -0.08] }; // places to scratch, m her shoulders go up there at the least, m a pulling paw may be from the thing, s until she stands on all fours again, and m that all of her may get on from one picture to the next while she stands there: 0.021 now, 0.05 to 0.08 on 2026-12-30, each time she came down; and the same in the moment in which somebody calls her away: 0.022 now, 0.08 then; and from where she has to hop round to the tree
const PLAY_PRINTS = { least: 14, most: 36, off: 0.01 }; // prints after three metres on dry ground: 23 now, and m one may lie over or under it
async function checkCassieComfort() {
  const [{ growCoat, POSES, Skeleton }, { mover }, { quiet }, { addPoses }, { PERCHES, lolls, ridden }, { roamer }, { strider }, { scratcher }, { presser }, { pawPrints }, { looseThings }, { robotLine }, { Matrix4, Object3D, Quaternion, Vector3 }] = await Promise.all(['grow.js', 'gait.js', 'acts.js', 'play/poses.js', 'play/perches.js', 'play/roam.js', 'play/stride.js', 'play/scratch.js', 'play/press.js', 'play/prints.js', 'play/things.js', 'way.js'].map(importHouseSums).concat(import(pathToFileURL(resolve(repoRoot, 'assets/vendor/three/three.core.min.js')).href)));
  const { both, solid } = await cassiesWorld();
  const table = JSON.parse(await readFile(resolve(repoRoot, 'assets/models/home/cat.json'), 'utf8'));
  const grown = await growCoat(table, new Uint8Array(gunzipSync(await readFile(resolve(repoRoot, 'assets/models/home/cat.bin.gz')))).buffer, 0, async () => {});
  const bones = new Skeleton(table);
  addPoses(bones);
  const SIZE = 0.38;
  const at = (point) => point.map((v) => v.toFixed(2)).join(', ');
  const turned = (angle) => Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)));
  const silent = new Proxy({}, { get: () => () => {} });

  // Every eleventh point of her skin as it lies in a pose, with the joint it hangs on, in metres round the place under her middle.
  const skins = new Map();
  const skinOf = (pose) => {
    if (skins.has(pose)) return skins.get(pose);
    const { turns, sizes, root, skin } = bones.poses[pose];
    bones.solve(turns, sizes, root);
    const moved = new Float32Array(bones.count * 12);
    bones.moved(skin, moved);
    const flat = grown.skins[POSES.indexOf(skin)].at;
    const points = [];
    for (let i = 0; i < table.corners; i += 11) {
      const point = [0, 0, 0];
      let most = 0;
      for (let k = 0; k < 4; k++) {
        const share = grown.shareOf[i * 4 + k] / 255;
        const b = grown.boneOf[i * 4 + k] * 12;
        if (grown.shareOf[i * 4 + k] > grown.shareOf[i * 4 + most]) most = k;
        for (let r = 0; r < 3; r++) point[r] += share * SIZE * (moved[b + r * 4] * flat[i * 3] + moved[b + r * 4 + 1] * flat[i * 3 + 1] + moved[b + r * 4 + 2] * flat[i * 3 + 2] + moved[b + r * 4 + 3]);
      }
      points.push({ point, joint: bones.world[grown.boneOf[i * 4 + most]].elements.slice(12, 15).map((v) => v * SIZE), paw: /hand|toes|fore/.test(bones.names[grown.boneOf[i * 4 + most]]) });
    }
    skins.set(pose, points);
    return points;
  };
  const loose = both.flatMap(({ table: { parts } }) => parts).map(({ name, at: place }) => {
    const [, kind, high, wide] = /^loose\d+_(\w+)_(\d+)_(\d+)$/.exec(name) ?? [];
    return kind ? { name, kind, place, high: high / 1000, wide: wide / 1000 } : null;
  }).filter(Boolean);

  // On each of her places she lies on the thing: not over it, not in it, and with nothing standing in her.
  if (PERCHES.length < PLAY_REST.least) failures.push(`Cassie has ${PERCHES.length} places to make herself comfortable, floor ${PLAY_REST.least}. See SPOTS in assets/js/scene/home/play/perches.js.`);
  for (const { spot: [x, y, z], turn, pose } of PERCHES) {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const put = ([a, b, d]) => [x + a * c + d * s, y + b, z - a * s + d * c];
    let [rests, hovers, sunk, inside, all] = [0, 0, 0, 0, 0];
    const deep = new Map();
    for (const { point, joint, paw } of skinOf(pose)) {
      const [place, from] = [put(point), put(joint)];
      all++;
      // What she lies on. In the hole of the tyres she lies on nothing, and her paws hang over an edge.
      if (pose !== 'tyre' && point[1] < 0.016 && point[1] > -0.02 && !(pose === 'edge' && paw)) {
        rests++;
        const floor = solid.floor(place[0], place[1] + 0.1, place[2], 0.6);
        if (floor === null || place[1] - floor > 0.025) hovers++;
        else if (floor - place[1] > 0.015) sunk++;
      }
      const long = Math.hypot(...place.map((v, i) => v - from[i]));
      const wall = long > 1e-4 && solid.ray(...from, ...place.map((v, i) => (v - from[i]) / long), long);
      if (wall && long - wall.t > 0.012) inside++;
      for (const { name, place: stands, high, wide } of loose) if (place[1] > stands[13] && place[1] < stands[13] + high) deep.set(name, Math.max(deep.get(name) ?? -1, wide - Math.hypot(place[0] - stands[12], place[2] - stands[14])));
    }
    const says = [];
    if (pose !== 'tyre' && rests < all * PLAY_REST.touches) says.push(`${((rests / all) * 100).toFixed(1)} % of her skin is near what she lies on, floor ${PLAY_REST.touches * 100} %: she hovers over it`);
    if (hovers > rests * PLAY_REST.hovers) says.push(`${Math.round((hovers / rests) * 100)} % of what she lies on hovers over it, ceiling ${PLAY_REST.hovers * 100} %`);
    if (sunk > rests * PLAY_REST.sunk) says.push(`${Math.round((sunk / rests) * 100)} % of it is sunk in, ceiling ${PLAY_REST.sunk * 100} %`);
    if (inside > all * PLAY_REST.inside) says.push(`${((inside / all) * 100).toFixed(1)} % of her is behind something, ceiling ${PLAY_REST.inside * 100} %`);
    for (const [name, much] of deep) if (much > PLAY_REST.thing) says.push(`${name} stands ${(much * 100).toFixed(0)} cm in her`);
    if (says.length) failures.push(`Cassie does not lie as she should at ${at([x, y, z])} (${pose}): ${says.join('; ')}. See SPOTS in assets/js/scene/home/play/perches.js.`);
  }

  // She hops there, lies on that very place, and whoever goes on gets her away from it, out of the hole in the tyres as well.
  for (const place of PERCHES) {
    const roam = roamer(solid);
    const { me, told, leaps } = roam;
    const [x, y, z] = place.spot;
    let from = null;
    for (let k = 0; k < 24 && !from; k++) from = roam.spot(x + 0.6 * Math.cos(k * 0.785), y - 0.3 * Math.floor(k / 8), z + 0.6 * Math.sin(k * 0.785), k, 0.2);
    // Where she lay before does not count any more, however near it was.
    roam.place(place.spot, place.turn, 1);
    told.stays = { turn: place.turn, at: [x + PLAY_SETTLES.before, y, z + PLAY_SETTLES.before] };
    for (let n = 0; n < 40; n++) roam.move(PLAY_FRAME); // she gets up first
    roam.place(from ?? place.spot, 1);
    leaps.hop(place.spot, place.turn, true);
    told.stays = { turn: place.turn, at: place.spot };
    told.much = 0;
    let [time, strays] = [0, 0];
    for (; time < PLAY_SETTLES.within && me.seated < 1; time += PLAY_FRAME) {
      roam.move(PLAY_FRAME);
      if (me.doing === 'rest') strays = Math.max(strays, Math.hypot(me.at[0] - x, me.at[2] - z));
    }
    if (strays > PLAY_SETTLES.strays) failures.push(`Cassie lands at ${at(place.spot)} and is ${(strays * 100).toFixed(0)} cm beside it at once, ceiling ${PLAY_SETTLES.strays * 100}: where she lay before still counts. See shuffle in assets/js/scene/home/play/roam.js.`);
    const aside = Math.hypot(...me.at.map((v, i) => v - place.spot[i]));
    if (me.seated < 1) { failures.push(`Cassie does not lie down at ${at(place.spot)} within ${PLAY_SETTLES.within} s: she is ${me.doing} at ${at(me.at)}. See told.stays in assets/js/scene/home/play/roam.js.`); continue; }
    if (aside > PLAY_SETTLES.off || turned(me.turn - place.turn) > 0.05) failures.push(`Cassie lies ${(aside * 100).toFixed(1)} cm beside her place at ${at(place.spot)}, ceiling ${PLAY_SETTLES.off * 100} cm, and turned ${turned(me.turn - place.turn).toFixed(2)} away from it. See shuffle in assets/js/scene/home/play/roam.js.`);
    const gone = () => Math.hypot(...me.at.map((v, i) => v - place.spot[i])) > PLAY_SETTLES.gets;
    told.stays = null;
    for (let k = 0; k < 4 && !gone(); k++) for (let t = 0; t < 1.3 && !gone(); t += PLAY_FRAME) { Object.assign(told, { way: place.turn + (k * Math.PI) / 2, much: 1 }); roam.move(PLAY_FRAME); }
    if (!gone()) failures.push(`Cassie does not get away from her place at ${at(place.spot)}: four ways are tried, and she is still ${me.doing} there. See hopsOff in assets/js/scene/home/play/roam.js.`);
    // In the hole of a tyre there is nothing to walk on: whichever way she is told to go she hops out of it at once.
    if (place.pose === 'tyre') for (let k = 0; k < 4; k++) {
      roam.place(place.spot, place.turn, 1);
      told.stays = { turn: place.turn, at: place.spot };
      for (let n = 0; n < 60; n++) { told.much = 0; roam.move(PLAY_FRAME); }
      told.stays = null;
      for (let t = 0; t < PLAY_SETTLES.out && !gone(); t += PLAY_FRAME) { Object.assign(told, { way: place.turn + (k * Math.PI) / 2, much: 1 }); roam.move(PLAY_FRAME); }
      if (!gone()) { failures.push(`Cassie does not get away from her place at ${at(place.spot)} within ${PLAY_SETTLES.out} s when she is told to go ${['ahead', 'to her left', 'back', 'to her right'][k]}. See hopsOff in assets/js/scene/home/play/roam.js.`); break; }
    }
  }
  // Getting up, and somebody sends her back: she lies down again and leaves the place for nothing. And told to go to it from further off without a hop, she makes one herself and does not glide there.
  for (const place of PERCHES.filter((_, i) => i % 5 === 1)) {
    const roam = roamer(solid);
    const { me, told } = roam;
    const [x, y, z] = place.spot;
    roam.place(place.spot, place.turn, 0);
    told.stays = { turn: place.turn, at: place.spot };
    for (let t = 0; t < 1.6; t += PLAY_FRAME) { told.much = 0; roam.move(PLAY_FRAME); }
    const lay = me.seated;
    for (let n = 0; n < 6; n++) { Object.assign(told, { way: place.turn + 2, much: 1 }); roam.move(PLAY_FRAME); }
    told.stays = { turn: place.turn, at: place.spot };
    let off = 0;
    for (let t = 0; t < 2.4; t += PLAY_FRAME) { told.much = 0; roam.move(PLAY_FRAME); off = Math.max(off, Math.hypot(me.at[0] - x, me.at[2] - z)); }
    if (lay < 1 || me.seated < 1 || off > PLAY_AGAIN.off) failures.push(`Cassie is getting up at ${at(place.spot)} when somebody sends her back to it, and ${me.seated < 1 ? 'does not lie down again' : `gets ${(off * 100).toFixed(0)} cm away from it first, ceiling ${PLAY_AGAIN.off * 100}`}. See hopsOff and perched in assets/js/scene/home/play/roam.js.`);
    const from = roam.spot(x + 0.7, y - 0.3, z, 3, 0.4) ?? roam.spot(x - 0.7, y - 0.3, z, 0, 0.4) ?? roam.spot(x, y - 0.3, z + 0.7, 1.5, 0.4);
    if (!from) continue;
    roam.place(from, 1);
    told.stays = { turn: place.turn, at: place.spot };
    let glides = 0;
    for (let t = 0; t < 2.4; t += PLAY_FRAME) { const [wasX, , wasZ] = me.at; const did = me.doing; told.much = 0; roam.move(PLAY_FRAME); if (did === 'rest' && me.doing === 'rest') glides = Math.max(glides, Math.hypot(me.at[0] - wasX, me.at[2] - wasZ)); }
    if (glides > PLAY_AGAIN.glides || Math.hypot(me.at[0] - x, me.at[2] - z) > PLAY_SETTLES.off) failures.push(`Told to lie down at ${at(place.spot)} Cassie glides there from ${at(from)}, ${(glides * 100).toFixed(0)} cm in one picture, ceiling ${PLAY_AGAIN.glides * 100}. See BESIDE in assets/js/scene/home/play/roam.js.`);
  }
  // On the steep glass of the car she sets off as steep as she stands.
  {
    const roam = roamer(solid);
    const { me, told, leaps } = roam;
    const steep = () => me.chest.at[1] - me.hips.at[1];
    roam.place([-10.31, 0.883, -1.10], 0.09);
    for (let n = 0; n < 12; n++) { told.much = 0; roam.move(PLAY_FRAME); }
    const stood = steep();
    leaps.hop([-10.96, 0.993, -1.35], -0.52, true, 0.35);
    let [turns, was] = [0, stood];
    for (let n = 0; n < 70 && !['walk', 'rest'].includes(me.doing); n++) { roam.move(PLAY_FRAME); turns = Math.max(turns, Math.abs(steep() - was)); was = steep(); }
    if (Math.abs(stood) < 0.2) failures.push(`Cassie stands nearly level on the glass of the car (${(stood * 100).toFixed(0)} cm, floor 20), so how she sets off from steep ground was not measured.`);
    else if (turns > PLAY_AGAIN.steep) failures.push(`From the steep glass of the car Cassie hops off and lies ${(turns * 100).toFixed(0)} cm flatter from one picture to the next, ceiling ${PLAY_AGAIN.steep * 100}. See slope in assets/js/scene/home/play/leap.js.`);
  }
  // Coming down from the hop she levels out, and lies down from there without a jump: on two beds, and on the plastic chair, where one of her paws stands on its arm.
  for (const [x, y, z, turn, pose, exact] of [[6.62, 0.417, -13.62, 0.34, 'flop'], [-1.5, 7.017, -8.2, 0.25, 'flop'], [-1.06, 0.412, -12.92, 0, 'neat', true]]) {
    const roam = roamer(solid);
    const { me, told, leaps } = roam;
    const moves = mover({ bones, pose: (from, to, mix, turns, sizes, root) => bones.solve(turns, sizes, root) });
    const stepping = strider({ bones }, SIZE, solid);
    const spot = exact ? [x, y, z] : roam.spot(x, y, z, turn, 0.6);
    const from = roam.spot(x + 0.9, 0.05, z + 0.5, 2.6, 0.5) ?? roam.spot(x, y - 0.4, z + 1.1, 1.5, 0.6);
    if (!spot || !from) { failures.push(`Cassie cannot stand beside her place at ${at([x, y, z])} any more, where this check watches how she lies down.`); continue; }
    roam.place(from, 2);
    leaps.hop(spot, turn, exact);
    Object.assign(told, { much: 0, stays: exact ? { turn, at: spot } : { turn } });
    const state = { pose, moves: true, time: 0, dt: PLAY_FRAME, fresh: true, pace: 0, air: 0, crouch: 0, bend: 0, lean: 0, beat: 0, wag: 0, high: 0, raise: 0, aside: 0, hang: 0, hangs: 1, head: [0, 0, 0], ears: [0, 0], fold: 0, paw: 0, turnedOver: false, play: quiet(), body: (turns) => stepping.stride(me, PLAY_FRAME, turns) };
    let [worst, which, last] = [0, '', null];
    for (let t = 0; t < 3.2; t += PLAY_FRAME) {
      roam.move(PLAY_FRAME);
      moves(Object.assign(state, { time: t, seated: me.seated }));
      state.fresh = false;
      const [c, s] = [Math.cos(me.turn), Math.sin(me.turn)];
      const now = ['root', 'spine', 'chest', 'neck', 'head'].map((name) => { const [a, b, d] = Array.from(bones.world[bones.at[name]].elements).slice(12, 15).map((v) => v * SIZE); return [me.at[0] + a * c + d * s, me.at[1] + b, me.at[2] - a * s + d * c]; });
      if (last && me.doing === 'rest') now.forEach((place, i) => { const far = Math.hypot(...place.map((v, k) => v - last[i][k])); if (far > worst) [worst, which] = [far, ['hips', 'back', 'shoulders', 'neck', 'head'][i]]; });
      last = now;
    }
    if (me.seated < 1) failures.push(`Cassie does not lie down at ${at([x, y, z])}, so whether anything of her jumps then was not measured.`);
    else if (worst > PLAY_SETTLING) failures.push(`When Cassie lies down at ${at([x, y, z])} her ${which} jumps ${(worst * 100).toFixed(0)} cm from one picture to the next, ceiling ${PLAY_SETTLING * 100} cm. See goBack in assets/js/scene/home/play/leap.js and settle in assets/js/scene/home/gait.js.`);
  }
  // She stands on the plastic chair with her tail against its back, and is told to sit down the other way round.
  {
    const [x, y, z, turn] = [-1.06, 0.412, -12.92, 0];
    const roam = roamer(solid);
    const { me, told } = roam;
    const moves = mover({ bones, pose: (from, to, mix, turns, sizes, root) => bones.solve(turns, sizes, root) });
    const stepping = strider({ bones }, SIZE, solid);
    const state = { pose: 'neat', moves: true, time: 0, dt: PLAY_FRAME, fresh: true, pace: 0, air: 0, crouch: 0, bend: 0, lean: 0, beat: 0, wag: 0, high: 0, raise: 0, aside: 0, hang: 0, hangs: 1, head: [0, 0, 0], ears: [0, 0], fold: 0, paw: 0, turnedOver: false, play: quiet(), body: (turns) => stepping.stride(me, PLAY_FRAME, turns) };
    roam.place([x, y, z], turn - Math.PI + (8 * Math.PI) / 12);
    let [worst, last] = [0, null];
    for (let n = 0; n < 200; n++) {
      if (n === 50) told.stays = { turn, at: [x, y, z] };
      told.much = 0;
      roam.move(PLAY_FRAME);
      moves(Object.assign(state, { time: n * PLAY_FRAME, seated: me.seated }));
      state.fresh = false;
      const [c, s] = [Math.cos(me.turn), Math.sin(me.turn)];
      const [a, b, d] = Array.from(bones.world[bones.at.tail6].elements).slice(12, 15).map((v) => v * SIZE);
      const tip = [me.at[0] + a * c + d * s, me.at[1] + b, me.at[2] - a * s + d * c];
      if (last && me.seated > 0 && me.seated < 1) worst = Math.max(worst, Math.hypot(...tip.map((v, i) => v - last[i])));
      last = tip;
    }
    if (me.seated < 1) failures.push('Cassie stands on the plastic chair and does not sit down there, so what her tail does then was not measured.');
    else if (worst > PLAY_AGAIN.tail) failures.push(`Cassie sits down on the plastic chair with her tail against its back, and its tip jumps ${(worst * 100).toFixed(0)} cm in one picture, ceiling ${PLAY_AGAIN.tail * 100}. See tailOver in assets/js/scene/home/gait.js.`);
  }
  // Awake her eyes are open and asleep they are shut. Half shut for longer than it takes to close them she looks drunk.
  for (const pose of ['loaf', 'ring']) {
    let half = 0;
    let shut = 0;
    for (let t = 0; t < 44; t += PLAY_FRAME) { const { lids } = lolls(t, pose); if (lids < 0.05) shut++; if (lids > 0.15 && lids < 0.8) half++; }
    if (half > 90 || !shut) failures.push(`Where Cassie lies as a ${pose} her eyes are half shut for ${(half / 60).toFixed(1)} of 44 s, ceiling 1.5 s, and shut for ${(shut / 60).toFixed(0)} s, floor 1 s. See lolls in assets/js/scene/home/play/perches.js.`);
  }

  // Claws: she stands up at each thing, her paws pull on it, and she comes down on all fours.
  const clawing = roamer(solid);
  const scratch = scratcher(clawing, solid, silent, () => {});
  if (scratch.places.length < PLAY_CLAWS.least) failures.push(`Cassie finds ${scratch.places.length} things to scratch, floor ${PLAY_CLAWS.least}. See THINGS in assets/js/scene/home/play/scratch.js.`);
  for (const place of scratch.places) {
    const { me, told } = clawing;
    const { way, before } = place.scratches;
    clawing.place(clawing.spot(...before, way, 0.3) ?? before, way + 0.4);
    scratch.begin(place);
    let [high, far, time, shifts] = [0, [], 0, 0];
    for (; time < PLAY_CLAWS.within && (scratch.busy || time < 0.2); time += PLAY_FRAME) {
      const [[wasX, , wasZ], did] = [me.at, me.doing];
      Object.assign(told, { much: 0, errand: false });
      scratch.update(PLAY_FRAME, false);
      clawing.move(PLAY_FRAME);
      if (did !== 'fly' && me.doing === 'rest') shifts = Math.max(shifts, Math.hypot(me.at[0] - wasX, me.at[2] - wasZ));
      const { rears } = scratch;
      high = Math.max(high, rears?.up ?? 0);
      if (!rears || rears.up < high * 0.98) continue;
      for (const { at: paw, pulls } of rears.paws) if (pulls) { const hit = solid.ray(paw.x - Math.cos(way) * 0.2, paw.y, paw.z + Math.sin(way) * 0.2, Math.cos(way), 0, -Math.sin(way), 0.5); far.push(hit ? Math.abs(hit.t - 0.2) : 1); }
    }
    for (let t = 0; t < 0.5; t += PLAY_FRAME) { told.much = 0; clawing.move(PLAY_FRAME); }
    far.sort((a, b) => a - b);
    const onFeet = !scratch.busy && me.doing === 'walk' && !me.seated;
    // Once more, and this time somebody presses a key while she stands there with her head at the thing.
    let called = 0;
    clawing.place(clawing.spot(...before, way, 0.3) ?? before, way + 0.4);
    scratch.begin(place);
    for (let t = 0, up = 0; t < 4 && up < 0.8; t += PLAY_FRAME) { Object.assign(told, { much: 0, errand: false }); scratch.update(PLAY_FRAME, false); clawing.move(PLAY_FRAME); if ((scratch.rears?.up ?? 0) > high * 0.98) up += PLAY_FRAME; }
    for (let t = 0; t < 0.3; t += PLAY_FRAME) {
      const [wasX, , wasZ] = me.at;
      Object.assign(told, { much: 1, way: way + 2, errand: false });
      scratch.update(PLAY_FRAME, true);
      clawing.move(PLAY_FRAME);
      if (me.doing === 'walk') called = Math.max(called, Math.hypot(me.at[0] - wasX, me.at[2] - wasZ));
    }
    for (let t = 0; t < 0.6; t += PLAY_FRAME) { told.much = 0; scratch.update(PLAY_FRAME, false); clawing.move(PLAY_FRAME); }
    const says = [];
    if (!called || called > PLAY_CLAWS.called) says.push(called ? `called away in the middle all of her jumps ${(called * 100).toFixed(0)} cm in one picture, ceiling ${PLAY_CLAWS.called * 100} cm (gently in roam.js)` : 'called away in the middle she does not go');
    if (high < PLAY_CLAWS.stands) says.push(`she does not stand up (${(high * 100).toFixed(0)} cm, floor ${PLAY_CLAWS.stands * 100} cm)`);
    else if (!far.length || far[Math.floor(far.length * 0.8)] > PLAY_CLAWS.paw) says.push('her paws pull on nothing');
    if (!onFeet) says.push(`she is not on her feet after ${time.toFixed(1)} s`);
    if (shifts > PLAY_CLAWS.shifts) says.push(`all of her jumps ${(shifts * 100).toFixed(0)} cm aside in one picture, ceiling ${PLAY_CLAWS.shifts * 100} cm (shuffle in roam.js)`);
    if (says.length) failures.push(`Cassie does not scratch as she should at ${at(place.at)}: ${says.join(', ')}. See assets/js/scene/home/play/scratch.js.`);
  }

  // Where she gets round to the tree badly she hops there first, and scratches all the same.
  const hopping = roamer(solid);
  const claws = scratcher(hopping, solid, silent, () => {});
  hopping.place(hopping.spot(...PLAY_CLAWS.hops, 0.15) ?? PLAY_CLAWS.hops, PLAY_CLAWS.hops[3]);
  claws.begin(claws.places[0]);
  let [hopped, risen] = [false, 0];
  for (let t = 0; t < PLAY_CLAWS.within && (claws.busy || t < 0.2); t += PLAY_FRAME) {
    Object.assign(hopping.told, { much: 0, errand: false });
    claws.update(PLAY_FRAME, false);
    hopping.move(PLAY_FRAME);
    hopped ||= ['gather', 'fly'].includes(hopping.me.doing);
    risen = Math.max(risen, claws.rears?.up ?? 0);
  }
  if (!hopped) failures.push(`Cassie does not hop to the tree from ${at(PLAY_CLAWS.hops)}, so whether she scratches there after a hop was not tried.`);
  else if (risen < PLAY_CLAWS.stands) failures.push('Cassie hops round to the tree and then does not scratch it. See update in assets/js/scene/home/play/upright.js.');

  // What she presses: from somewhere each of them is before her, a lamp goes out and comes on again, and the radio as well.
  let radio = true;
  const buttons = presser(silent, { turns: (what, on) => { radio = on; } });
  const presses = roamer(solid);
  for (const button of buttons.buttons) {
    const [x, y, z] = button.at;
    let found = false;
    for (let k = 0; k < 160 && !found; k++) {
      const [round, far, low] = [k * 0.785, 0.38 + 0.1 * (Math.floor(k / 8) % 4), [0.06, 0.2, 0.35, 0.5, 0.58][Math.floor(k / 32)]];
      const spot = presses.spot(x + far * Math.cos(round), y - low, z - far * Math.sin(round), round + Math.PI, 0.12);
      if (!spot) continue;
      presses.place(spot, round + Math.PI);
      found = buttons.near(presses.me) === button;
    }
    if (!found) failures.push(`Cassie cannot get to the ${button.does} at ${at(button.at)} with a paw from anywhere. See BUTTONS in assets/js/scene/home/play/press.js.`);
    if (button.horn || button.bell) continue; // the bell is rung in checkCassieKnocks
    const level = () => {
      const rooms = Array.from({ length: 12 }, () => ({ lamp: 1, screen: 1 }));
      const shown = Array.from({ length: 12 }, () => ({ x: 1, y: 1 }));
      for (let t = 0; t < 40; t++) { for (const room of rooms) Object.assign(room, { lamp: 1, screen: 1 }); for (const room of shown) Object.assign(room, { x: 1, y: 1 }); buttons.follow(rooms, shown, PLAY_FRAME); }
      return button.radio ? [Number(radio)] : button.room === undefined ? [rooms[button.beams].screen, shown[button.beams].y] : [rooms[button.room].lamp, shown[button.room].x];
    };
    buttons.press(button);
    const dark = level();
    buttons.press(button);
    const light = level();
    if (Math.max(...dark) > 0.05 || Math.min(...light) < 0.95) failures.push(`The ${button.does} at ${at(button.at)} does not go off and on again under Cassie's paw: ${dark.map((v) => v.toFixed(2)).join(' and ')} after the first time, ceiling 0.05, ${light.map((v) => v.toFixed(2)).join(' and ')} after the second, floor 0.95. See follow in assets/js/scene/home/play/press.js.`);
  }

  // Through a puddle on the road: no print before it, a trail behind it, each of them on the ground and none in the water.
  const wet = pawPrints(both, { uTime: { value: 5 } });
  const wades = roamer(solid);
  const { legs, turns } = { legs: strider({ bones }, SIZE, solid), turns: Array.from({ length: bones.count }, () => new Quaternion()) };
  wades.place([16.2, -0.1, 8.95], 0);
  const born = wet.mesh.geometry.attributes.aBorn;
  const prints = () => Array.from({ length: born.count }, (_, i) => i).filter((i) => born.getY(i) > 0);
  let early = 0;
  for (let t = 0; t < 3.6; t += PLAY_FRAME) {
    Object.assign(wades.told, { way: 0, much: 1 });
    wades.move(PLAY_FRAME);
    legs.stride(wades.me, PLAY_FRAME, turns);
    wet.update(legs.paws);
    if (wades.me.at[0] < 16.5) early = Math.max(early, prints().length);
  }
  const lie = prints().map((i) => Array.from(wet.mesh.instanceMatrix.array.slice(i * 16 + 12, i * 16 + 15)));
  const stray = lie.filter(([x, y, z]) => Math.abs((solid.floor(x, y + 0.1, z, 0.4) ?? 99) + 0.004 - y) > PLAY_PRINTS.off || Math.abs((wet.water.at(x, z) ?? 99) - y) < 0.03);
  if (early || lie.length < PLAY_PRINTS.least || lie.length > PLAY_PRINTS.most || stray.length) failures.push(`Behind a puddle Cassie leaves ${lie.length} wet prints, floor ${PLAY_PRINTS.least}, ceiling ${PLAY_PRINTS.most}; ${early} lie before it and ${stray.length} not on dry ground. See assets/js/scene/home/play/prints.js.`);

  // Everything back: thrown about the whole place, all of it stands where it stood before two seconds are over.
  const parts = Object.fromEntries(loose.map(({ name, place }) => { const thing = new Object3D(); new Matrix4().fromArray(place).decompose(thing.position, thing.quaternion, thing.scale); return [name, thing]; }));
  const { things, hopsHome, update, wake } = looseThings([parts], solid, { knock() {} });
  const lost = () => things.filter(({ at: now, home, mid, turn, rest }) => now.distanceTo(new Vector3(home.x, home.y + mid, home.z)) > 0.005 || turn.angleTo(rest) > 0.02).length;
  things.forEach((thing, i) => { thing.v.set(2 * Math.sin(i), 3, 2 * Math.cos(i)); thing.w.set(5, i % 7, 3); wake(thing); });
  for (let t = 0; t < 1.2; t += PLAY_FRAME) update(PLAY_FRAME);
  const thrown = lost();
  hopsHome([0, 0, 0]);
  for (let t = 0; t < 2; t += PLAY_FRAME) update(PLAY_FRAME);
  if (thrown < 30) failures.push(`Only ${thrown} loose things could be thrown about where Cassie is played, floor 30, so whether they come back was not measured.`);
  else if (lost()) failures.push(`Two seconds after everything was to be put back, ${lost()} of ${thrown} things are not back where they stood. See hopsHome in assets/js/scene/home/play/things.js.`);

  // Up from each of these places by the key, in eight directions. Where she comes down nothing may be between there and where she lay: until 2027-01-02 she went through the stairs from their landing, and through a desk and two roofs.
  const through = [];
  for (const place of PERCHES) for (let k = 0; k < 8; k++) {
    const roam = roamer(solid);
    roam.place(place.spot, place.turn, 1);
    roam.told.stays = { turn: place.turn, at: place.spot };
    for (let i = 0; i < 60; i++) roam.move(PLAY_FRAME);
    const high = roam.me.at[1];
    roam.told.stays = null;
    let flies = false;
    for (let i = 0; i < 150; i++) {
      Object.assign(roam.told, { way: (k * Math.PI) / 4, much: 1 });
      roam.move(PLAY_FRAME);
      if (roam.me.doing === 'fly') flies = true;
      else if (flies && roam.me.doing === 'walk') break;
    }
    const deep = high - roam.me.at[1];
    if (flies && deep > 0.25 && solid.over(roam.me.at[0], roam.me.at[1] + 0.3, roam.me.at[2], deep) < deep - 0.25) through.push(`from ${at(place.spot)} to ${at(roam.me.at)}`);
  }
  if (through.length) failures.push(`Whoever gets Cassie up from a place where she lies sees her go through something solid, ${through.length} times of ${PERCHES.length * 8}, first ${through[0]}. See hopsOff in assets/js/scene/home/play/roam.js.`);

  // On the robot: it drives on under her, and she stays on it.
  const robot = Object.assign(new Object3D(), { userData: {} });
  const drives = ridden(robot);
  const rider = roamer(solid);
  const follows = (t) => { robot.position.set(...robotLine(0.1 + t * 0.0364)); const [ax, , az] = robotLine(0.112 + t * 0.0364); robot.rotation.y = Math.atan2(robot.position.z - az, ax - robot.position.x); drives.update(true); rider.told.stays.turn = drives.place.turn; };
  rider.told.stays = { turn: 0, at: drives.place.spot };
  follows(0);
  rider.place([...drives.place.spot], drives.place.turn);
  Object.assign(rider.told, { much: 0, stays: { turn: drives.place.turn, at: drives.place.spot } });
  let slides = 0;
  let from = null;
  for (let t = 0; t < 6; t += PLAY_FRAME) { follows(t); rider.move(PLAY_FRAME); if (t > 2) { from ??= robot.position.clone(); slides = Math.max(slides, Math.hypot(rider.me.at[0] - robot.position.x, rider.me.at[2] - robot.position.z)); } }
  if (rider.me.seated < 1 || slides > 0.02 || robot.position.distanceTo(from) < 0.5) failures.push(`On the robot in the workshop Cassie ${rider.me.seated < 1 ? 'does not sit down' : `slides ${(slides * 100).toFixed(0)} cm off it, ceiling 2 cm`}, while it drives ${robot.position.distanceTo(from).toFixed(1)} m. See ridden in assets/js/scene/home/play/perches.js.`);
}

// ---- what she knocks over, sets swinging and presses on her hind legs ----
const PLAY_KNOCKS = { sides: 16, over: 0.9, rest: 5, high: 0.05, inHer: 0.12, off: 0.3 }; // from so many sides each is tried at sixty and at twenty pictures a second, and so often it goes over: always as it is; s until it lies still: 3.1; m that it may lie over the ground; s that it may be in her; m that she gets away afterwards
const PLAY_NET = { hits: 2, paw: 0.08, out: 0.5 }; // how often she hits it before she has had enough: 3 as it is; m from her paw to the net at that moment: 0.034 at sixty, 0.061 at twenty; m that it may swing out, or it hits the counter
const PLAY_TAPS = [60, 50, 44, 38, 33, 30, 24, 20]; // pictures a second
const PLAY_REACH = { paw: 0.05, places: 6, low: 0.05, bent: 1, shoved: 0.045 }; // m from her paw to what she presses standing up: nothing as it is; from how many places round it that has to work; how often of those she may be so much lower (m) than usual up there or a moment later, with her head under the edge: never as it is; and m that she may get on in one picture after it: 0.018 as it is, 0.08 on 2026-12-30, when on all fours she stood in the edge and was pushed out of it
// Behind the plants at the yard's wall, and which way she looks there: whoever holds one key gets her out, whichever does not lead into the wall.
const PLAY_NOOKS = { at: [[3.11, 0, -9.59, -2.985], [2.20, 0, -9.59, -0.10]], ways: 7, within: 4 }; // s: 2.6 as it is, never in three directions of the first place on 2026-12-30
async function checkCassieKnocks() {
  const [{ solidOf, treesOf, growTree, trianglesOf, together }, { roamer }, { looseThings }, { toppler }, { swatter }, { swinging }, { reacher }, { presser }, { PERCHES, carried }, { LENS, follower }, { Matrix4, Object3D, Quaternion, Vector3 }] = await Promise.all(['play/solid.js', 'play/roam.js', 'play/things.js', 'play/topple.js', 'play/swat.js', 'play/swings.js', 'play/reach.js', 'play/press.js', 'play/perches.js', 'play/eye.js'].map(importHouseSums).concat(import(pathToFileURL(resolve(repoRoot, 'assets/vendor/three/three.core.min.js')).href)));
  const { both, solid } = await cassiesWorld();
  const at = (point) => point.map((v) => v.toFixed(2)).join(', ');
  const silent = new Proxy({}, { get: () => () => {} });
  const lists = both.map(({ table }) => Object.fromEntries(table.parts.filter((part) => part.at && /^(loose|stands|hung|lever)/.test(part.name)).map((part) => {
    const mesh = new Object3D();
    new Matrix4().fromArray(part.at).decompose(mesh.position, mesh.quaternion, mesh.scale);
    mesh.userData = { name: part.name, home: mesh.position.clone(), rest: mesh.quaternion.clone() };
    mesh.updateMatrixWorld(true);
    return [part.name, mesh];
  })));
  const things = looseThings(lists, solid, { knock() {} });
  const { larger } = things;
  const tilt = ({ turn }) => (Math.acos(Math.max(-1, Math.min(1, 1 - 2 * (turn.x ** 2 + turn.z ** 2)))) * 180) / Math.PI;
  if (larger.length < 5) { failures.push(`Only ${larger.length} larger things can be knocked over where Cassie is played, floor 5. See stands in assets/models/_source/home/play/loosen.py.`); return; }

  // Until then such a thing is as solid as if it were built in, with everything one can ask about it.
  const built = solidOf(growTree(together(both.map(({ table, lists: shapes }) => trianglesOf(table, shapes, null, true)))));
  let differs = 0;
  for (const { home, high, wide } of larger) for (let k = 0; k < 40; k++) {
    const [round, far, up] = [k * 2.4, (wide + 0.2) * ((k % 7) / 6), (high + 0.3) * ((k % 11) / 10)];
    const point = [home.x + far * Math.cos(round), home.y + up, home.z + far * Math.sin(round)];
    const same = [(world) => world.floor(...point, 2), (world) => world.over(...point, 2), (world) => Number(world.touches(...point, 0.06)), (world) => world.ray(...point, Math.cos(round + 2), 0.1, Math.sin(round + 2), 1)?.t ?? 9, (world) => world.push([...point], 0.05, null, true, 1)];
    if (same.some((asks) => Math.abs((asks(solid) ?? 99) - (asks(built) ?? 99)) > 1e-3)) differs++;
  }
  if (differs) failures.push(`What can be knocked over is not felt by Cassie as it stands there: ${differs} of ${larger.length * 40} places round it are answered differently from the same shapes built in. See mover in assets/js/scene/home/play/solid.js.`);

  // One click beside each of them, from all sides.
  const shoulders = ({ me }) => [['chest', 0.17], ['hips', 0.17]].map(([part, up]) => [me[part].at[0], me[part].at[1] + up, me[part].at[2]]);
  for (const kind of new Set(larger.map(({ name }) => name))) {
    const all = larger.filter(({ name }) => name === kind);
    let [tried, over, late, hangs, inHer, stuck] = [0, 0, 0, 0, 0, 0];
    for (const one of all) for (let side = 0; side < PLAY_KNOCKS.sides; side++) {
      things.tidy();
      const pictures = side % 2 ? 20 : 60;
      const turn = (side * 2 * Math.PI) / PLAY_KNOCKS.sides;
      const walker = roamer(solid);
      const { me, told } = walker;
      const far = one.wide + 0.5;
      const spot = walker.spot(one.home.x - Math.cos(turn) * far, one.home.y, one.home.z + Math.sin(turn) * far, turn, 0.12);
      if (!spot || Math.abs(spot[1] - one.home.y) > 0.1) continue;
      walker.place(spot, turn);
      const topple = toppler(walker, things, solid, () => {});
      const frame = (much = 0) => { Object.assign(told, { much, errand: false }); topple.update(1 / pictures, false); walker.move(1 / pictures); if (told.stays && !topple.busy) told.stays = null; things.update(1 / pictures, me); };
      for (let n = 0; n < 6; n++) frame();
      const goal = topple.near();
      if (!goal) continue; // in a corner there is no side from which it has room to fall
      tried++;
      topple.begin(goal);
      const { thing } = goal;
      let [time, within] = [0, 0];
      for (; time < PLAY_KNOCKS.rest + 4 && !(time > 1 && !topple.busy && thing.asleep); time += 1 / pictures) {
        frame();
        if (shoulders(walker).some((point) => thing.large.touches(...point, 0.06))) within += 1 / pictures;
      }
      if (tilt(thing) > 45) over++;
      if (!thing.asleep || time > PLAY_KNOCKS.rest + 2) late++;
      const lowest = Math.min(...thing.dots.map((dot) => { const point = dot.clone().applyQuaternion(thing.turn).add(thing.at); return point.y - thing.knob - (things.without(thing, () => solid.floor(point.x, point.y + 0.3, point.z, 1)) ?? point.y); }));
      if (Math.abs(lowest) > PLAY_KNOCKS.high) hangs++;
      if (within > PLAY_KNOCKS.inHer) inHer++;
      let away = 0;
      for (const aside of [Math.PI, Math.PI / 2, -Math.PI / 2]) {
        const from = [...me.at];
        told.way = turn + aside;
        for (let t = 0; t < 1.6 && away < PLAY_KNOCKS.off; t += 1 / pictures) { frame(1); away = Math.hypot(me.at[0] - from[0], me.at[2] - from[2], me.at[1] - from[1]); }
      }
      if (away < PLAY_KNOCKS.off) stuck++;
    }
    const says = [];
    if (tried < 6 * all.length) says.push(`she is offered it from ${tried} places only, floor ${6 * all.length}`);
    if (over < tried * PLAY_KNOCKS.over) says.push(`it goes over ${over} of ${tried} times`);
    if (late) says.push(`${late} times it does not come to rest`);
    if (hangs) says.push(`${hangs} times it lies in the ground or over it`);
    if (inHer) says.push(`${inHer} times it goes through her`);
    if (stuck) says.push(`${stuck} times she cannot walk away afterwards`);
    if (says.length) failures.push(`Cassie does not knock over a ${kind} as she should: ${says.join(', ')}. See assets/js/scene/home/play/topple.js and things.js.`);
  }

  // Where the chair comes to lie is in the picture, and so is she, in a wide window and in that of a phone. In an upright one it lay beside the picture on 2026-12-30.
  for (const aspect of [1.6, 0.59]) {
    things.tidy();
    const chair = larger.find(({ name }) => name === 'chair');
    const walker = roamer(solid);
    const { me, told } = walker;
    const view = follower(solid);
    const turn = Math.atan2(0.8, -0.1);
    walker.place(walker.spot(chair.home.x + 0.1, chair.home.y, chair.home.z + 0.8, turn, 0.3), turn);
    view.start(me);
    const topple = toppler(walker, things, solid, ({ at: falls }) => { view.beside(me, 1, -0.14, 1.45); view.minds(falls, 3.4, aspect); });
    for (let n = 0; n < 6; n++) walker.move(PLAY_FRAME);
    topple.begin(topple.near());
    for (let t = 0; t < 6 && !(chair.large.upset && chair.asleep); t += PLAY_FRAME) { Object.assign(told, { much: 0, errand: false }); topple.update(PLAY_FRAME, false); walker.move(PLAY_FRAME); if (told.stays && !topple.busy) told.stays = null; things.update(PLAY_FRAME, me); view.update(PLAY_FRAME, me, 0); }
    const { at: eye, seen, tilted } = view.eye;
    // How far a place is from the middle of the picture to its side, 1 at the edge.
    const across = ([x, y, z]) => { const [dx, dy, dz] = [x - eye[0], y - eye[1], z - eye[2]]; return (dx * Math.sin(seen) + dz * Math.cos(seen)) / (((dx * Math.cos(seen) - dz * Math.sin(seen)) * Math.cos(tilted) + dy * Math.sin(tilted)) * Math.tan((LENS * Math.PI) / 360) * aspect); };
    const [hers, its] = [across(me.at), across(chair.at.toArray())];
    if (Math.max(Math.abs(hers), Math.abs(its)) > 0.92) failures.push(`In a window ${aspect} times as wide as it is high the chair that Cassie knocks over comes to lie ${its.toFixed(2)} aside of the middle of the picture and she stands at ${hers.toFixed(2)}, ceiling 0.92, where 1 is the edge: one of them is beside the picture. See minds in assets/js/scene/home/play/eye.js.`);
  }

  // The stool with the glass of tea on it: the glass comes down as well, one of its two places to sit is gone while it lies there, and the bell brings all of it back.
  things.tidy();
  const stool = larger.find(({ name }) => name === 'stool');
  const glass = things.things.find(({ name, home }) => name === 'glass' && stool && Math.hypot(home.x - stool.home.x, home.z - stool.home.z) < 0.2);
  const places = carried(larger);
  const seat = PERCHES.find(({ spot }) => stool && Math.hypot(spot[0] - stool.home.x, spot[2] - stool.home.z) < 0.2);
  if (!stool || !glass || !seat) failures.push('The stool in the yard, the glass of tea on it or the place where Cassie sits on it is not where it was, so what becomes of them when it falls was not measured.');
  else {
    places.update();
    const offered = !seat.gone;
    const mark = new Vector3(stool.home.x, stool.home.y + 0.4, stool.home.z + 0.19);
    for (let t = 0; t < 4; t += PLAY_FRAME) { if (t < 0.12) things.leanOn(stool, mark, new Vector3(0, 0, -things.pushFor(stool, Math.PI / 2, 0.4))); things.update(PLAY_FRAME); }
    places.update();
    if (tilt(stool) < 45 || glass.at.y > 0.2) failures.push(`When the stool in the yard is pushed over, it leans by ${tilt(stool).toFixed(0)} degrees, floor 45, and the glass of tea that stood on it is ${glass.at.y.toFixed(2)} m high, ceiling 0.2. See under in assets/js/scene/home/play/things.js.`);
    if (!offered || !seat.gone) failures.push(`Cassie is ${offered ? 'still ' : 'not '}offered a place on the stool in the yard ${offered ? 'when it lies on its side' : 'as it stands there'}. See carried in assets/js/scene/home/play/perches.js.`);
    // Somebody rings while she stands where the stool belongs: it waits until she has gone.
    const walker = roamer(solid);
    walker.place([stool.home.x, stool.home.y, stool.home.z], 0);
    things.hopsHome(walker.me.at);
    for (let t = 0; t < 2; t += PLAY_FRAME) things.update(PLAY_FRAME, walker.me);
    const waits = Math.hypot(stool.at.x - stool.home.x, stool.at.z - stool.home.z) > 0.1;
    walker.place([stool.home.x + 1.2, stool.home.y, stool.home.z - 0.6], 0);
    for (let t = 0; t < 2; t += PLAY_FRAME) things.update(PLAY_FRAME, walker.me);
    places.update();
    if (!waits) failures.push('What Cassie has knocked over comes back into the place where she stands. See waits in assets/js/scene/home/play/things.js.');
    if (things.away() || seat.gone || !stool.large.there) failures.push(`Two seconds after everything was to go back, ${things.away()} things are not where they stood${seat.gone ? ', and the stool is no place to sit any more' : ''}${stool.large.there ? '' : ', and the stool is not solid'}. See hopsHome in assets/js/scene/home/play/things.js.`);
  }

  // The broom slides down the wall it leans on.
  things.tidy();
  const broom = things.things.find(({ name }) => name === 'broom');
  if (!broom) failures.push('There is no broom in the yard any more that Cassie could knock over. See yard_work.py in assets/models/_source/home/play.');
  else {
    const walker = roamer(solid);
    const swat = swatter(walker, things);
    const turn = Math.PI;
    walker.place(walker.spot(broom.home.x + 0.45, broom.home.y, broom.home.z - 0.05, turn, 0.2), turn);
    swat.begin();
    for (let t = 0; t < 5; t += PLAY_FRAME) { walker.told.much = 0; swat.update(PLAY_FRAME); walker.move(PLAY_FRAME); things.update(PLAY_FRAME, walker.me, swat.thing); }
    if (tilt(broom) < 60) failures.push(`The broom in the yard leans by ${tilt(broom).toFixed(0)} degrees after a click beside it, floor 60: it does not come down. See leaning in assets/js/scene/home/play/things.js.`);
  }
  things.tidy();

  // The net of onions: she hits it, it swings out and comes back, and neither goes through her nor into the counter.
  for (const pictures of [60, 20]) {
    const walker = roamer(solid);
    const { me, told } = walker;
    const hits = [];
    const swings = swinging(lists, walker, solid, { knock(kind, hard, point) { hits.push(point.clone()); } }, () => {});
    const { net, pans, beam } = swings;
    const spot = walker.spot(net.home.x + 0.45, net.home.y - net.long - net.over, net.home.z - 0.42, -2.39, 0.2);
    if (spot) walker.place(spot, -2.39);
    let [far, out, inHer, inWall] = [0, 0, 0, 0];
    const frame = () => { Object.assign(told, { much: 0, errand: false }); swings.update(1 / pictures, false); walker.move(1 / pictures); if (told.stays && !swings.busy) told.stays = null; };
    for (let n = 0; n < 6; n++) frame();
    if (!spot || !swings.near()?.net) { failures.push('Cassie is not offered the net of onions in the store when she stands before it. See near in assets/js/scene/home/play/swings.js.'); break; }
    swings.bats();
    for (let t = 0; t < 9; t += 1 / pictures) {
      const before = hits.length;
      frame();
      const middle = swings.middleOf(net);
      if (hits.length > before) far = Math.max(far, Math.min(...(swings.rears?.paws ?? []).map((paw) => paw.at.distanceTo(middle))) - net.thick);
      out = Math.max(out, Math.hypot(net.x, net.z));
      if (Math.hypot(me.hips.at[0] - middle.x, me.hips.at[2] - middle.z) < 0.15) inHer++;
      if (solid.touches(middle.x, middle.y, middle.z, net.thick * 0.8)) inWall++;
    }
    if (hits.length < PLAY_NET.hits || far > PLAY_NET.paw || out < 0.2 || out > PLAY_NET.out || inHer || inWall) failures.push(`Cassie does not play with the net of onions as she should at ${pictures} pictures a second: ${hits.length} hits, floor ${PLAY_NET.hits}; her paw is ${(far * 100).toFixed(0)} cm from it at the worst, ceiling ${PLAY_NET.paw * 100}; it swings out to ${out.toFixed(2)} m, floor 0.2, ceiling ${PLAY_NET.out}; ${inHer} pictures in her, ${inWall} in a wall. See bats in assets/js/scene/home/play/swings.js.`);
    // The balance: the pan under her paw goes down and the other one up, and after a while they are level.
    const high = pans.map((pan) => swings.middleOf(pan).y);
    walker.place([me.at[0] + 3, me.at[1], me.at[2] - 6], 0);
    swings.presses(pans[0]);
    let [low, up] = [high[0], high[1]];
    for (let t = 0; t < 30; t += 1 / pictures) { frame(); low = Math.min(low, swings.middleOf(pans[0]).y); up = Math.max(up, swings.middleOf(pans[1]).y); }
    if (high[0] - low < 0.04 || up - high[1] < 0.04 || !beam.still || pans.some((pan, i) => Math.abs(swings.middleOf(pan).y - high[i]) > 0.002)) failures.push(`The balance in the store does not rock as it should at ${pictures} pictures a second: the pan under Cassie's paw goes down by ${((high[0] - low) * 100).toFixed(1)} cm and the other up by ${((up - high[1]) * 100).toFixed(1)}, floor 4 each, and half a minute later it is ${beam.still ? 'still' : 'not still'}. See level in assets/js/scene/home/play/swings.js.`);
  }

  // Three taps in a row at one place, a lamp or a key of the old computer, at any number of pictures a second. On 2026-12-30 one only counted if a picture fell into the last sixtieth of a second in which her paw comes down, so at forty a second many clicks did nothing.
  const missed = [];
  for (const pictures of PLAY_TAPS) for (let part = 1; part <= 6; part++) {
    const walker = roamer(solid);
    const spot = walker.spot(0, 0, -2, 0, 1);
    walker.place(spot, 0);
    const swat = swatter(walker, things);
    let taps = 0;
    swat.tap({ times: 3, place: () => [spot[0] + 0.4, spot[1] + 0.3, spot[2]], hit() { taps++; } });
    // The first picture is a shorter one, or all of them would fall at the same moments every time.
    for (let n = 0; n < 4 * pictures && swat.busy; n++) { const dt = (n ? 1 : part / 6) / pictures; walker.told.much = 0; swat.update(dt); walker.move(dt); }
    if (taps !== 3) missed.push(`${taps} of 3 taps at ${pictures} pictures a second`);
  }
  if (missed.length) failures.push(`Whoever has Cassie press something three times in a row gets ${missed[0]}, and ${missed.length} of ${PLAY_TAPS.length * 6} times not all of them. See keys in assets/js/scene/home/play/swat.js.`);

  // What is higher than her shoulders she reaches on her hind legs: the bell, the lantern in the courtyard, the headlamps of the car. The bell puts everything back, and a switch on the wall moves.
  let [rung, clicked] = [0, 0];
  const buttons = presser(new Proxy({}, { get: (_, name) => () => { if (name === 'clicks') clicked++; } }), { turns() {} }, Object.assign({}, ...lists), () => { rung++; });
  for (const button of buttons.buttons) {
    const [x, y, z] = button.at;
    let [places_, worst, bent, shoved] = [0, 0, 0, 0];
    for (let k = 0; k < 40 && places_ < 12; k++) {
      const walker = roamer(solid);
      const { me, told } = walker;
      const [round, far] = [k * 2.4, 0.4 + 0.1 * (k % 4)];
      const spot = walker.spot(x + far * Math.cos(round), y - 0.55, z - far * Math.sin(round), round + Math.PI, 0.12);
      if (!spot || solid.over(spot[0], spot[1] + 0.1, spot[2], 1) < 0.5) continue;
      walker.place(spot, round + Math.PI);
      const reach = reacher(walker, solid);
      if (!reach.needs(button.at)) continue;
      const place = buttons.near(me) === button && reach.place(button.at);
      if (!place) continue;
      // Every other time she has just come out from under something, the car for one, and is still ducked.
      if (places_ % 2) { walker.place(place.before, place.way); [me.duck, me.low] = [1, 0.175]; }
      let hit = null;
      let low = 0; // m she stands lower than usual, up there and once she is down again
      reach.begin(place, button.at, () => { hit = Math.min(...reach.rears.paws.map((paw) => paw.at.distanceTo(new Vector3(x, y, z)))); low = me.low; if (places_ === 0) buttons.press(button); });
      // How far her shoulders get in one picture once her paw has been on it: whatever she stands in on all fours pushes her out at once.
      const moves = () => { const [wasX, , wasZ] = me.chest.at; walker.move(PLAY_FRAME); if (hit !== null && me.doing !== 'fly') shoved = Math.max(shoved, Math.hypot(me.chest.at[0] - wasX, me.chest.at[2] - wasZ)); };
      let time = 0;
      for (; time < 6 && (reach.busy || time < 0.1); time += PLAY_FRAME) { Object.assign(told, { much: 0, errand: false }); reach.update(PLAY_FRAME, false); moves(); if (told.stays && !reach.busy) told.stays = null; }
      // Where something is in the way after all she leaves it.
      if (hit === null) continue;
      places_++;
      for (let n = 0; n < 40; n++) { Object.assign(told, { much: 0, errand: false }); moves(); }
      if (Math.max(low, me.low) > PLAY_REACH.low) bent++;
      worst = Math.max(worst, hit, Math.hypot(place.close[0] - x, place.close[2] - z) - 0.53);
    }
    const high = buttons.buttons.filter(({ bell, beams, lever, room }) => bell || beams !== undefined || (room === 3 && !lever));
    if (high.includes(button) && bent > PLAY_REACH.bent) failures.push(`Cassie stands there bent when she has pressed the ${button.bell ? 'bell' : button.does} at ${at(button.at)}: ${bent} of ${places_} times she is more than ${PLAY_REACH.low * 100} cm lower than usual, ceiling ${PLAY_REACH.bent}. See freeAgain in assets/js/scene/home/play/upright.js and stands in roam.js.`);
    if (shoved > PLAY_REACH.shoved) failures.push(`When Cassie comes down after pressing the ${button.bell ? 'bell' : button.does} at ${at(button.at)}, she is pushed ${(shoved * 100).toFixed(0)} cm in one picture, ceiling ${PLAY_REACH.shoved * 100}: she comes down where she has no room. See freeAgain in assets/js/scene/home/play/upright.js.`);
    if (high.includes(button) && (places_ < PLAY_REACH.places || worst > PLAY_REACH.paw)) failures.push(`Cassie reaches the ${button.bell ? 'bell' : button.does} at ${at(button.at)} from ${places_} places, floor ${PLAY_REACH.places}, her paw ${(worst * 100).toFixed(0)} cm off at the worst, ceiling ${PLAY_REACH.paw * 100}. See place in assets/js/scene/home/play/reach.js.`);
  }
  if (!rung) failures.push('The bell at the tree in the courtyard does not put everything back. See press in assets/js/scene/home/play/press.js.');
  const flips = buttons.buttons.filter(({ lever, bell }) => lever && !bell);
  const rooms = () => Array.from({ length: 12 }, () => ({ lamp: 1, screen: 1 }));
  const shown = () => Array.from({ length: 12 }, () => ({ x: 1, y: 1 }));
  for (const button of flips) {
    const lever = lists.map((list) => list[button.lever]).find(Boolean);
    buttons.tidy();
    for (let n = 0; n < 60; n++) buttons.follow(rooms(), shown(), PLAY_FRAME);
    const was = lever?.quaternion.clone();
    buttons.press(button);
    for (let n = 0; n < 60; n++) buttons.follow(rooms(), shown(), PLAY_FRAME);
    if (!lever || lever.quaternion.angleTo(was) < 0.5) failures.push(`The light switch at ${at(button.at)} does not move when Cassie presses it. See levers in assets/js/scene/home/play/press.js.`);
  }
  if (flips.length < 2) failures.push(`${flips.length} light switches on the walls can be pressed by Cassie, floor 2: kitchen and garage. See BUTTONS in assets/js/scene/home/play/press.js.`);

  // Behind the plants there is no room to turn: she backs out, whichever key is held.
  const held = [];
  for (const [x, y, z, turn] of PLAY_NOOKS.at) for (let k = 0; k < PLAY_NOOKS.ways; k++) {
    const walker = roamer(solid);
    walker.place([x, y, z], turn);
    let away = null;
    for (let t = 0; t < PLAY_NOOKS.within && away === null; t += PLAY_FRAME) {
      Object.assign(walker.told, { way: (k * Math.PI) / 6, much: t < 0.2 ? 0 : 1, errand: false });
      walker.move(PLAY_FRAME);
      if (Math.hypot(walker.me.at[0] - x, walker.me.at[2] - z) > 0.4) away = t;
    }
    if (away === null) held.push(`${at([x, y, z])} told ${k * 30} degrees`);
  }
  if (held.length) failures.push(`Whoever holds one key behind the plants in the yard waits for nothing: in ${held.length} of ${PLAY_NOOKS.at.length * PLAY_NOOKS.ways} directions Cassie is still there after ${PLAY_NOOKS.within} s, the first at ${held[0]}. See backsOut in assets/js/scene/home/play/roam.js.`);
}

// ---- what she hooks out of a shelf, what she walks into, and small things among each other ----
// How many tins stand in shelves at least, from how many places before it she tries each, and so many are looked at for that; s until her paw is on the lid: 2.2 as it is; m from her true paw to it: 0.04; m it falls: 0.46; s until it lies still: 5.3; m it may be in her on its way down: 0.05; how many beside it may go with it: none as it is, or two where she hops into place right before the shelf and bumps into them. from how many places beside it she pushes each of the others, and how often one of them has to go over an edge then; m it may move before her paw is out, and in this share of the clicks it may be more: never as it is.
const PLAY_SHELVES = { least: 18, places: 2, tries: 48, soon: 2.8, paw: 0.06, falls: 0.35, rest: 8, inHer: 0.07, others: 2, from: 5, pushed: 12, still: 0.012, shoves: 0.03 };
const PLAY_NOWHERE = ['the tin at -9.00, 0.88, -2.76']; // on the tool cart in the garage, which is too small to stand on and too high to reach
const PLAY_ROWS = { rounds: 24, long: 14, deep: 0.04, solid: 0.045 }; // tins and jars pulled about at random, in so many rounds of so many seconds: m they may be in each other, 0.026 as it is, and in something solid, 0.029
const PLAY_AMONG = { plays: 30, seconds: 8, deep: 0.03, most: 0.012 }; // she goes, runs and jumps about between them: in this share of the pictures something may be so deep (m) in her, 0.3 % as it is, 2.8 % when they did not feel her
const PLAY_HER = [['chest', 0.03, 0.17, 0.095], ['at', 0, 0.17, 0.09], ['hips', 0, 0.17, 0.095], ['chest', 0.17, 0.27, 0.07], ['chest', 0.04, 0.05, 0.05], ['hips', -0.02, 0.05, 0.05]]; // her chest, her middle, her hips, her head and her legs as balls: which end of her, how far ahead of it, how high, how thick
async function checkCassieShelves() {
  const [{ roamer }, { looseThings }, { reacher }, { swatter }, { spilledSugar }, { relit }, { strider }, { Skeleton }, { Matrix4, Object3D, Quaternion, ShaderMaterial, Vector3, Vector4 }] = await Promise.all(['play/roam.js', 'play/things.js', 'play/reach.js', 'play/swat.js', 'play/spills.js', 'play/relit.js', 'play/stride.js', 'grow.js'].map(importHouseSums).concat(import(pathToFileURL(resolve(repoRoot, 'assets/vendor/three/three.core.min.js')).href)));
  const { both, solid } = await cassiesWorld();
  const bones = new Skeleton(JSON.parse(await readFile(resolve(repoRoot, 'assets/models/home/cat.json'), 'utf8')));
  let seed = 90210;
  const chance = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  const things = looseThings(both.map(({ table }) => Object.fromEntries(table.parts.filter((part) => part.at && /^(loose|stands)/.test(part.name)).map((part) => {
    const mesh = new Object3D();
    new Matrix4().fromArray(part.at).decompose(mesh.position, mesh.quaternion, mesh.scale);
    mesh.updateMatrixWorld(true);
    return [part.name, mesh];
  }))), solid, { knock() {} });
  const small = things.things.filter(({ large }) => !large);
  const named = ({ name, home }) => `the ${name} at ${home.toArray().map((v) => v.toFixed(2)).join(', ')}`;
  const [spot_, back] = [new Vector3(), new Quaternion()];
  // How deep a ball is in one of them, and how deep the rims of one are in another.
  const inside = (thing, point, thick) => {
    spot_.set(...point).sub(thing.at);
    if (thing.round) return thick + thing.wide - spot_.length();
    spot_.applyQuaternion(back.copy(thing.turn).invert());
    const [side, top] = [Math.hypot(spot_.x, spot_.z) - thing.wide, Math.abs(spot_.y) - (spot_.y > 0 ? thing.high - thing.mid : thing.mid)];
    return thick - Math.hypot(Math.max(side, 0), Math.max(top, 0)) - Math.min(0, Math.max(side, top));
  };
  const rims = ({ at, turn, high, wide, mid }) => [0, 0.5, 1].flatMap((y) => Array.from({ length: 12 }, (_, k) => new Vector3(wide * Math.cos((k * Math.PI) / 6), y * high - mid, wide * Math.sin((k * Math.PI) / 6)).applyQuaternion(turn).add(at)));
  const inHer = (thing, me) => Math.max(...PLAY_HER.map(([part, ahead, high, thick]) => { const [x, y, z] = part === 'at' ? me.at : me[part].at; return inside(thing, [x + Math.cos(me.turn) * ahead, y + high, z - Math.sin(me.turn) * ahead], thick); }));
  const far = (thing) => Math.hypot(thing.at.x - thing.home.x, thing.at.z - thing.home.z);
  const fallen = (thing) => thing.home.y - (thing.at.y - thing.mid);

  // From the floor before it she stands up at the shelf and hooks it out. What nobody can hook she can push, from beside it or from below.
  const before = (thing, k) => {
    const walker = roamer(solid);
    const [round, away] = [k * 2.4, 0.45 + 0.08 * (k % 5)];
    const turn = round + Math.PI + ((k * 0.37) % 1 - 0.5) * 0.7;
    const spot = walker.spot(thing.home.x + away * Math.cos(round), thing.home.y - 0.45, thing.home.z - away * Math.sin(round), turn, 0.1);
    if (!spot || spot[1] > thing.home.y - 0.25) return null;
    walker.place(spot, turn);
    return { walker, spot, offered: () => things.shelved(walker.me).find(({ t }) => t === thing) };
  };
  const above = (thing) => small.find((other) => other !== thing && other.home.y > thing.home.y + 0.05 && other.home.y < thing.home.y + thing.high + 0.02 && Math.hypot(other.home.x - thing.home.x, other.home.z - thing.home.z) < thing.wide);
  const shelf = small.filter((thing) => thing.name !== 'broom' && (above(thing) || Array.from({ length: PLAY_SHELVES.tries }).some((_, k) => before(thing, k)?.offered())));
  const canPush = (thing) => placeBeside(roamer(solid), solid, thing) || Array.from({ length: PLAY_SHELVES.tries }).some((_, k) => { const placed = before(thing, k); return placed && things.near(placed.walker.me) === thing; });
  const nowhere = small.filter((thing) => thing.name !== 'broom' && !shelf.includes(thing) && !canPush(thing)).map(named).filter((name) => !PLAY_NOWHERE.includes(name));
  if (nowhere.length) failures.push(`${nowhere.length} loose things stand where Cassie gets at them from nowhere, the first is ${nowhere[0]}. See shelved in assets/js/scene/home/play/things.js.`);
  if (shelf.length < PLAY_SHELVES.least) failures.push(`Only ${shelf.length} things stand in shelves where Cassie is played, floor ${PLAY_SHELVES.least}. See stand_loose in assets/models/_source/home/play/store.py.`);
  const wrong = [];
  for (const [n, thing] of shelf.entries()) {
    const dt = 1 / (n % 2 ? 25 : 60);
    let done = 0;
    for (let k = 0; k < PLAY_SHELVES.tries && done < PLAY_SHELVES.places; k++) {
      things.tidy();
      const placed = before(thing, k);
      if (!placed) continue;
      const { walker, spot, offered } = placed;
      const { me, told } = walker;
      const reach = reacher(walker, solid);
      // What carries another stays where it is until that one is gone.
      const upon = above(thing);
      if (upon) { if (offered()) { wrong.push(`${named(thing)}: she takes it although another one stands on it`); break; } upon.at.y -= 4; }
      const one = offered();
      const stands = one && reach.beside(thing, one.out);
      if (!stands) continue;
      done++;
      const legs = strider({ bones }, 0.38, solid);
      const turns = Array.from({ length: bones.count }, () => new Quaternion());
      let [came, gap, deep, t] = [null, null, 0, 0];
      reach.hooks(stands, thing.at, (paw, v) => { if (came === null) { came = t; gap = paw.clone(); } things.leanOn(thing, paw, v); });
      for (; t < PLAY_SHELVES.rest && !(t > 1 && !reach.busy && thing.asleep); t += dt) {
        Object.assign(told, { much: 0, errand: false });
        reach.update(dt, false);
        walker.move(dt);
        if (told.stays && !reach.busy) told.stays = null;
        things.update(dt, me);
        if (came === null || typeof gap !== 'number') bones.solve(turns, bones.poses.stand.sizes, legs.stride(me, dt, turns, { rears: reach.rears }));
        if (gap && typeof gap !== 'number') gap = Math.min(...['handL', 'handR', 'toesL', 'toesR'].map((name) => { const [a, b, d] = Array.from(bones.world[bones.at[name]].elements).slice(12, 15).map((v) => v * 0.38); const [c, s] = [Math.cos(me.turn), Math.sin(me.turn)]; return Math.hypot(me.at[0] + a * c + d * s - gap.x, me.at[1] + b - gap.y, me.at[2] - a * s + d * c - gap.z); }));
        if (came !== null) deep = Math.max(deep, inHer(thing, me));
      }
      const others = small.filter((other) => other !== thing && other !== upon && (far(other) > 0.05 || fallen(other) > 0.1)).length;
      const from = `from ${spot.map((v) => v.toFixed(2)).join(', ')}`;
      if (came === null || came > PLAY_SHELVES.soon) wrong.push(`${named(thing)} ${from}: her paw is on it ${came === null ? 'never' : `only after ${came.toFixed(1)} s`}`);
      else if (gap > PLAY_SHELVES.paw) wrong.push(`${named(thing)} ${from}: her paw is ${(gap * 100).toFixed(0)} cm from its lid`);
      else if (fallen(thing) < PLAY_SHELVES.falls) wrong.push(`${named(thing)} ${from}: it does not fall`);
      else if (!thing.asleep) wrong.push(`${named(thing)} ${from}: it does not lie still after ${PLAY_SHELVES.rest} s`);
      else if (deep > PLAY_SHELVES.inHer) wrong.push(`${named(thing)} ${from}: it falls through her, ${(deep * 100).toFixed(0)} cm deep`);
      else if (others > PLAY_SHELVES.others) wrong.push(`${named(thing)} ${from}: ${others} others go with it`);
    }
    if (!done) wrong.push(`${named(thing)}: she finds no place to hook it out from`);
  }
  if (wrong.length) failures.push(`${wrong.length} times something goes wrong when Cassie hooks things out of the shelves, the first at ${wrong[0]}. See shelved in assets/js/scene/home/play/things.js and hooks in reach.js.`);

  // Pushed over an edge, by her paw or because she walks into it on her way, a thing goes down alone: she stays up there and looks after it. From several places beside each.
  // And it stands still until her paw is out.
  let [pushed, clicks, after, shoved] = [0, 0, [], []];
  for (const thing of small) {
    if (['fruit', 'broom', 'ball'].includes(thing.name) || shelf.includes(thing)) continue;
    things.tidy();
    const places = [...placesBeside(roamer(solid), solid, thing)];
    for (const place of places.filter((_, k) => k % Math.ceil(places.length / PLAY_SHELVES.from) === 0)) {
      things.tidy();
      const walker = roamer(solid);
      const { me, told } = walker;
      walker.place(...place);
      const swat = swatter(walker, things);
      swat.begin();
      if (swat.thing !== thing) continue;
      const [high, stood, from] = [me.at[1], thing.at.clone(), `${named(thing)} from ${place[0].map((v) => v.toFixed(2)).join(', ')}`];
      let [out, moved] = [false, false];
      clicks++;
      for (let t = 0; t < 6 && !(t > 1.5 && !swat.busy && thing.asleep); t += PLAY_FRAME) {
        told.much = 0;
        if (swat.update(PLAY_FRAME)?.share > 0.3) out = true;
        walker.move(PLAY_FRAME);
        things.update(PLAY_FRAME, me, swat.thing);
        if (!moved && thing.at.distanceTo(stood) > PLAY_SHELVES.still) { moved = true; if (!out) shoved.push(from); }
      }
      if (fallen(thing) < 0.3) continue;
      pushed++;
      if (me.at[1] < high - 0.15) after.push(from);
    }
  }
  if (pushed < PLAY_SHELVES.pushed) failures.push(`Cassie pushes things over an edge only ${pushed} times, floor ${PLAY_SHELVES.pushed}, so whether she stays up there was not measured.`);
  else if (after.length) failures.push(`${after.length} of ${pushed} times Cassie walks over the edge herself after what she has pushed, the first time after ${after[0]}. See comes in assets/js/scene/home/play/swat.js.`);
  if (shoved.length > clicks * PLAY_SHELVES.shoves) failures.push(`${shoved.length} of ${clicks} times Cassie shoves a thing away with her chest before her paw has touched it, ceiling ${PLAY_SHELVES.shoves * 100}%, the first time ${shoved[0]}. See waits in assets/js/scene/home/play/things.js.`);

  // Tins and jars pulled about at random: they get out of each other's way, and in the end everything lies still.
  const goods = small.filter(({ name, home }) => ['tin', 'jar'].includes(name) && home.z > 11);
  const [grip, speed, middle] = [new Vector3(), new Vector3(), new Vector3()];
  let [deepest, sunk, restless, lost] = [0, 0, 0, 0];
  for (let round = 0; round < PLAY_ROWS.rounds; round++) {
    things.tidy();
    const pulls = Array.from({ length: 1 + Math.floor(chance() * 4) }, () => { const a = chance() * 6.283; return { thing: goods[Math.floor(chance() * goods.length)], from: chance() * 1.5, long: 0.1 + chance() * 0.25, way: new Vector3(Math.cos(a), -0.05, Math.sin(a)).multiplyScalar(0.4 + chance() * 2) }; });
    const dt = 1 / [60, 30, 20][round % 3];
    let still = false;
    for (let t = 0; t < PLAY_ROWS.long && !still; t += dt) {
      for (const { thing, from, long, way } of pulls) if (t >= from && t < from + long && thing.at.distanceTo(thing.home) < 0.6) things.leanOn(thing, grip.set(0, thing.high - thing.mid - 0.01, 0).applyQuaternion(thing.turn).add(thing.at), speed.copy(way));
      things.update(dt);
      const awake = goods.filter(({ asleep }) => !asleep);
      for (const thing of awake) for (const point of rims(thing)) {
        for (const other of goods) if (other !== thing && other.at.distanceTo(thing.at) < 0.45) deepest = Math.max(deepest, inside(other, [point.x, point.y, point.z], 0));
        middle.copy(point).sub(thing.at);
        const long = middle.length();
        const hit = solid.ray(thing.at.x, thing.at.y, thing.at.z, middle.x / long, middle.y / long, middle.z / long, long);
        if (hit) sunk = Math.max(sunk, (hit.t / long - 1) * (middle.x * hit.nx + middle.y * hit.ny + middle.z * hit.nz));
      }
      still = !awake.length && t > 2;
    }
    if (!still) restless++;
    if (goods.some(({ at, turn }) => !Number.isFinite(at.x + turn.x) || at.y < -0.5)) lost++;
  }
  if (goods.length < 20) failures.push(`Only ${goods.length} tins and jars stand loose in the store and at the tea stall, floor 20.`);
  if (deepest > PLAY_ROWS.deep) failures.push(`Tins and jars that Cassie has pulled out go through each other, ${(deepest * 100).toFixed(0)} cm deep, ceiling ${PLAY_ROWS.deep * 100}. See meetsMate in assets/js/scene/home/play/things.js.`);
  if (sunk > PLAY_ROWS.solid) failures.push(`Tins and jars that Cassie has pulled out sink ${(sunk * 100).toFixed(0)} cm into shelves and floors, ceiling ${(PLAY_ROWS.solid * 100).toFixed(1)}. See core in assets/js/scene/home/play/things.js.`);
  if (restless || lost) failures.push(`Tins and jars that Cassie has pulled out ${restless ? `do not lie still after ${PLAY_ROWS.long} s, ${restless} of ${PLAY_ROWS.rounds} times` : `are lost, ${lost} of ${PLAY_ROWS.rounds} times`}. See step in assets/js/scene/home/play/things.js.`);

  // She goes about between them, on the floor, on the counter and into its shelves: whatever she walks into gets out of her way.
  let [pictures, through] = [0, 0];
  for (let play = 0; play < PLAY_AMONG.plays; play++) {
    things.tidy();
    const walker = roamer(solid);
    const { me, told } = walker;
    let way = chance() * 6.283;
    const spot = walker.spot(-4.4 + chance() * 3.6, chance() < 0.5 ? 1.06 : 0.16, 12.3 + chance() * 3.2, way, 0.3);
    if (!spot) continue;
    walker.place(spot, way);
    let [runs, much, change] = [false, 1, 0];
    for (let t = 0; t < PLAY_AMONG.seconds; t += PLAY_FRAME) {
      if ((change -= PLAY_FRAME) < 0) { change = 0.4 + chance() * 1.2; way = chance() < 0.6 ? (chance() < 0.5 ? -Math.PI / 2 : Math.PI / 2) + (chance() - 0.5) * 1.6 : chance() * 6.283; runs = chance() < 0.4; much = chance() < 0.2 ? 0 : 1; }
      if (chance() < 1 / 60) told.jumps = true;
      Object.assign(told, { way, much, runs });
      walker.move(PLAY_FRAME);
      things.update(PLAY_FRAME, me);
      pictures++;
      if (small.some((thing) => Math.hypot(thing.at.x - me.at[0], thing.at.z - me.at[2]) < 0.6 && Math.abs(thing.at.y - me.at[1]) < 0.7 && inHer(thing, me) > PLAY_AMONG.deep)) through++;
    }
  }
  if (pictures < 6000) failures.push(`Cassie goes about between tins and jars for only ${pictures} pictures, floor 6000, so whether she goes through them was not measured.`);
  else if (through > pictures * PLAY_AMONG.most) failures.push(`Cassie goes through tins and jars: ${((100 * through) / pictures).toFixed(1)} % of the time one is more than ${PLAY_AMONG.deep * 100} cm in her, ceiling ${(PLAY_AMONG.most * 100).toFixed(1)}. See nudged in assets/js/scene/home/play/things.js.`);

  // The cup of sugar: a heap runs out of it where it falls, and is gone once everything is back.
  const cup = small.find(({ name }) => name === 'sugar');
  const heapPart = both[1].table.parts.find(({ name }) => name === 'spillSugar');
  if (!cup || !heapPart) { failures.push('The cup of sugar at the tea stall, or the heap that runs out of it, is not among the shapes. See sugar_tin and sugar_heap in assets/models/_source/home/play/teastall.py.'); return; }
  const [stall, heap] = [new Object3D(), new Object3D()];
  stall.add(heap);
  const sugar = spilledSugar({ spillSugar: heap }, things.things, solid);
  const [hx, hy, hz] = heapPart.at.slice(12, 15);
  if (Math.abs((solid.floor(hx, hy + 0.2, hz, 0.4) ?? 9) - hy) > 0.004) failures.push('Cassie walks over the heap of sugar before it is there: it is solid. See LOOSE in assets/js/scene/home/play/solid.js.');
  things.tidy();
  sugar.rests();
  if (heap.visible) failures.push('The heap of sugar lies at the tea stall before the cup has fallen. See spilledSugar in assets/js/scene/home/play/spills.js.');
  const run = (seconds, does = () => {}) => { for (let t = 0; t < seconds; t += PLAY_FRAME) { does(t); things.update(PLAY_FRAME); sugar.update(PLAY_FRAME); } };
  run(4, (t) => { if (t < 0.25) things.leanOn(cup, grip.set(0, cup.high - cup.mid - 0.05, 0).applyQuaternion(cup.turn).add(cup.at), speed.set(0, 0, 0.9)); });
  const ground = solid.floor(heap.position.x, heap.position.y + 0.1, heap.position.z, 0.3);
  if (fallen(cup) < 0.3 || !heap.visible || heap.scale.x < 0.9 || ground === null || Math.abs(ground - heap.position.y) > 0.01 || Math.hypot(heap.position.x - cup.at.x, heap.position.z - cup.at.z) > 0.6) failures.push(`The cup of sugar falls from the tea stall and no heap lies before it: ${heap.visible ? `it is at ${heap.position.toArray().map((v) => v.toFixed(2)).join(', ')} and the cup at ${cup.at.toArray().map((v) => v.toFixed(2)).join(', ')}` : 'there is none'}. See spilledSugar in assets/js/scene/home/play/spills.js.`);
  things.hopsHome([5, 0, 11]);
  run(2.5);
  if (heap.visible || far(cup) > 0.01) failures.push('Everything is back in its place, and the sugar still lies on the ground. See spilledSugar in assets/js/scene/home/play/spills.js.');
  // Its facets are smaller than a dot of the light. So they have the light of the sugar in the cup, and their shades are colours, or it would lie there like a sheet of paper.
  const { table, lists: { light, what, ids } } = both[1];
  const cornersOf = ({ start, count }) => [...ids.subarray(start, start + count)];
  const white = table.palette.findIndex(([name]) => name === 'white');
  const inCup = cornersOf(table.parts.find(({ name }) => /_sugar_/.test(name))).filter((i) => what[i * 4] === white);
  const middleOf = [0, 1].map((k) => inCup.reduce((sum, i) => sum + light[i * 2 + k], 0) / inCup.length);
  const heaped = cornersOf(heapPart);
  if (!heaped.every((i) => middleOf.every((v, k) => Math.abs(light[i * 2 + k] - v) < 2)) || new Set(heaped.map((i) => what[i * 4])).size < 4) failures.push('The heap of sugar at the tea stall is a flat patch: its facets do not have the light of the sugar in the cup, or no shades of their own. See sugar_heap in assets/models/_source/home/play/teastall.py.');

  // A tin out of a dark shelf gets light from the floor on which it lies, all others keep theirs, and once it is back it has its own again.
  const probes = JSON.parse(await readFile(resolve(repoRoot, 'assets/models/home/play/probes.json'), 'utf8'));
  const shared = { uEven: { value: new Vector4(0.1, 0.1, 0.1, 0.1) }, uThere: { value: new Vector4(1, 1, 1, 1) } };
  const paint = new ShaderMaterial({ uniforms: { ...shared } });
  for (const { mesh } of things.things) mesh.material = paint;
  const lends = relit(things.things, probes);
  const [dark, beside] = [shelf.find(({ home }) => home.z < 14), goods.find(({ name }) => name === 'jar')];
  things.tidy();
  lends.update();
  things.leanOn(dark, grip.copy(dark.at), speed.set(0, 0, -0.1));
  dark.at.set(dark.home.x, 0.24, 12.5);
  lends.update();
  const given = dark.mesh.material.uniforms;
  if (dark.mesh.material === paint || beside.mesh.material !== paint || !(given.uThere.value.x < 0.6) || !(given.uEven.value.x > 0.02) || shared.uThere.value.x !== 1) failures.push('What Cassie has pulled out of a dark shelf lies in the dark on a bright floor, or takes the light of everything else along. See update in assets/js/scene/home/play/relit.js.');
  things.tidy();
  run(4, (t) => { if (t < 0.25) things.leanOn(cup, grip.set(0, cup.high - cup.mid - 0.05, 0).applyQuaternion(cup.turn).add(cup.at), speed.set(0, 0, 0.9)); lends.update(); });
  if (cup.mesh.material === paint || heap.material !== cup.mesh.material) failures.push('The sugar on the ground is not lit like the cup it ran out of. See update in assets/js/scene/home/play/spills.js.');
  things.tidy();
  lends.update();
  if (things.things.some(({ mesh }) => mesh.material !== paint)) failures.push('What is back in its place does not have its own light again. See givesBack in assets/js/scene/home/play/relit.js.');
}

// ---- what is built in and answers her paw ----
const PLAY_ANSWERS = { least: 172, full: 12, spill: 0.06, tries: 160, paw: 0.05, leans: 0.2, top: 0.03, still: 2.5, knocks: 2, beside: 0.03, clinks: 0.025, across: 0.6, missed: 0.01, turns: 1.6, comes: [1, 1.8] }; // so many things that do something when her paw hits them, 98 that rock and 84 that fall as it is; triangles at least in the box of each; m that a triangle may reach out of it; from so many places round it she tries; m from her paw to where she hits it; radians it tips at the most: 0.17; m that its top moves in one picture of sixty: 0.012; s until it stands again: 0.8; so often it is heard: once when it is hit, then each time it comes down on its foot; m between two things that may not tip into each other, and m that the top of one may get towards the other; how much of its tipping goes across her way; how often she may find nothing right before a high thing: never as it is; radians she turns on her way to it, though she looks at it from the start: 0.9; and s from the click to her paw on it, on all fours and on her hind legs
async function checkCassieAnswers() {
  const [{ answering, ROCKS }, { roamer }, { swatter }, { reacher }] = await Promise.all(['play/answers.js', 'play/roam.js', 'play/swat.js', 'play/reach.js'].map(importHouseSums));
  const { both, solid } = await cassiesWorld();
  const { all } = answering({ me: { at: [0, 0, 0], turn: 0 } }, solid, { knock() {} });
  const named = ({ x, y, z }) => [x, y, z].map((v) => v.toFixed(2)).join(', ');
  const falls = both.flatMap(({ table }) => table.parts.filter(({ name }) => /^(loose|stands)\d/.test(name))).length;
  if (all.length + falls < PLAY_ANSWERS.least) failures.push(`${all.length} things that are built in answer Cassie's paw and ${falls} fall, ${all.length + falls} in all, floor ${PLAY_ANSWERS.least}. See THINGS in assets/js/scene/home/play/answers.js.`);

  // Only the corners in the box round a thing move when it rocks. So the box has to be round the thing and nothing else: a wall with one corner in it would be torn. Leaves go along by themselves.
  const CELL = 0.5;
  const near = new Map();
  for (const [n, { x, z, wide, deep }] of all.entries()) for (let i = Math.floor((x - wide) / CELL); i <= Math.floor((x + wide) / CELL); i++) for (let k = Math.floor((z - deep) / CELL); k <= Math.floor((z + deep) / CELL); k++) near.set(`${i},${k}`, [...(near.get(`${i},${k}`) ?? []), n]);
  const within = ({ x, y, z, wide, high, deep }, [px, py, pz], more = 0) => Math.abs(px - x) < wide + more && Math.abs(pz - z) < deep + more && py > y - more && py < y + high + more;
  const has = all.map(() => 0);
  const torn = all.map(() => 0);
  for (const { table, lists: { place, what, ids } } of both) {
    const step = table.span / 65535;
    for (const { at, start, count } of table.parts) if (!at) for (let t = start; t < start + count; t += 3) {
      if (what[ids[t] * 4 + 3] === 255) continue;
      const corners = [0, 1, 2].map((c) => [0, 1, 2].map((k) => place[ids[t + c] * 3 + k] * step + table.low[k]));
      for (const n of new Set(corners.flatMap(([x, , z]) => near.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? []))) {
        const inside = corners.filter((corner) => within(all[n], corner)).length;
        if (inside === 3) has[n]++;
        else if (inside && corners.some((corner) => !within(all[n], corner, PLAY_ANSWERS.spill))) torn[n]++;
      }
    }
  }
  const off = all.filter((_, n) => has[n] < PLAY_ANSWERS.full);
  if (off.length) failures.push(`${off.length} of the things that answer Cassie's paw are not where their numbers say, the first at ${named(off[0])}. See THINGS in assets/js/scene/home/play/answers.js.`);
  const tears = all.filter((one, n) => one.leans && torn[n]);
  if (tears.length) failures.push(`${tears.length} of the things that answer Cassie's paw would tear what stands beside them when they rock, the first at ${named(tears[0])}: a neighbour has a corner in the box round it. See THINGS in assets/js/scene/home/play/answers.js.`);

  // From under the board on which something stands she does not get at it.
  const through = [];
  for (const one of all) for (let k = 0; k < 24; k++) {
    const [round, far] = [k * 2.4, 0.2 + 0.05 * (k % 6)];
    const [x, z] = [one.x + far * Math.cos(round), one.z - far * Math.sin(round)];
    const under = solid.floor(x, one.y - 0.04, z, 0.66);
    const room = under === null ? 0 : solid.over(x, under + 0.05, z, 1);
    if (room < 0.22) continue; // lower than that she does not get in
    const goal = answering({ me: { at: [x, under, z], turn: round + Math.PI } }, solid, { knock() {} }).near();
    if (goal && room < goal.at[1] - under - 0.1) through.push(`${named(goal.one)} from ${[x, under, z].map((v) => v.toFixed(2)).join(', ')}`);
  }
  if (through.length) failures.push(`Cassie hits things that stand on a board from under it, ${through.length} times, the first at ${through[0]}. See touches in assets/js/scene/home/play/answers.js.`);

  // A chair, a stool and a bicycle have holes. Standing right before one of them on the same floor she gets at it all the same, whatever she looks through.
  let [before, missed] = [0, 0];
  for (const one of all) for (let k = 0; k < 24; k++) {
    const walker = roamer(solid);
    const round = k * 2.4;
    const far = 1 / Math.max(Math.abs(Math.cos(round)) / one.wide, Math.abs(Math.sin(round)) / one.deep) + 0.25; // a little before the side she looks at
    const spot = walker.spot(one.x + far * Math.cos(round), one.y + 0.02, one.z - far * Math.sin(round), round + Math.PI, 0.06);
    if (!spot || Math.abs(spot[1] - one.y) > 0.06 || one.high < 0.4) continue;
    walker.place(spot, round + Math.PI);
    before++;
    if (!answering(walker, solid, { knock() {} }).near()) missed++;
  }
  if (before < 60 || missed > before * PLAY_ANSWERS.missed) failures.push(`Cassie stands right before something high that is built in ${before} times, floor 60, and ${missed} times her paw finds nothing there, ceiling ${(PLAY_ANSWERS.missed * 100).toFixed(1)}%. See touches in assets/js/scene/home/play/answers.js.`);

  // One click before each of them, at sixty and at twenty pictures a second in turn. Under a shelf something else may be nearer: then it is the second click.
  const wrong = [];
  // What stands right beside another in a row, along x or along z: that way it may not tip.
  const rows = all.map((a) => [['x', 'wide', 'z', 'deep'], ['z', 'deep', 'x', 'wide']].map(([k, half, other, side]) => all.some((b) => b !== a && Math.abs(a.y - b.y) < 0.1 && Math.abs(a[k] - b[k]) - a[half] - b[half] < PLAY_ANSWERS.beside && Math.abs(a[other] - b[other]) < a[side] + b[side] - 0.03)));
  for (const [n, one] of all.entries()) {
    const dt = 1 / (n % 2 ? 20 : 60);
    let done = false;
    for (let k = 0; k < PLAY_ANSWERS.tries && !done; k++) {
      const walker = roamer(solid);
      const { me, told } = walker;
      const [round, far] = [k * 2.4, Math.max(one.wide, one.deep) * 0.75 + 0.3 + 0.06 * (k % 5)];
      const spot = walker.spot(one.x + far * Math.cos(round), one.y + 0.02 - [0, 0.12, 0.3, 0.45, 0.6][k % 5], one.z - far * Math.sin(round), round + Math.PI, 0.14);
      if (!spot || one.y - spot[1] > 0.7 || one.y - spot[1] < -0.12 || solid.over(spot[0], spot[1] + 0.1, spot[2], 1) < 0.5) continue;
      walker.place(spot, round + Math.PI);
      let knocks = 0;
      const answers = answering(walker, solid, { knock() { knocks++; } });
      const mine = answers.all[n];
      let goal = answers.near();
      if (goal && goal.one !== mine) { answers.hits(goal.one); answers.rests(); goal = answers.near(); }
      if (goal?.one !== mine) continue;
      const [swat, reach] = [swatter(walker, { near: () => null }), reacher(walker, solid)];
      let [gap, hit] = [null, false];
      const hits = () => { hit = true; answers.hits(mine); };
      if (reach.needs(goal.at)) { const place = reach.place(goal.at); if (!place) continue; reach.begin(place, goal.at, hits); }
      else swat.tap({ times: 2, comes: () => true, place: () => goal.at, hit: hits });
      knocks = 0;
      let [most, top, was, since, comes, turned, faces] = [0, 0, 0, null, null, 0, me.turn];
      for (let t = 0; t < 8 && (since === null || answers.now || swat.busy || reach.busy); t += dt) {
        Object.assign(told, { much: 0, errand: false });
        const paw = swat.update(dt);
        reach.update(dt, false);
        if (hit) { hit = false; gap = Math.min(gap ?? 9, ...[paw, ...(reach.rears?.paws ?? [])].filter(Boolean).map(({ at }) => Math.hypot(at.x - goal.at[0], at.y - goal.at[1], at.z - goal.at[2]))); }
        walker.move(dt);
        if (told.stays && !reach.busy) told.stays = null;
        answers.update(dt);
        if (gap === null) turned += Math.abs(Math.atan2(Math.sin(me.turn - faces), Math.cos(me.turn - faces)));
        faces = me.turn;
        if (gap !== null) { since = (since ?? 0) + dt; comes ??= t; }
        most = Math.max(most, Math.abs(answers.lean));
        top = Math.max(top, Math.abs(answers.lean - was) * one.high * 60 * dt);
        was = answers.lean;
        if (since > 2 * PLAY_ANSWERS.still) break;
      }
      done = true;
      const from = `from ${spot.map((v) => v.toFixed(2)).join(', ')}`;
      if (gap === null) wrong.push(`${named(one)} ${from}: her paw never gets there`);
      else if (gap > PLAY_ANSWERS.paw) wrong.push(`${named(one)} ${from}: her paw is ${(gap * 100).toFixed(0)} cm off`);
      else if (one.leans && ((dt < 0.02 && most < one.leans * 0.7) || !most || most > PLAY_ANSWERS.leans)) wrong.push(`${named(one)} ${from}: it leans ${(most * 57.3).toFixed(1)} degrees`);
      else if (dt < 0.02 && top > PLAY_ANSWERS.top) wrong.push(`${named(one)} ${from}: its top gets ${(top * 100).toFixed(1)} cm in one picture`);
      else if (turned > PLAY_ANSWERS.turns) wrong.push(`${named(one)} ${from}: she turns to and fro by ${turned.toFixed(1)} radians before her paw is there`);
      else if (comes > PLAY_ANSWERS.comes[Number(reach.needs(goal.at))]) wrong.push(`${named(one)} ${from}: her paw is there only ${comes.toFixed(1)} s after the click`);
      else if (one.leans && [Math.cos, Math.sin].some((share, k) => rows[n][k] && !rows[n][1 - k] && Math.abs(share(ROCKS.uRockBox.value.w)) * one.high * one.leans > PLAY_ANSWERS.clinks)) wrong.push(`${named(one)} ${from}: it tips into what stands beside it`);
      else if (one.leans && !rows[n].some(Boolean) && Math.abs(Math.sin(ROCKS.uRockBox.value.w - Math.atan2(me.at[2] - one.z, one.x - me.at[0]))) < PLAY_ANSWERS.across) wrong.push(`${named(one)} ${from}: it tips straight away from her, and nobody sees that from behind her`);
      else if (answers.now || answers.lean) wrong.push(`${named(one)} ${from}: it does not stand still again`);
      else if (knocks < (one.leans > 0.03 ? PLAY_ANSWERS.knocks : 1)) wrong.push(`${named(one)} ${from}: it is heard ${knocks} times`);
    }
    if (!done) wrong.push(`${named(one)}: she gets at it from nowhere`);
  }
  if (wrong.length) failures.push(`${wrong.length} of the ${all.length} things that are built in do not answer Cassie's paw as they should, the first at ${wrong[0]}. See assets/js/scene/home/play/answers.js.`);
}

// Three kinds of players, each as often as this: one walks straight up to the mouse, one stands still whenever it looks, one runs after it. How often each of them has it, as a share of the hunts in which it came out of its hole: about every second time, nearly always, about one time in five. Rather wide apart, because so few hunts are left to chance.
const HUNTS = { each: 30, walks: [0.25, 0.85], waits: [0.70, 1], runs: [0.03, 0.38], chase: [3.5, 11], longest: 20 };
const HUNT_PLACES = [[-5.6, 0, -1.6, 1.9], [0.9, 0, -3.4, 2.6], [5.4, 0, -1.8, 1.7], [10.6, 0, -1.6, 1.6], [1.5, 0, -14, 2.6], [9, 0, -14.6, 0.9], [16.4, 0, -5.4, 1.6], [16.6, 0, 1.2, 1.2], [-10.6, 0, 1.2, 1.6], [2.6, 0, 11.7, -1.2], [-2, 0.16, 14.4, -1]]; // where they stand when it comes out: every room of the ground floor, both yards, both pavements and the store
const HUNT_HOLDS = { long: 2, slack: 0.12, near: 0.075, stays: 0.05, breath: 0.5 }; // s she holds it, and how exactly; m from its back to her paws, and how far she may slide meanwhile; s between two of its squeaks, but for the two when it is caught
const CHALKED = { wall: -17.047, least: 30, apart: 0.11, wide: 0.05 }; // where the yellow plaster of the yard is (z), how many paws have room there at the least, m from one to the next and from its middle to its rim
async function checkCassieHunts() {
  const [{ roamer }, { hunter }, { buildMouse }, { lightAround }, { holesIn }, { chalkPaws }] = await Promise.all(['play/roam.js', 'play/hunt.js', 'play/mouse.js', 'play/probes.js', 'play/holes.js', 'play/chalk.js'].map(importHouseSums));
  const { both, solid } = await cassiesWorld();
  const readTable = async (name) => JSON.parse(await readFile(resolve(repoRoot, `assets/models/home/play/${name}.json`), 'utf8'));
  const [table, probes] = [await readTable('trails'), await readTable('probes')];
  const wrap = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));
  const at = (point) => point.map((v) => v.toFixed(1)).join(', ');

  // The holes and the trails first: one that no longer fits the shapes sends the mouse through something. Round a hole the wall is flat and stands on the floor; along a trail there is floor, nothing on it, and nothing between one point and the next.
  const misfits = [];
  for (const [x, , z, degrees, low] of table.holes) {
    const [px, pz, way] = [x / 1000, z / 1000, (degrees * Math.PI) / 180];
    const [dx, dz] = [Math.cos(way), -Math.sin(way)];
    const floor = solid.floor(px + dx * 0.1, 0.36, pz + dz * 0.1, 0.7);
    const flat = floor !== null && [-0.1, 0, 0.1].every((w) => [0.015, low ? 0.05 : 0.09].every((h) => Math.abs((solid.ray(px + dx * 0.2 - dz * w, floor + h, pz + dz * 0.2 + dx * w, -dx, 0, -dz, 0.4)?.t ?? 9) - 0.2) < 0.03));
    if (!flat) misfits.push(`the hole at ${at([px, pz])} is not in a flat wall`);
  }
  for (const [, , line] of table.trails) {
    let before = null;
    for (let k = 0; k < line.length; k += 3) {
      const [x, y, z] = [line[k] / 1000, line[k + 1] / 1000, line[k + 2] / 1000];
      const floor = solid.floor(x, y + 0.06, z, 0.12);
      const between = before && [0.2, 0.4, 0.6, 0.8].some((part) => solid.touches(before[0] + (x - before[0]) * part, Math.max(before[1], y) + 0.06, before[2] + (z - before[2]) * part, 0.03));
      if (floor === null || Math.abs(floor - y) > 0.025 || solid.touches(x, y + 0.055, z, 0.03) || between) { misfits.push(`a trail cannot go on at ${at([x, y, z])}`); break; }
      before = [x, y, z];
    }
  }
  if (misfits.length) failures.push(`The holes and trails of the mouse do not fit the shapes any more: ${misfits.slice(0, 3).join('; ')}${misfits.length > 3 ? ` and ${misfits.length - 3} more` : ''}. Run assets/models/_source/home/tools/trails.mjs again.`);

  // Every hole that can be seen is cut into its wall, or into the skirting board where one stands before that: how large the pieces of it are that lie in the plane of the hole.
  const cut = table.holes.map(() => 0);
  for (const { table: house, lists } of both) {
    const { position, aHole, aFacing } = holesIn({ table: house, lists, low: { toArray: () => house.low }, parts: Object.fromEntries(house.parts.map(({ name }) => [name, { material: { vertexShader: '', fragmentShader: '', defines: {}, uniforms: {}, uniformsGroups: [] } }])) }, table.holes).geometry.attributes;
    const corner = (i) => [position.getX(i), position.getY(i), position.getZ(i)].map((share, k) => share * house.span + house.low[k]);
    for (let i = 0; i < aHole.count; i += 3) {
      const hole = table.holes.findIndex(([x, , z]) => Math.hypot(x / 1000 - aHole.getX(i), z / 1000 - aHole.getZ(i)) < 0.01);
      if (Math.abs(aFacing.getY(i)) > 0.5) continue;
      const [a, b, c] = [corner(i), corner(i + 1), corner(i + 2)];
      const [u, v] = [b, c].map((to) => to.map((value, k) => value - a[k]));
      const area = 0.5 * Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]);
      const along = Math.abs(aFacing.getX(i)) > 0.5 ? 0 : 2;
      if (Math.abs(a[along] - table.holes[hole][along] / 1000) < 0.013) cut[hole] += area;
    }
  }
  const shut = table.holes.filter(([, , , , how], i) => how !== 'low' && cut[i] < 0.028);
  if (shut.length) failures.push(`${shut.length} holes of the mouse are not open in their wall, the first at ${at([shut[0][0] / 1000, shut[0][2] / 1000])}. See holesIn in assets/js/scene/home/play/holes.js.`);

  // One paw in chalk for each mouse she has caught, all of them on whole plaster of the yard's wall and none on another, and none when a game begins.
  {
    const chalk = chalkPaws({ uTime: { value: 0 } });
    chalk.begins(true);
    if (chalk.mesh.visible || chalk.mesh.count) failures.push('A game begins with chalk paws on the wall in the yard, though nothing has been caught. See begins in assets/js/scene/home/play/chalk.js.');
    chalk.shows(3);
    if (chalk.mesh.count !== 3) failures.push(`Cassie has caught three mice, and ${chalk.mesh.count} paws are drawn on the wall in the yard. See shows in assets/js/scene/home/play/chalk.js.`);
    chalk.shows(999);
    const spots = Array.from({ length: chalk.mesh.count }, (_, i) => Array.from(chalk.mesh.instanceMatrix.array.slice(i * 16 + 12, i * 16 + 15)));
    const beside = spots.filter(([x, y, z]) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const hit = solid.ray(x + a * CHALKED.wide, y + b * CHALKED.wide, CHALKED.wall + 1.5, 0, 0, -1, 2); return !hit || Math.abs(CHALKED.wall + 1.5 - hit.t - CHALKED.wall) > 0.003 || z < CHALKED.wall || z > CHALKED.wall + 0.01; }));
    const close = spots.filter(([x, y], i) => spots.some(([u, v], k) => k < i && Math.hypot(x - u, y - v) < CHALKED.apart));
    if (spots.length < CHALKED.least) failures.push(`Only ${spots.length} chalk paws have room on the wall in the yard, floor ${CHALKED.least}. See ROWS in assets/js/scene/home/play/chalk.js.`);
    if (beside.length || close.length) failures.push(`${beside.length} of ${spots.length} chalk paws are not on the plaster of the yard's wall and ${close.length} lie on another one. See ROWS in assets/js/scene/home/play/chalk.js.`);
  }

  const chanceOf = (seed) => { let s = seed; return () => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x7fffffff; }; };
  const faults = new Set();
  const say = (what) => { if (faults.size < 6) faults.add(what); };

  // One hunt. player: walks, waits or runs. press: what somebody does while she holds it, told how long she has. Says how it ended.
  function hunts(player, seed, press = () => false) {
    const chance = chanceOf(seed);
    const real = Math.random;
    Math.random = chance;
    const roam = roamer(solid);
    const { me, told } = roam;
    let [hold, ahead] = [0, 0];
    const squeaks = [];
    const mouse = buildMouse();
    const hunt = hunter({ walker: roam, solid, table, mouse, shared: {}, probes, around: lightAround(probes), lampOf: () => () => null, night: false, ahead: () => [Math.cos(ahead), 0, -Math.sin(ahead)], holds: () => {}, lampsAt: () => ({ lamp: 1, screen: 1 }), squeaks: (where, many) => { if (many < 2 && squeaks.some((one) => t - one.t < HUNT_HOLDS.breath)) say(`the mouse squeaks twice within ${HUNT_HOLDS.breath} s`); squeaks.push({ t, many, state: hunt.state }); if (Math.hypot(where.x - hunt.it.at.x, where.z - hunt.it.at.z) > 0.05) say('something squeaks where the mouse is not'); } });
    const [x, y, z, turn] = HUNT_PLACES[Math.floor(chance() * HUNT_PLACES.length)];
    const spot = roam.spot(x, y, z, turn, 0.8);
    roam.place(spot, turn);
    ahead = turn;
    hunt.soon(0);
    let [t, asked, out, ran, last, from, stood, paws] = [0, -9, false, 0, null, null, null, 0];
    let end = 'nothing';
    for (; t < 60; t += PLAY_FRAME) {
      const { state, it, apart, way, along } = hunt;
      if (out && state === 'away') {
        if (last && !(last.along > last.way.long - 0.15 || last.along < 0.3)) say(`the mouse is gone in the open at ${at(last.at)}, ${last.state}`);
        end = hold ? 'has it' : ran ? 'chased' : 'gone home';
        break;
      }
      if (state !== 'away') out = true;
      if (!out && t > 8) { end = 'never came'; break; }
      let [goes, leaps] = [false, false];
      if (out && !['pinned', 'slips'].includes(state) && me.doing !== 'fly') {
        const to = Math.atan2(me.at[2] - it.at.z, it.at.x - me.at[0]);
        ahead += wrap(to - ahead) * Math.min(1, 6 * PLAY_FRAME);
        goes = state !== 'peeks' && (player === 'runs' || apart.d > 0.6) && !(player === 'waits' && it.pose === 'up' && it.speed < 0.2 && apart.d < 3);
        leaps = state !== 'peeks' && apart.d < 1.45 && apart.off < 0.5 && t - asked > 1 && (player === 'waits' ? hunt.ready : hunt.visible()) && (player !== 'runs' || chance() < 0.1);
        if (leaps) asked = t;
      }
      const pressed = state === 'pinned' && press(t - from);
      Object.assign(told, { much: goes || pressed ? 1 : 0, way: ahead, runs: player === 'runs', jumps: false, errand: false });
      if (leaps && !hunt.leapsAt()) told.jumps = false;
      hunt.update(PLAY_FRAME, goes || pressed);
      roam.move(PLAY_FRAME);
      if (hunt.state === 'pinned') {
        if (!hold) { from = t; }
        hold = t - from + PLAY_FRAME;
        if (hold > 0.4) {
          stood ??= [...me.at];
          if (Math.hypot(me.at[0] - stood[0], me.at[2] - stood[2]) > HUNT_HOLDS.stays) say(`while Cassie holds the mouse at ${at(stood)} she slides away from it`);
          const near = hunt.rears?.paws.filter((paw) => paw.share > 0.9 && Math.hypot(paw.at.x - it.at.x, paw.at.z - it.at.z) < HUNT_HOLDS.near && Math.abs(paw.at.y - it.at.y - 0.055) < 0.03).length ?? 0;
          if (near === 2) paws++;
        }
      }
      if (hunt.state === 'flees') ran += PLAY_FRAME;
      const now = hunt.it.at.toArray();
      const inHole = !hunt.way || hunt.along > hunt.way.long - 0.55; // where nobody sees it
      if (last && !inHole && hunt.state === last.state && Math.hypot(...now.map((v, i) => v - last.at[i])) > 0.13) say(`the mouse gets ${(Math.hypot(...now.map((v, i) => v - last.at[i])) * 100).toFixed(0)} cm further in one picture at ${at(now)}, ${hunt.state}`);
      // Out of its hole it has a floor under it, and nothing stands where it is.
      if (hunt.way && hunt.state !== 'away' && (hunt.way.from === undefined || hunt.along > 0.7) && hunt.along < hunt.way.long - 0.7) {
        const beside = [0, 0.015, -0.015].map((by) => solid.crest(now[0] + by, now[1] + 0.1, now[2] + by, 0.3)).filter((high) => high !== null); // the grating of a drain and the water in a gutter carry it as well; between two shapes there may be a crack
        const floor = beside.length ? Math.max(...beside) : null;
        if (floor === null || now[1] - floor > 0.16 || floor - now[1] > 0.03) say(`the mouse is ${floor === null ? 'over nothing' : `${Math.abs((now[1] - floor) * 100).toFixed(0)} cm ${now[1] > floor ? 'over' : 'under'} the floor`} at ${at(now)}`);
        else if (solid.touches(now[0], now[1] + 0.06, now[2], 0.02)) say(`the mouse is in something at ${at(now)}, ${hunt.state}`);
      }
      // Whoever goes to and fro from one picture to the next shivers.
      const step = last && [now[0] - last.at[0], now[2] - last.at[2]];
      const bend = step && last.step ? Math.atan2(last.step[0] * step[1] - last.step[1] * step[0], last.step[0] * step[0] + last.step[1] * step[1]) : 0;
      const shivers = Math.abs(bend) > 0.35 && Math.hypot(...step) > 0.01 && Math.sign(bend) === -Math.sign(last.bend) ? last.shivers + 1 : 0;
      if (shivers > 3) say(`the mouse shivers at ${at(now)}, ${hunt.state}`);
      last = hunt.state === 'away' ? last : { state: hunt.state, at: now, along: hunt.along, way: hunt.way, step, bend, shivers };
    }
    Math.random = real;
    if (hold && !squeaks.some(({ t: when, many }) => many === 2 && Math.abs(when - from) < 0.05)) say('she catches the mouse, and it makes no sound');
    if (ran > 0.5 && !squeaks.length) say('the mouse takes fright and runs without a sound');
    return { end, hold, ran, paws, t };
  }

  const chases = [];
  for (const player of ['walks', 'waits', 'runs']) {
    const all = Array.from({ length: HUNTS.each }, (_, i) => hunts(player, 1000 + i * 77));
    const [came, has] = [all.filter(({ end }) => end === 'has it' || end === 'chased'), all.filter(({ end }) => end === 'has it')];
    chases.push(...all.filter(({ ran }) => ran > 0.5).map(({ ran }) => ran));
    const [low, high] = HUNTS[player];
    const share = has.length / Math.max(1, came.length);
    const whoever = { walks: 'walks straight up to the mouse', waits: 'stands still whenever the mouse looks', runs: 'runs after the mouse' }[player];
    if (came.length < HUNTS.each * 0.4) failures.push(`Of ${HUNTS.each} hunts for the mouse only ${came.length} came to anything for somebody who ${whoever}: it did not come out or went home at once.`);
    else if (share < low || share > high) failures.push(`Whoever ${whoever} has it in ${has.length} of ${came.length} hunts, that is ${Math.round(share * 100)} per cent; it should be between ${low * 100} and ${high * 100}. See WARY, NOTICES and TIRED in assets/js/scene/home/play/hunt.js.`);
    for (const { hold, paws } of has) {
      if (Math.abs(hold - HUNT_HOLDS.long) > HUNT_HOLDS.slack) say(`Cassie holds the mouse for ${hold.toFixed(1)} s and not for ${HUNT_HOLDS.long}`);
      if (paws * PLAY_FRAME < 1.2) say(`both her forepaws are on the mouse for ${(paws * PLAY_FRAME).toFixed(1)} s only`);
    }
  }
  chases.sort((a, b) => a - b);
  const middle = chases[Math.floor(chases.length / 2)] ?? 0;
  if (middle < HUNTS.chase[0] || middle > HUNTS.chase[1]) failures.push(`The mouse runs before Cassie for ${middle.toFixed(1)} s, half of the time for less; it should be between ${HUNTS.chase[0]} and ${HUNTS.chase[1]}.`);
  if (chases.at(-1) > HUNTS.longest) failures.push(`A chase after the mouse went on for ${chases.at(-1).toFixed(0)} s: it finds no hole.`);

  // Whoever wants something else has her back at once.
  let [freed, tried] = [0, 0];
  for (let i = 0; i < 12; i++) {
    const { end, hold } = hunts('waits', 5000 + i * 31, (since) => since > 0.6);
    if (end !== 'has it') continue;
    tried++;
    if (hold < 0.75) freed++;
  }
  if (tried < 4) failures.push(`Cassie had the mouse only ${tried} times when somebody was to press another key, floor 4, so whether she lets go was not measured.`);
  else if (freed < tried) failures.push(`Somebody presses another key while Cassie holds the mouse, and ${tried - freed} of ${tried} times she holds on to it.`);
  for (const fault of faults) failures.push(`In the hunt for the mouse, ${fault}. See assets/js/scene/home/play/hunt.js.`);
}
// The four other cats of "Play as Cassie", played here without a browser: their bodies made from hers, their minds, and the real shapes of the house and the city. Only the graphics card and the loudspeakers are missing.
const FRIENDS = {
  day: 300, // seconds they are left to themselves
  places: 8, // to so many different places the ginger tom goes in that time: 12 to 17 as it is
  naps: 0.5, // the share of it that the tabby spends lying down: 0.79 to 0.88
  apart: [1.2, 0.15], // from how many metres on the kittens count as apart, and for what share of the time they may be: 0.02 to 0.08
  high: 1.2, // only the ginger tom goes higher than that, and only he goes into the street (m)
  held: 2.5, // for so many seconds somebody may want to go on without getting anywhere: 1.1
  step: 0.16, // so far nobody gets from one picture to the next, in metres
  noses: [0.02, 0.12], // how close two noses come to each other in a greeting, in metres: 0.04 to 0.09
  past: 0.05, // and by so much one may be behind the other (m)
  through: [0.14, 0.18], // so near Cassie's shoulders and hips may come to the middle of a kitten and of a grown one when she runs at it (m): 0.16 and 0.23
  door: 6, // after so many seconds she is through a door in which one of them stands: 2.5
  leans: [0.06, 0.25] // how far something rocks that the ginger tom has tapped at, in radians
};
async function cassiesFriends(chance) {
  const three = await import(pathToFileURL(resolve(repoRoot, 'assets/vendor/three/three.module.min.js')).href);
  const [{ growCoat }, { KIN, kinOf }, { buildCoat }, { keepCompany }, { addPoses }, { withCats }, { roamer }, { looseThings }, { strider }, { mover }, { quiet }] = await Promise.all(['grow.js', 'play/kin.js', 'coat.js', 'play/company.js', 'play/poses.js', 'play/bodies.js', 'play/roam.js', 'play/things.js', 'play/stride.js', 'gait.js', 'acts.js'].map(importHouseSums));
  const readTable = async (name) => JSON.parse(await readFile(resolve(repoRoot, `assets/models/home/${name}.json`), 'utf8'));
  const { both, solid } = await cassiesWorld();
  const table = await readTable('cat');
  const packed = new Uint8Array(gunzipSync(await readFile(resolve(repoRoot, 'assets/models/home/cat.bin.gz')))).buffer;
  const made = {};
  const uniforms = new Proxy({}, { get: (_, name) => (typeof name === 'string' ? (made[name] ??= { value: Object.assign(new three.Color(1, 1, 1), { x: 1, y: 1, z: 1, w: 1 }) }) : undefined) });
  const dressed = async (remakes, looks) => {
    let own = table;
    const hairs = await growCoat(table, packed.slice(0), 0.002, async () => {}, remakes && ((...hers) => { const kin = remakes(...hers); own = kin.table; return kin; }));
    const coat = buildCoat(own, { code: '', uniforms }, looks);
    coat.fill(hairs);
    coat.comb = () => {};
    addPoses(coat.bones);
    return coat;
  };
  const coats = {};
  for (const name of ['ginger', 'tabby', 'gray', 'white']) coats[name] = await dressed(kinOf(name), KIN[name].looks);
  const hers = await dressed(null, null);
  const mesh = hers.group;
  mesh.scale.setScalar(0.38);
  mesh.rotation.order = 'YZX';
  const things = looseThings(both.map(({ table: { parts } }) => Object.fromEntries(parts.filter((part) => part.at && /^(loose|stands)/.test(part.name)).map((part) => {
    const one = new three.Object3D();
    new three.Matrix4().fromArray(part.at).decompose(one.position, one.quaternion, one.scale);
    one.updateMatrixWorld(true);
    return [part.name, one];
  }))), solid, { knock() {} });
  const world = { tapped: 0, met: 0, said: [] };
  let friends = null;
  const her = roamer(withCats(solid, () => friends?.around() ?? []));
  const { me, told } = her;
  const legs = strider(hers, 0.38, solid);
  const move = mover(hers);
  const here = { pose: 'sit' };
  const middle = new three.Vector3();
  const camera = new three.PerspectiveCamera(52, 16 / 9, 0.05, 200);
  const ball = things.things.find(({ name, home }) => name === 'ball' && home.z < -9);
  const real = Math.random;
  Math.random = chance; // where they are at first is chance as well
  friends = keepCompany({ coats, voices: { says: (name) => { world.said.push(name); return 0.5; }, purrs() {}, rests() {} }, shades: { of: () => ({ key: new three.Vector2(), films() {}, hides() {} }), none() {} } }, {
    scene: new three.Scene(), renderer: {}, camera, solid, shared: uniforms, probes: await readTable('play/probes'), lamps: await readTable('play/lamps'), night: false, rooms: Array.from({ length: 120 }, () => ({ level: 1, lamp: 1, screen: 0, gone: 0 })), her, cassie: { coat: hers, mesh, here, middle }, all: both, sound: { lap() {}, scratches() {} },
    world: { rounds: await readTable('play/rounds'), hunt: null, things, ball, bell: [-0.8, 0.45, -2.3], pigeons: () => [0, 7, -5], tapped() { world.tapped += 1; }, meets() { world.met += 1; }, rolls(one, way, fast) { things.wake(one); one.v.set(Math.cos(way) * fast, 0.25 * fast, -Math.sin(way) * fast); }, wobbly: () => null }
  });
  Math.random = real;
  let time = 0;
  // Goes on for so many seconds. each: asked before every picture, and ends it with false. seen: whether they are in the picture, so that their bones move as well.
  const run = (seconds, each = null, seen = false) => {
    const real = Math.random;
    Math.random = chance;
    try {
      for (let i = 0; i < seconds * 60; i++) {
        time += 1 / 60;
        if (each?.(time) === false) return;
        her.move(1 / 60);
        mesh.position.set(...me.at);
        mesh.rotation.set(0, me.turn, 0);
        mesh.updateMatrixWorld();
        middle.set(me.at[0] + Math.cos(me.turn) * 0.2, me.at[1] + 0.33, me.at[2] - Math.sin(me.turn) * 0.2);
        camera.position.set(me.at[0] - Math.cos(me.turn) * 1.9, me.at[1] + 0.8, me.at[2] + Math.sin(me.turn) * 1.9);
        camera.lookAt(middle);
        camera.updateMatrixWorld();
        if (seen) {
          Object.assign(here, { turn: me.turn, speed: me.speed, seated: me.seated, turning: 0, fresh: false, side: 1, bend: 0, lean: 0, air: 0, airFore: 0, airHind: 0, leap: 1, through: 0, crouch: 0, hang: 0, size: 0.38, world: mesh.matrixWorld, onto: null, place: mesh.position, beat: 0, wag: 0, high: 0, head: [0, 0, 0], ears: [0, 0], fold: 0, paw: 0, raise: 0, aside: 0, hangs: 1, play: quiet(), time, dt: 1 / 60, moves: true, pace: me.speed / 0.38, body: (bent) => legs.stride(me, 1 / 60, bent, { paw: null, rears: null }) });
          move(here);
          mesh.updateMatrixWorld();
          friends.update(1 / 60, time, { near: 1000, hairs: 1, past: true });
        } else {
          friends.minds.update(1 / 60);
          for (const cat of Object.values(friends.cats)) cat.update(1 / 60, time, false);
        }
        things.update(1 / 60, me);
      }
    } finally {
      Math.random = real;
    }
  };
  const begins = (...args) => { const real = Math.random; Math.random = chance; try { return args[0](...args.slice(1)); } finally { Math.random = real; } };
  return { KIN, solid, things, her, me, told, friends, minds: friends.minds, cats: friends.cats, run, begins, world, here };
}
async function checkCassieFriends() {
  let seed = 60220;
  const chance = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  const [{ PLACES }, { roamer }, { goesAlong, roundsNet, wayOf }, { haste, sizedFor }] = await Promise.all(['play/haunts.js', 'play/roam.js', 'play/rounds.js', 'play/sized.js'].map(importHouseSums));
  const all = await cassiesFriends(chance);
  const { KIN, solid, things, her, me, told, friends, minds, cats, run, begins, world } = all;
  const spot = (cat) => cat.spot.toArray();
  const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
  const at = (point) => point.map((v) => v.toFixed(1)).join(', ');
  const wayTo = (a, b) => Math.atan2(a[2] - b[2], b[0] - a[0]);
  const MINDS = 'assets/js/scene/home/play/minds.js';

  // Their ways first. Every place has its crossing, with nothing over it where somebody hops up from there, and every trail is walked both ways by the largest cat that uses it.
  const rounds = JSON.parse(await readFile(resolve(repoRoot, 'assets/models/home/play/rounds.json'), 'utf8'));
  const lame = [];
  for (const [kind, who] of [['grown', 'ginger'], ['small', 'gray']]) {
    const { knots, lines, places } = rounds[kind];
    const net = roundsNet({ knots: knots.map((knot) => knot.map((v) => v / 1000)), lines });
    const { size } = KIN[who];
    for (const place of PLACES[kind]) {
      const knot = net.knots[places[place.name]];
      if (!knot) { lame.push(`"${place.name}" has no crossing`); continue; }
      const top = (place.sits ?? place.at)[1] - knot[1];
      if (place.does !== 'hides' && top > 0.2 && solid.over(knot[0], knot[1] + 0.15, knot[2], 1.5) < Math.min(1.3, top + 0.2 * size)) lame.push(`before "${place.name}" something hangs over whoever hops up`);
    }
    const walker = roamer(sizedFor(solid, size));
    walker.leaps.look = () => {};
    const dt = (1 / 60) * haste(size);
    for (const { at: points, many } of net.lines) for (const back of [false, true]) {
      const list = Array.from({ length: many }, (_, i) => [0, 1, 2].map((k) => points[(back ? many - 1 - i : i) * 3 + k]));
      const way = wayOf(list);
      const turn = wayTo(list[0], list[Math.min(many - 1, 2)]);
      const from = list[0].map((v) => v / size);
      walker.place(walker.spot(...from, turn, 0.5) ?? from, turn);
      let left = 9;
      for (let t = 0; t < way.long / (0.5 * size) + 5 && left > 0.12 * size && !way.lost; t += dt) { left = goesAlong(way, walker, size, dt); walker.move(dt); }
      if (left > 0.25 * size) lame.push(`from ${at(list[0])} to ${at(list.at(-1))} the ${who} one gets stuck ${left.toFixed(1)} m before the end`);
    }
  }
  if (lame.length) failures.push(`The ways of the other cats do not fit the shapes any more: ${lame.slice(0, 3).join('; ')}${lame.length > 3 ? ` and ${lame.length - 3} more` : ''}. Run assets/models/_source/home/tools/rounds.mjs again.`);

  // A few minutes by themselves, while Cassie is far away.
  her.place([30, 0, 30], 0);
  const odd = new Map();
  const note = (what, where) => odd.set(what, [...(odd.get(what) ?? []), where]);
  const been = new Set();
  const last = {};
  const held = {};
  const hops = {};
  let [pictures, naps, apart, longest] = [0, 0, 0, 0];
  run(FRIENDS.day, () => {
    pictures += 1;
    for (const cat of Object.values(cats)) {
      const p = spot(cat);
      const gone = Math.hypot(...p.map((v, i) => v - (last[cat.name] ?? p)[i]));
      last[cat.name] = p;
      if (!Number.isFinite(gone)) note(`the ${cat.name} one is nowhere`, '');
      if (gone > FRIENDS.step) note(`the ${cat.name} one is suddenly somewhere else`, at(p));
      held[cat.name] = cat.told.much > 0.3 && cat.me.doing === 'walk' && cat.me.speed < 0.05 ? (held[cat.name] ?? 0) + 1 / 60 : 0;
      longest = Math.max(longest, held[cat.name]);
      // Where a hop ends nothing may be between there and where it began: the floor under the bed is a floor as well.
      const hop = (hops[cat.name] ??= { high: p[1], flies: false });
      if (cat.me.doing === 'fly') hop.flies = true;
      else {
        const deep = hop.high - p[1];
        if (hop.flies && deep > 0.25 * cat.size && solid.over(p[0], p[1] + 0.3 * cat.size, p[2], deep) < deep - 0.25 * cat.size) note(`the ${cat.name} one comes down through something`, at(p));
        Object.assign(hop, { high: p[1], flies: false });
      }
      if (pictures % 30 || cat.me.doing !== 'walk') continue;
      if (cat.name !== 'ginger' && (p[2] > 0.6 || p[1] > FRIENDS.high)) note(`the ${cat.name} one is in the street or high up, where it never goes`, at(p));
      if ([cat.me.chest, cat.me.hips].some((end) => solid.touches(...[end.at[0], end.at[1] + 0.275, end.at[2], 0.04].map((v) => v * cat.size)))) note(`the ${cat.name} one is in a wall`, at(p));
    }
    if (minds.minds.ginger.goal) been.add(minds.minds.ginger.goal);
    if (minds.minds.tabby.lies) naps += 1;
    if (flat(spot(cats.gray), spot(cats.white)) > FRIENDS.apart[0]) apart += 1;
    if (pictures % 30 === 0) {
      const lying = Object.values(cats).filter((cat) => cat.me.seated > 0.9);
      for (const [i, a] of lying.entries()) for (const b of lying.slice(i + 1)) if (Math.hypot(...spot(a).map((v, k) => v - spot(b)[k])) < 0.13) note(`the ${a.name} and the ${b.name} one lie in each other`, at(spot(a)));
    }
  });
  if (longest > FRIENDS.held) note('somebody wants to go on and gets nowhere', `${longest.toFixed(1)} s`);
  if (been.size < FRIENDS.places) note('the ginger one hardly gets about', `${been.size} places`);
  if (naps / pictures < FRIENDS.naps) note('the tabby hardly naps', `${Math.round((naps / pictures) * 100)}% of the time`);
  if (apart / pictures > FRIENDS.apart[1]) note('the kittens are not together', `${Math.round((apart / pictures) * 100)}% of the time`);
  if (odd.size) failures.push(`In ${FRIENDS.day / 60} minutes with the other cats ${[...odd].slice(0, 4).map(([what, where]) => `${what} (${where.length > 1 ? `${where.length} times, first ` : ''}${where[0]})`).join(', and ')}. See ${MINDS} and errands.js beside it.`);

  // What the ginger one taps at only ever wobbles: it leans, comes back, and then stands where it stood to a hair. Never does one of them fall.
  for (const place of PLACES.grown.filter(({ does }) => does === 'taps')) {
    const thing = things.things.find((one) => one.asleep && !one.large && !one.round && Math.hypot(one.home.x - place.at[0], one.home.z - place.at[2]) < 0.5 && Math.abs(one.home.y - place.at[1]) < 0.2);
    if (!thing) continue; // what is built in rocks by itself (checkCassieAnswers)
    const before = [thing.mesh.position.clone(), thing.mesh.quaternion.clone()];
    const hit = things.wobbles(thing, 0.7);
    let most = 0;
    for (let i = 0; i < 240; i++) { things.update(1 / 60, null); most = Math.max(most, thing.mesh.quaternion.angleTo(before[1])); }
    const off = Math.max(thing.mesh.position.distanceTo(before[0]), thing.mesh.quaternion.angleTo(before[1]));
    if (!hit || most < FRIENDS.leans[0] || most > FRIENDS.leans[1] || off > 1e-3 || !thing.asleep) failures.push(`When the ginger cat taps at "${place.name}" it leans by ${most.toFixed(2)} rad, which should be between ${FRIENDS.leans.join(' and ')}, and then stands ${off.toFixed(3)} from where it stood. It wobbles and nothing more. See wobbles in assets/js/scene/home/play/things.js.`);
  }

  // From here on with Cassie. Everybody else is out of the way and waits.
  const AWAY = { ginger: [6, 0, 1.4], tabby: [-6, 0, -2], gray: [9, 0, -13], white: [9.4, 0, -13] };
  const story = (name) => (name === 'gray' || name === 'white' ? 'kittens' : name);
  const waits = function* () { for (;;) yield; };
  const clears = () => {
    friends.liesDown(null);
    for (const [name, place] of Object.entries(AWAY)) { minds.scenes.begins(story(name), 'hides', waits()); cats[name].place(place, 1); minds.minds[name].greeted = 1e9; }
    told.much = 0; told.runs = false; told.stays = null;
  };
  const puts = (x, z, turn) => her.place(her.spot(x, 0, z, turn, 0.5) ?? [x, 0, z], turn);
  const wrong = [];

  // She walks up to one of them slowly: noses meet, and nobody's head is in the other one's.
  for (const who of ['ginger', 'tabby', 'gray']) {
    clears();
    cats[who].place([1.9, 0, 1.4], 3);
    if (who === 'gray') cats.white.place([2.25, 0, 1.4], 3);
    for (const name of who === 'gray' ? ['gray', 'white'] : [who]) minds.minds[name].greeted = -99;
    minds.scenes.begins(story(who), 'day', waits());
    puts(-0.3, 1.4, 0);
    let [nearest, past, stood, met] = [9, 0, 0, world.met];
    run(8, () => {
      const far = flat(spot(cats[who]), me.at);
      if (far > 1.1 && !stood) { told.way = wayTo(me.at, spot(cats[who])); told.much = 0.5; } else { told.much = 0; stood += 1 / 60; }
      if (stood < 1 || minds.stories[story(who)].what !== 'greets') return;
      const { x, z } = minds.world.nose(null);
      const other = minds.world.nose(cats[who]);
      nearest = Math.min(nearest, Math.hypot(x - other.x, z - other.z));
      past = Math.max(past, (x - other.x) * Math.cos(me.turn) - (z - other.z) * Math.sin(me.turn));
    }, true);
    met = world.met - met;
    if (!met || !(nearest >= FRIENDS.noses[0] && nearest <= FRIENDS.noses[1])) wrong.push(`walks up to the ${who} cat slowly, and their noses come ${(nearest * 100).toFixed(0)} cm close, which should be ${FRIENDS.noses.map((v) => v * 100).join(' to ')}`);
    else if (past > FRIENDS.past) wrong.push(`walks up to the ${who} cat slowly, and its nose goes past hers by ${(past * 100).toFixed(0)} cm, ceiling ${FRIENDS.past * 100}: one head is in the other`);
  }

  // Her paw on the tabby: twice that is given back, the third time the tabby walks off.
  clears();
  cats.tabby.place([1.9, 0, 1.4], 3);
  puts(1.4, 1.4, 0);
  run(0.5);
  for (const n of [1, 2, 3]) {
    const [hits, from] = [world.tapped, spot(cats.tabby)];
    minds.pats(cats.tabby);
    run(n < 3 ? 5 : 8, null, true);
    if (n < 3 && world.tapped === hits) wrong.push(`puts her paw on the tabby, and it is not given back (time ${n})`);
    if (n === 3 && flat(from, spot(cats.tabby)) < 2) wrong.push('puts her paw on the tabby for the third time, and the tabby stays where it is');
  }

  // On the ginger one: he runs, and whoever is caught runs after the other.
  clears();
  cats.ginger.place([1.9, 0, 1.4], 3);
  puts(1.4, 1.4, 0);
  run(0.5);
  const tapped = world.tapped;
  minds.pats(cats.ginger);
  let [ran, turns] = [0, 0];
  run(60, () => {
    const { tag } = minds;
    if (!tag) return;
    turns = Math.max(turns, tag.turns);
    told.runs = told.much = 0;
    if (tag.it !== 'she') return;
    ran = Math.max(ran, flat(spot(cats.ginger), me.at));
    told.way = wayTo(me.at, spot(cats.ginger)); told.much = 1; told.runs = true;
  });
  if (ran < 2 || turns < 2 || world.tapped === tapped) wrong.push(`plays tag with the ginger cat, and he gets ${ran.toFixed(1)} m away from her, is caught ${turns} times and catches her ${world.tapped - tapped} times`);

  // On a kitten: both hop aside and run.
  clears();
  cats.gray.place([1.9, 0, 1.4], 3);
  cats.white.place([2.2, 0, 1.0], 3);
  puts(1.4, 1.4, 0);
  run(0.5);
  const sat = spot(cats.gray);
  minds.pats(cats.gray);
  const hopped = new Set();
  let fled = 0;
  run(6, () => { for (const kitten of [cats.gray, cats.white]) if (kitten.me.doing === 'fly') hopped.add(kitten.name); fled = Math.max(fled, flat(sat, spot(cats.gray))); told.way = wayTo(me.at, spot(cats.gray)); told.much = 0.6; });
  if (hopped.size < 2 || fled < 1) wrong.push(`puts her paw on a kitten, and ${hopped.size} of two hop aside and run ${fled.toFixed(1)} m`);

  // The bell brings everybody, each to a place of its own and none before the camera.
  clears();
  cats.tabby.place([0.9, 0, -6.8], 1);
  cats.gray.place([-5.5, 0, -2.1], 1);
  cats.white.place([-5.2, 0, -2.0], 1);
  puts(-1.3, -1.6, 1.57);
  run(0.5);
  minds.rings();
  const came = new Set();
  run(11, () => { for (const cat of Object.values(cats)) if (cat.me.doing === 'rest' && flat(spot(cat), [-0.8, 0, -2.3]) < 2.6) came.add(cat.name); });
  const absent = Object.keys(cats).filter((name) => !came.has(name));
  if (absent.length) wrong.push(`rings the bell, and the ${absent.join(' and the ')} one do not come`);

  // A crash sends the kittens under the bed in the yard.
  clears();
  cats.gray.place([8.6, 0, -12.9], 1);
  cats.white.place([8.9, 0, -12.6], 1);
  minds.scenes.begins('kittens', 'day', waits());
  puts(9.6, -11, 1.5);
  run(0.5);
  minds.hears({ x: 9, y: 0, z: -12 }, 0.5);
  run(7);
  const under = [cats.gray, cats.white].filter((kitten) => solid.over(kitten.spot.x, 0.1, kitten.spot.z, 1) < 0.5).length;
  if (under < 2) wrong.push(`makes something crash beside the kittens, and ${under} of them are under the bed`);

  // Somebody lies there: she can lie down with it, and nobody of Cassie's own places is offered where it lies.
  let together = 0;
  const beds = PLACES.grown.filter(({ does, pose }) => does === 'naps' || (does === 'lies' && pose !== 'edge'));
  for (const place of beds) {
    const who = place.who === 't' ? 'tabby' : 'ginger';
    clears();
    const m = minds.minds[who];
    const from = m.net.knots[m.knots[place.name]];
    cats[who].place(from, 0);
    her.place([30, 0, 30], 0);
    minds.scenes.begins(who, 'day', begins(minds.scenes.visits, who, place.name));
    run(7);
    her.place(from, 0);
    run(1 / 60);
    if (!m.lies || Math.hypot(...spot(cats[who]).map((v, i) => v - place.at[i])) > 0.05) { wrong.push(`finds the ${who} cat not lying at "${place.name}"`); continue; }
    if (!friends.taken(place.at)) wrong.push(`may lie down right on top of the ${who} cat at "${place.name}"`);
    if (friends.beds().length) together += 1;
  }
  if (together < beds.length * 0.7) wrong.push(`can lie down with somebody at only ${together} of ${beds.length} places where one of them naps`);

  // The same with the two kittens, who sleep curled up together and go on sleeping as long as she lies with them.
  clears();
  cats.gray.place([6.6, 0, -12.9], 1);
  cats.white.place([6.9, 0, -12.8], 1);
  minds.scenes.begins('kittens', 'day', minds.scenes.sleepsBoth('stringBed'));
  her.place([30, 0, 30], 0);
  run(8);
  her.place([6.6, 0, -12.7], 0);
  run(1 / 60);
  const bed = friends.beds()[0];
  if (!bed) wrong.push('finds the kittens asleep in the yard, and cannot lie down with them');
  else {
    friends.liesDown(bed.with);
    const up = new Set();
    run(45, () => { for (const kitten of [cats.gray, cats.white]) if (kitten.me.seated < 0.9) up.add(kitten.name); });
    if (up.size) wrong.push(`lies with the kittens, and after a while the ${[...up].join(' and the ')} one gets up`);
  }

  // Nobody is run through, however small it is and whether it stands, sits or lies.
  for (const cat of Object.values(cats)) for (const how of ['stands', 'sits', 'lies']) {
    clears();
    cat.place([1.5, 0, 1.4], 1.57);
    if (how !== 'stands') cat.settles(null, 1.57, how === 'sits' ? 'sit' : 'loaf', false);
    puts(-0.6, 1.4, 0);
    run(1.5);
    let nearest = 9;
    run(1.6, () => {
      told.way = 0; told.much = 1; told.runs = true;
      const body = cat.me.seated > 0.6 ? [spot(cat)] : [cat.me.chest.at, cat.me.hips.at].map((end) => end.map((v) => v * cat.size));
      for (const own of [me.chest.at, me.hips.at]) for (const other of body) if (me.at[1] < 0.15) nearest = Math.min(nearest, flat(own, other));
    });
    const least = FRIENDS.through[cat.size < 0.7 ? 0 : 1];
    if (nearest < least) wrong.push(`runs at the ${cat.name} cat, who ${how} there, and comes ${(nearest * 100).toFixed(0)} cm near its middle, floor ${least * 100}: she runs through it`);
  }

  // And nobody is in her way in a door.
  for (const name of ['ginger', 'tabby', 'gray']) {
    clears();
    cats[name].place([0.45, 0, -9.4], 1.57);
    puts(0.45, -7.9, 1.57);
    run(1);
    let took = 0;
    run(FRIENDS.door, () => { took += 1 / 60; told.way = wayTo(me.at, [0.45, 0, -11.2]); told.much = 1; return me.at[2] > -10.8; });
    if (me.at[2] > -10.8) wrong.push(`wants to go through the door in which the ${name} cat stands, and is not through after ${took.toFixed(0)} s`);
  }
  if (wrong.length) failures.push(`Whoever plays Cassie ${wrong.slice(0, 4).join(', and ')}${wrong.length > 4 ? `, and ${wrong.length - 4} more` : ''}. See ${MINDS}, company.js and bodies.js beside it.`);
}

// Machines that do not exist: how long the best picture takes on them (full, ms), how many pictures a second their screen shows (hz), and how many
// times slower they are for a while (busy). The share of that time the lighter pictures take was measured on a graphics card on 2026-12-27.
//
// That day the page went out with a pace that took every screen for one of sixty pictures a second: a strong laptop whose screen goes down to 48 or
// 40 on the battery got the lightest picture at 24 and 20 a second, and a computer that was busy for a few seconds stayed at thirty for good.
const PACE_SHARES = [1, 0.72, 0.52, 0.42, 0.36, 0.29, 0.22, 0.16];
const [PACE_HOUSE, PACE_CAT, PACE_ROOMS] = [1, 2, 5]; // seconds until the house stands, until the cat is there and the page has drawn its sample of her, until the visitor is in a room
const PACE_MACHINES = [
  { name: 'a strong computer', full: 4, best: 'always', least: 58 },
  { name: 'a strong computer on a screen with 144 pictures a second', full: 4, hz: 144, best: 'always', least: 140 },
  { name: 'a strong laptop whose screen shows 48 pictures a second', full: 4, hz: 48, best: 'always', least: 47 },
  { name: 'a strong laptop whose screen shows 40 pictures a second', full: 4, hz: 40, best: 'always', least: 39 },
  { name: 'a strong laptop whose charger is pulled out, from 60 to 40 pictures a second', full: 4, hz: (s) => (s < 20 ? 60 : 40), best: 'always', least: 39 },
  { name: 'a strong laptop whose battery saver allows 30 pictures a second', full: 4, hz: 30, best: 'always', least: 29 },
  { name: 'a strong laptop whose battery saver comes on after a while', full: 4, hz: (s) => (s < 20 ? 60 : 30), best: 'in the end', least: 29 },
  { name: 'a strong computer that is busy for its first four seconds', full: 5, busy: (s) => (s < 4 ? 12 : 1), best: 'in the end', least: 58 },
  { name: 'a strong computer that is very busy for six seconds', full: 5, busy: (s) => (s > 10 && s < 16 ? 40 : 1), best: 'in the end', least: 58 },
  { name: 'an ordinary office laptop', full: 45, least: 58 },
  { name: 'an ordinary office laptop whose screen shows 48 pictures a second', full: 45, hz: 48, least: 46 },
  { name: 'an old laptop', full: 130, least: 29 },
  { name: 'a computer on which nothing helps', full: 900, gives: 12 },
  { name: 'a phone that needs ten seconds for the best picture', full: 10000, gives: 70 }
];

function runPace({ keepPace, levelFor }, { full, hz = 60, busy = () => 1 }, seconds) {
  let [level, given, time, last, ready, started, lightest] = [0, null, 0, 0, 0, false, 0];
  const frames = [];
  const pace = keepPace((next) => { level = next; }, () => { given = time / 1000; });
  while (time < seconds * 1000 && given === null) {
    time += 1000 / (typeof hz === 'function' ? hz(time / 1000) : hz);
    if (time < ready || !pace.due(time - last)) continue;
    const [now, took] = [time / 1000, time - last];
    last = time;
    if (now < PACE_HOUSE) pace.open(took); else pace.frame(took, now > PACE_ROOMS);
    // The sample takes about as long as the best picture does, and a few milliseconds on the way.
    if (!started && now > PACE_CAT) { started = true; pace.start(levelFor(4 + full * 1.1 * busy(now), 1536, 864, 1.25)); }
    if (started) lightest = Math.max(lightest, level);
    frames.push([time, took]);
    ready = time + (now < PACE_HOUSE ? 1 : full * PACE_SHARES[level]) * busy(now) - 0.5;
  }
  const end = frames.filter(([at]) => at > (seconds - 8) * 1000).map(([, took]) => took);
  return { level, given, lightest, rate: 1000 / (end.reduce((sum, took) => sum + took, 0) / end.length) };
}

async function checkHousePace() {
  const sums = await importHouseSums('pace.js');
  const { LEVELS, levelFor } = sums;
  if (LEVELS.length !== PACE_SHARES.length) failures.push(`assets/js/scene/home/pace.js has ${LEVELS.length} levels, and this check knows what ${PACE_SHARES.length} of them cost.`);
  for (const machine of PACE_MACHINES) {
    const { level, given, lightest, rate } = runPace(sums, machine, 45);
    const on = `On ${machine.name} the house on the home page`;
    if (machine.gives) {
      if (given === null) failures.push(`${on} stutters on for ever, where the page without it would be better.`);
      else if (given > machine.gives) failures.push(`${on} only gives up after ${given.toFixed(0)} s, ceiling ${machine.gives}.`);
    } else if (given !== null) failures.push(`${on} gives up after ${given.toFixed(0)} s, and nothing is wrong.`);
    else if (rate < machine.least) failures.push(`${on} runs at ${rate.toFixed(0)} pictures a second in the end, floor ${machine.least}.`);
    else if (machine.best && level !== 0) failures.push(`${on} ends with picture ${level} of ${LEVELS.length - 1} instead of the best one.`);
    else if (machine.best === 'always' && lightest !== 0) failures.push(`${on} goes down to picture ${lightest} of ${LEVELS.length - 1} for a while, and nothing is wrong.`);
  }
  // Somebody comes back to the tab, or goes on after a pause. The first pictures take long on any machine then: on 2026-12-30 the game went to its lightest picture for that and never tried a better one again.
  const comesBack = (slow, rests) => { let level = 0; const pace = sums.keepPace((next) => { level = next; }, () => false); const run = (n, took) => { for (let i = 0; i < n; i++) pace.frame(took); }; pace.start(0); run(200, 1000 / 60); if (rests) pace.rested(); run(slow, 400); const then = level; run(40 * 60, 1000 / 60); return [then, level]; };
  const [woken] = comesBack(12, true);
  if (woken !== 0) failures.push(`Somebody comes back to the home page or to the game, the first pictures take long, and for that everything is drawn with picture ${woken} of ${LEVELS.length - 1}. See rested in assets/js/scene/home/pace.js.`);
  const [busy, later] = comesBack(60, false);
  if (busy !== LEVELS.length - 1) failures.push(`A computer that is busy for 24 seconds draws the game with picture ${busy} instead of the lightest, so whether it comes back from there was not measured.`);
  else if (later !== 0) failures.push(`A computer that was busy for 24 seconds still draws the game with picture ${later} of ${LEVELS.length - 1} forty seconds later: it never gets its good picture back. See over in assets/js/scene/home/pace.js.`);
  // What the sample of her coat says has to matter: a card that is slower never begins with a better picture, a quick one with the best, a hopeless one with the lightest.
  const begins = [6, 12, 25, 40, 100, 600].map((took) => levelFor(took, 1920, 1080, 1));
  if (begins[0] !== 0 || begins.at(-1) !== LEVELS.length - 1 || begins.some((level, i) => i > 0 && level < begins[i - 1])) failures.push(`The home page begins with pictures ${begins.join(', ')} on graphics cards from quick to hopeless, and has to begin with the best on the first, the lightest on the last and never a better one on a slower card.`);
}

// The picture that goes with a shared link. A chat shows only the square in its middle: on 2026-12-27 that cut through the owner's name on one
// side and his face on the other.
const SHARE_CUT_DOTS = 4; // bright dots at an edge of the square, from the sky down to the roofs: stars. The cut name had 43
async function checkSharePicture(baseUrl) {
  const html = await readFile(resolve(repoRoot, 'index.html'), 'utf8');
  const picture = html.match(/<meta property="og:image" content="https:\/\/abdullah-mehtab\.github\.io(\/[^"]+)">/)?.[1];
  const size = ['width', 'height'].map((side) => Number(html.match(new RegExp(`<meta property="og:image:${side}" content="(\\d+)">`))?.[1]));
  if (!picture) { failures.push('The home page names no picture for a shared link (og:image).'); return; }
  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await openPage(page, `${baseUrl}/robots.txt`);
    const seen = await page.evaluate(async (address) => {
      const image = new Image();
      image.src = address;
      await image.decode();
      const { naturalWidth: w, naturalHeight: h } = image;
      const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
      const pen = canvas.getContext('2d', { willReadFrequently: true });
      pen.drawImage(image, 0, 0);
      const bright = (x, wide) => { const { data } = pen.getImageData(Math.round(x), 0, wide, Math.round(h * 0.68)); let n = 0; for (let i = 0; i < data.length; i += 4) if (data[i] * 0.2126 + data[i + 1] * 0.7152 + data[i + 2] * 0.0722 > 110) n++; return n; };
      const left = (w - h) / 2;
      return { w, h, cut: [bright(left, 1), bright(left + h - 1, 1)], inside: bright(left, h) };
    }, picture);
    if (seen.w !== size[0] || seen.h !== size[1]) failures.push(`${picture} is ${seen.w}x${seen.h}, and index.html says ${size.join('x')}.`);
    seen.cut.forEach((dots, i) => { if (dots > SHARE_CUT_DOTS) failures.push(`${picture} is cut through by the ${i ? 'right' : 'left'} edge of the square a chat shows of it: ${dots} bright dots there, ceiling ${SHARE_CUT_DOTS}.`); });
    if (seen.inside < 5000) failures.push(`${picture} has next to nothing in the square a chat shows of it: ${seen.inside} bright dots.`);
  } finally {
    await browser.close();
  }
}

// Without the house the page is its words, and it has to be a whole page then: every word there to be read, no wider than the window, with the
// house as a picture, and with nothing of the 3D fetched for a visitor who will not see it.
//
// On 2026-12-26 the page that was about to be published drew its house in every window, with the words beside it in a column 120px wide on a phone
// and the timeline cut off at the edge. An upright window has a layout of its own since 2026-12-27 (checkHomeOnPhone); a low one that is not wide,
// a phone held on its side, has room for neither.
//
// A browser without a graphics card has a program draw the house, a few pictures a second. It is told by the name of what draws, so here every
// page is told the same name, whatever this machine draws with. On a card that is too slow for any picture of the house the page gives it up
// after a while, and whoever was reading half way down has to be reading the same words afterwards.
const HOUSE_CARD = 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0)';
const HOUSE_PROGRAM = 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)';
const HOUSE_HOPELESS_MS = 130; // a frame
// The house is given up after some seven seconds. What was still being made ready then must not touch the page any more: on 2026-12-27 the cat's last
// step laid the rooms' names over a picture that was gone, and hid them.
const HOUSE_CAT_LATE_MS = 14000;
const HOUSE_FILES = /\/assets\/(?:js\/scene\/home\/|models\/home\/|vendor\/three\/)/;
// What is left out of its words: those that are only for a page with the house, a heading and labels that are there for screen readers, and what
// the comments say about themselves, which changes while they load.
const NOT_ITS_WORDS = '.home-moving, .sr-only, .comment-shell h3, .comment-note, .comment-list';

async function checkHomeWithoutHouse(baseUrl) {
  const cases = [
    { name: 'on a phone held on its side', width: 844, height: 390 },
    { name: 'in a small window wider than it is tall', width: 880, height: 700 },
    { name: 'on a phone that saves data', width: 393, height: 664, saves: true },
    { name: 'without a script', script: false },
    { name: 'in a browser without WebGL', webgl: false },
    { name: 'in a browser without a graphics card', painter: HOUSE_PROGRAM },
    { name: 'on a graphics card too slow for it', slow: 'workshop' },
    { name: 'on a phone too slow for it', width: 393, height: 664, slow: 'workshop' },
    { name: 'given up while the cat was still on her way', slow: 'workshop', late: { '/assets/models/home/cat.json': HOUSE_CAT_LATE_MS } },
    { name: 'when the scripts of the house do not arrive', refuse: '/assets/js/scene/home/tour.js' },
    { name: 'when the house itself does not arrive', refuse: '/assets/models/home/house.bin.gz' }
  ];
  for (const one of cases) {
    const browser = await launchTestBrowser('scene');
    const slowSite = one.late ? await startStaticServer({}, one.late) : null;
    try {
      const page = await browser.newPage();
      await page.setViewport({ width: one.width ?? 1440, height: one.height ?? 900, deviceScaleFactor: 1 });
      await page.setJavaScriptEnabled(one.script !== false);
      const thrown = [];
      const fetched = [];
      page.on('pageerror', (error) => thrown.push(String(error.message || error).slice(0, 120)));
      page.on('request', (request) => { if (HOUSE_FILES.test(request.url())) fetched.push(new URL(request.url()).pathname); });
      if (one.refuse) {
        await page.setRequestInterception(true);
        page.on('request', (request) => { if (!request.isInterceptResolutionHandled() && request.url().endsWith(one.refuse)) request.abort(); });
      }
      if (one.webgl === false) await page.evaluateOnNewDocument(() => {
        const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, ...rest) { return /webgl/i.test(String(type)) ? null : original.call(this, type, ...rest); };
      });
      if (one.saves) await page.evaluateOnNewDocument(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true } }));
      await page.evaluateOnNewDocument((name) => {
        const own = WebGL2RenderingContext.prototype.getParameter;
        WebGL2RenderingContext.prototype.getParameter = function (what) { return what === 0x9246 ? name : own.call(this, what); };
      }, one.painter ?? HOUSE_CARD);
      if (one.slow) await page.evaluateOnNewDocument((held) => requestAnimationFrame(function hold() {
        requestAnimationFrame(hold);
        if (!document.body?.classList.contains('home-built') || document.getElementById('with-the-house').disabled) return;
        const over = performance.now() + held;
        while (performance.now() < over) { /* the frame is held up */ }
      }), HOUSE_HOPELESS_MS);
      await openPage(page, `${slowSite?.baseUrl ?? baseUrl}/`);
      if (one.slow) {
        await page.waitForFunction(() => document.body.classList.contains('home-built'), { timeout: PAGE_PATIENCE_MS });
        await page.evaluate((id) => document.getElementById(id).scrollIntoView({ behavior: 'instant' }), one.slow);
      }
      if (one.refuse || one.slow) await page.waitForFunction(() => document.getElementById('with-the-house').disabled, { timeout: PAGE_PATIENCE_MS });
      else await new Promise((done) => setTimeout(done, 800));
      if (one.late) {
        const early = await page.evaluate(() => performance.getEntriesByType('resource').some(({ name }) => name.endsWith('/cat-light.json')) && !performance.getEntriesByType('resource').some(({ name }) => name.endsWith('/cat.json')));
        if (!early) failures.push('The house on the home page was not given up before the cat arrived, so whether she still touches the page then was not measured.');
        await page.waitForFunction(() => performance.getEntriesByType('resource').some(({ name }) => name.endsWith('/cat.json')), { timeout: PAGE_PATIENCE_MS });
        await new Promise((done) => setTimeout(done, 5000));
      }

      const problems = [];
      if (one.slow) {
        const off = await page.evaluate((id) => Math.round(document.getElementById(id).getBoundingClientRect().top - parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)), one.slow);
        if (Math.abs(off) > 4) problems.push(`leaves whoever read "${one.slow}" ${Math.abs(off)}px ${off > 0 ? 'above' : 'below'} those words when it gives the house up`);
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      }
      const seen = await page.evaluate(() => ({
        canvas: getComputedStyle(document.querySelector('.home-canvas')).display !== 'none',
        still: getComputedStyle(document.querySelector('.home-still')).display !== 'none',
        wide: document.documentElement.scrollWidth - innerWidth
      }));
      if (seen.canvas || !seen.still) problems.push('is laid out around a house that is not there');
      if (seen.wide > 0) problems.push(`is ${seen.wide}px wider than the window`);
      // With scripts off a page has no frames to wait for and nothing that fades in: what is hidden there stays hidden.
      const unread = one.script === false
        ? await page.evaluate((except) => [...document.querySelectorAll('main .home-stop :is(h1, h2, p, a, li)')].filter((el) => !el.closest(except)).filter((el) => !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })).map((el) => el.textContent.trim().slice(0, 40)), NOT_ITS_WORDS)
        : await copyNobodyCanRead(page, { within: 'main .home-stop', except: NOT_ITS_WORDS });
      if (unread.length) problems.push(`shows no readable copy for ${unread.length} pieces, first "${unread[0]}"`);
      if (one.script !== false && !await page.evaluate(() => document.querySelector('.home-still').naturalWidth > 0)) problems.push('does not show the picture of the house');
      // Where one of its files is refused the page has asked for the house, and only finds out then.
      if (!one.refuse && !one.slow && fetched.length) problems.push(`fetches ${fetched.length} files of the house that nobody will see, first ${fetched[0]}`);
      if (thrown.length) problems.push(`throws ${thrown.length} uncaught error${thrown.length === 1 ? '' : 's'}, first "${thrown[0]}"`);
      if (problems.length) failures.push(`The home page ${one.name} ${problems.join(', and ')}. Who gets the house is said once, in the media attribute of home-house.css in index.html.`);
    } finally {
      await browser.close();
      if (slowSite) await new Promise((closed) => slowSite.server.close(closed));
    }
  }
}

// On a phone held upright the picture is the upper part of the window, and the words come up from below, stay under it and go away behind it.
//
// Until 2026-12-27 a phone got the words and a still picture, and the owner saw it on an iPhone: "It isn't even a scroll film on phone". What can
// go wrong there is not to be seen on a desktop: words that rest behind the picture or under the window's edge, a page wider than the window, a
// finger that does less than a mouse (an iPhone tells of no click where there is no link), and a part of the house that asks the graphics card for
// more than every phone has. Such a part is simply missing there, while a computer has four times that and says nothing.
const PHONES = [{ name: 'a small phone', width: 360, height: 546 }, { name: 'a phone', width: 393, height: 664 }, { name: 'a tablet held upright', width: 820, height: 1100 }];
const PHONE_STEP = 48; // px of scroll between two looks
const PHONE_FLOWS = ['sky', 'stairs', 'hall']; // whose words go by without a stay: the first screen, the timeline, the guest book
// What every device with WebGL 2 has at least, by its specification: numbers for the corners and for the dots of a shader, what it hands from one to the other, inputs, pictures.
const EVERY_CARD = { corners: 256, dots: 224, handed: 15, inputs: 16, pictures: 16 };

// Given to the page: goes down it from the top to the last stop, a little at a time, and writes down what a reader cannot read or should not see.
async function walkDownPhone(step, flows) {
  const house = window.homeHouse;
  const canvas = document.querySelector('.home-canvas');
  // How far down the window the picture reaches: tour.js moves its lower edge.
  const reaches = () => parseFloat(canvas.style.getPropertyValue('--reaches')) || canvas.getBoundingClientRect().bottom;
  const wrong = new Set();
  // The layout is the same with motion off, and the camera is there at once.
  const { motion } = document.body.dataset;
  document.body.dataset.motion = 'off';
  const frames = async (count) => { for (let i = 0; i < count; i++) await new Promise((done) => requestAnimationFrame(done)); };
  // The guest book only comes when a reader gets near it, and makes the page longer: what there is to read, and where the last stop ends, is asked anew at every step.
  const pieces = new Map();
  const collect = () => {
    for (const el of document.querySelectorAll('[data-stop] :is(h1, h2, p, time, li > span, .button, button, input:not([type="hidden"]):not(.hidden-field), textarea)')) {
      if (!pieces.has(el) && el.checkVisibility() && !el.closest('.comment-note, .comment-list, .sr-only')) pieces.set(el, { el, stop: el.closest('[data-stop]').dataset.stop, seen: false });
    }
  };
  for (let y = 0; y <= house.stops().at(-1).to + step; y += step) {
    window.scrollTo(0, y);
    await frames(2);
    collect();
    const lid = reaches();
    if (document.documentElement.scrollWidth > innerWidth + 1) wrong.add(`is ${document.documentElement.scrollWidth}px wide in a window of ${innerWidth}px`);
    for (const piece of pieces.values()) {
      if (piece.seen) continue;
      const box = piece.el.getBoundingClientRect();
      // The first words stand on the picture, all the others go away behind it.
      const top = piece.stop === 'sky' ? 60 : lid;
      piece.seen = box.top >= top - 1 && box.bottom <= innerHeight + 1 && box.left >= 0 && box.right <= innerWidth + 1 && (piece.stop !== 'sky' || Number(getComputedStyle(piece.el.closest('.home-words')).opacity) > 0.9);
    }
  }
  if (![...pieces.values()].some(({ el }) => el.matches('textarea'))) wrong.add('never brings up the guest book, so whether one can write into it was not measured');
  for (const { el, stop } of [...pieces.values()].filter(({ seen, el: { isConnected } }) => !seen && isConnected)) wrong.add(`never shows "${(el.textContent.trim() || el.placeholder || el.name).slice(0, 40)}" at its stop "${stop}" whole`);

  for (const { name, from, to } of house.stops()) for (const share of name === 'house' ? [0.05, 0.35, 0.5, 0.65, 0.8, 0.95] : [0.05, 0.95]) {
    window.scrollTo(0, from + (to - from) * share);
    await frames(4);
    if (house.w.here.name !== name) { wrong.add(`has the camera at "${house.w.here.name}" while the words of "${name}" are there`); continue; }
    const words = document.querySelector(`[data-stop="${name}"] .home-words`).getBoundingClientRect();
    const lid = reaches();
    if (!flows.includes(name)) {
      if (words.top < lid) wrong.add(`has the words of "${name}" rest ${Math.round(lid - words.top)}px behind the picture`);
      if (words.bottom > innerHeight) wrong.add(`has the words of "${name}" rest ${Math.round(words.bottom - innerHeight)}px under the window's lower edge`);
    }
    if (name !== 'house') continue;
    const names = [...document.querySelectorAll('[data-room]')].filter((room) => getComputedStyle(room).visibility === 'visible').map((room) => ({ text: room.textContent.trim(), box: room.firstElementChild.getBoundingClientRect() }));
    if (share > 0.4 && names.length < 3) wrong.add(`names only ${names.length} rooms on the picture of the house`);
    names.forEach(({ text, box }, i) => {
      if (box.left < 0 || box.right > innerWidth) wrong.add(`cuts the name "${text}" off at the window's edge`);
      for (const other of names.slice(i + 1)) if (box.left < other.box.right && other.box.left < box.right && box.top < other.box.bottom && other.box.top < box.bottom) wrong.add(`has the names "${text}" and "${other.text}" lie over each other`);
    });
  }

  // His face hangs over the first words: they are gone by the time they get there.
  window.scrollTo(0, 0);
  await frames(4);
  window.scrollTo(0, reaches() * 0.3);
  await frames(4);
  const left = Number(getComputedStyle(document.querySelector('.home-door .home-words')).opacity);
  if (left > 0.05) wrong.add(`still shows the first words at ${Math.round(left * 100)}% where they go over his face`);
  document.body.dataset.motion = motion;
  return [...wrong];
}

// Given to the page: the most that any shader of the house asks for, and of which part. Numbers a shader names and never uses are not counted, as a graphics card does not count them.
function askedOfTheCard() {
  const { renderer } = window.homeHouse;
  const gl = renderer.getContext();
  const most = {};
  const note = (what, count, part) => { if (!(most[what]?.count >= count)) most[what] = { count, part }; };
  for (const { program } of renderer.info.programs) {
    const [corners, dots] = gl.getAttachedShaders(program).map((shader) => gl.getShaderSource(shader)).sort((a, b) => Number(/gl_Position/.test(b)) - Number(/gl_Position/.test(a)));
    const count = { corners: 0, dots: 0, pictures: 0 };
    const uses = (code, name) => (code.match(new RegExp(`\\b${name}\\b`, 'g')) || []).length > 1;
    for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
      const { name, type, size } = gl.getActiveUniform(program, i);
      const bare = name.replace(/\[.*/, '');
      if ([gl.SAMPLER_2D, gl.SAMPLER_CUBE, gl.SAMPLER_2D_SHADOW].includes(type)) { count.pictures += size; continue; }
      const rows = ({ [gl.FLOAT_MAT4]: 4, [gl.FLOAT_MAT3]: 3, [gl.FLOAT_MAT2]: 2 }[type] || 1) * size;
      if (uses(corners, bare)) count.corners += rows;
      if (uses(dots, bare)) count.dots += rows;
    }
    const part = corners.match(/uniform \w+ (u[A-Z]\w+)/)?.[1] ?? 'a plain one';
    const handed = [...corners.matchAll(/^\s*(?:flat\s+)?(?:out|varying)\s+(?:\w+p\s+)?(\w+)\s+\w+(?:\[(\d+)\])?/gm)].reduce((sum, [, kind, many]) => sum + ({ mat4: 4, mat3: 3 }[kind] || 1) * Number(many || 1), 0);
    for (const [what, n] of Object.entries({ ...count, handed, inputs: gl.getProgramParameter(program, gl.ACTIVE_ATTRIBUTES) })) note(what, n, part);
  }
  return { most, programs: renderer.info.programs.length };
}

async function checkHomeOnPhone(baseUrl) {
  const browser = await launchTestBrowser('scene');
  try {
    for (const [i, { name, width, height }] of PHONES.entries()) {
      const context = await browser.createBrowserContext();
      try {
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', (error) => errors.push(String(error.message || error).slice(0, 160)));
        await page.setViewport({ width, height, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
        await openPage(page, `${baseUrl}/?scene-debug`);
        const missing = await whyNoHouse(page);
        if (missing) { failures.push(`On ${name} (${width}x${height}) the home page never brought up its house (${missing}).`); continue; }
        for (const what of await page.evaluate(walkDownPhone, PHONE_STEP, PHONE_FLOWS)) failures.push(`On ${name} (${width}x${height}) the home page ${what}. Its layout there is the last part of assets/css/home-house.css.`);

        if (i === 1) {
          const { most, programs } = await page.evaluate(askedOfTheCard);
          if (programs < 10) failures.push(`The house on the home page has ${programs} shaders, so whether a phone has room for them was not measured.`);
          for (const [what, limit] of Object.entries(EVERY_CARD)) if (most[what]?.count > limit) failures.push(`A shader of the house on the home page (with ${most[what].part}) asks for ${most[what].count} ${what}, and a phone need not have more than ${limit}: that part is missing there.`);
          await tryFinger(page, name);
        }
        if (errors.length) failures.push(`On ${name} the home page throws ${errors.length} error${errors.length === 1 ? '' : 's'}, first "${errors[0]}".`);
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
}

// A finger on a room, on the browser's way back, and on the cat.
async function tryFinger(page, name) {
  const goTo = (stop, share) => page.evaluate(async ([id, k]) => {
    const { from, to } = window.homeHouse.stops().find((other) => other.name === id);
    window.scrollTo(0, from + (to - from) * k);
    const house = window.homeHouse;
    for (let i = 0; i < 200 && (house.flying || house.w.here.name !== id || house.w.going); i++) await new Promise((done) => requestAnimationFrame(done));
  }, [stop, share]);
  const where = () => page.evaluate(async () => {
    const house = window.homeHouse;
    for (let i = 0, calm = 0; i < 300 && calm < 6; i++) { await new Promise((done) => requestAnimationFrame(done)); calm = house.flying || house.w.going ? 0 : calm + 1; }
    return house.w.here.name;
  });
  await goTo('house', 0.4);
  const room = await page.evaluate(async () => {
    const link = document.querySelector('[data-room="workshop"]');
    for (let i = 0; i < 400 && !(getComputedStyle(link).visibility === 'visible' && Number(getComputedStyle(link).opacity) > 0.95); i++) await new Promise((done) => requestAnimationFrame(done));
    const box = link.getBoundingClientRect();
    return [box.x + box.width / 2, box.y + box.height / 2];
  });
  await page.touchscreen.tap(...room);
  const went = await where();
  if (went !== 'workshop') failures.push(`On ${name} a finger on the room "Projects" of the home page ends at "${went}".`);
  else {
    await page.goBack({ waitUntil: 'load', timeout: PAGE_PATIENCE_MS });
    const back = await where();
    if (back !== 'house') failures.push(`On ${name} the browser's way back from a room of the home page ends at "${back}".`);
  }

  await goTo('kitchen', 0.8);
  const cat = await page.evaluate(async () => {
    const { cat, camera } = window.homeHouse;
    for (let i = 0; i < 1500 && !(cat.me.seat === 'kitchen' && cat.me.seated === 1); i++) await new Promise((done) => requestAnimationFrame(done));
    if (cat.me.seat !== 'kitchen') return null;
    const head = cat.mesh.position.clone().setFromMatrixPosition(cat.coat.bones.world[cat.coat.bones.at.head]).applyMatrix4(cat.mesh.matrixWorld).project(camera);
    const box = document.querySelector('.home-canvas').getBoundingClientRect();
    window.answered = cat.saying.t;
    return [((head.x + 1) / 2) * box.width, ((1 - head.y) / 2) * box.height];
  });
  if (!cat) { failures.push(`On ${name} the cat of the home page never sat down in the kitchen, so whether she answers a finger was not measured.`); return; }
  await page.touchscreen.tap(...cat);
  const answers = await page.evaluate(async () => {
    const { saying } = window.homeHouse.cat;
    for (let i = 0; i < 20; i++) { if (saying.t < window.answered && saying.t < 1) return true; await new Promise((done) => requestAnimationFrame(done)); }
    return false;
  });
  if (!answers) failures.push(`On ${name} the cat of the home page does not answer a finger. An iPhone tells of no click where there is no link; see the pointer in assets/js/scene/home/tour.js.`);
}

// With motion off, by the operating system's setting or by the site's own menu, the house stands still. The default is the control: a house
// that never moved at all would pass the other two.
const HOUSE_STILL_AT = ['sky', 'house', 'bedroom', 'workshop', 'garage'];

async function checkHomeMotionOff(baseUrl) {
  const browser = await launchTestBrowser('scene');
  try {
    for (const one of [
      { name: 'by default', moves: true },
      { name: "with the operating system's reduced motion setting", os: true },
      { name: "with the site's Motion menu set to Off", menu: true }
    ]) {
      const context = await browser.createBrowserContext();
      try {
        const page = await context.newPage();
        await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
        if (one.os) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
        await openPage(page, `${baseUrl}/?scene-debug`);
        const missing = await whyNoHouse(page);
        if (missing) {
          failures.push(`The home page ${one.name} never brought up its house (${missing}), so whether it stands still was not measured.`);
          continue;
        }
        if (one.menu) await page.evaluate(() => {
          const select = document.querySelector('[data-motion-select]');
          select.value = 'off';
          select.dispatchEvent(new Event('change', { bubbles: true }));
        });
        await showOnlyTheCanvas(page, '.home-canvas');
        for (const stop of one.moves ? ['house'] : HOUSE_STILL_AT) {
          await page.evaluate(async (name) => {
            const { from, to } = window.homeHouse.stops().find((other) => other.name === name);
            window.scrollTo(0, from + (to - from) * 0.5);
            for (let i = 0; i < 90; i++) await new Promise((done) => requestAnimationFrame(done));
          }, stop);
          const first = await page.screenshot({ encoding: 'base64' });
          await new Promise((done) => setTimeout(done, MOTION_WINDOW_MS));
          const share = await shareOfPixelsChanged(page, first, await page.screenshot({ encoding: 'base64' }));
          if (one.moves && share < MOTION_QUIET_SHARE) failures.push(`The home page's house never moves by default (${(share * 100).toFixed(3)}% of the picture changed in ${MOTION_WINDOW_MS}ms), so that it stands still with motion off proves nothing.`);
          if (!one.moves && share > MOTION_QUIET_SHARE) failures.push(`The home page's house keeps moving ${one.name}, at the stop "${stop}": ${(share * 100).toFixed(2)}% of the picture changed in ${MOTION_WINDOW_MS}ms, ceiling ${MOTION_QUIET_SHARE * 100}%. The tour reads body[data-motion]; see tour.js.`);
        }
      } finally {
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
}

// The words on the home page stand on a picture, so whether they can be read is decided by what the house, its lamps and the shade over it do
// behind them, and that is another thing in every theme and at every stop.
//
// Each line is taken in pieces HOUSE_READ_PIECE wide and judged by its worst, against the pixels its own letters cover, as checkThemeContrast
// does with a whole block: a line that runs out over a bright wall is read well on average and not at its end. WCAG AA: 4.5:1, or 3:1 for
// large text. On 2026-12-27 the garage's line read at 3.9:1 in Paper, on sunlit bricks, and everything else had passed.
const HOUSE_READ_AT = [0, 0.98]; // of the time the camera stays with a stop: as it is reached and as it is left
const HOUSE_READ_PIECE = 48; // px

// Given to the page: goes to a stop and marks every line of words on it that is on the screen.
async function linesOfStop(name, share) {
  const { from, to } = window.homeHouse.stops().find((other) => other.name === name);
  window.scrollTo(0, from + (to - from) * share);
  for (let i = 0; i < 5; i++) await new Promise((done) => requestAnimationFrame(done));
  document.querySelectorAll('[data-house-probe]').forEach((el) => el.removeAttribute('data-house-probe'));
  const lines = [];
  for (const el of document.querySelector(`[data-stop="${name}"]`).querySelectorAll('h1, h2, p, time, li > span, .home-rooms span, .button, .comment-list *')) {
    const style = getComputedStyle(el);
    if (style.visibility === 'hidden' || ![...el.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim())) continue;
    el.dataset.houseProbe = '';
    const letters = document.createRange();
    letters.selectNodeContents(el);
    const size = parseFloat(style.fontSize);
    for (const box of letters.getClientRects()) {
      if (box.width < 6 || box.height < 6 || box.top < 70 || box.bottom > innerHeight || box.left < 0 || box.right > innerWidth) continue;
      lines.push({ text: el.textContent.trim().replace(/\s+/g, ' ').slice(0, 40), color: style.color, large: size >= 24 || (Number(style.fontWeight) >= 700 && size >= 18.66), x: box.x, y: box.y, width: box.width, height: box.height });
    }
  }
  return lines;
}

// Given to the page: each line's worst piece, as a contrast ratio, from two pictures of it, with the words and without. Null where no letter was found.
async function worstPieces(withWords, withoutWords, lines, piece) {
  const read = async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [image.width, image.height];
    const pen = canvas.getContext('2d', { willReadFrequently: true });
    pen.drawImage(image, 0, 0);
    return pen;
  };
  const [words, behind] = [await read(withWords), await read(withoutWords)];
  const channel = (v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
  const light = ([r, g, b]) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
  return lines.map(({ color, x, y, width, height }) => {
    const [r, g, b, alpha = 1] = color.match(/[\d.]+/g).map(Number);
    let worst = null;
    for (let left = x; left < x + width; left += piece) {
      const wide = Math.min(piece, x + width - left);
      if (wide < 10) continue;
      const [one, other] = [words, behind].map((pen) => pen.getImageData(left, y, wide, height).data);
      const sum = [0, 0, 0];
      let covered = 0;
      for (let i = 0; i < one.length; i += 4) {
        if (Math.abs(one[i] - other[i]) + Math.abs(one[i + 1] - other[i + 1]) + Math.abs(one[i + 2] - other[i + 2]) <= 30) continue;
        for (let c = 0; c < 3; c++) sum[c] += other[i + c];
        covered++;
      }
      if (covered < 6) continue;
      const ground = sum.map((v) => v / covered);
      const [ink, paper] = [light([r, g, b].map((v, c) => v * alpha + ground[c] * (1 - alpha))), light(ground)];
      const ratio = (Math.max(ink, paper) + 0.05) / (Math.min(ink, paper) + 0.05);
      if (worst === null || ratio < worst) worst = ratio;
    }
    return worst;
  });
}

async function checkHomeWordsRead(baseUrl) {
  const js = await readFile(resolve(repoRoot, 'assets/js/portfolio-v2.js'), 'utf8');
  const menu = js.match(/const themeOptions = \[([\s\S]*?)\];/);
  const themes = menu ? [...menu[1].matchAll(/\[\s*"([^"]+)"\s*,/g)].map((m) => m[1]) : [];
  if (themes.length === 0) {
    failures.push('The check that the words on the home page can be read could not read the theme list in assets/js/portfolio-v2.js, so it measured nothing.');
    return;
  }
  const browser = await launchTestBrowser('scene');
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
    await page.evaluateOnNewDocument(() => {
      localStorage.setItem('abdullah-portfolio-cursor', 'off');
      localStorage.setItem('abdullah-portfolio-motion', 'off');
    });
    await openPage(page, `${baseUrl}/?scene-debug`);
    const missing = await whyNoHouse(page);
    if (missing) {
      failures.push(`The home page never brought up its house (${missing}), so whether its words can be read over it was not measured.`);
      return;
    }
    await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; }' });
    await page.evaluate(() => document.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible')));
    const stops = await page.evaluate(() => window.homeHouse.stops().map(({ name }) => name));
    const windows = [
      { where: '', spots: stops.flatMap((stop) => HOUSE_READ_AT.map((share) => [stop, share])), least: 60 },
      // On a phone the first words stand on the picture and the rooms have their names on it. All other words are under it.
      { where: ' on a phone', size: { width: 393, height: 664, deviceScaleFactor: 1 }, spots: [['sky', 0], ['house', 0.4]], least: 8 }
    ];
    for (const { where, size, spots, least } of windows) for (const theme of themes) {
      if (size) await page.setViewport(size);
      await page.evaluate((value) => {
        const select = document.querySelector('[data-theme-select]');
        select.value = value;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }, theme);
      await new Promise((done) => setTimeout(done, 300));
      let read = 0;
      for (const [stop, share] of spots) {
        const lines = await page.evaluate(linesOfStop, stop, share);
        if (lines.length === 0) continue;
        // One painting of the house for both pictures.
        await page.evaluate(() => window.painting.stand());
        const withWords = await page.screenshot({ encoding: 'base64', captureBeyondViewport: false });
        const hide = await page.addStyleTag({ content: '[data-house-probe], [data-house-probe] * { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; }' });
        const withoutWords = await page.screenshot({ encoding: 'base64', captureBeyondViewport: false });
        await hide.evaluate((node) => node.remove());
        await page.evaluate(() => { window.painting.held = false; });
        const ratios = await page.evaluate(worstPieces, withWords, withoutWords, lines, HOUSE_READ_PIECE);
        lines.forEach(({ text, large }, i) => {
          if (ratios[i] === null) return;
          read++;
          const need = large ? 3 : 4.5;
          if (ratios[i] < need) failures.push(`In the ${theme} theme, "${text}" on the home page's stop "${stop}"${where} reads at ${ratios[i].toFixed(2)}:1 where the house behind it is worst; it needs ${need}:1. How dark the page is behind the words is .home-shade in assets/css/home-house.css and shade in assets/js/scene/home/plan.js.`);
        });
      }
      if (read < least) failures.push(`The check that the words on the home page can be read found only ${read} lines in the ${theme} theme${where}, so it cannot vouch for that theme.`);
    }
  } finally {
    await browser.close();
  }
}

// Every check the gate runs, in the order it runs them, with what each one guarantees when it
// passes. A check marked served needs the local copy of the site and is handed its address.
//
//   node tools/check-site.mjs                    runs them all, which is what npm test does
//   node tools/check-site.mjs --list             prints this list and runs nothing
//   node tools/check-site.mjs --only=checkDashes,checkThemes
//   node tools/check-site.mjs --timings                       also prints how long each check took and on what
//   node tools/check-site.mjs --lanes=1                       one browser check at a time (see lanesToUse for the usual number)
//
// --only is for working on one area. It can never stand in for the full run: the last line it
// prints says how many checks did not run.
//
// A check may carry a fault: one way to break the site that it must catch, and words its failure
// must contain. One that reads several things on the same walk carries a list, a fault for each.
// Nothing on disk is broken, see plantedFault.
//
//   node tools/check-site.mjs --prove                         every check, clean and then broken
//   node tools/check-site.mjs --prove --only=checkDashes      the same for the named checks
//   node tools/check-site.mjs --fault=checkDashes             one check against its fault; it should fail
//   node tools/check-site.mjs --fault=checkFilmRides:2        the same against the second fault in its list
const CHECKS = [
  { run: checkProtectedRoutes, guarantees: "Every protected public route and every required runtime file still exists on disk.",
    fault: { breaks: 'todo.html is gone', missing: 'todo.html', says: 'Protected route /todo.html is missing todo.html' } },
  { run: checkDownloadNames, guarantees: "Every CV PDF link on cv.html has a download name made of its served name plus a version.",
    fault: { breaks: 'the Master CV link saves under a name with no version', file: 'cv.html', find: 'download="Abdullah-Mehtab-Master-CV-v', replace: 'download="Abdullah-Mehtab-Master-CV-', says: 'the download name must be the href plus a version' } },
  { run: checkRedirectStub, guarantees: "The old cyber-sentinel.html address still redirects, with a matching fallback link, to a page that exists.",
    fault: { breaks: 'the old address links to a different page than it redirects to', file: 'cyber-sentinel.html', find: '<a href="chapters/cyber-sentinel.html">', replace: '<a href="projects.html">', says: 'they must name the same page' } },
  { run: checkDashes, guarantees: "No published HTML page outside classic/ and play/ contains an em dash or en dash.",
    fault: { breaks: 'an em dash in the home page title', file: 'index.html', find: '</title>', replace: ' \u2014 planted</title>', says: 'uses an em-dash' } },
  { run: checkNoChapterWordInCopy, guarantees: "No page's visible text, alt, title or aria-label shows a reader the word 'chapter'.",
    fault: { breaks: 'the home page title shows the word chapter', file: 'index.html', find: '</title>', replace: ' chapter</title>', says: 'index.html shows the word "chapter" to a reader' } },
  { run: checkFillerWords, guarantees: "No page's visible text, alt, title or aria-label uses a banned filler word such as delve, leverage or seamless.",
    fault: { breaks: 'the home page title leverages something', file: 'index.html', find: '</title>', replace: ' leveraging synergy</title>', says: 'index.html uses the filler word "leveraging"' } },
  { run: checkPresentDates, guarantees: "Only index.html and cv.html carry a date range ending in Present, once each, and the two read the same.",
    fault: { breaks: 'the projects page dates something as ongoing', file: 'projects.html', find: '</main>', replace: '<p>2024 to Present</p></main>', says: 'dates something as ongoing' } },
  { run: checkHomeStory, guarantees: "The home page's first screen and its timeline name the same current job as the CV, and the timeline goes from the oldest line to the newest.",
    fault: [
      { breaks: 'the first screen names another job than the CV', file: 'index.html', find: 'Associate Offensive Security Engineer at Tkxel, Lahore', replace: 'Penetration Tester at Tkxel, Lahore', says: 'the CV does not have "Penetration Tester - Tkxel"' },
      { breaks: 'two lines of the timeline stand the wrong way round', file: 'index.html', find: '<li><time>2017</time>', replace: '<li><time>2013</time>', says: 'goes back in time' }
    ] },
  { run: checkFilmPagesListed, guarantees: "Every film page is reachable from projects.html, the sitemap and the protected list; each featured project shows picture, dates and link.",
    fault: { breaks: 'the sitemap loses the linear regression film', file: 'sitemap.xml', find: '<loc>https://abdullah-mehtab.github.io/chapters/linear-regression.html</loc>', replace: '', says: '/chapters/linear-regression.html is missing from sitemap.xml' } },
  { run: checkThemes, guarantees: "Every theme in the Style menu sets every value Professional sets, has a real cursor trail, and no retired theme keeps styles.",
    fault: { breaks: 'the Forest theme loses its block of values', file: 'assets/css/portfolio-v2.css', find: 'body[data-theme="forest"] {', replace: 'body[data-theme="planted"] {', says: 'The theme "forest" is in the Style menu but' } },
  { run: checkPrivateFolders, guarantees: "Git tracks nothing under docs/ or .claude/ except docs/maintenance.md, so internal notes are not published.",
    fault: { breaks: 'git tracks an internal note', gitTracks: 'docs/planted-note.md', says: 'docs/planted-note.md is tracked' } },
  { run: checkKaliMachineFiles, guarantees: "Every file the Kali machine's fs.json lists exists, no bridge private key is published, and the manifest is complete.",
    fault: [
      { breaks: 'one file of the Kali machine is gone', dropFirstIn: 'kali/machine/flat', says: 'kali/machine/flat/ lacks' },
      { breaks: 'the list of files goes by another name, so there is none to look for', file: 'kali/machine/fs.json', find: '{"fsroot":', replace: '{"files":', says: 'lists no file under "fsroot"' }
    ] },
  { run: checkFilmCopyClearOfHeldSet, served: true, guarantees: "On every film, while a camera is still parked on a set and the act's copy is scrolling away, no block of that copy has the set drawn behind it.",
    fault: { breaks: "the Expression Parser's last train stops behind the words instead of driving out of the picture", file: 'assets/js/scene/expression-parser/04-departure.js', find: 'const GOES = 260;', replace: 'const GOES = 42;', says: 'act 4 draws its own set behind' } },
  { run: checkFilmColumnsClearOfSet, served: true, guarantees: "On every film drawn lit, nothing of an act's set stands behind its words or behind the thin rules over them while it is read, at 1440x900 and in the windows of two small screens.",
    fault: [
      { breaks: "the words of the Expression Parser's last act stand at the height every other act has them", file: 'assets/css/film-expression-parser.css', find: 'padding-top: calc(var(--film-header-h) + var(--s5) + 8rem);', replace: 'padding-top: calc(var(--film-header-h) + var(--s5));', says: 'px of the rule over "Outcome' },
      { breaks: "the Expression Parser's third yard is seen from further along, so its wagons stand behind the steps", file: 'assets/js/scene/expression-parser/03-siding.js', find: 'look: [-14, 10, 14], then: [[ALONG, [-55, 25, 6]]]', replace: 'look: [14, 10, 14], then: [[ALONG, [-27, 25, 6]]]', says: 'px of "' },
      { breaks: "Cyber Sentinel's camera looks straight ahead in its last act in a narrow window too, so the dashboard stands behind the ends of lines", file: 'assets/js/scene/cyber-sentinel/04-outputs.js', find: 'get aimFollow() { return -0.22 * clamp01((1440 - window.innerWidth) / 160); },', replace: 'aimFollow: 0,', says: 'in a 1280x720 window: ' }
    ] },
  { run: checkPageChrome, guarantees: "Every page's header, footer and truck strip match the home page's, apart from each page's own footer headline, a film page's Autoplay choice, the admin page's short menu and the credit for the cat, which the home page has to carry.",
    fault: [
      { breaks: "the projects page's menu names the list differently", file: 'projects.html', find: '<a href="todo.html">Never-Ending List</a>', replace: '<a href="todo.html">The List</a>', says: "projects.html's header differs from index.html's" },
      { breaks: "the credit for the cat's model loses its licence", file: 'index.html', find: ' (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>).', replace: '.', says: 'no longer credits the model the cat was made from' }
    ] },
  { run: checkVisitorTableOneDoor, guarantees: "Visits reach the visitor table only through the edge function: no page script writes the table, its row level security is on and no policy lets the public insert into it.",
    fault: [
      { breaks: 'the page writes a visit straight into the table', file: 'assets/js/visitor-proof.js', find: 'await recordViaEdge(await buildPayload());', replace: 'await recordViaEdge(await buildPayload()); await client.from("visitor_events").insert({});', says: 'writes to visitor_events directly' },
      { breaks: 'a policy that does not say what it is for, which is then for everything, is open to the public', file: 'supabase/schema.sql', find: 'alter table public.visitor_events enable row level security;', replace: 'alter table public.visitor_events enable row level security; create policy "planted" on public.visitor_events to anon with check (true);', says: 'leaves the policy "planted"' },
      { breaks: 'a policy whose name has no quotes lets the public insert', file: 'supabase/schema.sql', find: 'alter table public.visitor_events enable row level security;', replace: 'alter table public.visitor_events enable row level security; create policy Planted on public.visitor_events for insert to anon with check (true);', says: 'leaves the policy "planted"' },
      { breaks: 'a policy on the table without the word public before it lets the public insert', file: 'supabase/schema.sql', find: 'alter table public.visitor_events enable row level security;', replace: 'alter table public.visitor_events enable row level security; create policy "planted" on visitor_events for insert to anon with check (true);', says: 'leaves the policy "planted"' },
      { breaks: 'row level security is switched off', file: 'supabase/schema.sql', find: 'alter table public.visitor_events enable row level security;', replace: 'alter table public.visitor_events disable row level security;', says: 'leaves row level security off' }
    ] },
  { run: checkVisitorProofHost, guarantees: "The host the visitor counter records on matches every address in sitemap.xml, so a domain move cannot silently stop counting.",
    fault: { breaks: 'the visitor counter is set to another domain', file: 'assets/js/site-config.js', find: 'visitorProofHost: "abdullah-mehtab.github.io"', replace: 'visitorProofHost: "planted.example"', says: 'the visitor counter only counts visits on planted.example' } },
  { run: checkFilmTokenScope, guarantees: "No custom property in film.css's :root block aliases another variable, so film colours cannot freeze to one theme.",
    fault: { breaks: 'a film colour is frozen at :root', file: 'assets/css/film.css', find: '\n:root {', replace: '\n:root {\n  --planted: var(--cyan);', says: 'declares --planted in :root' } },
  { run: checkTruckStripLoop, guarantees: "The truck strip's mountain tile repeats, matches its CSS size and travel, joins at its seam and stays above the clip line.",
    fault: { breaks: 'the mountains travel less than one tile per loop', file: 'assets/css/animations.css', find: 'translateX(-2000px)', replace: 'translateX(-1900px)', says: 'moves the mountain range 1900px per loop' } },
  { run: checkFilmActHandoff, guarantees: "Film acts are not pulled over each other by a negative margin, and film.js adds is-arrived and never removes it.",
    fault: { breaks: 'film copy can be hidden again after it arrives', file: 'assets/js/film.js', find: 'entry.target.classList.add("is-arrived")', replace: 'entry.target.classList.toggle("is-arrived")', says: 'removes or toggles the is-arrived class' } },
  { run: checkStaticReferences, guarantees: "Every local href, src, srcset, poster, action and CSS url() in the scanned files points at a file that exists.",
    fault: [
      { breaks: 'the home page shows a picture that does not exist', file: 'index.html', find: '</body>', replace: '<img src="assets/images/planted-missing.png" alt=""></body>', says: 'references missing assets/images/planted-missing.png' },
      { breaks: 'the home page shows a picture under /kali/ by its full address, and it is not there', file: 'index.html', find: '</body>', replace: '<img src="https://abdullah-mehtab.github.io/kali/planted-missing.png" alt=""></body>', says: 'references missing https://abdullah-mehtab.github.io/kali/planted-missing.png' },
      { breaks: 'the home page shows a picture from drive C of the PC it was written on', file: 'index.html', find: '</body>', replace: '<img src="C:/Windows/win.ini" alt=""></body>', says: 'references missing C:/Windows/win.ini' }
    ] },
  { run: smokeTestRoutes, served: true, guarantees: "Every protected route, plus /admin.html and /classic/index.html, answers with a success status from the local server.",
    fault: { breaks: 'robots.txt is gone', missing: 'robots.txt', says: 'Smoke route /robots.txt returned HTTP 404' } },
  { run: checkPreviewServerKeepsServing, guarantees: "The local preview server, npm run dev:site, answers an address it cannot read with 400 and goes on serving.",
    fault: { breaks: 'an address it cannot read ends the preview server', file: 'tools/serve-site.mjs', find: "response.end('Bad request');", replace: "throw new Error('planted');", says: 'answered /%E0 with nothing and the request after it with nothing' } },
  { run: checkFilmFrameFit, served: true, guarantees: "On every film, no pinned act is taller than a 1440x900, 1366x768 or 1280x720 screen, with the scene running or refused.",
    fault: { breaks: 'every pinned film frame is made taller than the screen', file: 'assets/css/film.css', find: '\nbody.film {', replace: '\nbody.film .act-pin { min-height: 130vh !important; }\nbody.film {', says: 'more than a 1440x900 screen is tall' } },
  { run: checkFilmEdgeChrome, served: true, guarantees: "On every film, the header is opaque, the rail, running head and play control hug their edges, and each of them, the progress line and the two bars are there and visibly drawn.",
    fault: [
      { breaks: 'the film header is half see-through', file: 'assets/css/film.css', find: '\nbody.film {', replace: '\nbody.film .site-header { background-color: rgba(0, 0, 0, 0.5) !important; }\nbody.film {', says: 'which is not opaque' },
      { breaks: 'the film header, colour and all, is half see-through', file: 'assets/css/film.css', find: '\nbody.film {', replace: '\nbody.film .site-header { opacity: 0.5 !important; }\nbody.film {', says: 'with an opacity of 0.5, which is not opaque' },
      { breaks: 'the film header has an alpha of none, which is clear', file: 'assets/css/film.css', find: '\nbody.film {', replace: '\nbody.film .site-header { background-color: color(srgb 0 0 0 / none) !important; }\nbody.film {', says: 'which is not opaque' },
      { breaks: 'the progress line is never built', file: 'assets/js/film.js', find: '    body.appendChild(element);\n    return element;', replace: '    if (name !== "film-progress") body.appendChild(element);\n    return element;', says: 'is missing its film-progress' },
      { breaks: 'the bars above and below the picture are never built', file: 'assets/js/film.js', find: '    body.appendChild(bar);', replace: '', says: 'is missing its film-bar' }
    ] },
  { run: checkFilmNoChapterWordShown, served: true, guarantees: "After its scripts run, no film page shows or reads out the word 'chapter', including labels the scripts can set later.",
    fault: { breaks: 'the act rail is read out as a part of this chapter', file: 'assets/js/film.js', find: '"Jump to a part of this page"', replace: '"Jump to a part of this chapter"', says: 'shows the word "chapter" to a reader after its scripts run' } },
  { run: checkFilmClosingSet, served: true, guarantees: "Every film ends with its closing set filling a quarter of the frame, whole if contained, and drawn at full strength.",
    fault: { breaks: "the closing set is built at a seventh of its size", file: "assets/js/scene/cyber-sentinel.js", find: "buildOutputs(palette)", replace: "((set) => { set.group.scale.multiplyScalar(0.15); return set; })(buildOutputs(palette))", says: "closing set fills" } },
  { run: checkFilmNameplates, served: true, guarantees: "On every film, each label turns solid somewhere, none overlaps another label or the copy, and every screen is painted and lit.",
    fault: { breaks: "labels are left where they land, on each other or on the copy", file: "assets/js/scene/engine.js", find: "if (!covers(plate.box)) {", replace: "if (true) {", says: "nameplate" } },
  { run: checkFilmSetFraming, served: true, guarantees: "On every film, each act's frame is balanced side to side and its set sits mid frame without drifting during the hold.",
    fault: { breaks: "the camera looks far below every set, so each stands at the top of the frame with nothing under it", file: "assets/js/scene/engine.js", find: "camera.lookAt(lookTarget);", replace: "lookTarget.y -= 40; camera.lookAt(lookTarget);", says: ": its set" } },
  { run: checkFilmSetsFaceReader, served: true, guarantees: "On every film, each set is seen within 30 degrees of square while its act is read, never from its side.",
    fault: { breaks: "the LAN set is turned side on to the reader", file: "assets/js/scene/cyber-sentinel.js", find: "buildLan(palette),", replace: "(() => { const set = buildLan(palette); set.group.rotation.y += 1.2; return set; })(),", says: "shows a set from its side while its act is read" } },
  { run: checkFilmTransitWeight, served: true, guarantees: "On every film, during each flight the arriving set outweighs the speed streaks, in its own area and across the frame, and where a film has no streaks it can be seen.",
    fault: [
      { breaks: "the speed streaks are drawn far brighter in flight", file: "assets/js/scene/engine.js", find: "const STREAK_FLIGHT_CAP = 0.18;", replace: "const STREAK_FLIGHT_CAP = 3;", says: "lets its streaks outweigh the set a flight is heading for" },
      { breaks: "the Expression Parser's rides go through a haze their next yard cannot be seen in", file: 'assets/js/scene/expression-parser.js', find: 'flightFog: 0.0012', replace: 'flightFog: 0.02', says: 'flies to a set that cannot be seen' }
    ] },
  { run: checkFilmSequenceWiring, served: true, guarantees: "On every film, a set that declares itself a sequence opens with its wiring drawn and no line reaching a missing part.",
    fault: [
      { breaks: "the pipeline draws all its wiring, and its parts are not there until the flow reaches them", file: "assets/js/scene/cyber-sentinel/03-pipeline.js", find: "edges.geometry.setDrawRange(0, wired * pointsPerEdge);", replace: "edges.geometry.setDrawRange(0, EDGES.length * pointsPerEdge); for (const key of order) built[key].node.visible = powered[key] > 0;", says: "of wiring to a part that is not itself drawn" },
      { breaks: "the pipeline's cables are never shown", file: 'assets/js/scene/cyber-sentinel/03-pipeline.js', find: 'edges.visible = wired > 0;', replace: 'edges.visible = false;', says: 'never draws its wiring' },
      { breaks: "the pipeline's cables are only put in the scene a fifth of the way in", file: 'assets/js/scene/cyber-sentinel/03-pipeline.js', find: 'edges.visible = wired > 0;', replace: 'edges.visible = wired > 0; if (p < 0.2) group.remove(edges); else group.add(edges);', says: 'opens without wiring' }
    ] },
  { run: checkFilmTrafficPaths, served: true, guarantees: "On every film, no moving bead passes through a solid body other than the ones its journey starts or ends in, and no packet of a cable between the sets passes through any.",
    fault: [
      { breaks: "the LAN reporting lines run through the cabinets", file: "assets/js/scene/cyber-sentinel/02-lan.js", find: "const ABOVE_ROW = RACK_H / 2 + 22;", replace: "const ABOVE_ROW = 0;", says: "runs a bead through a solid body it is not arriving at" },
      { breaks: "the cable between the sets goes through a post of Suricata's gate and not under its beam", file: 'assets/js/scene/cyber-sentinel/03-pipeline.js', find: '[46.8, CABLE_UP, 76], [46, on + CABLE_UP, 62], [45.6, on + CABLE_UP, 44]', replace: '[52, on + 7, 76], [54.6, on + 7, 58], [55.4, on + 7, 44]', says: 'runs the cable between its sets through a solid body' }
    ] },
  { run: checkFilmLabelSize, served: true, guarantees: "On every film, no label is drawn with type under 12px, its second line included, and each named label reaches 12px somewhere in its act.",
    fault: [
      { breaks: "labels are drawn at half the size the engine passed them at", file: "assets/js/scene/lit.js", find: "for (const plate of labels) plate.visible = plate.material.opacity > 0.02;", replace: "for (const plate of labels) { plate.visible = plate.material.opacity > 0.02; plate.scale.multiplyScalar(0.5); }", says: "px of type" },
      { breaks: "the Home Lab's second lines are painted too small to read", file: 'assets/js/scene/offensive-security-home-lab/views.js', find: 'Math.min(40, Math.floor(580 / (sub.length * 0.6)))', replace: '9', says: 'second line "' }
    ] },
  { run: checkFilmPlateLegibility, served: true, guarantees: "On every film, no label is drawn half faded: each is either solid or gone at every sampled depth.",
    fault: { breaks: "half faded labels are drawn", file: "assets/js/scene/engine.js", find: "if (shown > 0 && shown < NAMEPLATE_LEGIBLE) plate.node.material.opacity = 0;", replace: "", says: "with the ground faded out from under the words" } },
  { run: checkFilmLabelContrast, served: true, guarantees: "On every film, in the default theme and Light mode, every solid label reads at 4.5:1 or better at every sampled depth.",
    fault: { breaks: "label words are painted close to the colour of their ground", file: "assets/js/scene/lit.js", find: "g.fillStyle = pale ? \"#0b0f14\" : \"#f2f7fb\";", replace: "g.fillStyle = pale ? \"#c8ccd0\" : \"#3a4048\";", says: "draws labels a reader cannot separate from what is behind them" } },
  { run: checkFilmPlatesOnOwnNode, served: true, guarantees: "On every film, no visible label is drawn while another solid part stands between the camera and the part it names, or the place its line ends at.",
    fault: [
      { breaks: "the pipeline is seen from low down, one machine before the next, and the engine is told that none of them is solid", file: "assets/js/scene/cyber-sentinel/03-pipeline.js", find: "dy: 104 - 4 * settle - 6 * enter,", replace: "dy: (group.userData.plateSolids = [], 4),", says: "draws a label while another node stands in front of the one it names" },
      { breaks: "the line of the Home Lab's first name goes to the desk behind the PC", file: 'assets/js/scene/offensive-security-home-lab/01-desk.js', find: '[0, "Home PC", "runs it all", over(PC.at, 4, PC.high + 0.5)],', replace: '[0, "Home PC", "runs it all", [PC.at[0] + 4, 14, PC.at[2] - 34]],', says: "draws a label's line to something a reader cannot see" }
    ] },
  { run: checkFilmHoldsNamed, served: true, guarantees: "On every film, each act has at least one solid name label on screen at 30, 40 and 50 percent through, and while its camera is parked no name from another act.",
    fault: { breaks: "every label is hidden", file: "assets/js/scene/engine.js", find: "const NAMEPLATE_LEGIBLE = 0.75;", replace: "const NAMEPLATE_LEGIBLE = 2;", says: "shows a set with no name on it while its act is being read" } },
  { run: checkFilmLabelSteadiness, served: true, guarantees: "On every film, labels do not flicker or jump while the reader holds still for eight seconds in each act.",
    fault: { breaks: "labels blink while the reader holds still", file: "assets/js/scene/engine.js", find: "if (shown > 0 && shown < NAMEPLATE_LEGIBLE) plate.node.material.opacity = 0;", replace: "if ((shown > 0 && shown < NAMEPLATE_LEGIBLE) || Math.floor(performance.now() / 400) % 2) plate.node.material.opacity = 0;", says: "lets labels appear, vanish or jump while the reader holds still" } },
  { run: checkFilmTextClear, served: true, guarantees: "On every film, with motion on or off, the scene behind each visible line of copy neither clutters it nor washes it out.",
    fault: { breaks: "the scene is drawn at full strength behind the copy", file: "assets/js/scene/engine.js", find: "const TEXT_CLEAR_FADE = 0.95;", replace: "const TEXT_CLEAR_FADE = 0;", says: "of a line's own edge" } },
  { run: checkFilmTextClearKeepsWhole, served: true, guarantees: "On every film, the fade behind copy runs on scenery but spares screens and contained sets' solid bodies unless they opt in.",
    fault: { breaks: "screens fade behind the copy like scenery", file: "assets/js/scene/engine.js", find: "if (node.userData && node.userData.screen && !node.userData.fadesBehindText) return;", replace: "", says: "A screen's content stays whole" } },
  { run: checkFilmPlayControl, served: true, guarantees: "On every film, play scrolls forward, yields to a key press, hides below the last act and looks unlike the video mark.",
    fault: [
      { breaks: 'a key press no longer stops the film playing', file: 'assets/js/film.js', find: '["wheel", "touchstart", "keydown", "pointerdown"]) {', replace: '["wheel", "touchstart", "pointerdown"]) {', says: 'keeps playing after the reader presses a key' },
      { breaks: 'the video button is given the mark of the play button', file: 'chapters/cyber-sentinel.html', find: 'class="video-play-icon"', replace: 'class="film-play-icon"', says: 'alike as pixels' }
    ] },
  { run: checkFilmPlaysThrough, served: true, guarantees: "Every film plays from its first act to the end of its last at one pace, with something in its picture always moving, with time to read its words, and with its names up one at a time, long enough, at one spot of the window.",
    fault: [
      { breaks: 'a film crawls at the start of every act', file: 'assets/js/film.js', find: 'playFrom += PLAY_SPEED * window.innerHeight * seconds;', replace: 'playFrom += PLAY_SPEED * window.innerHeight * seconds * (acts.some((act) => Math.abs(act.getBoundingClientRect().top) < 60) ? 0.1 : 1);', says: 'does not play at one pace' },
      { breaks: "Linear Regression's reader stands still once its ten rows are counted out", file: 'assets/js/scene/linear-regression-assembly/02-reading.js', find: 'const nearer = share([STEP_BACK[0], HOLD], p);', replace: 'const nearer = 0;', says: 'shows a picture that stands still while the film plays' },
      { breaks: "Linear Regression's last act is no taller than the shared height", file: 'assets/css/film-linear-regression-assembly.css', find: 'body.film #testing { height: 464vh; }', replace: '', says: 'plays past words before a reader can take them in' },
      { breaks: "one name of the Expression Parser's first act is taken over from in half its time", file: 'assets/js/scene/expression-parser/01-arrival.js', find: 'operator: 0.366,', replace: 'operator: 0.27,', says: 'takes names away before a reader has had them' },
      { breaks: 'a name stays up when the next one comes', file: 'assets/js/scene/names.js', find: 'plate.show(name === up);', replace: 'plate.show(name === up || (here && p >= name.from));', says: 'has several names in the picture at once' },
      { breaks: 'each act has a spot of its own for its names', file: 'assets/js/scene/names.js', find: 'const down = top + INSIDE;', replace: 'const down = top + INSIDE + act * 60;', says: 'does not keep its names at one spot' },
      { breaks: 'a name goes before the next one comes', file: 'assets/js/scene/names.js', find: 'const hurried = fast(time);', replace: 'const hurried = fast(time) || (p * 8) % 1 < 0.4;', says: 'names nothing for a while' }
    ] },
  { run: checkFilmAutoplay, served: true, guarantees: "Every film's autoplay waits ten idle seconds, stops when the mouse moves, loops, and never runs when Off or under reduced motion.",
    fault: { breaks: 'autoplay starts after three idle seconds', file: 'assets/js/film.js', find: 'const IDLE_MS = 10000;', replace: 'const IDLE_MS = 3000;', says: 'The film must wait' } },
  { run: checkFilmJumpLanding, served: true, guarantees: "On every film, every act is in the rail, and rail jumps and a deep link land each act within 2px of its lock point and name it correctly.",
    fault: [
      { breaks: 'a jump to an act stops 80px short', file: 'assets/css/film.css', find: '\nbody.film {', replace: '\nbody.film .act { scroll-margin-top: 80px !important; }\nbody.film {', says: 'stops a jump short of where the act locks' },
      { breaks: "an act of Cyber Sentinel loses its name", file: 'chapters/cyber-sentinel.html', find: ' data-act-name="The problem"', replace: '', says: 'leaves act 2 out of the rail' }
    ] },
  { run: checkVideoDialog, served: true, guarantees: "Every video on a page opens centred in a dialog, locks page scroll, and closes cleanly on Escape or when it ends.",
    fault: [
      { breaks: 'the player stays in the page after the video is closed', file: 'assets/js/portfolio-v2.js', find: 'frame.replaceChildren();', replace: '', says: 'keeps the player in the page after the video is closed' },
      { breaks: 'a second video on the projects page has no button that opens it', file: 'projects.html', find: '</main>', replace: '<div class="lite-video" data-video-id="planted"></div></main>', says: 'projects.html video 2 has a video block with no button in it' }
    ] },
  { run: checkFilmBodyClash, served: true, guarantees: "On every film, each act draws something that is there, and no two separate solid models in a set stand two units or more inside each other.",
    fault: [
      { breaks: "act two's Wazuh Manager stands inside a cabinet", file: "assets/js/scene/cyber-sentinel/02-lan.js", find: "manager.position.set(96, 8, 10);", replace: "manager.position.set(60, 8, -6);", says: "draws solid bodies inside each other" },
      { breaks: "the machines of Cyber Sentinel's act two are never drawn, only its names and moving dots", file: 'assets/js/scene/cyber-sentinel.js', find: 'buildLan(palette),', replace: '((set) => { const { update } = set; const hide = () => set.group.traverse((n) => { for (let p = n; p; p = p.parent) if (p.userData.caption) return; if (n.isMesh || n.isLine) n.visible = false; }); set.update = (...given) => { update.apply(set, given); hide(); }; hide(); return set; })(buildLan(palette)),', says: 'act 2 draws nothing that is there' }
    ] },
  { run: checkFilmActColour, served: true, guarantees: "On every film, neighbouring acts' accent colours differ by at least 10 CIEDE2000 units, so they do not read as one room.",
    fault: { breaks: 'every act takes the same accent colour', file: 'assets/js/scene/engine.js', find: 'const ACT_HUE_SHIFT = [-30, -10, 12, 42];', replace: 'const ACT_HUE_SHIFT = [0, 0, 0, 0];', says: 'apart to an eye, floor' } },
  { run: checkFilmScreensWhole, served: true, guarantees: "On every film drawn lit, no wagon, board or monitor lets what it is laid over show through what is written on it, however far off it is, and no board has holes where its lines are not due yet.",
    fault: [
      { breaks: "the letters lie no further forward than the sides of the wagons under them", file: 'assets/js/scene/expression-parser/wagons.js', find: 'clearOfFog(laidOver(blind.material), palette);', replace: 'clearOfFog(blind.material, palette);', says: 'lets what lies under a screen show through it' },
      { breaks: "the lines of a board lie flat until they are due", file: 'assets/js/scene/expression-parser/signs.js', find: 'slats[i].rotation.x = (1 - k) * Math.PI;', replace: 'slats[i].rotation.x = (k - 1) * Math.PI / 2;', says: 'holds up a board its reader can see through' }
    ] },
  { run: checkFilmRunsClean, served: true, guarantees: "Every film, opened with its clock running and scrolled to the end of its last act, throws nothing and writes no error, and it shows its scene when it is opened part of the way down.",
    fault: [
      { breaks: "the first frame is given a time from before the film was built", file: 'assets/js/scene/engine.js', find: 'const time = frozen ? 0 : Math.max(0, now - start) / 1000;', replace: 'const time = frozen ? 0 : (now - start) / 1000;', says: 'throws while it runs' },
      { breaks: "the first ride goes by where its wagons stand at the moment, which nothing has said yet on a first frame", file: 'assets/js/scene/expression-parser/01-arrival.js', find: 'leaves: cut,', replace: 'leaves: parked,', says: 'shows an empty scene when it is opened at the ride out of act 1' }
    ] },
  { run: checkFilmActsMove, served: true, guarantees: "On every film, something in each act's set moves while the reader holds still.",
    fault: { breaks: "the lights that run along the Expression Parser's rails are never shown", file: 'assets/js/scene/expression-parser/yard.js', find: 'mesh.visible = count > 0;', replace: 'mesh.visible = false;', says: 'stands still while its reader does' } },
  { run: checkFilmRoadOneColour, served: true, guarantees: "On every film with a road that runs from set to set, the road is one colour where a set's part of it meets the part between the sets.",
    fault: { breaks: "each yard of the Expression Parser keeps a light of its own, which stops where that yard's track ends", file: 'assets/js/scene/expression-parser/yard.js', find: 'if (yard === from) continue;', replace: 'continue;', says: 'changes the colour of its road' } },
  { run: checkFilmGroundUnderWagons, served: true, guarantees: "On every film with a road, the road and the shadow under a wagon are drawn as whole as the wagon, however near the page's words it stands.",
    fault: { breaks: "the Expression Parser's track fades next to the words whether or not a wagon stands on it", file: 'assets/js/scene/expression-parser/yard.js', find: 'wholeUnderWagons(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true }))', replace: 'new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true })', says: 'wipes away the ground under a wagon' } },
  { run: checkFilmShadowsGoWithWagons, served: true, guarantees: "On every film with a road, a wagon stands out from the ground in Light mode, and one that goes pale, ruled out or far off, takes its shadow with it.",
    fault: [
      { breaks: "the train a rule closes goes pale over shadows as black as before", file: 'assets/js/scene/expression-parser/02-junction.js', find: 'of [twinShadows.mesh, ...twin', replace: 'of [...twin', says: 'draws a shadow more strongly than what casts it' },
      { breaks: "the vans are a step darker than the ground by day and no more", file: 'assets/js/scene/expression-parser/wagons.js', find: 'body: pale ? m.inked(0.64)', replace: 'body: pale ? m.lifted(palette.face, -0.17)', says: 'washes out' }
    ] },
  { run: checkFilmLineWhole, served: true, guarantees: "On every film with a road, the line between its rails is drawn whole where another road leaves it or joins it.",
    fault: { breaks: "the road a rule closes goes pale right up to the line, points and all", file: 'assets/js/scene/expression-parser/02-junction.js', find: 'sinks(backTrack, sunk, palette, PARTS);', replace: 'sinks(backTrack, sunk, palette);', says: 'draws a hole in its line' } },
  { run: checkFilmRoadsMeet, served: true, guarantees: "On every film with a road, no road is seen to end beside the one it runs into, or in nothing.",
    fault: { breaks: "a side road swings over to a distance and not to the road it is to run into", file: 'assets/js/scene/expression-parser/yard.js', find: 'other ? other.across(s) : 0', replace: 'other ? other.across(0) : 0', says: 'ending in nothing' } },
  { run: checkFilmScreensClearOnRides, served: true, guarantees: "On every film drawn lit, no board or monitor goes by with part of it wiped away behind the page's words while the reader rides from act to act.",
    fault: { breaks: "the Expression Parser's boards stand in their yards from the start instead of coming up as the reader arrives", file: 'assets/js/scene/expression-parser/signs.js', find: 'const COMES_UP = { from: -0.024, by: -0.001 };', replace: 'const COMES_UP = { from: -9, by: -8 };', says: "shows only a piece of what is there to be read" } },
  { run: checkFilmScreensClearWithMotionOff, served: true, guarantees: "On every film, with motion off, no line of the page's words scrolls over a board, a monitor or a print-out.",
    fault: { breaks: "Linear Regression's data file is looked at with motion off from where it is with motion on", file: 'assets/js/scene/linear-regression-assembly/01-program.js', find: 'settled() ? stage.frame(0, CLEAR) : ', replace: '', says: 'runs its words over what is there to be read' } },
  { run: checkFilmRides, served: true, guarantees: "On every film whose reader rides beside a train, each ride is seen from a side of its own, shows that one train until they are nearly there, and cuts no board through with the edge of the picture.",
    fault: [
      { breaks: "the Expression Parser's last ride is given the views of its first", file: 'assets/js/scene/expression-parser/03-siding.js', find: 'views: [{ turn: 0.12, pitch: 0.24, distance: 136, inset: [26, -8] }, { turn: 0.18, pitch: 0.12, distance: 88, inset: [35, 0] }]', replace: 'views: [{ turn: 0.1, pitch: 0.46, distance: 158, inset: [38, 6] }, { turn: 0.5, pitch: 0.32, distance: 134, inset: [42, 3] }]', says: 'as one shot' },
      { breaks: "the second train of the Expression Parser's act two stands there from the start", file: 'assets/js/scene/expression-parser/02-junction.js', find: 'const BACKS_IN = { from: 88, since: -0.16 };', replace: 'const BACKS_IN = { from: 88, since: -9 };', says: 'so there is a second train beside the one they ride with' },
      { breaks: "the Expression Parser's boards stay up as their reader leaves", file: 'assets/js/scene/expression-parser/signs.js', find: 'const GONE_BY = 0.012;', replace: 'const GONE_BY = 9;', says: 'cuts a board through with the edge of the picture' }
    ] },
  { run: checkFilmCameraGlides, served: true, guarantees: "On every film, the camera glides the whole way down the page: no small step of the scroll moves the picture much further than the steps beside it.",
    fault: { breaks: "the Home Lab's rides end where they began instead of where the next act begins", file: 'assets/js/scene/offensive-security-home-lab/views.js', find: 'mixed(seen(1), acts[number + 1].first(), k)', replace: 'mixed(seen(1), seen(1), k)', says: 'cuts its camera where it should glide' } },
  { run: checkFilmMotionOff, served: true, guarantees: "Every film moves by default, goes still under OS reduced motion or Motion Off, and stays readable under the OS setting.",
    fault: { breaks: 'the scene ignores a request for less motion', file: 'assets/js/scene/engine.js', find: 'const asksForNoMotion = () => osReducedMotion.matches || body.dataset.motion === "off";', replace: 'const asksForNoMotion = () => false;', says: 'keeps moving with' } },
  { run: checkFilmWithoutWebGL, served: true, guarantees: "Without WebGL, every film page throws no errors, never claims its scene is live, and shows every piece of copy.",
    fault: [
      { breaks: 'the page says its scene is live whether or not it is', file: 'assets/js/film.js', find: 'body.classList.add("is-choreographed");', replace: 'body.classList.add("is-choreographed", "scene-live");', says: 'claims its scene is live when the browser has no WebGL' },
      { breaks: "the words on the cards of a film's first screen are never seen", file: 'assets/css/film.css', find: '\nbody.film {', replace: '\nbody.film .stat-card span { opacity: 0 !important; }\nbody.film {', says: 'shows no readable copy for 4 pieces' }
    ] },
  { run: checkFilmLetters, served: true, guarantees: "Every film paints the words on its labels with the site's own letters however late they arrive, and has its scene where web fonts are blocked.",
    fault: [
      { breaks: 'a film paints its labels before one of their faces has arrived', file: 'assets/js/scene/cyber-sentinel.js', find: '...["600 46px Archivo", ', replace: '...[', says: 'before their letters have arrived' },
      { breaks: 'a film waits for a face that never comes', file: 'assets/js/scene/expression-parser.js', find: 'document.fonts.load(face).catch(() => [])', replace: 'document.fonts.load(face)', says: "has no scene where a visitor's browser blocks web fonts" }
    ] },
  { run: checkFilmContextRecovery, served: true, guarantees: "On every film, the scene redraws identically after the browser takes its WebGL context away and gives it back.",
    fault: { breaks: 'the scene is hidden once its graphics context comes back', file: 'assets/js/scene/engine.js', find: 'const osReducedMotion = window.matchMedia(', replace: 'canvas.addEventListener("webglcontextrestored", () => { canvas.style.display = "none"; });\n  const osReducedMotion = window.matchMedia(', says: 'does not come back after the context is restored' } },
  { run: checkFilmEngineMatchesReference, served: true, guarantees: "The film engine draws every film, in the default theme and in Light mode, pixel for pixel as the copy in tools/film-engine-reference does.",
    fault: { breaks: "every film's fog is a three hundredth thicker", file: 'assets/js/scene/engine.js', find: 'fog: 0.003,', replace: 'fog: 0.00301,', says: 'is drawn differently by assets/js/scene/engine.js' } },
  { run: checkFilmStageOptions, served: true, guarantees: "The film engine accepts valid stage options and throws on unknown or invalid ones, so a misspelt option cannot pass silently.",
    fault: { breaks: 'the engine takes a stage option it does not know', file: 'assets/js/scene/engine.js', find: 'if (!(key in STAGE_DEFAULTS)) throw', replace: 'if (false) throw', says: 'The engine accepted an option the engine does not know' } },
  { run: checkThemeLife, served: true, guarantees: "Each theme's life starts when picked, hands index.html and projects.html back exactly as written, and never loads on a film page.",
    fault: [
      { breaks: 'a theme is never stopped when the visitor picks another', file: 'assets/js/theme-life.js', find: 'running.stop();', replace: '', says: 'was not given back as it was after leaving' },
      { breaks: 'Paper still moves the text when its letters arrive after it was left', file: 'assets/js/theme-life.js', find: 'if (!pending && !stopped) pending', replace: 'if (!pending) pending', says: 'before their letters had arrived' },
      { breaks: 'Forest drops its first leaves after it was left', file: 'assets/js/theme-life.js', find: 'timers.push(window.setTimeout(dropLeaf, 150 + i * 250));', replace: 'window.setTimeout(dropLeaf, 150 + i * 250);', says: 'forest-leaf' },
      { breaks: 'no theme has a life any more, in either list', file: 'assets/js/portfolio-v2.js', find: 'const themesWithLife = new Set([', replace: 'const themesWithLife = new Set([]); const planted = new Set([', also: [{ file: 'assets/js/theme-life.js', find: 'const lives = {', replace: 'const lives = {}; const planted = {' }], says: 'No theme is listed as having a life' }
    ] },
  { run: checkFilmType, served: true, guarantees: "Every film page keeps identical fonts, sizes, case, spacing and text marks under every theme.",
    fault: { breaks: 'the Forest theme respaces every film heading', file: 'assets/css/portfolio-v2.css', find: 'body[data-theme="forest"] {', replace: 'body[data-theme="forest"] h1 { letter-spacing: 0.3em !important; }\nbody[data-theme="forest"] {', says: 'sets its type differently under forest' } },
  { run: checkNoPageOpensBlank, served: true, guarantees: "On the four main pages, in windows from 1440x900 down to a zoomed small laptop's, nothing with words in it is still invisible once it has a quarter of the window, from the moment the page opens to its end.",
    fault: { breaks: 'a block is only ever asked for a share of itself, so the CV page opens with a title over nothing', file: 'assets/js/portfolio-v2.js', find: 'block.height > window.innerHeight ? seen.height >= window.innerHeight * 0.16 : share >= 0.16', replace: 'share >= 0.16', says: '/cv.html leaves a hole in a 1440x900 window: as it opens' } },
  { run: checkHomeAsksForAll, guarantees: "Every script and every file of the home page's house is asked for as soon as the page wants the house, and nothing else is.",
    fault: [
      { breaks: 'a script of the house is only found when another one names it', file: 'assets/js/scene/home.js', find: '"travel", ', replace: '', says: 'assets/js/scene/home/travel.js is part of the house' },
      { breaks: 'a file of the house is only found when a script fetches it', file: 'assets/js/scene/home.js', find: '"light-sky.webp", ', replace: '', says: 'light-sky.webp is published' },
      { breaks: 'the page fetches the game with it', file: 'assets/js/scene/home/handover.js', find: 'const STYLE =', replace: 'import "./play/play.js"; const STYLE =', says: 'before anybody has clicked the button' },
      { breaks: 'a script of the game cannot be asked for again', file: 'assets/js/scene/home/handover.js', find: '"swat", ', replace: '', says: 'no later click gets it' },
      { breaks: 'a model of the game was not put there', missing: 'assets/models/home/play/city.bin.gz', says: 'asks for assets/models/home/play/city.bin.gz, which is not there' }
    ] },
  { run: checkMouseIsCheap, served: true, guarantees: "Moving the mouse over a page works out the style of what follows the pointer and not of the whole page.",
    fault: { breaks: "the pointer's place is told to the whole page", file: 'assets/js/portfolio-v2.js', find: 'const follower = mode === "reticle" ? reticle : glowModes.has(mode) ? document.body : null;', replace: 'const follower = document.documentElement;', also: [{ file: 'assets/css/portfolio-v2.css', find: '@property --mouse-x {', replace: '@property --planted-x {' }, { file: 'assets/css/portfolio-v2.css', find: '@property --mouse-y {', replace: '@property --planted-y {' }], says: 'when the mouse moves' } },
  { run: checkHomeRunsClean, served: true, guarantees: "The home page brings up its house with the cat in it, shows every stop's own room on the way down and after a reload, goes straight to a room picked from the picture of the house and straight back, keeps the cat's legs under her when she jumps, and throws nothing.",
    fault: [
      { breaks: 'something in the garage throws on every frame', file: 'assets/js/scene/home/life.js', find: 'rooms[GARAGE].lamp *= since', replace: 'rooms.garage.lamp *= since', says: 'The home page throws while it runs' },
      { breaks: 'the cat does not arrive', missing: 'assets/models/home/cat.json', says: 'never brought up its house with the cat in it' },
      { breaks: 'the cat is built 8 ms at a time however long a frame takes', file: 'assets/js/scene/home/warm.js', find: 'purse = Math.min(MOST, Math.max(LEAST, (now - last) * SHARE));', replace: 'purse = LEAST / 2;', says: 'frames to be built where a frame takes' },
      { breaks: 'a room leads to another page', file: 'index.html', find: 'data-room="study" href="#study"', replace: 'data-room="study" href="cv.html"', says: 'leads to cv.html and not to that room' },
      { breaks: 'the canvas is made anew after it was drawn on', file: 'assets/js/scene/home/tour.js', find: '[sharpest, hairs] = LEVELS[level]; }', replace: '[sharpest, hairs] = LEVELS[level]; sharpen(); }', says: 'leaves the canvas empty' },
      { breaks: 'the page glides to a room and the camera with it', file: 'assets/css/home-house.css', find: 'html:has(body.home) { scroll-behavior: auto; }', replace: '', says: 'other rooms on the way' },
      { breaks: 'whoever comes back from another tab has everything drawn once more', file: 'assets/js/scene/home/tour.js', find: 'cancelAnimationFrame(asked); ', replace: '', says: 'heavier with every change of tab' },
      { breaks: 'the cat takes a step to where she will land while she still pushes off', file: 'assets/js/scene/home/gait.js', find: 'if (!goes && !s.onto && ', replace: 'if (!goes && ', says: 'throws a hind leg over her back' },
      { breaks: 'the hall cannot be opened from the picture of the house', file: 'index.html', find: '<a data-room="hall" href="#hall"><span>Guest book</span></a>', replace: '', says: 'has 6 rooms to open' }
    ] },
  { run: checkHomeWithoutHouse, served: true, guarantees: "In a window with no room for it, without a script, without WebGL, without a graphics card, on one that is too slow, on a phone that saves data or when its files do not arrive, the home page shows every word, fits the window and fetches none of the house it does not draw.",
    fault: [
      { breaks: 'every window is laid out around the house', file: 'index.html', find: 'media="(min-width: 901px) and (min-aspect-ratio: 1/1) and (scripting: enabled), (max-aspect-ratio: 999/1000) and (scripting: enabled)"', replace: 'media="all"', says: 'is laid out around a house that is not there' },
      { breaks: 'a program that draws in place of a graphics card is not told by its name', file: 'assets/js/scene/home.js', find: '/swiftshader|llvmpipe|softpipe|software|basic render/i', replace: '/nothing is called that/', says: 'without a graphics card is laid out around a house' },
      { breaks: "the cat's last step draws on a page that has given the house up", file: 'assets/js/scene/home/tour.js', find: 'if (!resting) draw(performance.now());', replace: 'draw(performance.now());', says: 'first "My CV"' },
      { breaks: 'whoever reads half way down is sent somewhere else when the house is given up', file: 'assets/js/scene/home.js', find: 'laid = layout(); stop?.scrollIntoView({ behavior: "instant" });', replace: 'laid = layout();', says: 'those words when it gives the house up' }
    ] },
  { run: checkCassieWays, guarantees: "The cat on the home page gets from every seat to every other one, and wherever a visitor can see her she goes at a cat's speed and is never suddenly somewhere else.",
    fault: [
      { breaks: 'she runs at 15 m/s again', file: 'assets/js/scene/home/walk.js', find: '= [4.6, 2.5, 7.5, 4.6];', replace: '= [15, 2.5, 60, 40];', also: [{ file: 'assets/js/scene/home/travel.js', find: '= [3.4, 7, 5.2, 2.2];', replace: '= [40, 40, 5.2, 2.2];' }], says: 'ceiling 5' },
      { breaks: 'she takes no time where a visitor sees her either', file: 'assets/js/scene/home/travel.js', find: 'if (!how) break;', replace: '', says: 'is somewhere else from one moment to the next' },
      { breaks: 'her light was not baked again after her ways had changed', file: 'assets/models/home/cat-light.json', find: '"steps":', replace: '"steps":9', says: 'Bake it again' }
    ] },
  { run: checkCassiePlayed, guarantees: "Whoever plays Cassie gets up every ladder and up the tree, knocks things over with a click, finds none of them hollow and none in a wall, never gets out of the place, never sees her paws jump, turns the view in a corner without a camera that swings back or leaps, sees her stand still on the stairs, turns her round on the narrow top of a wall, has her drink from any side of the water, gets her away again from wherever random keys have taken her, and finds the game as quick as it was after coming back to the tab.",
    fault: [
      { breaks: 'her claws find nothing to hold on to', file: 'assets/js/scene/home/play/solid.js', find: 'holds: ({ what }) => [CLIMB, RUNGS, LADDER].includes(what)', replace: 'holds: () => false', says: 'does not get up the ladder' },
      { breaks: 'triangles without a surface are walls again', file: 'assets/js/scene/home/play/solid.js', find: 'if (bare(out, k - 9)) k -= 9;', replace: '', says: 'disappears beside a triangle' },
      { breaks: 'loose things only feel a wall with their rim', file: 'assets/js/scene/home/play/things.js', find: 'wall = t.round || long < 1e-3 ? null : solid.ray(', replace: 'wall = true ? null : solid.ray(', also: [{ file: 'assets/js/scene/home/play/things.js', find: 'goes(t, n, Math.min(deep, most));', replace: 't.at.addScaledVector(n, Math.min(deep, most));' }, { file: 'assets/js/scene/home/play/things.js', find: ' for (const y of t.core) { r.set(0, y, 0).applyQuaternion(t.turn); meets(t.wide); }', replace: '' }], says: 'presses against a wall at' },
      { breaks: 'bark is as smooth as a wall to her', file: 'assets/js/scene/home/play/solid.js', find: 'holds: ({ what }) => [CLIMB, RUNGS, LADDER].includes(what)', replace: 'holds: ({ what }) => [RUNGS, LADDER].includes(what)', says: 'gets up the tree in the yard from' },
      { breaks: 'she flies like a leaf', file: 'assets/js/scene/home/play/leap.js', find: 'const G = 11.4;', replace: 'const G = 2.2;', says: 'gets out of the place' },
      { breaks: 'in the air her paws are at once where a jump wants them', file: 'assets/js/scene/home/play/stride.js', find: 'const QUICK = 40;', replace: 'const QUICK = 4000;', says: 'sees her paws jump' },
      { breaks: 'what falls over is hollow from below', file: 'assets/js/scene/home/house.js', find: 'if (at + 3 * t !== bytes.length || high !== n)', replace: 'for (let i = 0; i < t; i += 3) [ids[i], ids[i + 1]] = [ids[i + 1], ids[i]]; if (at + 3 * t !== bytes.length || high !== n)', says: 'are open below' },
      { breaks: 'her paw touches only where it is in each picture', file: 'assets/js/scene/home/play/swat.js', find: 'for (let n = Math.max(1, Math.round(dt * 60)), i = 1;', replace: 'for (let n = 1, i = 1;', says: 'At twenty pictures a second' },
      { breaks: 'her paw stops short of everything', file: 'assets/js/scene/home/play/swat.js', find: 'const REACH = 0.43, PAW = 0.032;', replace: 'const REACH = 0.43, PAW = 0.4;', says: 'things with one click at each' },
      { breaks: 'she stands where she is, whatever is pressed', file: 'assets/js/scene/home/play/roam.js', find: 'let goes = wants ? Math.min(most, me.duck > 0.3 ? (told.stalks > 0.4 ? STALKS : CREEPS) : 9) : 0,', replace: 'let goes = 0,', also: [{ file: 'assets/js/scene/home/play/leap.js', find: 'function jump(way) {', replace: 'function jump(way) { return;' }], says: 'has her caught at' },
      { breaks: 'in a corner the camera swings back while the hand turns it', file: 'assets/js/scene/home/play/eye.js', find: 'if (still < 0.25) {', replace: 'if (false) {', also: [{ file: 'assets/js/scene/home/play/eye.js', find: '(lost ? still : quiet) > 0.25', replace: '(lost || quiet > 0.25)' }, { file: 'assets/js/scene/home/play/eye.js', find: 'if (pushed < 0.35 &&', replace: 'if (false &&' }], says: 'the camera turns back against the hand' },
      { breaks: 'the camera climbs over her before she jumps down from 90 cm as well', file: 'assets/js/scene/home/play/eye.js', find: '(me.jump.rise ?? 0) < -1.0 &&', replace: '(me.jump.rise ?? 0) < -0.9 &&', says: 'it climbs behind the beam' },
      { breaks: 'the camera sees a column only when that stands before it', file: 'assets/js/scene/home/play/eye.js', find: 'turns = Math.abs(hand) > 0.2 && yaw === eye.yaw', replace: 'turns = false', also: [{ file: 'assets/js/scene/home/play/eye.js', find: 'if (Math.abs(hand) < 0.2 || next.cost < 1) return next;', replace: 'return next;' }, { file: 'assets/js/scene/home/play/eye.js', find: '(nears || solid.sees(...eye.at, ...aim()) || through(me, at))', replace: 'through(me, at)' }], says: 'sees the camera leap' },
      { breaks: 'on a stair she never comes to a stand', file: 'assets/js/scene/home/play/roam.js', find: 'if ((stand.t += h) < long) return;', replace: 'stand.t += h; return;', says: 'sees her shiver' },
      { breaks: 'whoever stands is held there even when the game puts her somewhere else', file: 'assets/js/scene/home/play/roam.js', find: 'braced = pivots = stand = null; Object.assign(me,', replace: 'braced = pivots = null; Object.assign(me,', says: 'she goes back to where she stood before' },
      { breaks: 'on the top of a wall she only turns where there is ground beside it', file: 'assets/js/scene/home/play/roam.js', find: 'return on(x, z, y) !== null && [LONG - MIDDLE, -MIDDLE]', replace: 'return false && [LONG - MIDDLE, -MIDDLE]', says: 'does not get Cassie round' },
      { breaks: 'running along an edge she turns without braking', file: 'assets/js/scene/home/play/roam.js', find: 'cares = careful(turnBy)', replace: 'cares = false', says: 'does not get Cassie round' },
      { breaks: 'on her way to the water she hops onto what is before her', file: 'assets/js/scene/home/play/drink.js', find: 'told.errand = true;', replace: '', says: 'sees her do something else' },
      { breaks: 'drinking she ducks under the spout besides', file: 'assets/js/scene/home/play/roam.js', find: 'if (!me.atWater) for (const d of', replace: 'for (const d of', says: 'at a trough under a board' },
      { breaks: 'at the water she takes it that her hips stand as high as her shoulders', file: 'assets/js/scene/home/play/drink.js', find: 'holds = bent(water.y - me.chest.at[1], me.chest.at[1] - me.hips.at[1]), p = quiet()', replace: 'holds = bent(water.y - me.chest.at[1], 0), p = quiet()', says: 'at a trough on a slab' },
      { breaks: 'a tail that hangs as it should is divided by the time that has not passed', file: 'assets/js/scene/home/play/stride.js', find: 'if (fresh || far <= most) t.shown.copy(t.way);', replace: 'if (fresh || far < most) t.shown.copy(t.way);', says: 'one picture a second' }
    ] },
  { run: checkCassieFlows, guarantees: "Whoever plays Cassie and goes on pressing sees her go on: a leap in a run or a trot costs her no speed and she comes down without a jolt, a leap at something that gets away ends in a run, she slows down softly before a wall and a high edge, takes a platform and its end in her stride, goes up and down stairs evenly, swipes in passing, crouches before she hops to a place and comes to rest there, is moved bit by bit by whatever is in her way when she jumps, faces the place she jumps to, and what she catches lies under her paws.",
    fault: [
      { breaks: 'whatever is left of a step is thrown away when she begins something else', file: 'assets/js/scene/home/play/roam.js', find: 'left += me.spare; owed', replace: 'owed', says: 'though the key is held' },
      { breaks: 'where she touches down she stands', file: 'assets/js/scene/home/play/leap.js', find: 'comes: [c * comes, 0, -s * comes]', replace: 'comes: [0, 0, 0]', says: 'she slows down to 3' },
      { breaks: 'her legs give way while she still falls', file: 'assets/js/scene/home/play/roam.js', find: 'left += me.spare; owed = flew && me.doing !== "fly" ? 0 : me.spare;', replace: 'give(h - me.spare); left += me.spare;', also: [{ file: 'assets/js/scene/home/play/roam.js', find: ' give(Math.max(0, h - owed));', replace: '' }], says: 'a jolt goes through her' },
      { breaks: 'a leap at something always ends with it', file: 'assets/js/scene/home/play/leap.js', find: 'quick, pins, rests });', replace: 'quick, pins, rests: true });', says: 'runs at a mouse that gets away, she slows down' },
      { breaks: 'she sees no wall until she is at it', file: 'assets/js/scene/home/play/slows.js', find: '(may < most || into > 0.75) && ', replace: 'false && ', also: [{ file: 'assets/js/scene/home/play/slows.js', find: 'if (barred(next, g))', replace: 'if (false)' }], says: 'far wall, she loses' },
      { breaks: 'she sees no edge until she is at it', file: 'assets/js/scene/home/play/slows.js', find: 'while (d < far) {', replace: 'while (false) {', says: 'open edge upstairs, she loses' },
      { breaks: 'she does not feel the bars of a railing', file: 'assets/js/scene/home/play/slows.js', find: 'if (barred(next, g))', replace: 'if (false)', says: 'railing upstairs, she loses' },
      { breaks: 'she takes the lid of a platform for a ceiling', file: 'assets/js/scene/home/play/roam.js', find: 'lower < HEAD_TALL - TALL + DUCKS && solid.sees(chest.at[0], Math.max(y, stands) + 0.15, chest.at[2], x + c * 0.12, stands + 0.15, z - s * 0.12) && ', replace: '', says: 'though the key is held' },
      { breaks: 'at every edge she stops first', file: 'assets/js/scene/home/play/roam.js', find: 'const strides = me.speed > 0.6 && ', replace: 'const strides = false && ', says: 'off its end, she slows down' },
      { breaks: 'on stairs her body goes from step to step', file: 'assets/js/scene/home/play/roam.js', find: 'const goal = e.floor + slope(e)', replace: 'const goal = e.floor', says: 'up the stairs in the courtyard, a jolt' },
      { breaks: 'running she looks over two stairs at once', file: 'assets/js/scene/home/play/roam.js', find: 'n = Math.ceil(far / 0.2);', replace: 'n = 1;', says: 'flies off the stairs' },
      { breaks: 'what she has caught does not hold her', file: 'assets/js/scene/home/play/leap.js', find: 'now.to = [x - c * far, y, z + s * far];', replace: 'now.to = [x - c * (far - 0.2), y, z + s * (far - 0.2)];', says: 'from where her forepaws are' },
      { breaks: 'sent to a place she shoots off without crouching', file: 'assets/js/scene/home/play/leap.js', find: 'if (me.doing !== "walk") { back(to, turn, rests, high); return; }', replace: 'if (true) { back(to, turn, rests, high); return; }', says: 'Cassie shoots off' },
      { breaks: 'sent to a place she is level at once when she takes off', file: 'assets/js/scene/home/play/leap.js', find: 'now.tilt = stood * (1 - off) + ', replace: 'now.tilt = ', says: 'Cassie shoots off' },
      { breaks: 'sent to a place she comes down there like a stone', file: 'assets/js/scene/home/play/leap.js', find: 'stood: now.tilt, eases: true }', replace: 'stood: now.tilt, eases: false }', says: 'stops there like a stone' },
      { breaks: 'she climbs down into every gap', file: 'assets/js/scene/home/play/roam.js', find: 'if (!leaps.across(told.way)) leaps.down(told.way);', replace: 'leaps.down(told.way);', says: 'walks at the gap between the bed on the roof' },
      { breaks: 'across the top of a wall she comes to a stand in one picture', file: 'assets/js/scene/home/play/leap.js', find: 'if (stands.across) keeps = 0; else {', replace: 'if (!stands.across) {', says: 'stands across it, she loses' },
      { breaks: 'falling beside a trunk she takes hold of it right over the ground', file: 'assets/js/scene/home/play/leap.js', find: ' || (v[1] < 0 && solid.floor(x, y + 0.1, z, 0.42) !== null)', replace: '', says: 'she has not been on her feet again' },
      { breaks: 'caught on something in the air she still comes down on the mouse', file: 'assets/js/scene/home/play/leap.js', find: ' now.rests = false;', replace: '', says: 'and the game stops' },
      { breaks: 'whoever walks on puts her paw down again', file: 'assets/js/scene/home/play/swat.js', find: '&& now.name !== "taps" && !now.passes)', replace: '&& now.name !== "taps")', says: 'does not swipe' },
      { breaks: 'what she crouches against pushes her away all at once', file: 'assets/js/scene/home/play/leap.js', find: 'const [dx, dz] = slides(middleOf(0) - x, middleOf(2) - z, dt, SHOVES), c2', replace: 'const [dx, dz] = [middleOf(0) - x, middleOf(2) - z], c2', says: 'she turns back by' },
      { breaks: 'what her head touches pushes all of her aside at once', file: 'assets/js/scene/home/play/leap.js', find: 'solid.push(ball, SKULL, null, true); return slides(ball[0] - x, ball[2] - z, dt); }', replace: 'solid.push(ball, SKULL, null, true); return [ball[0] - x, ball[2] - z]; }', says: 'further from one picture to the next' },
      { breaks: 'what she flies against pushes her aside at once', file: 'assets/js/scene/home/play/leap.js', find: 'const [sx, sz] = slides(mid[0] - x0, mid[2] - z0, dt, SHOVES);', replace: 'const [sx, sz] = [mid[0] - x0, mid[2] - z0];', says: 'further from one picture to the next' },
      { breaks: 'what holds her back does not hold the jump', file: 'assets/js/scene/home/play/leap.js', find: 'function go(dt, soften) { if (now) follows();', replace: 'function go(dt, soften) {', says: 'with something in her way' },
      { breaks: 'she pushes off whichever way she faces', file: 'assets/js/scene/home/play/leap.js', find: ' > TURNED && me.t < 0.5) return;', replace: ' > 9 && me.t < 0.5) return;', says: 'away from where she jumps to' },
      { breaks: 'she does not pull up when she has run past the place', file: 'assets/js/scene/home/play/leap.js', find: 'if (now.past) me.speed = Math.max(0, me.speed - PULLS_UP * dt); else me.speed *=', replace: 'me.speed *=', says: 'away from where she jumps to' },
      { breaks: 'when she has to go back a step before a jump her paws stay where they are', file: 'assets/js/scene/home/play/stride.js', find: 'else if (q.t >= 1 && Math.hypot(', replace: 'else if (false && Math.hypot(', says: 'one of her paws stays' },
      { breaks: 'going back to an edge she sets off as fast as she came', file: 'assets/js/scene/home/play/leap.js', find: 'now.v0 = me.speed * (now.hang && !near ? Math.cos(goes - me.turn) : 1);', replace: 'now.v0 = me.speed;', says: 'she turns back by' }
    ] },
  { run: checkCassieMoves, guarantees: "Whoever plays Cassie sees her set off from any place on a stair, find her way along a banister, keep her legs under her on the way down, get up before she lies down, stay out of the wall she hangs on and the trunk she climbs, get away from the tree and from the side of a ladder, not dive behind a bed, go down where there is room, stay on a window sill, stand still where she cannot get on, jump on the run without a twitch, never hang in the air, and drink until she has had enough.",
    fault: [
      { breaks: 'going up a stair she carries her head no higher than on the ground', file: 'assets/js/scene/home/play/roam.js', find: 'foot = tall(chest) + 0.4 * clamp(tall(chest) - tall(me.hips), 0, 0.2)', replace: 'foot = tall(chest)', says: 'she does not set off' },
      { breaks: 'she looks for no way round what holds her', file: 'assets/js/scene/home/play/roam.js', find: 'way = told.way + (round(dt) || there);', replace: 'way = told.way + there;', says: 'times to the landing' },
      { breaks: 'on a stair a paw stays as high as it was until it comes down', file: 'assets/js/scene/home/play/stride.js', find: 'let high = mix(q.from.y, q.to.y, clamp(gone));', replace: 'let high = mix(q.from.y, q.to.y, soft(k * 2 - 1));', says: 'it stands up over her back' },
      { breaks: 'a cat that sits already goes on sitting when she is to nap', file: 'assets/js/scene/home/play/roam.js', find: 'if (told.stays !== stayed) {', replace: 'if (false) {', says: 'go on sitting there' },
      { breaks: 'she looks straight ahead while she hangs, and hangs close to the wall', file: 'assets/js/scene/home/play/stride.js', find: 's.doing === "hang" ? 1 -', replace: 's.doing === "hang" ? 0 *', also: [{ file: 'assets/js/scene/home/play/leap.js', find: 'const GRIP = 0.20;', replace: 'const GRIP = 0.115;' }], says: 'her head is in the wall' },
      { breaks: 'whoever has to go back from a wall to hang on its edge turns her back to it', file: 'assets/js/scene/home/play/leap.js', find: 'if (now.hang || now.hop?.aside) now.goes = near ? now.way : goes; else { now.way', replace: 'if (now.hop?.aside) now.goes = near ? now.way : goes; else { now.way', says: 'her head is in the wall' },
      { breaks: 'pulling herself up from the trunk she swings into it', file: 'assets/js/scene/home/play/leap.js', find: 'if (now.climbed && nearer > 0) {', replace: 'if (false) {', says: 'disappears in its trunk' },
      { breaks: 'she does not ask whether there is room for her down there', file: 'assets/js/scene/home/play/leap.js', find: 'const [FITS, BACK] = [0.42, 0.60];', replace: 'const [FITS, BACK] = [0, 0.60];', says: 'dives behind its head' },
      { breaks: 'whatever stands behind an edge keeps her from going down there', file: 'assets/js/scene/home/play/leap.js', find: 'const slot = at[1] - f < BACK && solid.ray(x, f + BACK, z, c, 0, -s, FITS);', replace: 'const slot = solid.ray(x, f + 0.2, z, c, 0, -s, FITS);', says: 'she is still up there' },
      { breaks: 'off the tree she comes down at once, with her shoulders in its root, and nothing there moves her bit by bit', file: 'assets/js/scene/home/play/leap.js', find: 'me.hips.at[1] - f < 0.05) { away(1.15, 0.9); now.out = 0.16; return; }', replace: 'me.hips.at[1] - f < 0.05) { away(1.15, 0.9); return; }', also: [{ file: 'assets/js/scene/home/play/leap.js', find: "|| (e.at === mid && !solid.sees(me.chest.at[0], me.chest.at[1] + LOW, me.chest.at[2], me.hips.at[0], me.hips.at[1] + LOW, me.hips.at[2]))", replace: '' }, { file: 'assets/js/scene/home/play/leap.js', find: 'const [sx, sz] = slides(mid[0] - x0, mid[2] - z0, dt, SHOVES);', replace: 'const [sx, sz] = [mid[0] - x0, mid[2] - z0];' }, { file: 'assets/js/scene/home/play/leap.js', find: 'function go(dt, soften) { if (now) follows();', replace: 'function go(dt, soften) {' }], says: 'sees her stay at its foot' },
      { breaks: 'the pole of a ladder is a trunk to her', file: 'assets/js/scene/home/play/leap.js', find: 'solid.holds(r) && !solid.poles(r) ? r.t', replace: 'solid.holds(r) ? r.t', also: [{ file: 'assets/js/scene/home/play/leap.js', find: '(first && solid.poles(first)) || ', replace: '' }, { file: 'assets/js/scene/home/play/leap.js', find: '(now.held += dt) > 0.5', replace: '(now.held += dt) > 99' }], says: 'sees her hold on to it at its foot' },
      { breaks: 'on the stairs her tail bends against the steps', file: 'assets/js/scene/home/play/stride.js', find: 'p.hipPitch * (air || s.doing === "climb" ? 0.8 : -0.8)', replace: 'p.hipPitch * 0.8', also: [{ file: 'assets/js/scene/home/play/stride.js', find: 'most = 9 * dt;', replace: 'most = 99;' }], says: "the tip of Cassie's tail jumps" },
      { breaks: 'falling she lands nowhere but where she meant to', file: 'assets/js/scene/home/play/leap.js', find: 'now.long && v[1] > 0 && Math.abs(f - now.to[1]) > 0.1', replace: 'now.long && Math.abs(f - now.to[1]) > 0.1', also: [{ file: 'assets/js/scene/home/play/leap.js', find: 'Math.abs(mid[1] - height) > 0.035)', replace: 'Math.abs(mid[1] - height) > 0.035 || Math.hypot(v[0], v[2]) > 0.1)' }], says: 'neither higher nor lower' },
      { breaks: 'on a window sill she turns her nose to the pane', file: 'assets/js/scene/home/play/roam.js', find: '> 0.35 && cramped(way)) {', replace: '> 0.35 && false) {', says: 'slip off and climb up again' },
      { breaks: 'whoever is told to go another way than she faces is never held still', file: 'assets/js/scene/home/play/roam.js', find: 'told.much < 0.3 || ((turns || (tight > 0 && flips < 2)) &&', replace: 'told.much < 0.3 || (true &&', also: [{ file: 'assets/js/scene/home/play/roam.js', find: 'if (nowhere > 0.15) me.speed = Math.min(me.speed, 0.3);', replace: '' }], says: 'runs on the spot' },
      { breaks: 'for a jump on the run she crouches all at once', file: 'assets/js/scene/home/play/leap.js', find: 'now.sinks[i] += (SINKS * SINKS * (goal - me[name]) - 2 * SINKS * now.sinks[i]) * dt; me[name] += now.sinks[i] * dt;', replace: 'me[name] = goal;', says: 'her hips drop' },
      { breaks: 'a paw goes wherever it is meant for at once', file: 'assets/js/scene/home/play/stride.js', find: 'const SWINGS = 9;', replace: 'const SWINGS = 999;', says: 'one of her paws jumps' },
      { breaks: 'in the air nothing pushes her middle', file: 'assets/js/scene/home/play/leap.js', find: '[{ at: mid }, LOW, 0], ', replace: '', says: 'her belly goes through it' },
      { breaks: 'under a ceiling nothing presses her down, and nothing lets go of her', file: 'assets/js/scene/home/play/leap.js', find: '(way3[1] < -0.9 ? ball[1] - y : Math.max(0, ball[1] - y))', replace: 'Math.max(0, ball[1] - y)', also: [{ file: 'assets/js/scene/home/play/leap.js', find: 'if ((caught += h) < CAUGHT) return;', replace: 'return;' }], says: 'hangs in the air' },
      { breaks: 'in a fall she looks left and right at a place straight under her', file: 'assets/js/scene/home/play/leap.js', find: '* soft((far - 0.30) / 0.60);', replace: '* 1;', says: 'back and forth' },
      { breaks: 'in a deep fall she looks ahead and not down', file: 'assets/js/scene/home/play/leap.js', find: 'doing === "fly" ? -0.12 * falls : 1)', replace: '1)', also: [{ file: 'assets/js/scene/home/play/leap.js', find: 'LOWEST = -0.95;', replace: 'LOWEST = -0.45;' }], says: 'never looks further down' },
      { breaks: 'her shadow goes over from one lamp to the next while one sees it', file: 'assets/js/scene/home/play/shadow.js', find: '(stays ? soft(share / 0.75) : 0)', replace: 'soft(share / 0.75)', also: [{ file: 'assets/js/scene/home/play/shadow.js', find: 'loud > 0.02 ? 0 : Math.min', replace: 'Math.min' }], says: 'swings about' },
      { breaks: 'a lamp at the end of the street throws her shadow', file: 'assets/js/scene/home/play/shadow.js', find: 'if (dy < LOW * far) return 0;', replace: '', also: [{ file: 'assets/js/scene/home/play/shadow.js', find: '(lamp.power * dy) / (far * Math.max', replace: 'lamp.power / (Math.max' }], says: 'or even under her' },
      { breaks: 'a hop on her way to the water makes her forget it', file: 'assets/js/scene/home/play/drink.js', find: '...(now.name === "hops" ? JUMPS : [])', replace: '...(now.name === "hops" ? ["fly"] : [])', says: 'when she has to hop down to the water' },
      { breaks: 'her tongue stays in', file: 'assets/js/scene/home/play/drink.js', find: 'p.tongue = Math.max(', replace: 'p.tongue = 0 * Math.max(', says: 'does not drink as she should' },
      { breaks: 'she never has enough', file: 'assets/js/scene/home/play/drink.js', find: 'if (t > DONE + RISES + LICKS) end(); return;', replace: 'return;', says: 'she is still at it' }
    ] },
  { run: checkCassieComfort, guarantees: "Whoever plays Cassie finds places all over the house, the yard, the street and the roofs where she makes herself comfortable: she lies on the thing and neither in it nor over it, exactly there, with nothing standing in her, lies down without a jump, gets away again and through nothing, and is awake with open eyes or asleep with shut ones. She stands up at a trunk, a bed and a sack and pulls her claws down them, turns lamps, headlamps and the radio off and on, leaves wet prints behind a puddle and none before it, rides on the robot without sliding off, and everything she has knocked over is back within two seconds when somebody wants it back.",
    fault: [
      { breaks: 'she gets up from the landing and goes through the stairs', file: 'assets/js/scene/home/play/roam.js', find: ' && solid.over(to[0], to[1] + 0.2, to[2], y - to[1]) > y - to[1] - 0.02) { asked = 0;', replace: ') { asked = 0;', says: 'go through something solid' },
      { breaks: 'the place on top of the fridge lies seven centimetres too low', file: 'assets/js/scene/home/play/perches.js', find: '["loaf", -4.34, 1.870, -3.57, 3.14]', replace: '["loaf", -4.34, 1.800, -3.57, 3.14]', says: 'does not lie as she should' },
      { breaks: 'tucked in she hovers', file: 'assets/js/scene/home/play/poses.js', find: 'stands: [0.47, 0, 0.020]', replace: 'stands: [0.47, 0, 0.180]', says: 'hovers over it' },
      { breaks: 'she makes herself comfortable where a can stands', file: 'assets/js/scene/home/play/perches.js', find: '["loaf", -10.96, 0.993, -1.35, -0.52]', replace: '["ring", -8.95, 0.880, -2.70, -0.78]', says: 'cm in her' },
      { breaks: 'she stays where she landed and not at the place itself', file: 'assets/js/scene/home/play/roam.js', find: 'shuffle(told.stays.at, h); perched = true;', replace: 'perched = true;', also: [{ file: 'assets/js/scene/home/play/leap.js', find: 'for (const e of [me.chest, me.hips]) { e.floor = e.at[1] = to[1];', replace: 'mid[0] += 0.05; for (const e of [me.chest, me.hips]) { e.floor = e.at[1] = to[1];' }, { file: 'assets/js/scene/home/play/leap.js', find: 'mid[0] = to[0]; mid[1] = to[1]; mid[2] = to[2]; ends(0);', replace: 'mid[0] = to[0] + 0.05; mid[1] = to[1]; mid[2] = to[2]; ends(0);' }], says: 'beside her place' },
      { breaks: 'out of the tyres she only walks', file: 'assets/js/scene/home/play/roam.js', find: 'else if (perched) hopsOff(); }', replace: '}', says: 'does not get away from her place' },
      { breaks: 'the hop ends as steep as it was, and all of her drops level', file: 'assets/js/scene/home/play/leap.js', find: ' * soft((1 - k) / 0.42)', replace: '', says: 'cm from one picture to the next' },
      { breaks: 'with a paw on the arm of the chair she is level at once', file: 'assets/js/scene/home/gait.js', find: 's.body ? 1 - soft(k / 0.35) : 0', replace: '0', says: 'cm from one picture to the next' },
      { breaks: 'half asleep she looks drunk', file: 'assets/js/scene/home/play/perches.js', find: 'p.lids = along(u, [[-0.3, 1], [0.1, 0],', replace: 'p.lids = 0.4 + 0 * along(u, [[-0.3, 1], [0.1, 0],', says: 'half shut' },
      { breaks: 'a hop on her way to the tree makes her forget it', file: 'assets/js/scene/home/play/upright.js', find: '...(now.hops ? JUMPS : [])', replace: '...(now.hops ? ["fly"] : [])', says: 'hops round to the tree and then does not' },
      { breaks: 'at the trunk she stays on all fours', file: 'assets/js/scene/home/play/upright.js', find: 'now.up = up * soft(t / rises);', replace: 'now.up = 0;', says: 'she does not stand up' },
      { breaks: 'having scratched she sits down', file: 'assets/js/scene/home/play/roam.js', find: 'else if (stood && me.doing === "rest")', replace: 'else if (false)', says: 'not on her feet' },
      { breaks: 'getting up from a place she hops off it, also when somebody sends her back to it', file: 'assets/js/scene/home/play/roam.js', find: 'if (told.stays?.at) perched = false; else if (perched) hopsOff();', replace: 'if (perched) hopsOff();', says: 'sends her back to it' },
      { breaks: 'she glides to a place from wherever she is', file: 'assets/js/scene/home/play/roam.js', find: 'if (Math.hypot(at[0] - me.at[0], at[2] - me.at[2]) > BESIDE || Math.abs(at[1] - me.at[1]) > 0.12)', replace: 'if (false)', says: 'Cassie glides there' },
      { breaks: 'hopping off she is level at once, however steep she stood', file: 'assets/js/scene/home/play/leap.js', find: 'now.slope ??= Math.asin(', replace: 'now.slope ??= 0 * Math.asin(', says: 'flatter from one picture to the next' },
      { breaks: 'her tail changes sides in one picture while she sits down', file: 'assets/js/scene/home/gait.js', find: 'if (far > most) turns[id].slerp(shown[i], 1 - most / far);', replace: '', says: 'its tip jumps' },
      { breaks: 'called away from the trunk she is pushed out of it at once', file: 'assets/js/scene/home/play/roam.js', find: 'perched = false; eases = EASES; }', replace: 'perched = false; }', says: 'called away in the middle' },
      { breaks: 'where she lay before is not forgotten when she settles somewhere else', file: 'assets/js/scene/home/play/roam.js', find: 'if (!perched) { goal[0] = x; goal[2] = z; } ', replace: '', says: 'where she lay before still counts' },
      { breaks: 'whatever is higher than her knees is out of her reach', file: 'assets/js/scene/home/play/press.js', find: '[0.85, 1.1, -0.12, 0.62]', replace: '[0.85, 1.1, -0.12, 0.03]', says: 'with a paw from anywhere' },
      { breaks: 'a lamp that is off is as bright as before', file: 'assets/js/scene/home/play/press.js', find: 'DARK = 0.015', replace: 'DARK = 1', says: 'does not go off and on again' },
      { breaks: 'water does not make a paw wet', file: 'assets/js/scene/home/play/prints.js', find: '{ wet[i] = STEPS; splash = q.at; continue; }', replace: '{ splash = q.at; continue; }', says: 'wet prints' },
      { breaks: 'what is put back takes a minute', file: 'assets/js/scene/home/play/things.js', find: 'const HOP = 0.6,', replace: 'const HOP = 60,', says: 'are not back where they stood' },
      { breaks: 'the robot drives away under her', file: 'assets/js/scene/home/play/perches.js', find: 'spot[0] = x; spot[1] = y + DECK;', replace: 'spot[0] ||= x; spot[1] = y + DECK;', says: 'On the robot' }
    ] },
  { run: checkCassieKnocks, guarantees: "Whoever plays Cassie can knock over the chair, the stool and the plants in the yard: she goes to the side from which there is room, stands up against it and pushes, it falls, lies on the ground and in nothing, never goes through her, and she can walk on. Until then it is as solid as a wall, and what stands on it comes down with it. The broom slides down its wall. The net of onions in the store swings when she bats at it, and the balance rocks. The bell at the courtyard's tree, the lantern and the headlamps she reaches on her hind legs. The bell puts everything back, the light switches move, and behind the plants whoever holds a key gets her out.",
    fault: [
      { breaks: 'what can be knocked over is no longer solid', file: 'assets/js/scene/home/play/solid.js', find: 'for (const one of movers) if (one.there) h = one.ray(', replace: 'for (const one of movers) if (false) h = one.ray(', says: 'is not felt by Cassie as it stands there' },
      { breaks: 'she pushes with a tenth of her strength', file: 'assets/js/scene/home/play/things.js', find: 'return 1.3 * high * Math.sqrt(', replace: 'return 0.13 * high * Math.sqrt(', says: 'it goes over' },
      { breaks: 'what falls goes through her', file: 'assets/js/scene/home/play/things.js', find: 'if ((t.large || t.feels > 0) && me) roundHer(t, me);', replace: '', also: [{ file: 'assets/js/scene/home/play/things.js', find: 't.large.there = !me || !inHer(me,', replace: 't.large.there = true || !inHer(me,' }, { file: 'assets/js/scene/home/play/topple.js', find: 'if (!falls(t.high)) continue;', replace: '' }, { file: 'assets/js/scene/home/play/topple.js', find: 'high } = goal, x = Math.cos(way), z = -Math.sin(way), fast', replace: 'high } = goal, x = -Math.cos(way), z = Math.sin(way), fast' }], says: 'does not knock over a' },
      { breaks: 'it never comes to rest', file: 'assets/js/scene/home/play/things.js', find: 't.still = quick < 0.0035 &&', replace: 't.still = false &&', says: 'it does not come to rest' },
      { breaks: 'the glass stays in the air when the stool falls', file: 'assets/js/scene/home/play/things.js', find: 'o.at.y < t.at.y + t.high) wake(o);', replace: 'o.at.y < t.at.y + t.high) {}', also: [{ file: 'assets/js/scene/home/play/things.js', find: 'o.dots.some((d) => t.large.touches(', replace: 'o.dots.some((d) => false && t.large.touches(' }], says: 'the glass of tea that stood on it' },
      { breaks: 'she still sits down on a stool that lies there', file: 'assets/js/scene/home/play/perches.js', find: 'place.gone = !t.asleep || Boolean(t.hops) || t.large.upset;', replace: 'place.gone = false;', says: 'still offered a place on the stool' },
      { breaks: 'the stool comes back into her', file: 'assets/js/scene/home/play/things.js', find: 'if (t.hops.t <= 0 && waits(t, me)) return;', replace: '', says: 'comes back into the place where she stands' },
      { breaks: 'the broom is hit at its foot', file: 'assets/js/scene/home/play/things.js', find: 'HIT = 0.30,', replace: 'HIT = 0.03,', says: 'it does not come down' },
      { breaks: 'the net hangs still', file: 'assets/js/scene/home/play/swings.js', find: 'pushed(net, c * (HIT - comes)', replace: 'pushed(net, 0 * c * (HIT - comes)', also: [{ file: 'assets/js/scene/home/play/swings.js', find: 's * (HIT - comes) - c * aside', replace: '0' }], says: 'does not play with the net of onions as she should' },
      { breaks: 'the balance is rusted fast', file: 'assets/js/scene/home/play/swings.js', find: 'beam.v = -side * PRESSED;', replace: 'beam.v = 0;', says: 'does not rock as it should' },
      { breaks: 'she stands a hand too far from the bell', file: 'assets/js/scene/home/play/reach.js', find: '[NEAREST, FARTHEST] = [0.45, 0.51]', replace: '[NEAREST, FARTHEST] = [0.65, 0.71]', says: 'Cassie reaches the bell at' },
      { breaks: 'the bell rings and nothing happens', file: 'assets/js/scene/home/play/press.js', find: 'levers.find(({ one }) => one.bell)?.presses(); putsBack(); return;', replace: 'return;', says: 'does not put everything back' },
      { breaks: 'the light switches are painted on', file: 'assets/js/scene/home/play/press.js', find: 'FLIPS * l.much', replace: '0 * l.much', says: 'does not move when Cassie presses it' },
      { breaks: 'behind the plants she stays for ever', file: 'assets/js/scene/home/play/roam.js', find: 'const JAMMED = 0.5,', replace: 'const JAMMED = 500,', says: 'waits for nothing' },
      { breaks: 'on a phone the camera stands as near as in a wide window', file: 'assets/js/scene/home/play/eye.js', find: ' close = Math.max(close, Math.min(2.6, wide / (Math.tan((LENS * Math.PI) / 360) * aspect)));', replace: '', says: 'one of them is beside the picture' },
      { breaks: 'a press counts only in a picture that falls just before her paw is down', file: 'assets/js/scene/home/play/swat.js', find: 'if (!now.down && s > down * 0.85) {', replace: 'if (!now.down && s > down * 0.85 && s < down) {', says: 'three times in a row' },
      { breaks: 'she comes down right where she stood up, with her head in the edge', file: 'assets/js/scene/home/play/upright.js', find: 'free: freeAgain(now.goal.before, now.goal.way) ?? now.stood', replace: 'free: now.goal.close', says: 'stands there bent' },
      { breaks: 'what she ducked under on the way keeps her low up there', file: 'assets/js/scene/home/play/roam.js', find: 'me.duck *= Math.exp(-9 * h);', replace: '', says: 'stands there bent' }
    ] },
  { run: checkCassieShelves, guarantees: "Whoever clicks before a shelf in the store sees Cassie stand up beside a tin, put a paw on its lid and hook it out: it falls past her and lies still. Tins and jars get out of each other's way and out of hers, she stays up there when one goes over the edge, and the cup of sugar spills its sugar until everything is put back.",
    fault: [
      { breaks: 'small things go through each other', file: 'assets/js/scene/home/play/things.js', find: 'if (t.mates.length) meetsMate(t, r, thick); return;', replace: 'return;', says: 'go through each other' },
      { breaks: 'what she walks into does not feel her', file: 'assets/js/scene/home/play/things.js', find: 'if (me) nudged(me, waits); ', replace: '', says: 'Cassie goes through tins and jars' },
      { breaks: 'what stands in a shelf she pushes further in', file: 'assets/js/scene/home/play/things.js', find: 'inShelf = (t, me, dx, dz, dy) => dy > SHELVED && ', replace: 'inShelf = (t, me, dx, dz, dy) => false && ', says: 'stand in shelves where Cassie is played' },
      { breaks: 'she pulls away the tin on which another one stands', file: 'assets/js/scene/home/play/things.js', find: ' || carries(t)) continue;', replace: ') continue;', says: 'although another one stands on it' },
      { breaks: 'what stands higher than her paw gets she leaves alone', file: 'assets/js/scene/home/play/things.js', find: '(dy > REACHES || over(', replace: '(false || over(', says: 'gets at them from nowhere' },
      { breaks: 'a tin feels the edge of a board only at its foot and its lid', file: 'assets/js/scene/home/play/things.js', find: ' for (const y of t.core) { r.set(0, y, 0).applyQuaternion(t.turn); meets(t.wide); }', replace: '', says: 'into shelves and floors' },
      { breaks: 'she stands right before the tin that she hooks', file: 'assets/js/scene/home/play/reach.js', find: 'const aside = side * (t.wide + CLEAR + more)', replace: 'const aside = side * (0.01 + more)', says: 'when Cassie hooks things out of the shelves' },
      { breaks: 'she walks over the edge after what she has pushed', file: 'assets/js/scene/home/play/swat.js', find: 'if (t.at.y < now.stood - FELL) {', replace: 'if (false) {', also: [{ file: 'assets/js/scene/home/play/roam.js', find: 'told.errand && (told.much < 0.1 || deep >= HOPS)', replace: 'told.errand && told.much < 0.1' }], says: 'walks over the edge herself' },
      { breaks: 'what she is after does not wait for her paw', file: 'assets/js/scene/home/play/things.js', find: '(t === waits && t.asleep) || ', replace: '', says: 'with her chest before her paw' },
      { breaks: 'the sugar on the ground is as dark as the place where it lies', file: 'assets/js/scene/home/play/spills.js', find: 'if (heap.visible) { heap.material = cup.mesh.material; heap.scale', replace: 'if (heap.visible) { heap.scale', says: 'not lit like the cup' },
      { breaks: 'the sugar stays when everything is put back', file: 'assets/js/scene/home/play/spills.js', find: 'if (cup.hops) there = false; else if (!there', replace: 'if (!there', says: 'the sugar still lies on the ground' },
      { breaks: 'what has been moved keeps the light of its old place', file: 'assets/js/scene/home/play/relit.js', find: 'const SHARE = 0.55', replace: 'const SHARE = 0', says: 'lies in the dark on a bright floor' },
      { breaks: 'what is back keeps the light of where it was', file: 'assets/js/scene/home/play/relit.js', find: 'if (moved.has(t) && t.at', replace: 'if (false && t.at', says: 'does not have its own light again' },
      { breaks: 'the heap of sugar is in her way before it is there', file: 'assets/js/scene/home/play/solid.js', find: '|lever|spill|', replace: '|lever|', says: 'it is solid' }
    ] },
  { run: checkCassieAnswers, guarantees: "What looks loose and is built in answers Cassie's paw as well: flower pots, shoes, boxes, a kettle and dozens of other things. She gets her paw on each of them, it rocks on its foot without tearing what stands beside it, is heard, and stands still again.",
    fault: [
      { breaks: 'a cup has moved and its numbers have not', file: 'assets/js/scene/home/play/answers.js', find: '["cup", -4.36, ', replace: '["cup", -3.86, ', says: 'are not where their numbers say' },
      { breaks: 'the box of a thing reaches into the one beside it', file: 'assets/js/scene/home/play/answers.js', find: 'wide, high, deep, leans: rocks', replace: 'wide: wide + 0.05, high, deep, leans: rocks', says: 'would tear what stands beside them' },
      { breaks: 'half of them are gone from the list', file: 'assets/js/scene/home/play/answers.js', find: 'const all = THINGS.map(', replace: 'const all = THINGS.slice(60).map(', says: 'in all, floor' },
      { breaks: 'what is hit leans and never comes back', file: 'assets/js/scene/home/play/answers.js', find: 'goes -= side * falls * (stands - Math.abs(lean)) * d;', replace: '', says: 'do not answer Cassie\'s paw as they should' },
      { breaks: 'it rocks for ever', file: 'assets/js/scene/home/play/answers.js', find: 'goes *= KEEPS;', replace: '', says: 'it does not stand still again' },
      { breaks: 'her paw goes right through, and nothing moves', file: 'assets/js/scene/home/play/answers.js', find: 'goes = Math.sqrt(Math.max(0, full ** 2 - speedFor(one, Math.abs(lean)) ** 2));', replace: 'goes = 0;', says: 'it leans 0.0 degrees' },
      { breaks: 'whatever she cannot bump into is out of her reach', file: 'assets/js/scene/home/play/answers.js', find: 'return free ? on(far - 0.03, free) : null;', replace: 'return null;', says: 'times her paw finds nothing there' },
      { breaks: 'before a shelf she hits the same tin every time', file: 'assets/js/scene/home/play/answers.js', find: '(one === again ? OTHER : 0)', replace: '0', says: 'she gets at it from nowhere' },
      { breaks: 'only what stands on the floor counts', file: 'assets/js/scene/home/play/answers.js', find: 'const [HIGH, EASY, FLAT, FAR, OTHER, STAYS] = [0.72,', replace: 'const [HIGH, EASY, FLAT, FAR, OTHER, STAYS] = [0.30,', says: 'she gets at it from nowhere' },
      { breaks: 'she hits what stands on a board from under it', file: 'assets/js/scene/home/play/answers.js', find: ' || solid.over(x, y + 0.2, z, up - y) < up - y - 0.2) continue;', replace: ') continue;', says: 'stand on a board from under it' },
      { breaks: 'a tin tips into the one beside it', file: 'assets/js/scene/home/play/answers.js', find: 'if (!one.free[k] && Math.abs(way[k]) > most)', replace: 'if (false)', says: 'it tips into what stands beside it' },
      { breaks: 'a pot tips straight away from her', file: 'assets/js/scene/home/play/answers.js', find: 'ACROSS, SIDE, CLINKS, G] = [0.66, 0.0035, 1.15,', replace: 'ACROSS, SIDE, CLINKS, G] = [0.66, 0.0035, 0.1,', says: 'nobody sees that from behind her' },
      { breaks: 'too close to a shelf she walks round and round before she stands up', file: 'assets/js/scene/home/play/upright.js', find: 'if (now.goal.quick && left < HOPS', replace: 'if (false && left < HOPS', says: 'do not answer Cassie\'s paw as they should' },
      { breaks: 'for a hop backwards she turns round first', file: 'assets/js/scene/home/play/leap.js', find: 'aside = far < ASIDE && ', replace: 'aside = false && ', says: 'she turns to and fro' },
      { breaks: 'she goes on walking against the shelf', file: 'assets/js/scene/home/play/swat.js', find: 'now.since - now.nearer < STUCK && ', replace: '', says: 's after the click' },
      { breaks: 'every hit adds to the last, until it flies away', file: 'assets/js/scene/home/play/answers.js', find: 'full ** 2 - speedFor(one, Math.abs(lean)) ** 2', replace: '(full + Math.abs(goes) + 2 * Math.abs(lean)) ** 2', says: 'it leans' },
      { breaks: 'one hit is one knock, however it rocks', file: 'assets/js/scene/home/play/answers.js', find: 'sound.knock(now.sound, 0.42 *', replace: 'if (false) sound.knock(now.sound, 0.42 *', says: 'it is heard' }
    ] },
  { run: checkCassieHunts, guarantees: "Whoever plays Cassie can hunt a mouse: it comes out of a hole at the foot of a wall, runs on trails that fit the shapes and never through anything, notices who walks up to it, and leads whoever runs after it a chase of some seconds back into a hole. Creeping up and leaping, she has it about every second time, with patience nearly always, on the run now and then; she holds it under both forepaws for two seconds, lets it go unhurt, and lets go at once if somebody wants something else. It squeaks when it takes fright and when she has it, and every one she has caught is one more chalk paw on the wall in the yard.",
    fault: [
      { breaks: 'the mouse makes no sound when she has it', file: 'assets/js/scene/home/play/hunt.js', find: 'said = -9; says(2);', replace: '', says: 'and it makes no sound' },
      { breaks: 'the mouse squeaks in every picture of its fright', file: 'assets/js/scene/home/play/hunt.js', find: 'if (state !== name) says(1);', replace: 'said = -9; says(1);', says: 'the mouse squeaks twice within' },
      { breaks: 'the chalk paws hang beside the plaster', file: 'assets/js/scene/home/play/chalk.js', find: '[0.67, 2.07, 8]]', replace: '[0.67, 1.27, 8]]', says: "are not on the plaster of the yard's wall" },
      { breaks: 'a new game begins with the chalk of the last one', file: 'assets/js/scene/home/play/chalk.js', find: 'mesh.count = 0; mesh.visible = false; for', replace: 'mesh.count = 2; for', says: 'A game begins with chalk paws' },
      { breaks: 'she never has it, however well she leaps', file: 'assets/js/scene/home/play/hunt.js', find: 'if (miss < CATCHES && Math.abs(apart.dy) < 0.2 && !leap.escapes) pins();', replace: 'if (false) pins();', says: 'has it in 0 of' },
      { breaks: 'it never gets away from a leap', file: 'assets/js/scene/home/play/hunt.js', find: '(chase ? Math.random() < soft(', replace: '(chase ? Math.random() < 0 * soft(', says: 'it should be between' },
      { breaks: 'it takes no notice of her', file: 'assets/js/scene/home/play/hunt.js', find: 'fear = clamp(fear + (rate > 0.06 ? rate : -CALMS) * dt, 0, 1.2);', replace: 'fear = 0;', says: 'it should be between' },
      { breaks: 'she does not aim at where it will be', file: 'assets/js/scene/home/play/leap.js', find: 'pins = (left) => { const [x, y, z] = where(left),', replace: 'pins = (left) => { const [x, y, z] = where(left).map((v, i) => v + (i === 1 ? 0 : 0.4)),', says: 'it should be between' },
      { breaks: 'she does not creep', file: 'assets/js/scene/home/play/hunt.js', find: 'creeps = clamp(creeps + (hunts && still < 12 ? dt * 5 : -dt * 4));', replace: 'creeps = 0;', says: 'it should be between' },
      { breaks: 'she holds it for good', file: 'assets/js/scene/home/play/hunt.js', find: 'if (since > HOLDS || (other && since > 0.35) ||', replace: 'if (since > 9 || (other && since > 0.35) ||', says: 'Cassie holds the mouse for' },
      { breaks: 'another key does not call her away from it', file: 'assets/js/scene/home/play/hunt.js', find: '(other && since > 0.35) ||', replace: '', says: 'she holds on to it' },
      { breaks: 'her paws are beside the mouse', file: 'assets/js/scene/home/play/hunt.js', find: 'paws[i].at.set(x + rx * out, over, z + rz * out);', replace: 'paws[i].at.set(x + rx * out + 0.2, over, z + rz * out);', says: 'both her forepaws are on the mouse for 0.0 s only' },
      { breaks: 'it is taken away in the open', file: 'assets/js/scene/home/play/hunt.js', find: 'if (s >= way.long - 0.02) { away(', replace: 'if (s >= way.long - 1.6) { away(', says: 'the mouse is gone in the open' },
      { breaks: 'it runs on to a trail without going there', file: 'assets/js/scene/home/play/hunt.js', find: 'drift[0] = it.at.x - p.x; drift[1] = it.at.z - p.z;', replace: 'drift.fill(0);', says: 'further in one picture' },
      { breaks: 'it stays as high as its hole', file: 'assets/js/scene/home/play/trails.js', find: 'out.y = between(w, s, 1);', replace: 'out.y = w.at[1];', says: 'the mouse is' },
      { breaks: 'it steps aside where there is no room for it', file: 'assets/js/scene/home/play/hunt.js', find: 'while (aside && !roomy(aside)) aside = Math.abs(aside) > 0.1 ? aside * 0.7 : 0;', replace: '', says: 'the mouse' },
      { breaks: 'a trail leads through a wall', file: 'assets/models/home/play/trails.json', find: '"trails":[[34,35,[-4075,78,12075,', replace: '"trails":[[34,35,[-4075,78,12075,-4075,78,14000,', says: 'a trail cannot go on at' },
      { breaks: 'a hole is where no wall is', file: 'assets/models/home/play/trails.json', find: '"holes":[[-13200,0,-1200,0]', replace: '"holes":[[-12200,0,-1200,0]', says: 'is not in a flat wall' },
      { breaks: 'some of the holes are only a place on the map, and the wall there is whole', file: 'assets/js/scene/home/play/holes.js', find: 'near = dug.filter(', replace: 'near = dug.slice(0, 28).filter(', says: 'are not open in their wall' }
    ] },
  { run: checkCassieFriends, guarantees: "Four other cats live where Cassie is played, each in its own way: a big ginger tom who is everywhere and at whose paw things only wobble, a small tabby who sleeps, and two kittens who stay together. They get about by ways that fit the shapes, nobody gets stuck, is in a wall or lies in another, and the street and the roofs are the tom's alone. Whoever walks up to one slowly is greeted nose to nose; a paw is given back by the tabby, begins a game of tag with the tom, and makes the kittens hop aside; the bell brings all of them, a crash sends the kittens under the bed, and where one of them sleeps Cassie can lie down beside it. Nobody is run through, and nobody is in the way in a door.",
    fault: [
      { breaks: 'a trail of the grown ones leads through a shop', file: 'assets/models/home/play/rounds.json', find: '[39,9,[7150,-100,10150,', replace: '[39,9,[7150,-100,10150,7150,-100,14000,', says: 'do not fit the shapes any more' },
      { breaks: 'what the ginger one has tapped at never comes to rest', file: 'assets/js/scene/home/play/things.js', find: 'o.goes *= KEEPS; o.lean = 0;', replace: 'o.lean = 0;', says: 'It wobbles and nothing more' },
      { breaks: 'the white kitten goes after the gray one from far off', file: 'assets/js/scene/home/play/minds.js', find: 'function* follows(m, lead, far = 0.42) {', replace: 'function* follows(m, lead, far = 1.5) {', says: 'the kittens are not together' },
      { breaks: 'noses go past each other', file: 'assets/js/scene/home/play/minds.js', find: 'NOSES = 0.03,', replace: 'NOSES = -0.12,', says: 'their noses come' },
      { breaks: 'whoever gets down from a bed goes through it', file: 'assets/js/scene/home/play/errands.js', find: 'if (spot && cat.world.over(spot[0], spot[1] + 0.2, spot[2], deep) > deep - 0.02) {', replace: 'if (spot) {', says: 'comes down through something' },
      { breaks: 'the tabby never has enough', file: 'assets/js/scene/home/play/minds.js', find: 'if (m.pokes > 2) {', replace: 'if (m.pokes > 99) {', says: 'the tabby stays where it is' },
      { breaks: 'the tabby does not give it back', file: 'assets/js/scene/home/play/minds.js', find: '2, () => world.tapped(0.4));', replace: '2, () => {});', says: 'it is not given back' },
      { breaks: 'the ginger one never catches anybody', file: 'assets/js/scene/home/play/minds.js', find: 'near = d < 0.66 && ginger.level;', replace: 'near = false;', says: 'plays tag with the ginger cat' },
      { breaks: 'the kittens stay where they are when a paw comes', file: 'assets/js/scene/home/play/minds.js', find: 'if (spot) cat.hops(', replace: 'if (false) cat.hops(', says: 'hop aside' },
      { breaks: 'the tabby does not hear the bell', file: 'assets/js/scene/home/play/minds.js', find: 'begins(stories.tabby, "comes", comes(tabby, 0.9, long)); ', replace: '', says: 'rings the bell, and the tabby' },
      { breaks: 'a crash frightens nobody', file: 'assets/js/scene/home/play/minds.js', find: 'if (d < 9 && !["hides", "comes"]', replace: 'if (d < 0 && !["hides", "comes"]', says: 'of them are under the bed' },
      { breaks: 'a bed on which somebody sleeps is offered to Cassie', file: 'assets/js/scene/home/play/company.js', find: 'taken: ([x, y, z]) => cats.some(', replace: 'taken: ([x, y, z]) => false && cats.some(', says: 'may lie down right on top of' },
      { breaks: 'nobody has room beside anybody', file: 'assets/js/scene/home/play/company.js', find: 'if (room) list.push({ at, turn: faces, pose: lies });', replace: '', says: 'can lie down with somebody at only 0' },
      { breaks: 'the kittens get up although Cassie sleeps with them', file: 'assets/js/scene/home/play/minds.js', find: 'while (beside === gray) yield* m.e.dozes("ring", 4);', replace: '', says: 'lies with the kittens, and after a while' },
      { breaks: 'the other cats are air', file: 'assets/js/scene/home/play/bodies.js', find: 'reach = r + q; if (l < reach)', replace: 'reach = r + q; if (false)', says: 'she runs through it' },
      { breaks: 'whoever lies there is only as high as it looks', file: 'assets/js/scene/home/play/bodies.js', find: 'at[1] - FEET * size > by + q - 0.03', replace: 'at[1] - 0.13 > by + q - 0.03', says: 'who lies there, and comes' },
      { breaks: 'the ginger one has lost his curiosity', file: 'assets/js/scene/home/play/minds.js', find: 'else yield* visits(m, chooses(m),', replace: 'else yield* visits(m, m.places[0],', says: 'hardly gets about' }
    ] },
  { run: checkHousePace, guarantees: "The house on the home page draws the best picture on a strong computer, a lighter and even one on a weak one, and is given up where nothing helps.",
    fault: [
      { breaks: 'no picture is ever lighter than the best', file: 'assets/js/scene/home/pace.js', find: 'level = Math.max(0, Math.min(last, next));', replace: 'level = 0;', says: 'an ordinary office laptop' },
      { breaks: 'it never gives up', file: 'assets/js/scene/home/pace.js', find: 'over = giveUp() !== false;', replace: '', says: 'stutters on for ever' },
      { breaks: 'the first pictures after coming back count', file: 'assets/js/scene/home/pace.js', find: 'again(); skip = WAKES;', replace: 'again();', says: 'Somebody comes back' },
      { breaks: 'a game that was too slow once is never drawn better again', file: 'assets/js/scene/home/pace.js', find: 'over = giveUp() !== false;', replace: 'over = true; giveUp();', says: 'never gets its good picture back' },
      { breaks: 'a computer that was busy for a while keeps a lighter picture', file: 'assets/js/scene/home/pace.js', find: 'if (level > 0 && well >', replace: 'if (false && well >', says: 'instead of the best one' },
      { breaks: 'and stays at thirty pictures a second', file: 'assets/js/scene/home/pace.js', find: 'if (every === 2 && well >', replace: 'if (false && well >', says: 'very busy for six seconds the house on the home page runs at 30' },
      { breaks: "a laptop's slow screen is taken for a slow computer", file: 'assets/js/scene/home/pace.js', find: 'if (opening.length >= FRAMES && quick < SLOWEST) beat = quick;', replace: '', also: [{ file: 'assets/js/scene/home/pace.js', find: '> 0.7) beat = middle;', replace: '> 0.7) heavy = true;' }], says: 'whose screen shows 40 pictures a second' }
    ] },
  { run: checkSharePicture, served: true, guarantees: "The picture that goes with a shared link is as large as the page says, and the square a chat shows of it cuts through nothing.",
    fault: { breaks: 'the picture is one with something at the edge of its square', file: 'index.html', find: '/assets/images/optimized/share-home.jpg', replace: '/assets/images/optimized/home-house.webp', says: 'edge of the square a chat shows' } },
  { run: checkHomeOnPhone, served: true, guarantees: "On a phone and on a tablet held upright every word of the home page can be read under the picture, the camera is where the words are, a finger does what a mouse does, and no part of the house asks for more than every phone has.",
    fault: [
      { breaks: 'the words rest behind the picture', file: 'assets/css/home-house.css', find: '--under: calc(var(--picture) + 20px);', replace: '--under: calc(var(--picture) - 60px);', says: 'behind the picture' },
      { breaks: 'the picture leaves no room for the words', file: 'assets/css/home-house.css', find: 'clamp(46svh, calc(100svh - 230px), 72svh)', replace: '80svh', says: "under the window's lower edge" },
      { breaks: 'the first words go over his face', file: 'assets/css/home-house.css', find: 'opacity: var(--door, 1);', replace: '', says: 'where they go over his face' },
      { breaks: 'names of rooms hang out of the window', file: 'assets/js/scene/home/tour.js', find: 'begins = clamp(from + (part - wide) / 2, 0, vw - wide);', replace: 'begins = (x0 - left) * across;', says: "off at the window's edge" },
      { breaks: 'only a click counts', file: 'assets/js/scene/home/tour.js', find: '< 12) poke(e); lifted(); });', replace: '< 12) lifted(); });', says: 'does not answer a finger' },
      { breaks: 'her body asks for more numbers than a phone has room for', file: 'assets/js/scene/home/coat.js', find: 'uniform highp sampler2D uBones; uniform float uMix;', replace: 'uniform highp sampler2D uBones; uniform float uMix; uniform vec4 uPlanted[250];', also: [{ file: 'assets/js/scene/home/coat.js', find: 'r0 = SHARED(b); b += 1;', replace: 'r0 = SHARED(b) + uPlanted[b.x % 250] * 0.0; b += 1;' }], says: 'a phone need not have more than 256' }
    ] },
  { run: checkHomePlayed, served: true, guarantees: "On the home page, in a window and on a phone, nothing of Play as Cassie is fetched before the click, its button lies on no words, she goes where she is told, sits down in the tyres with her face to the camera, everything she has changed is put back from the pause, and afterwards the page has its camera, its colours and its house back.",
    fault: [
      { breaks: 'the other cats never come', file: 'assets/js/scene/home/play/company.js', find: '  for (const name of NAMES) { const { table: its, coat: hairs }', replace: '  await new Promise(() => {}); for (const name of NAMES) { const { table: its, coat: hairs }', says: 'never meets the other cats' },
      { breaks: 'whoever stands beside her gets the paw that was meant for something else', file: 'assets/js/scene/home/play/play.js', find: 'if (friend && cost({ x: friend.at[0], z: friend.at[2] }) < Math.min(', replace: 'if (friend && 0 < Math.min(', says: 'and her paw goes somewhere else' },
      { breaks: 'a card that forgets everything keeps the coats of the other cats', file: 'assets/js/scene/home/tour.js', find: ', playing?.wakes()]', replace: ']', says: 'GL_INVALID_' },
      { breaks: 'what she has hit rocks everywhere but in the picture', file: 'assets/js/scene/home/house.js', find: 'if (uRockAt.w != 0.0) {', replace: 'if (uRockAt.w > 9.0) {', says: 'nothing moves in the picture' },
      { breaks: 'the wall leans with what she has hit', file: 'assets/js/scene/home/house.js', find: 'bool inside = abs(o.x) < uRockBox.x && abs(o.z) < uRockBox.z', replace: 'bool inside = abs(o.x) < uRockBox.x + 1.0 && abs(o.z) < uRockBox.z', says: 'other things lean with them' },
      { breaks: 'the sugar lies before the tea stall while its cup still stands there', file: 'assets/js/scene/home/play/city.js', find: ' && !name.startsWith("spill")', replace: '', says: 'sugar lies before the tea stall' },
      { breaks: 'whoever is in the store sees the other side of the road as if the camera were still on its way', file: 'assets/js/scene/home/play/city.js', find: 'vapour.points.visible = all; own.uPassed.value = all ? 0 : z;', replace: 'vapour.points.visible = false; own.uPassed.value = z;', says: 'lamps have no light round them and no steam rises' },
      { breaks: 'before a shelf her paw only swipes at the air', file: 'assets/js/scene/home/play/play.js', find: 'if (shelf && shelf.cost <= first) {', replace: 'if (false) {', says: 'no tin comes down' },
      { breaks: 'E in the middle of a jump is forgotten', file: 'assets/js/scene/home/play/play.js', find: 'if (JUMPS.includes(me.doing)) wishes = AGAIN; else {', replace: 'if (!JUMPS.includes(me.doing)) {', says: 'presses E in the air' },
      { breaks: 'what she catches is not drawn on the wall', file: 'assets/js/scene/home/play/play.js', find: ' chalk.shows((left?.caught ?? 0) + hunt.caught);', replace: '', says: 'has caught two mice, and 0 paws' },
      { breaks: 'putting everything back wipes the chalk away', file: 'assets/js/scene/home/play/play.js', find: 'prints.dries(); water.rest(); told_ = true;', replace: 'prints.dries(); chalk.mesh.visible = false; water.rest(); told_ = true;', says: 'of the two chalk paws in the yard 0 are left' },
      { breaks: 'the chalk stays when the game is over', file: 'assets/js/scene/home/play/play.js', find: 'water.group, prints.mesh, chalk.mesh, traffic.mesh, prey.group); hunt.rests();', replace: 'water.group, prints.mesh, traffic.mesh, prey.group); hunt.rests();', says: "stay on the page's wall" },
      { breaks: 'the page keeps the lens of the game', file: 'assets/js/scene/home/tour.js', find: 'Object.assign(camera, { fov: FOV, near: 0.4, far: 260 });', replace: '', says: 'does not get its lens back' },
      { breaks: 'the paint of the game does not compile', file: 'assets/js/scene/home/house.js', find: 'float inTheWay() {', replace: 'float inTheWay() { planted;', says: 'throws' },
      { breaks: 'the button lies on the name of a room', file: 'assets/css/home-house.css', find: 'left: 0; right: 0; width: max-content; margin: 0 auto; bottom: clamp(14px, 2.6vh, 28px);', replace: 'right: clamp(14px, 2.2vw, 34px); bottom: 70px;', says: 'lies on the words "Guest book"' },
      { breaks: 'in a low window the button does not make way for the first words', file: 'assets/css/home-house.css', find: '.play-as[data-at="sky"] { translate: calc(50% + 1.6vw); }', replace: '', says: 'at the stop "sky" in the letters of the theme cyber' },
      { breaks: 'in a narrow window the button stays in the middle, on the last dates of the timeline', file: 'assets/css/home-house.css', find: '.play-as[data-at="stairs"] { translate: calc(1.6vw - 50%); }', replace: '', says: 'at the stop "stairs" in the letters of the theme cyber' },
      { breaks: 'the button does not come back into the middle over the whole house', file: 'assets/css/home-house.css', find: '.play-as[data-at="stairs"] { translate', replace: '.play-as:not([data-at="sky"]) { translate', says: 'at the stop "house" in the letters of the theme cyber' },
      { breaks: 'the names of the rooms keep their size over a small house', file: 'assets/css/home-house.css', find: ' .home-rooms span { padding: 0.25em 0.5em 0.32em; font-size: clamp(0.62rem, min(1.42vw, 2.4vh), 0.9rem); }', replace: '', says: 'lie on each other in a window of 1093 x 500' },
      { breaks: "in the lowest windows the garage's name hangs beside the kitchen's", file: 'assets/css/home-house.css', find: ' .home-rooms [data-room="garage"] span { transform: translateY(160%); }', replace: '', says: 'lie on each other in a window of 915 x 340' },
      { breaks: 'in the lowest windows the button takes the place the names need', file: 'assets/css/home-house.css', find: '.play-as[data-at="house"] { opacity: 0; pointer-events: none; }', replace: '', says: 'in a window of 915 x 340 lies on the words' },
      { breaks: 'the game begins on a page that rests', file: 'assets/js/scene/home/handover.js', find: 'return over || button.hidden;', replace: 'return over;', says: 'begins although the phone was turned' },
      { breaks: 'a second finger takes the stick away from the first', file: 'assets/js/scene/home/play/play.js', find: 'if (!stick.on) Object.assign(stick,', replace: 'Object.assign(stick,', says: 'and she does not go' },
      { breaks: 'nobody is offered the places she could lie in', file: 'assets/js/scene/home/play/play.js', find: '...PERCHES], robot', replace: '], robot', also: [{ file: 'assets/js/scene/home/play/play.js', find: 'naps.push(robot.place);', replace: 'naps.push(robot.place, { ...PERCHES.find(({ pose }) => pose === "tyre"), near: 0 });' }], says: 'nothing says that she can get in' },
      { breaks: 'the camera stays behind her when she has sat down', file: 'assets/js/scene/home/play/play.js', find: 'eye.toFace(me, faceOf(nap), partsOf(nap), partsOf(nap, ["tail5"])[0], crowd.sees); ', replace: '', says: 'does not see her face' },
      { breaks: 'a click beside the chair is a click in the air', file: 'assets/js/scene/home/play/play.js', find: 'known.over += 1; topple.begin(large); return;', replace: 'return;', says: 'it stays on its feet' },
      { breaks: 'the net of onions is only looked at', file: 'assets/js/scene/home/play/play.js', find: 'if (hung.net) swings.bats();', replace: 'if (hung.net) return;', says: 'it hangs still' },
      { breaks: 'her paw stops over the balance', file: 'assets/js/scene/home/play/play.js', find: 'hit() { swings.presses(hung.pan); }', replace: 'hit() {}', says: 'it does not move' },
      { breaks: 'the bell only rings', file: 'assets/js/scene/home/play/play.js', find: '{ ...whole.parts, ...city.parts }, () => putsBack())', replace: '{ ...whole.parts, ...city.parts }, () => {})', says: 'things stay where they lie' },
      { breaks: 'where the picture of her from below ends, the shade under her begins again', file: 'assets/js/scene/home/shading.js', find: 'if (her < 1.0 && gap > -0.03) over += ', replace: 'if (gap > -0.03) over += ', says: 'a dark line runs along the wall' },
      { breaks: 'the camera does not mind what falls over', file: 'assets/js/scene/home/play/play.js', find: 'eye.minds(at, 3.4, camera.aspect); ', replace: '', says: 'at the edge of the picture' },
      { breaks: 'whatever she looks at, the lantern goes first', file: 'assets/js/scene/home/play/play.js', find: 'cost(small.at, 0.5) + 0.05 < cost({ x, z }, 0.5) ? null : button', replace: 'false ? null : button', says: 'and the cup stays where it is' },
      { breaks: 'a click while her paw is busy is forgotten', file: 'assets/js/scene/home/play/play.js', find: 'if (!swat.done || upright()) { again = AGAIN; return; }', replace: 'if (!swat.done || upright()) return;', says: 'the second click is lost' },
      { breaks: 'the button that puts everything back only ends the pause', file: 'assets/js/scene/home/play/play.js', find: 'swat.end(); things.hopsHome(me.at); buttons.tidy();', replace: '', says: 'puts everything back, and' },
      { breaks: 'the letters go by their place alone', file: 'assets/js/scene/home/play/play.js', find: 'SAYS[key?.toLowerCase()] ?? code', replace: 'code', says: 'on a French keyboard' },
      { breaks: 'the page goes on in another room than hers', file: 'assets/js/scene/home/play/play.js', find: '2: "kitchen", 3: "stairs"', replace: '2: "study", 3: "stairs"', says: 'in the kitchen finds the page at its stop' },
      { breaks: "the page's stars stay out", file: 'assets/js/scene/home/play/whole.js', find: 'stars.geometry.setDrawRange(0, Infinity); shows(false);', replace: 'shows(false);', says: 'does not get its scene back' },
      { breaks: 'the key for forward does nothing', file: 'assets/js/scene/home/play/play.js', find: 'KEYS = { KeyW: [1, 0],', replace: 'KEYS = { KeyW: [0, 0],', says: 'and she does not go' },
      { breaks: 'a key that is still down counts as a new wish', file: 'assets/js/scene/home/play/play.js', find: 'asked = presses === null ? null : { way: presses, paws };', replace: 'asked = null;', says: 'with the key for walking still down' },
      { breaks: 'the page keeps the daylight of the game', file: 'assets/js/scene/home/play/play.js', find: 'for (const { value, from: a } of daylight)', replace: 'for (const { value, from: a } of [])', says: 'does not get its colours back' },
      { breaks: 'the button keeps the keyboard after a click', file: 'assets/js/scene/home/handover.js', find: 'if (!detail) button.focus(', replace: 'button.focus(', says: 'has the keyboard when she is given back' },
      { breaks: 'the drawn cat of the theme sits over the game', file: 'assets/css/home-play.css', find: ', .life-bursts, .cassie-peek)', replace: ', .life-bursts)', says: 'cassie-peek' },
      { breaks: 'another window in front, and she walks on by herself', file: 'assets/js/scene/home/play/play.js', find: 'on(window, "blur", () => { if (!touch) pause(); });', replace: '', says: 'puts another window in front' },
      { breaks: 'Esc ends the game at once', file: 'assets/js/scene/home/play/play.js', find: 'if (api.paused) finish(); else pause();', replace: 'finish();', says: 'Esc does not pause' },
      { breaks: 'her eyes follow the place under her nose in a fall', file: 'assets/js/scene/home/play/play.js', find: 'const [to, down] = looksDown(me);', replace: 'out.set(me.ahead[0], me.ahead[1] + 0.1, me.ahead[2]); if (out.x < 1e9) return; const [to, down] = looksDown(me);', says: 'back and forth' },
      { breaks: 'more hairs are put on while nothing combs them', file: 'assets/js/scene/home/cat.js', find: '.then((more) => { thick = more; })', replace: '.then((more) => { coat.fill(more); thicker = false; })', says: 'sees her without any until the game goes on' },
      { breaks: 'her shade and her hairs are not made anew after the graphics card was away', file: 'assets/js/scene/home/cat.js', find: '.then(() => { if (mesh.visible) films(); })', replace: '', says: 'are not what they were' },
      { breaks: 'the light is not handed over again after the graphics card was away', file: 'assets/js/scene/home/house.js', find: 'screen.addEventListener("webglcontextrestored", again);', replace: 'screen.addEventListener("webglcontextrestored", () => { light.sourceTexture = null; });', says: 'does not come back within' },
      { breaks: 'every click of her paw throws stars', file: 'assets/css/home-play.css', find: ', .life-bursts, .cassie-peek)', replace: ', .cassie-peek)', says: 'life-bursts' },
      { breaks: 'the light of the screens is made and never fetched', file: 'assets/js/scene/home/play/whole.js', find: 'lightsOf(fetched, own,', replace: 'lightsOf((name) => fetched(name.replace("screens", "sun")), own,', says: 'never fetches it' },
      { breaks: 'E while her paw is at work: both go on at once, and the game stands still', file: 'assets/js/scene/home/play/swat.js', find: 'if (t) me.watches = seen.copy(t.at); const turn', replace: 'if (t) me.watches.copy(t.at); const turn', also: [{ file: 'assets/js/scene/home/play/swat.js', find: 'if (me.watches === seen) me.watches = null; }', replace: 'me.watches = null; }' }, { file: 'assets/js/scene/home/play/play.js', find: 'if (!what.types) swat.end(); ', replace: '' }], says: 'and she does not drink' }
    ] },
  { run: checkHomeMotionOff, served: true, guarantees: "The home page's house moves by default and stands still under OS reduced motion or Motion Off.",
    fault: { breaks: 'the house does not hear the Motion menu', file: 'assets/js/scene/home/tour.js', find: 'document.body.dataset.motion !== "off"', replace: 'true', says: 'keeps moving' } },
  { run: checkHomeWordsRead, served: true, guarantees: "In every theme, every line of the home page's words meets WCAG AA contrast against the house behind it, as each stop is reached and as it is left, and on a phone's first screen.",
    fault: [
      { breaks: 'nothing darkens the page behind the words on the left', file: 'assets/css/home-house.css', find: '.home-shade::before { opacity: calc(var(--left, 0) * var(--thick, 1));', replace: '.home-shade::before { opacity: 0;', says: 'where the house behind it is worst' },
      { breaks: "nothing darkens the picture's foot on a phone", file: 'assets/css/home-house.css', find: '.home-shade::before { opacity: 1; background: linear-gradient(0deg,', replace: '.home-shade::before { opacity: 0; background: linear-gradient(0deg,', says: 'on a phone reads at' }
    ] },
  { run: checkThemeContrast, served: true, guarantees: "In every theme, text on the four main pages meets WCAG AA contrast against the pixels actually behind it.",
    fault: { breaks: 'Light mode writes its paragraphs in pale grey', file: 'assets/css/portfolio-v2.css', find: 'body[data-theme="light"] {', replace: 'body[data-theme="light"] main p { color: #cccccc !important; }\nbody[data-theme="light"] {', says: 'In the light theme, ' } },
  { run: checkKeyboardAndAssistive, served: true, guarantees: "Visitors get a visible focus ring in every theme, spoken labels, reduced motion without script, and comment errors saying what to do.",
    fault: [
      { breaks: 'the menu no longer tells a screen reader which page is open', file: 'assets/js/portfolio-v2.js', find: 'link.setAttribute("aria-current", "page");', replace: '', says: 'marks the current page for the eye but not for a screen reader' },
      { breaks: 'a link of the menu shrinks to nothing once the header is scrolled, with the keyboard on it', file: 'assets/css/portfolio-v2.css', find: '\n.site-header {', replace: '\n.site-header.is-scrolled .nav-links a[href="cv.html"] { display: inline-block; width: 0 !important; padding: 0 !important; overflow: hidden; }\n.site-header {', says: 'cannot be seen: what it goes round is 0.0px wide' }
    ] },
  { run: checkCommentsAndSignInSurviveFaults, served: true, guarantees: "A comment still sends, once, when the browser refuses storage or the library failed to load once, and the admin sign-in works before the health rows settle.",
    fault: [
      { breaks: 'a comment saved in a browser that refuses storage is reported as not sent', file: 'assets/js/comments.js', find: 'rememberPostTime();', replace: 'localStorage.setItem(localPrefix + "last-post", String(Date.now()));', says: 'a comment that was saved was answered with' },
      { breaks: 'the admin page wipes out the answer to Send magic link when it finishes opening', file: 'assets/js/admin.js', find: 'if (!opening || !linkRequested) ', replace: '', says: 'asked for 1 links and answered "Sign in with' }
    ] },
  { run: checkVisitCounting, served: true, guarantees: "The visitor counter stays silent for local previews and automated browsers, yet tries to record a real visitor on the published host, with or without storage.",
    fault: { breaks: 'the visitor counter counts visits to a local preview', file: 'assets/js/site-config.js', find: 'visitorProofHost: "abdullah-mehtab.github.io"', replace: 'visitorProofHost: "127.0.0.1"', says: 'the visitor counter tried to record a visit' } },
];

function checksToRun() {
  const only = [...args].find((arg) => arg.startsWith('--only='));
  if (!only) return shareOfChecks();
  const plain = (name) => name.toLowerCase().replace(/^check/, '');
  const asked = only.slice('--only='.length).split(',').map((name) => name.trim()).filter(Boolean);
  const unknown = asked.filter((name) => !CHECKS.some((check) => plain(check.run.name) === plain(name)));
  // A name that matches nothing must not turn into a run that checks nothing.
  if (asked.length === 0 || unknown.length > 0) {
    console.error(asked.length === 0 ? '--only needs at least one check name.' : `No check is named ${unknown.join(', ')}.`);
    console.error('Run "node tools/check-site.mjs --list" to see the names.');
    process.exit(2);
  }
  return CHECKS.filter((check) => asked.some((name) => plain(check.run.name) === plain(name)));
}

// All checks, or the share of them that CHECK_SITE_SHARE names: 0/3 is the first of three. The workflow gives each of its machines one, because
// GitHub stops a job after six hours and its machines paint every film on their processor. Every third check and not a third of the list,
// because the long ones stand next to each other in it. Not for a run of checks asked for by name, which a lane of a run is as well.
function shareOfChecks() {
  const asked = process.env.CHECK_SITE_SHARE;
  if (!asked) return CHECKS;
  const [, share, shares] = /^(\d+)\/(\d+)$/.exec(asked)?.map(Number) ?? [];
  if (!(share < shares)) {
    console.error(`CHECK_SITE_SHARE takes a share and how many there are, counted from nought, such as 0/3. It was given "${asked}".`);
    process.exit(2);
  }
  return CHECKS.filter((_, i) => i % shares === share);
}

const faultsOf = ({ fault }) => (fault ? [fault].flat() : []);

// Runs each check in a process of its own: on the site as it is, where it must pass, and against
// each of its faults, where it must fail and say the fault's words. A check that still passes on a
// broken site is not a check, and a check with no fault has not been shown to be one.
function proveChecksFail(selected) {
  const self = fileURLToPath(import.meta.url);
  const run = (flag) => spawnSync(process.execPath, [self, flag], { encoding: 'utf8' });
  const shown = (result) => `${result.stdout}\n${result.stderr}`.trim().split('\n').slice(0, 8).join('\n');
  let wrong = 0;
  for (const check of selected) {
    const name = check.run.name;
    const faults = faultsOf(check);
    if (faults.length === 0) {
      wrong += 1;
      console.log(`${name}: NOT PROVEN, no fault is written for it`);
      continue;
    }
    const clean = run(`--only=${name}`);
    if (clean.status !== 0) {
      wrong += 1;
      console.log(`${name}: FAILS on the site as it is, so its fault proves nothing\n${shown(clean)}`);
      continue;
    }
    let missed = 0;
    for (const [i, fault] of faults.entries()) {
      const broken = run(`--fault=${name}:${i + 1}`);
      const caught = broken.status === 1 && `${broken.stdout}\n${broken.stderr}`.includes(fault.says);
      console.log(`${name}: ${caught ? 'caught' : 'NOT CAUGHT'} (${fault.breaks})`);
      if (!caught) {
        missed += 1;
        console.log(shown(broken));
      }
    }
    if (missed) wrong += 1;
  }
  console.log(wrong
    ? `${wrong} of ${selected.length} checks are not proven.`
    : `All ${selected.length} checks pass on the site as it is and fail on every fault planted for them.`);
  return wrong ? 1 : 0;
}

// The one check --fault names, with its fault planted.
async function checkAgainstFault() {
  const flag = [...args].find((arg) => arg.startsWith('--fault='));
  if (!flag) return null;
  const [name, which = '1'] = flag.slice('--fault='.length).split(':');
  const check = CHECKS.find((candidate) => candidate.run.name === name);
  const fault = check && faultsOf(check)[Number(which) - 1];
  if (!fault) {
    console.error(check ? `${name} has ${faultsOf(check).length} faults written for it, and number ${which} was asked for.` : `No check is named ${name}.`);
    process.exit(2);
  }
  try {
    await plantFault(fault);
  } catch (error) {
    console.error(error.message);
    process.exit(2);
  }
  return [check];
}

// How many browser checks run at once.
//
// The browser checks do not share anything: each starts its own browser and reads its own pages. One after another they take an
// hour, and for most of it the machine waits on frames and timers: measured on 2026-12-19, one run kept a fifth of one
// processor thread busy on a twelve thread machine. Four at once finished the same 53 checks in 968 seconds against 3,654, all
// passing, each lane about 4% slower than it ran alone.
//
// So, unless --lanes says otherwise: one lane for every three processor threads, four at most. That is four on the machine those
// numbers come from and one, which is the run as it always was, on a four thread machine such as GitHub's. Nothing has been
// measured there, so nothing changes there until it is, by giving --lanes a number in the workflow.
function lanesToUse() {
  const asked = [...args].find((arg) => arg.startsWith('--lanes='));
  if (!asked) return Math.max(1, Math.min(4, Math.floor(availableParallelism() / 3)));
  const lanes = Number(asked.slice('--lanes='.length));
  if (!Number.isInteger(lanes) || lanes < 1) {
    console.error(`--lanes takes a whole number of one or more, and was given "${asked.slice('--lanes='.length)}".`);
    process.exit(2);
  }
  return lanes;
}

// Said as each check ends: its time, its name and what it found. So a run that is cut short has still said how far it got, where its time
// went and what was wrong. On 2026-12-24 GitHub stopped one after six hours, and its log held nothing but the command.
function sayEnded(name, started, found) {
  if (args.has('--lane-report')) return;
  console.log(`${((Date.now() - started) / 1000).toFixed(1).padStart(7)}s  ${name}${found.length > 0 ? `, ${found.length} issue(s)` : ''}`);
  for (const issue of found) console.log(`          - ${issue}`);
}

// The line a check run in a lane hands its results back on.
const LANE_REPORT = '##lane-report ';

// Runs each of these checks in a process of its own, a few at a time, and folds what each found into this run's own warnings,
// failures and timings, in the order the checks are listed, so the report reads the same however they happened to finish.
async function runChecksInLanes(checks, lanes, timings) {
  const reports = new Map();
  const waiting = [...checks];
  const runOne = (check) => new Promise((done) => {
    const name = check.run.name;
    const started = Date.now();
    const child = spawn(process.execPath, [fileURLToPath(import.meta.url), `--only=${name}`, '--lane-report', ...(args.has('--timings') ? ['--timings'] : [])], { env: process.env });
    let output = '';
    let settled = false;
    const finish = (report) => {
      if (settled) return;
      settled = true;
      reports.set(check, report);
      sayEnded(name, started, report.failures);
      done();
    };
    child.stdout.on('data', (chunk) => { output += chunk; });
    child.stderr.on('data', (chunk) => { output += chunk; });
    child.on('error', (error) => finish({ warnings: [], timings: [], failures: [`${name} could not be started in a lane, so what it guards was not measured: ${error.message}`] }));
    child.on('close', (code) => {
      const line = output.split(/\r?\n/).find((candidate) => candidate.startsWith(LANE_REPORT));
      let report = null;
      try {
        report = line ? JSON.parse(line.slice(LANE_REPORT.length)) : null;
      } catch {
        report = null;
      }
      // A lane that ends without its report has measured nothing that can be trusted, whatever its exit code says.
      finish(report || { warnings: [], timings: [], failures: [`${name} ended in its lane with exit code ${code} and no report, so what it guards was not measured: ${output.trim().split(/\r?\n/).slice(-4).join(' | ') || 'it printed nothing'}`] });
    });
  });
  await Promise.all(Array.from({ length: Math.min(lanes, waiting.length) }, async () => {
    while (waiting.length > 0) await runOne(waiting.shift());
  }));
  for (const check of checks) {
    const report = reports.get(check);
    warnings.push(...report.warnings);
    failures.push(...report.failures);
    timings.push(...report.timings);
  }
}

async function main() {
  const runStarted = Date.now();
  if (args.has('--list')) {
    const listed = checksToRun();
    for (const check of listed) console.log(`${check.run.name}\n    ${check.guarantees}`);
    console.log(`${listed.length} checks.`);
    return;
  }
  if (args.has('--prove')) process.exit(proveChecksFail(checksToRun()));

  const selected = await checkAgainstFault() || checksToRun();
  // Every served check but the route test drives a browser, and so do the screenshots. Without
  // one, none of what they guard can be measured: that is a failure of the gate, not a pass.
  // The checks that need no browser still run, so their results are not lost with it.
  const drivesBrowser = (check) => check.served && check.run !== smokeTestRoutes;
  const haveBrowser = Boolean(findChromeExecutable());
  const unmeasured = selected.filter(drivesBrowser).length;
  if (!haveBrowser && (unmeasured > 0 || args.has('--screenshots'))) {
    const named = process.env.CHROME_PATH;
    failures.push(`${named ? `CHROME_PATH names a file that does not exist (${named})` : 'No test browser was found'}, so ${unmeasured} of the ${selected.length} checks asked for could not run and nothing they guard was measured. Set CHROME_PATH to chrome-headless-shell or another Chrome kept for testing, and run again.`);
  }
  // A check run against a planted fault holds the fault in this process, and a lane is already one check: both run here.
  const lanes = args.has('--lane-report') || [...args].some((arg) => arg.startsWith('--fault=')) ? 1 : lanesToUse();
  const browserChecks = haveBrowser ? selected.filter(drivesBrowser) : [];
  const inLanes = lanes > 1 && browserChecks.length > 1 ? browserChecks : [];
  let site = null;
  const timings = [];
  try {
    for (const check of selected) {
      if (inLanes.includes(check)) continue;
      if (drivesBrowser(check) && !haveBrowser) continue;
      if (check.served && !site) site = await startStaticServer();
      // A check that stops with an error has measured nothing, which is a failure of that check and
      // is said as one. It used to end the whole run: on GitHub's machine on 2026-12-17 one wait in
      // checkFilmJumpLanding timed out after 87 minutes, and everything the checks before it had
      // found was thrown away with the stack trace.
      const before = { ...spent };
      const foundBefore = failures.length;
      const started = Date.now();
      try {
        await (check.served ? check.run(site.baseUrl) : check.run());
      } catch (error) {
        failures.push(`${check.run.name} stopped with an error before it finished, so what it guards was not measured: ${String(error && error.stack || error).split('\n').slice(0, 6).join(' | ')}`);
      }
      timings.push({ name: check.run.name, ms: Date.now() - started, ...Object.fromEntries(Object.keys(spent).map((key) => [key, spent[key] - before[key]])) });
      sayEnded(check.run.name, started, failures.slice(foundBefore));
    }
    if (inLanes.length > 0) await runChecksInLanes(inLanes, lanes, timings);
    if (args.has('--screenshots') && haveBrowser) {
      if (!site) site = await startStaticServer();
      await captureScreenshots(site.baseUrl);
    }
  } finally {
    if (site) await new Promise((resolveClose) => site.server.close(resolveClose));
  }

  if (args.has('--lane-report')) {
    console.log(LANE_REPORT + JSON.stringify({ warnings, failures, timings }));
    process.exit(failures.length > 0 ? 1 : 0);
  }

  for (const warning of warnings) {
    console.warn(`Warning: ${warning}`);
  }

  if (args.has('--timings')) {
    const seconds = (ms) => (ms / 1000).toFixed(1).padStart(7);
    const total = timings.reduce((sum, row) => sum + row.ms, 0);
    console.log('Time by check, longest first. Seconds, and how many: browsers started, pages loaded, pictures taken.');
    console.log('The rest column is what is left: scrolling, waiting for frames, waits the check asks for, and measuring.');
    console.log(`${'check'.padEnd(34)}${'total'.padStart(8)}${'share'.padStart(7)}${'browsers'.padStart(10)}${'start s'.padStart(8)}${'pages'.padStart(7)}${'load s'.padStart(8)}${'scene s'.padStart(8)}${'shots'.padStart(7)}${'shot s'.padStart(8)}${'rest s'.padStart(8)}`);
    for (const row of [...timings].sort((a, b) => b.ms - a.ms)) {
      const rest = row.ms - row.launchMs - row.loadMs - row.sceneWaitMs - row.shotMs;
      console.log(`${row.name.padEnd(34)}${seconds(row.ms).padStart(8)}${((row.ms / Math.max(1, total)) * 100).toFixed(1).padStart(6)}%${String(row.launches).padStart(10)}${seconds(row.launchMs).padStart(8)}${String(row.loads).padStart(7)}${seconds(row.loadMs).padStart(8)}${seconds(row.sceneWaitMs).padStart(8)}${String(row.shots).padStart(7)}${seconds(row.shotMs).padStart(8)}${seconds(rest).padStart(8)}`);
    }
    console.log(`${'all checks'.padEnd(34)}${seconds(total).padStart(8)}`);
    console.log(`${`on the clock, ${inLanes.length > 0 ? `${lanes} at once` : 'one at a time'}`.padEnd(34)}${seconds(Date.now() - runStarted).padStart(8)}`);
  }

  if (failures.length > 0) {
    console.error(`Site check failed with ${failures.length} issue(s):`);
    for (const failure of failures) console.error(`- ${failure}`);
    process.exit(1);
  }

  if (selected.length < CHECKS.length) {
    console.log(`Passed ${selected.length} of ${CHECKS.length} checks: ${selected.map((check) => check.run.name).join(', ')}. The other ${CHECKS.length - selected.length} did not run, so this is not a site check.`);
    return;
  }

  console.log(`Site check passed: ${protectedRoutes.length} protected routes, ${requiredFiles.length} runtime files, and local static references verified.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

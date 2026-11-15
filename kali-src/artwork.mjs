// ABOUTME: Makes /kali's artwork from Kali's own sources (kali-wallpapers, kali-themes, GPL-3.0+): the 2026 wallpapers and GRUB's
// ABOUTME: background without the dragon and KALI wordmark, and xfwm4's title bar buttons. Run: node kali-src/artwork.mjs (CHROME_PATH).
//
// The sources are fetched from pinned commits and checked against their SHA-256, so a run always makes the same
// images from the same files. Each wallpaper is the SVG drawn in a headless browser with the logo's groups hidden, as
// Kali's EULA asks of modified copies; nothing else is changed. kali-cubes is the desktop's default (kali-themes
// share/backgrounds/kali-16x9/default) and kali-cubes2 the login screen's, as Kali 2026 shows them. The title bar
// buttons are drawn one shape at a time from Kali-Dark's xfwm4 sheet, as kali-themes' own Makefile exports them
// (inkscape --export-id-only), at twice their size for sharp edges.
import { mkdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const here = dirname(fileURLToPath(import.meta.url));
// kali-wallpapers at "Update changelog for 2026.3.0", and kali-themes of 2026-11-04.
const WALLPAPERS = "https://gitlab.com/kalilinux/packages/kali-wallpapers/-/raw/903dfe1d797f8fb82245c536c652e6e5ad7d2fa1";
const THEMES = "https://gitlab.com/kalilinux/packages/kali-themes/-/raw/34f0dcdd17dd3890911815181dedbde7331014ae";
const BACKGROUNDS = [
  { url: `${WALLPAPERS}/src/kali-cubes.svg`, sha256: "9fc06f38e5e0f7c8b839c00e1ac1150a42e017b79af6fade103fead8a988a8e8", logo: ["g38", "g1160"], name: "kali-cubes.jpg" },
  { url: `${WALLPAPERS}/src/kali-cubes2.svg`, sha256: "9592b06e5a32f5bc71b5917aba40567082a972ace728033b98077083f5a72409", logo: ["layer1-8"], name: "kali-cubes2.jpg" },
  // GRUB's: the blurred cubes and the frosted panel the menu sits on (share/grub/themes/kali/grub-16x9.png); g18 is
  // the dragon beside the panel, path1-5 and path2-3 the wordmark above it.
  { url: `${THEMES}/src/boot-menu/grub-16x9.svg`, sha256: "5a71a5841b6c2f0cc654682179072548a15660efc3e6d4f17901249c64e5b925", logo: ["g18", "path1-5", "path2-3"], name: "grub-16x9.jpg" },
];
const BUTTONS = {
  url: `${THEMES}/src/themes/Kali/assets-renderer/xfwm4/assets-dark.svg`,
  sha256: "c85f7623c9ab5cb089e872b501e1a288a40ca118f31518c6a8e1c99953004a9f",
  ids: ["close", "maximize", "hide"].flatMap((b) => ["active", "prelight", "pressed", "inactive"].map((s) => `${b}-${s}`)),
};

async function fetchPinned({ url, sha256 }) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const sha = createHash("sha256").update(bytes).digest("hex");
  if (sha !== sha256) throw new Error(`${url.split("/").pop()} is not the pinned file (SHA-256 ${sha})`);
  return bytes.toString("utf8");
}

const chrome = process.env.CHROME_PATH;
if (!chrome) {
  console.error("Set CHROME_PATH to Chrome or chrome-headless-shell.");
  process.exit(2);
}
const browser = await puppeteer.launch({ executablePath: chrome, headless: true,
  userDataDir: resolve(here, "../.claude-tools/artwork-profile"), defaultViewport: { width: 1920, height: 1080 } });
try {
  const page = await browser.newPage();
  const backgrounds = resolve(here, "../kali/backgrounds");
  mkdirSync(backgrounds, { recursive: true });
  for (const source of BACKGROUNDS) {
    const file = source.url.split("/").pop();
    const text = await fetchPinned(source);
    // The logo's groups must exist, or the image would ship with the logo still in it.
    for (const id of source.logo) if (!text.includes(`id="${id}"`)) throw new Error(`${file} has no group ${id}`);
    const hide = source.logo.map((id) => `#${id}{display:none}`).join("");
    await page.setContent(`<!doctype html><style>html,body{margin:0}svg{display:block;width:100vw;height:100vh}${hide}</style>${text}`,
      { waitUntil: "load", timeout: 0 });
    const jpeg = await page.screenshot({ type: "jpeg", quality: 86 });
    writeFileSync(resolve(backgrounds, source.name), jpeg);
    console.log(`${source.name}: ${(jpeg.length / 1024).toFixed(0)} KiB, from ${file} without ${source.logo.join(", ")}`);
  }

  const xfwm4 = resolve(here, "../kali/xfwm4");
  mkdirSync(xfwm4, { recursive: true });
  const sheet = await fetchPinned(BUTTONS);
  await page.setViewport({ width: 1080, height: 2200, deviceScaleFactor: 2 });
  for (const id of BUTTONS.ids) {
    if (!sheet.includes(`id="${id}"`)) throw new Error(`assets-dark.svg has no ${id}`);
    // Only this shape is drawn, at one CSS pixel per SVG unit as Inkscape exports at 96 dpi; the screenshot at twice
    // the pixels is its @2 image.
    await page.setContent(`<!doctype html><style>html,body{margin:0;background:transparent}svg{display:block}
      svg *{visibility:hidden} #${id}, #${id} *{visibility:visible}</style>${sheet}`, { waitUntil: "load" });
    const box = await page.evaluate((shape) => {
      const svg = document.querySelector("svg");
      const [, , w, h] = svg.getAttribute("viewBox").split(/\s+/).map(Number);
      svg.setAttribute("width", w);
      svg.setAttribute("height", h);
      const r = document.getElementById(shape).getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    }, id);
    const png = await page.screenshot({ clip: box, omitBackground: true });
    writeFileSync(resolve(xfwm4, `${id}.png`), png);
    console.log(`xfwm4/${id}.png: ${box.width.toFixed(1)} x ${box.height.toFixed(1)}`);
  }
} finally {
  await browser.close();
}

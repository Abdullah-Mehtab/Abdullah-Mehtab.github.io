// ABOUTME: Shapes the Urdu words for the shop boards and walls of the street (play/pieces.py) in Nastaliq, as such boards are written, and hands their outlines to words.py, which makes them into play/urdu.json.
// ABOUTME: Usage: HARFBUZZ=<where the package harfbuzzjs lies> node words.mjs <font.ttf> <out.json>. The font is Noto Nastaliq Urdu (SIL Open Font License). Neither is part of this repository, and both are needed again only when a word is added.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const hb = await import(pathToFileURL(`${process.env.HARFBUZZ}/dist/index.mjs`).href);

// What each key stands for. Every one of them is a trade or a plain request, never the name of a shop. Which of the three for a shop is painted stands in play/pieces.py (DRAWN).
const WORDS = {
  TAILORS: 'ٹیلرز', TAILOR: 'درزی', 'MASTER TAILORS': 'ماسٹر ٹیلرز',
  'GROCERY STORE': 'کریانہ سٹور', 'GENERAL STORE': 'جنرل سٹور', 'GROCERY MERCHANT': 'کریانہ مرچنٹ',
  'CLOTH HOUSE': 'کلاتھ ہاؤس', CLOTH: 'کپڑا', SHAWLS: 'شالیں',
  'BOOK DEPOT': 'بک ڈپو', 'HOUSE OF BOOKS': 'کتاب گھر', BOOKS: 'کتابیں',
  BAKERY: 'بیکری', BAKERS: 'بیکرز', 'NAAN SHOP': 'نان شاپ',
  'TEA STALL': 'ٹی سٹال', TEA: 'چائے', 'TEA HOUSE': 'چائے خانہ',
  'NO PARKING': 'گاڑی کھڑی کرنا منع ہے', 'NO POSTERS': 'اشتہار لگانا منع ہے', 'NO RUBBISH': 'یہاں کوڑا پھینکنا منع ہے', 'TO LET': 'کرایہ کے لیے خالی ہے',
  SUGAR: 'چینی', SALT: 'نمک', MATCHES: 'ماچس', SOAP: 'صابن'
};
const [, , file, out] = process.argv, font = new hb.Font(new hb.Face(new hb.Blob(readFileSync(file)))), EM = font.face?.upem ?? 1000;

// An outline as SVG writes it, turned into corners: every curve in so many steps.
function corners(path, dx, dy, steps = 6) {
  const loops = []; let loop = null, x = 0, y = 0; for (const [, c, rest] of path.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
    const n = (rest.match(/-?\d*\.?\d+/g) || []).map(Number); if (c === 'M') { loop = [[n[0] + dx, n[1] + dy]]; loops.push(loop); [x, y] = n; } else if (c === 'L') { loop.push([n[0] + dx, n[1] + dy]); [x, y] = n; }
    else if (c === 'Q') { for (let i = 1; i <= steps; i += 1) { const t = i / steps, u = 1 - t; loop.push([u * u * x + 2 * u * t * n[0] + t * t * n[2] + dx, u * u * y + 2 * u * t * n[1] + t * t * n[3] + dy]); } x = n[2]; y = n[3]; }
    else if (c === 'C') { for (let i = 1; i <= steps; i += 1) { const t = i / steps, u = 1 - t; loop.push([u ** 3 * x + 3 * u * u * t * n[0] + 3 * u * t * t * n[2] + t ** 3 * n[4] + dx, u ** 3 * y + 3 * u * u * t * n[1] + 3 * u * t * t * n[3] + t ** 3 * n[5] + dy]); } x = n[4]; y = n[5]; }
  } return loops;
}
const all = {}; for (const [english, urdu] of Object.entries(WORDS)) {
  const buffer = new hb.Buffer(); buffer.addText(urdu); buffer.setDirection(hb.Direction.RTL); buffer.setScript('Arab'); buffer.setLanguage('ur'); hb.shape(font, buffer); const infos = buffer.getGlyphInfos(), places = buffer.getGlyphPositions(); let x = 0, y = 0; const glyphs = [];
  // A glyph number of 0 is the empty box for a letter the font does not have: then the word would be wrong, so nothing is written.
  for (const [i, { codepoint: id }] of infos.entries()) { if (id === 0) throw new Error(`${english}: the font has no shape for a letter of it`); const p = places[i], loops = corners(font.glyphToPath(id), x + p.xOffset, y + p.yOffset); if (loops.length) glyphs.push(loops); x += p.xAdvance; y += p.yAdvance; }
  all[english] = { urdu, em: EM, glyphs };
}
writeFileSync(out, JSON.stringify(all)); console.log(`${Object.keys(all).length} words, ${EM} units to the em`);

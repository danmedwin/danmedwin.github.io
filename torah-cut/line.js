// The optional small line at the bottom of the page: a name, the date and the portion, in English or Hebrew.
import { loadFont } from './lettering.js?v=7';
import { guardName } from './text.js?v=7';

export const LINE = { min: 2, max: 4, start: 2.2 };            // letter height in mm
const WIDE = 58;                                               // the widest a line may be, clear of the rolls
const FOOT = 4.6;                                              // from the page's bottom edge up to the last line's letters
const HEBREW = 0.92, PITCH = 1.6;                              // Hebrew next to English capitals; space from line to line

// Splits a line into Hebrew and English runs and puts them in the order they are seen, left to right.
const HEB = '\\u0591-\\u05ea\\u05f3\\u05f4';
const RUNS = new RegExp(`[${HEB}]+(?:[ ]+[${HEB}]+)*|[\\s·,:()]+|[^\\s·,:()${HEB}]+(?:[ :]+[^\\s·,:()${HEB}]+)*`, 'g');
const isHebrew = t => /[\u05d0-\u05ea]/.test(t);
export function runs(line, elohim) {
  const text = line.normalize('NFC').replace(/[\u200c-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ')
    .replace(/([\u0591-\u05ea])['\u2019]/g, '$1\u05f3').replace(/([\u0591-\u05ea])["\u201d]/g, '$1\u05f4').replace(/([\u0591-\u05ea])-(?=[\u05d0-\u05ea])/g, '$1\u05be');
  // The base direction comes from the first letter, for the whole line and for each part of it.
  const rightToLeft = t => isHebrew(t.match(/[\u05d0-\u05ea]|\p{Script=Latin}/u)?.[0] || '');
  const parts = text.split(' · ').map(p => ordered(p, rightToLeft(p), elohim));
  if (rightToLeft(text)) parts.reverse();
  return parts.flatMap((p, i) => i ? [{ hebrew: false, t: ' · ' }, ...p] : p);
}
// One part, such as "Genesis 1:1\u20135" or its Hebrew. Neighbors that read the same way stay together, along with
// the punctuation between them, so chapter and verse keep their order whichever way the rest of the line reads.
const MARKS = /^[\s·,:()\u2013-]+$/, TURN = { '(': ')', ')': '(' };
function ordered(part, base, elohim) {
  const list = (part.match(RUNS) || []).map(t => ({ t, rtl: MARKS.test(t) ? null : isHebrew(t) }));
  const near = (i, step) => { while (list[i] && list[i].rtl === null) i += step; return list[i] ? list[i].rtl : base; };
  const groups = [];
  list.forEach((r, i) => {
    const before = near(i, -1), rtl = r.rtl ?? (before === near(i, 1) ? before : base);
    const run = r.rtl ? { hebrew: true, t: r.t.split(' ').map(w => guardName(w, elohim)).join(' ') }
      : { hebrew: false, t: r.rtl === null && rtl ? [...r.t].reverse().map(c => TURN[c] || c).join('') : r.t };
    if (groups.at(-1)?.rtl === rtl) groups.at(-1).runs.push(run); else groups.push({ rtl, runs: [run] });
  });
  if (base) groups.reverse();
  return groups.flatMap(g => g.rtl ? g.runs.reverse() : g.runs);
}

function measure(fonts, line, elohim) {
  const row = { parts: [], x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  let x = 0;
  for (const { hebrew, t } of runs(line, elohim)) {
    const font = hebrew ? fonts.hebrew : fonts.latin, k = hebrew ? HEBREW : 1;
    const missing = [...t].find(c => font.shape(c).glyphs.some(g => g.id === 0));
    if (missing) return { missing };
    const word = font.word(t);
    for (const g of word.glyphs) for (const { p } of font.outline(g.id)) for (let j = 0; j < p.length; j += 2) {
      const px = x + (g.x + p[j]) / font.unit * k, py = -(g.y + p[j + 1]) / font.unit * k;
      row.x0 = Math.min(row.x0, px); row.x1 = Math.max(row.x1, px); row.y0 = Math.min(row.y0, py); row.y1 = Math.max(row.y1, py);
    }
    row.parts.push({ font, t, k, x });
    x += word.w * k;
  }
  row.w = row.x1 - row.x0;                                     // width at letter height 1
  return row;
}

// Lays out the parts as one line, or two if they need it. parts: texts, or [text, shorter text] for when there isn't room.
// centre is the middle of the page and bottom its lower edge. The result says how far up the lines reach (top).
export async function layLine(parts, h, elohim, centre, bottom) {
  const [latin, hebrew] = await Promise.all([loadFont('FrankRuhlLibre-Bold-latin.ttf', true), loadFont('FrankRuhlLibre-Bold-hebrew.ttf')]);
  const ways = [];
  for (const lines of [1, 2]) for (const short of [0, 1]) {
    const list = parts.filter(Boolean).map(p => Array.isArray(p) ? p[short] : p);
    if (!list.length) return { paths: [], top: bottom, size: h, most: 0 };
    const cuts = lines === 1 ? [[list]] : list.slice(1).map((_, i) => [list.slice(0, i + 1), list.slice(i + 1)]);
    const tried = cuts.map(rows => rows.map(r => measure({ latin, hebrew }, r.join(' · '), elohim)));
    for (const rows of tried) {
      const missing = rows.find(r => r.missing)?.missing;
      if (missing) return { paths: [], top: bottom, size: h, most: 0, missing };
    }
    // Of the ways to split into two lines, the evenest is the one whose longer line is shortest.
    const best = tried.map(rows => ({ rows, fits: WIDE / Math.max(...rows.map(r => r.w)) })).sort((a, b) => b.fits - a.fits)[0];
    if (best) ways.push(best);
  }
  const most = Math.min(LINE.max, Math.max(...ways.map(w => w.fits)));
  const size = Math.min(h, most), { rows } = ways.find(w => w.fits >= size - 1e-6);
  const base = i => bottom - FOOT - (rows.length - 1 - i) * PITCH * size;
  return {
    paths: rows.map((r, i) => r.parts.map(p => p.font.path(p.t, size * p.k, centre - (r.x0 + r.x1) / 2 * size + p.x * size, base(i))).join('')),
    top: base(0) - size, size, most: Math.floor(most * 10 + 1e-6) / 10,
  };
}

// ---- Dates ----
const MONTHS = { Tishri: 'תשרי', Heshvan: 'חשוון', Kislev: 'כסלו', Tevet: 'טבת', Shevat: 'שבט', Adar: 'אדר', 'Adar I': 'אדר א׳', 'Adar II': 'אדר ב׳',
  Nisan: 'ניסן', Iyar: 'אייר', Sivan: 'סיוון', Tamuz: 'תמוז', Av: 'אב', Elul: 'אלול' };
function numeral(n) {
  let s = '';
  for (const [v, c] of [[400, 'ת'], [300, 'ש'], [200, 'ר'], [100, 'ק']]) while (n >= v) { s += c; n -= v; }
  if (n === 15 || n === 16) s += n === 15 ? 'טו' : 'טז';
  else s += ['', ...'יכלמנסעפצ'][Math.floor(n / 10)] + ['', ...'אבגדהוזחט'][n % 10];
  return s.length > 1 ? `${s.slice(0, -1)}\u05f4${s.at(-1)}` : `${s}\u05f3`;
}
// The verses on the page: a and z are [chapter, verse].
const BOOK = { Genesis: 'בראשית', Exodus: 'שמות', Leviticus: 'ויקרא', Numbers: 'במדבר', Deuteronomy: 'דברים' };
const BRIEF = { Genesis: 'Gen', Exodus: 'Ex', Leviticus: 'Lev', Numbers: 'Num', Deuteronomy: 'Deut' };
export function writeVerses(book, a, z, hebrew) {
  const n = hebrew ? v => numeral(v).replace(/[\u05f3\u05f4]/g, '') : String, at = ([c, v]) => `${n(c)}:${n(v)}`;
  const end = String(a) === String(z) ? '' : `\u2013${a[0] === z[0] ? n(z[1]) : at(z)}`;
  return (hebrew ? [BOOK[book], BOOK[book]] : [book, BRIEF[book]]).map(name => `${name} ${at(a)}${end}`);
}
export function writeDate(iso, hebrew) {
  const [y, m, d] = (iso || '').split('-').map(Number);
  if (!y || y < 1900) return '';
  const day = new Date(y, m - 1, d, 12);
  if (!hebrew) return ['long', 'short'].map(month => day.toLocaleDateString('en-US', { year: 'numeric', month, day: 'numeric' }));
  const part = Object.fromEntries(new Intl.DateTimeFormat('en-u-ca-hebrew', { year: 'numeric', month: 'long', day: 'numeric' }).formatToParts(day).map(p => [p.type, p.value]));
  return `${numeral(+part.day)} ב${MONTHS[part.month] || part.month} ${numeral(+part.year % 1000)}`;
}

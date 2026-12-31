// The nameplate that hangs from the front edge of the shelf: its shape, and the lettering on it.
// Sizes come from the mini Torah's design files (make_nameplate_test.py). DRAFT: not yet cut in wood.
import { loadFont } from './lettering.js?v=7';
import { guardName } from './text.js?v=7';

// The red cut line, exactly as in nameplate-blank.svg, with its 1.5 mm margin.
const CUT = 'M1.500 24.660L1.561 25.274L1.743 25.875L2.038 26.428L2.437 26.913L2.922 27.312L3.475 27.607L4.076 27.789L4.690 27.850L62.710 27.850L63.324 27.789L63.925 27.607L64.478 27.312L64.963 26.913L65.362 26.428L65.657 25.875L65.839 25.274L65.900 24.660L65.900 10.640L65.839 10.026L65.657 9.425L65.362 8.872L64.963 8.387L64.478 7.988L63.925 7.693L63.324 7.511L62.710 7.450L54.900 7.450L54.900 4.500L56.900 4.500L56.900 1.500L44.500 1.500L44.500 4.500L46.500 4.500L46.500 7.450L20.900 7.450L20.900 4.500L22.900 4.500L22.900 1.500L10.500 1.500L10.500 4.500L12.500 4.500L12.500 7.450L4.690 7.450L4.076 7.511L3.475 7.693L2.922 7.988L2.437 8.387L2.038 8.872L1.743 9.425L1.561 10.026L1.500 10.640Z';
const MARGIN = 1.5;
export const PLATE = { w: 64.4, h: 26.35, tab: 5.95 };         // the cut line; the panel starts below the tabs
const AREA = { x: 3.2, y: 5.95 + 3.2, w: 58, h: 14 };          // where lettering may go, inside the cut line
const NAME = 5.6, LINE = 2.8, SMALL = 2.3, GAP = 1.7, HEBREW = 0.92;   // letter heights, space between lines, Hebrew next to English capitals

// The outline as path data, with the top left of the cut line at x, y.
export const plateOutline = (x, y) => CUT.replace(/([ML])([\d.]+) ([\d.]+)/g, (_, c, a, b) => `${c}${+(a - MARGIN + x).toFixed(3)} ${+(b - MARGIN + y).toFixed(3)}`);

// Splits a line into Hebrew and English runs and puts them in the order they are seen, left to right.
const HEB = '\\u0591-\\u05ea\\u05f3\\u05f4';
const RUNS = new RegExp(`[${HEB}]+(?:[ ]+[${HEB}]+)*|[\\s·,:()]+|[^\\s·,:()${HEB}]+(?:[ :]+[^\\s·,:()${HEB}]+)*`, 'g');
const isHebrew = t => /[\u05d0-\u05ea]/.test(t);
function runs(line, elohim) {
  const text = line.normalize('NFC').replace(/[\u200c-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ')
    .replace(/([\u0591-\u05ea])['\u2019]/g, '$1\u05f3').replace(/([\u0591-\u05ea])["\u201d]/g, '$1\u05f4').replace(/([\u0591-\u05ea])-(?=[\u05d0-\u05ea])/g, '$1\u05be');
  const list = (text.match(RUNS) || []).map(t => isHebrew(t)
    ? { hebrew: true, t: t.split(' ').map(w => guardName(w, elohim)).join(' ') } : { hebrew: false, t });
  const first = text.match(/[\u05d0-\u05ea]|\p{Script=Latin}/u);
  if (!first || !isHebrew(first[0])) return list;
  const turn = { '(': ')', ')': '(' };
  return list.reverse().map(r => /^[\s·,:()]+$/.test(r.t) ? { ...r, t: [...r.t].reverse().map(c => turn[c] || c).join('') } : r);
}

function measure(fonts, line, h, elohim) {
  const row = { h, parts: [], x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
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
  if (row.x1 > row.x0) row.h = Math.min(h, AREA.w / (row.x1 - row.x0));
  return row;
}

// Lays out the name with the details under it: on one line if that stays readable, otherwise on two.
// Paths have the top left of the cut line at x, y.
export async function layPlate({ name, details }, elohim, x, y) {
  const [latin, hebrew] = await Promise.all([loadFont('FrankRuhlLibre-Bold-latin.ttf', true), loadFont('FrankRuhlLibre-Bold-hebrew.ttf')]);
  const layout = under => {
    const rows = [[name, NAME], ...under.map(t => [t, name ? LINE : NAME * 0.75])].filter(([t]) => t).map(([t, h]) => measure({ latin, hebrew }, t, h, elohim));
    const missing = rows.find(r => r.missing)?.missing;
    if (missing) return { missing };
    const ink = rows.reduce((n, r) => n + (r.y1 - r.y0) * r.h, 0), gap = GAP * Math.max(0, rows.length - 1);
    const fit = Math.min(1, (AREA.h - gap) / ink);
    return { rows, ink, gap, fit, small: Math.min(...rows.map(r => r.h * fit)) };
  };
  // Each detail is a text, or [text, shorter text] for when there isn't room.
  let best = null;
  for (const short of [0, 1]) {
    const rest = details.filter(Boolean).map(d => Array.isArray(d) ? d[short] : d);
    const tries = [rest.length ? [rest.join(' · ')] : [], ...rest.slice(1).map((_, i) => [rest.slice(0, i + 1).join(' · '), rest.slice(i + 1).join(' · ')])];
    for (const t of tries) {
      if (best && (best.missing || best.small >= SMALL)) break;
      const now = layout(t);
      if (!best || now.missing || now.small > best.small) best = now;
    }
  }
  if (best.missing) return { paths: [], missing: best.missing };
  let at = y + AREA.y + (AREA.h - best.ink * best.fit - best.gap) / 2;
  const paths = best.rows.map(r => {
    const h = r.h * best.fit, left = x + AREA.x + AREA.w / 2 - (r.x0 + r.x1) / 2 * h, base = at - r.y0 * h;
    at += (r.y1 - r.y0) * h + GAP;
    return r.parts.map(p => p.font.path(p.t, h * p.k, left + p.x * h, base)).join('');
  });
  return { paths, small: best.small };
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

// The nameplate that hangs from the front edge of the shelf: its shape, and the lettering on it.
// Sizes come from the mini Torah's design files (make_nameplate_test.py). DRAFT: not yet cut in wood.
import { loadFont } from './lettering.js?v=7';
import { guardName } from './text.js?v=7';

// The red cut line, exactly as in nameplate-blank.svg, with its 1.5 mm margin.
const CUT = 'M1.500 24.560L1.561 25.174L1.743 25.775L2.038 26.328L2.437 26.813L2.922 27.212L3.475 27.507L4.076 27.689L4.690 27.750L62.710 27.750L63.324 27.689L63.925 27.507L64.478 27.212L64.963 26.813L65.362 26.328L65.657 25.775L65.839 25.174L65.900 24.560L65.900 7.540L65.839 6.926L65.657 6.325L65.362 5.772L64.963 5.287L64.478 4.888L63.925 4.593L63.324 4.411L62.710 4.350L56.900 4.350L56.900 1.500L44.500 1.500L44.500 4.350L22.900 4.350L22.900 1.500L10.500 1.500L10.500 4.350L4.690 4.350L4.076 4.411L3.475 4.593L2.922 4.888L2.437 5.287L2.038 5.772L1.743 6.325L1.561 6.926L1.500 7.540Z';
const MARGIN = 1.5;
export const PLATE = { w: 64.4, h: 26.25, tab: 2.85 };         // the cut line; the panel starts below the tabs
const AREA = { x: 3.2, y: 2.85 + 3.2, w: 58, h: 17 };          // where lettering may go, inside the cut line
const NAME = 6.4, LINE = 2.9, SMALL = 2.3, GAP = 1.7, HEBREW = 0.92;   // letter heights, space between lines, Hebrew next to English capitals

export const LEAST = { name: 3, rest: 2 };                     // smallest letters someone can choose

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
  row.ink = row.y1 - row.y0; row.wide = AREA.w / (row.x1 - row.x0);        // height at letter size 1, and the size that fills the width
  return row;
}

// Works out the letter sizes. A size someone chose comes first, and the other line makes room for it.
function sizes(top, under, pick) {
  const room = AREA.h - GAP * Math.max(0, under.length - (top ? 0 : 1)), ink = under.reduce((n, r) => n + r.ink, 0);
  const wide = Math.min(...under.map(r => r.wide)), want = pick.rest ?? (top ? LINE : NAME * 0.75);
  let n = top ? Math.min(pick.name ?? NAME, top.wide) : 0, d = under.length ? Math.min(want, wide) : 0;
  const N = top?.ink || 0, least = under.length ? Math.min(LEAST.rest, wide) : 0;
  if (n * N + d * ink > room) {
    if (pick.name != null && top) { n = Math.min(n, (room - least * ink) / N); d = ink ? Math.min(d, (room - n * N) / ink) : 0; }
    else if (pick.rest != null) { d = Math.min(d, (room - Math.min(n, LEAST.name) * N) / ink); if (top) n = Math.min(n, (room - d * ink) / N); }
    else { const k = room / (n * N + d * ink); n *= k; d *= k; }
  }
  return { n, d, want, mostName: top ? Math.min(top.wide, (room - least * ink) / N) : 0,
    mostRest: ink ? Math.min(wide, (room - (pick.name != null ? n : Math.min(n, LEAST.name)) * N) / ink) : 0 };
}

// Lays out the name with the details under it: on one line if that stays readable, otherwise on two.
// pick holds the letter heights someone chose, { name, rest }; null means "choose for me".
// Paths have the top left of the cut line at x, y.
export async function layPlate({ name, details }, elohim, x, y, pick = {}) {
  const [latin, hebrew] = await Promise.all([loadFont('FrankRuhlLibre-Bold-latin.ttf', true), loadFont('FrankRuhlLibre-Bold-hebrew.ttf')]);
  const row = t => measure({ latin, hebrew }, t, elohim), top = name ? row(name) : null;
  // Each detail is a text, or [text, shorter text] for when there isn't room.
  let best = null, mostName = 0, mostRest = 0;
  for (const short of [0, 1]) {
    const rest = details.filter(Boolean).map(d => Array.isArray(d) ? d[short] : d);
    const tries = [rest.length ? [rest.join(' · ')] : [], ...rest.slice(1).map((_, i) => [rest.slice(0, i + 1).join(' · '), rest.slice(i + 1).join(' · ')])];
    for (const t of tries) {
      const under = t.map(row), missing = [top, ...under].find(r => r?.missing)?.missing;
      if (missing) return { paths: [], missing };
      const now = { ...sizes(top, under, pick), under };
      mostName = Math.max(mostName, now.mostName); mostRest = Math.max(mostRest, now.mostRest);
      const enough = pick.rest == null ? SMALL : now.want - 0.05;
      if (!best || (best.d < enough && now.d > best.d + 0.01)) best = now;
    }
  }
  const rows = [...(top ? [[top, best.n]] : []), ...best.under.map(r => [r, best.d])];
  let at = y + AREA.y + (AREA.h - rows.reduce((n, [r, h]) => n + r.ink * h, 0) - GAP * Math.max(0, rows.length - 1)) / 2;
  const paths = rows.map(([r, h]) => {
    const left = x + AREA.x + AREA.w / 2 - (r.x0 + r.x1) / 2 * h, base = at - r.y0 * h;
    at += r.ink * h + GAP;
    return r.parts.map(p => p.font.path(p.t, h * p.k, left + p.x * h, base)).join('');
  });
  const down = v => Math.floor(v * 10 + 1e-6) / 10;
  return { paths, name: best.n, rest: best.d, small: Math.min(...rows.map(r => r[1])), most: { name: down(mostName), rest: down(mostRest) } };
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

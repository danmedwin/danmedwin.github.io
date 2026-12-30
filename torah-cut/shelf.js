// The front shelf of the stand: its shape, and the lettering along its front edge.
// Sizes are the finished part, in millimetres, from ledge() in the mini Torah's design file (make_torah.py).
// Here y runs from the back edge (0) to the front edge, so the text reads right way up from the front.
import { loadFont } from './lettering.js';
import { guardName } from './text.js';

const HALF = 63.5, TAB = 3.05, BACK = 13.5, FRONT = -37.5;     // half the width, tab length, and the two long edges
const TAB_AT = [-0.5, -23.5];                                  // the end tabs. Tabs and holes are both centred, so a blank shelf fits any way round
const HOLE_X = 42.5, HOLE_AT = -12;                       // where the handles' feet stand
const ARM = 4.8, SLOT = 1.75;                             // half the length and half the width of a plus hole
const KERF = 0.2, BORDER = 1.5;                           // the laser's cut, per side; blank edge round the file

const r3 = v => +v.toFixed(3);
export const SHELF = { half: HALF, back: BACK, front: FRONT, margin: BORDER + KERF,
  w: r3(2 * (HALF + TAB + KERF + BORDER)), h: r3(BACK - FRONT + 2 * (KERF + BORDER)) };
// The lettering stays on the open strip in front of the holes.
const AREA = { x: -59, w: 118, y: 34.5, h: 14 };
const NAME = 6.5, LINE = 3.4, GAP = 2, HEBREW = 0.92;     // letter heights, space between the lines, and Hebrew next to English capitals

const y = n => BACK - n;
const poly = (pts, dx, dy) => `M${pts.map(([a, b]) => `${r3(a + dx)} ${r3(b + dy)}`).join('L')}Z`;

function shape(k) {     // k is added all round the outline and taken off the holes
  const a = HALF + k, b = HALF + TAB + k, t0 = y(TAB_AT[0]) - k, t1 = y(TAB_AT[1]) + k, top = -k, bottom = y(FRONT) + k;
  const outline = [[-a, top], [a, top], [a, t0], [b, t0], [b, t1], [a, t1], [a, bottom], [-a, bottom], [-a, t1], [-b, t1], [-b, t0], [-a, t0]];
  const l = ARM - k, s = SLOT - k;
  const holes = [-HOLE_X, HOLE_X].map(cx => [[-l, -s], [-s, -s], [-s, -l], [s, -l], [s, -s], [l, -s], [l, s], [s, s], [s, l], [-s, l], [-s, s], [-l, s]]
    .map(([p, q]) => [cx + p, y(HOLE_AT) + q]));
  return { outline, holes };
}

// Splits a line into Hebrew and English runs and puts them in the order they are seen, left to right.
const HEB = '\\u0591-\\u05ea\\u05f3\\u05f4';
const RUNS = new RegExp(`[${HEB}]+(?:[ ]+[${HEB}]+)*|[\\s·,:()]+|[^\\s·,:()${HEB}]+(?:[ :]+[^\\s·,:()${HEB}]+)*`, 'g');
const isHebrew = t => /[\u05d0-\u05ea]/.test(t);
export function runs(line, elohim) {
  const text = line.normalize('NFC').replace(/[\u200c-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ')
    .replace(/([\u0591-\u05ea])['\u2019]/g, '$1\u05f3').replace(/([\u0591-\u05ea])["\u201d]/g, '$1\u05f4').replace(/([\u0591-\u05ea])-(?=[\u05d0-\u05ea])/g, '$1\u05be');
  const list = (text.match(RUNS) || []).map(t => isHebrew(t)
    ? { hebrew: true, t: t.split(' ').map(w => guardName(w, elohim)).join(' ') } : { hebrew: false, t });
  const first = text.match(/[\u05d0-\u05ea]|\p{Script=Latin}/u);
  if (!first || !isHebrew(first[0])) return list;
  const turn = { '(': ')', ')': '(' };
  return list.reverse().map(r => /^[\s·,:()]+$/.test(r.t) ? { ...r, t: [...r.t].reverse().map(c => turn[c] || c).join('') } : r);
}

// Lays out up to two lines, centred. The first is larger. Lines shrink to fit the strip.
export async function layShelf(lines, elohim) {
  const [latin, hebrew] = await Promise.all([loadFont('FrankRuhlLibre-Bold-latin.ttf', true), loadFont('FrankRuhlLibre-Bold-hebrew.ttf')]);
  const rows = [];
  for (const [i, line] of lines.entries()) {
    if (!line) continue;
    const row = { h: i === 0 || !lines[0] ? NAME : LINE, parts: [], x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
    let x = 0;
    for (const { hebrew: he, t } of runs(line, elohim)) {
      const font = he ? hebrew : latin, k = he ? HEBREW : 1;
      const missing = [...t].find(c => font.shape(c).glyphs.some(g => g.id === 0));
      if (missing) return { paths: [], sizes: [], missing };
      const word = font.word(t);
      for (const g of word.glyphs) for (const { p } of font.outline(g.id)) for (let j = 0; j < p.length; j += 2) {
        const px = x + (g.x + p[j]) / font.unit * k, py = -(g.y + p[j + 1]) / font.unit * k;
        row.x0 = Math.min(row.x0, px); row.x1 = Math.max(row.x1, px); row.y0 = Math.min(row.y0, py); row.y1 = Math.max(row.y1, py);
      }
      row.parts.push({ font, t, k, x });
      x += word.w * k;
    }
    if (row.x1 > row.x0) { row.h = Math.min(row.h, AREA.w / (row.x1 - row.x0)); rows.push(row); }
  }
  const ink = rows.reduce((n, r) => n + (r.y1 - r.y0) * r.h, 0), gap = GAP * (rows.length - 1);
  const fit = Math.min(1, (AREA.h - gap) / ink);
  let at = AREA.y + (AREA.h - ink * fit - gap) / 2;
  const paths = rows.map(r => {
    const h = r.h * fit, left = AREA.x + AREA.w / 2 - (r.x0 + r.x1) / 2 * h, base = at - r.y0 * h;
    at += (r.y1 - r.y0) * h + GAP;
    return r.parts.map(p => p.font.path(p.t, h * p.k, left + p.x * h, base)).join('');
  });
  return { paths, sizes: rows.map(r => r.h * fit) };
}

// What the laser file needs, as path data. The top left of the shelf's file is 0,0.
export function shelfParts() {
  const { outline, holes } = shape(KERF), dx = SHELF.w / 2, dy = SHELF.margin;
  return { holes: holes.map(h => poly(h, dx, dy)).join(''), outline: poly(outline, dx, dy), textAt: [dx, dy] };
}

// The picture of the shelf, seen flat. In the model it is placed from the left end of the shelf's body.
export function shelfPicture(paths, showCut) {
  const { outline, holes } = shape(0), dx = SHELF.w / 2, dy = SHELF.margin;
  const all = poly(outline, dx, dy) + holes.map(h => poly(h, dx, dy)).join('');
  return `<path class="hole" d="${holes.map(h => poly(h, dx, dy)).join('')}"/><path class="wood" fill-rule="evenodd" d="${all}"/><path fill-rule="evenodd" d="${all}" filter="url(#grain)" opacity=".5"/>
<g class="burn" transform="translate(${dx} ${dy})">${paths.map(d => `<path d="${d}"/>`).join('')}</g>${showCut ? `<path class="cut" d="${all}"/>` : ''}`;
}

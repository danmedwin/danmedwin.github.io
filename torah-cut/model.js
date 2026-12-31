// Draws the finished mini Torah on its easel, seen square to the page, with the student's page in place.
// Sizes are the real parts, in millimetres, from the mini Torah's design files (make_torah.py).
// y points up from the end of the foot, as it does there; Y() flips it for the drawing.
const WOOD = 3.05, ROLL = 11.2, WHEEL = 19;
const FOOT = 18, KNOB = 18, THIN = 17.7;      // handle below the bottom wheel and above the top wheel
const TUCK = 1.4, GAP = 0.1;                  // page hidden behind each roll, page shorter than the roll
// Slits in the rolls: pattern C from make_slit_test.py, which won Dan's wood test. 28 columns run round each roll,
// alternating one long slit with two that meet a joined piece in the middle.
const COLUMNS = 28, EDGE = 3, MIDDLE = 5, TURN = 11.06;   // TURN is degrees between columns, about 2 mm of wood

// Half-widths up each turned end of the handle: [height, half-width].
const KNOB_SHAPE = [[0, 4.6], [2.5, 4.0], [7.5, 5.8], [12.5, 4.2], [14.5, 4.7], [16.3, 4.0], [17.4, 2.4], [18, 0]];
const FOOT_SHAPE = KNOB_SHAPE.map(([y, w]) => [18 - y, w]).reverse();       // the same piece, upside down

const r2 = n => +n.toFixed(2);
const Y = y => r2(-y);

// A smooth outline through the points, mirrored about x = cx.
function turned(shape, cx, y0) {
  const side = s => shape.map(([y, w]) => [cx + s * w, -(y0 + y)]);
  const curve = pts => pts.slice(1).map((p, i) => {
    const q = pts[i], mid = (q[1] + p[1]) / 2;
    return `C${r2(q[0])} ${r2(mid)} ${r2(p[0])} ${r2(mid)} ${r2(p[0])} ${r2(p[1])}`;
  }).join('');
  const right = side(1), left = side(-1).reverse();
  return `M${right[0].map(r2).join(' ')}${curve(right)}L${left[0].map(r2).join(' ')}${curve(left)}Z`;
}
const box = (cls, x0, y0, x1, y1, more = '') =>
  `<rect class="${cls}" x="${r2(x0)}" y="${Y(y1)}" width="${r2(x1 - x0)}" height="${r2(y1 - y0)}" ${more}/>`;

// The stand (make_full_test.py). The wheels rest on the shelf, the feet hang through its two notches, and one wall
// stands behind all four wheels. The shelf is drawn a little from above: DEPTH is how much its depth is flattened.
const DEPTH = 0.42, FEET = 12, SHELF_FRONT = -32, SHELF_BACK = 14.9, NOTCH = 7.5, MOUTH = 9.5;
const LEG = 17.5;                             // how far the front of the sides reaches below the feet, as drawn
const WALL = 84, BELOW = 25, SIDE_TOP = 39;

export function model(page, inner, plate) {
  const height = page.cutH - GAP;                       // the roll
  const half = page.cutW / 2 - TUCK + ROLL;             // middle of the Torah to the centre of a roll
  const low = FOOT + WOOD, high = low + height;         // bottom and top of the rolls
  const top = high + WOOD + 0.4;                        // underside of the knob
  const side = half + WHEEL + 1.6;                        // inside face of the easel's sides
  const at = n => FOOT + (n + FEET) * DEPTH, front = at(SHELF_FRONT), back = at(SHELF_BACK);   // depth on the shelf, as height in the picture
  const x3 = side / 3, arch = (cx, y) => `A${r2(x3)} ${r2(x3)} 0 0 1 ${r2(cx)} ${Y(y)}`;
  // Two tablets and the gap between them, all the same width.
  const wall = `M${r2(-side)} ${Y(FOOT)}V${Y(FOOT + WALL - x3)}${arch(-x3, FOOT + WALL - x3)}V${Y(FOOT + BELOW + x3)}A${r2(x3)} ${r2(x3)} 0 0 0 ${r2(x3)} ${Y(FOOT + BELOW + x3)}V${Y(FOOT + WALL - x3)}${arch(side, FOOT + WALL - x3)}V${Y(FOOT)}Z`;
  const notch = cx => `L${r2(cx - MOUTH)} ${Y(front)}L${r2(cx - NOTCH)} ${Y(front + 9 * DEPTH)}V${Y(FOOT)}A${NOTCH} ${r2(NOTCH * DEPTH)} 0 0 1 ${r2(cx + NOTCH)} ${Y(FOOT)}V${Y(front + 9 * DEPTH)}L${r2(cx + MOUTH)} ${Y(front)}`;
  const shelfTop = `M${r2(-side)} ${Y(back)}V${Y(front)}${notch(-half)}${notch(half)}L${r2(side)} ${Y(front)}V${Y(back)}Z`;
  const edges = [[-side, -half - MOUTH], [-half + MOUTH, half - MOUTH], [half + MOUTH, side]].map(([a, b]) => box('m-edge', a, front - WOOD, b, front)
    + box('m-ply', a, front - WOOD * 0.72, b, front - WOOD * 0.6) + box('m-ply', a, front - WOOD * 0.36, b, front - WOOD * 0.24)).join('');
  const view = { x: -side - 10, y: -(top + KNOB + 7), w: 2 * side + 20, h: top + KNOB + 7 + LEG + 8 };

  // The nameplate's necks sit in two slots in the shelf's front edge, its heads on top, and its panel just below.
  const hang = !plate ? '' : `<g transform="translate(${r2(-plate.w / 2)} ${r2(-(front - WOOD - 0.3) - plate.tab)})">${plate.inner}</g><rect x="${r2(-plate.w / 2)}" y="${Y(front - WOOD)}" width="${plate.w}" height="2.4" fill="url(#m-top)"/>`;
  const roll = cx => {
    let slits = '';
    for (let i = 0; i < COLUMNS; i++) {
      const deg = i * TURN - 180;             // the wrap starts at the back; 0 faces you, 90 faces the page
      if (Math.abs(deg) > 85) continue;
      const t = deg * Math.PI / 180, x = cx - Math.sign(cx) * ROLL * Math.sin(t), mid = low + height / 2;
      const runs = i % 2 ? [[low, mid - MIDDLE / 2], [mid + MIDDLE / 2, high]] : [[low + EDGE, high - EDGE]];
      for (const [y0, y1] of runs) slits += `<path d="M${r2(x)} ${Y(y0)}V${Y(y1)}" stroke-width="${r2(0.1 + 0.3 * Math.cos(t))}"/>`;
    }
    return box('m-wood', cx - ROLL, low, cx + ROLL, high) + `<g class="m-slits">${slits}</g>`
      + box('', cx - ROLL, low, cx + ROLL, high, 'fill="url(#m-round)"');
  };
  const wheel = (cx, y) => box('m-wood', cx - WHEEL, y, cx + WHEEL, y + WOOD, 'rx=".25"')
    + [0.3, 0.68].map(k => box('m-ply', cx - WHEEL, y + WOOD * k, cx + WHEEL, y + WOOD * k + 0.32)).join('')
    + box('', cx - WHEEL, y, cx + WHEEL, y + WOOD, 'fill="url(#m-round)"');
  // Each turned end is two crossed pieces, so the edge of one runs down the middle.
  const turnedEnd = (shape, cx, y0, y1, y2) => `<path class="m-wood" d="${turned(shape, cx, y0)}"/>`
    + box('m-rib', cx - WOOD / 2, y1, cx + WOOD / 2, y2) + `<path fill="url(#m-soft)" d="${turned(shape, cx, y0)}"/>`;
  const handle = cx => turnedEnd(KNOB_SHAPE, cx, top, top, top + KNOB - 1.3) + turnedEnd(FOOT_SHAPE, cx, 0, FOOT - THIN + 1.3, FOOT);

  const pageY = low + height / 2 + page.cutH / 2, shade = page.cutW / 2;
  const svg = `<defs>
<linearGradient id="m-round"><stop offset="0" stop-color="#2a1507" stop-opacity=".62"/><stop offset=".22" stop-color="#2a1507" stop-opacity=".12"/><stop offset=".42" stop-color="#fff3d6" stop-opacity=".22"/><stop offset=".7" stop-color="#2a1507" stop-opacity=".12"/><stop offset="1" stop-color="#2a1507" stop-opacity=".66"/></linearGradient>
<linearGradient id="m-soft"><stop offset="0" stop-color="#2a1507" stop-opacity=".35"/><stop offset=".45" stop-color="#fff3d6" stop-opacity=".1"/><stop offset="1" stop-color="#2a1507" stop-opacity=".42"/></linearGradient>
<linearGradient id="m-left"><stop offset="0" stop-color="#1d0e04" stop-opacity=".5"/><stop offset="1" stop-color="#1d0e04" stop-opacity="0"/></linearGradient>
<linearGradient id="m-right"><stop offset="0" stop-color="#1d0e04" stop-opacity="0"/><stop offset="1" stop-color="#1d0e04" stop-opacity=".5"/></linearGradient>
<linearGradient id="m-top" x2="0" y2="1"><stop offset="0" stop-color="#1d0e04" stop-opacity=".4"/><stop offset="1" stop-color="#1d0e04" stop-opacity="0"/></linearGradient>
<linearGradient id="m-back" x2="0" y2="1"><stop offset="0" stop-color="#1d0e04" stop-opacity=".05"/><stop offset="1" stop-color="#1d0e04" stop-opacity=".45"/></linearGradient>
<radialGradient id="m-floor"><stop offset="0" stop-color="#000" stop-opacity=".5"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
</defs>
<ellipse cx="0" cy="${LEG}" rx="${r2(side + 9)}" ry="5" fill="url(#m-floor)"/>
<path class="m-dark" d="${wall}"/><path d="${wall}" fill="url(#m-back)"/>
<path class="m-wood" d="${shelfTop}"/>${edges}${hang}
<g transform="translate(${r2(-page.cutW / 2 - page.border)} ${r2(-pageY - page.border)})">${inner}</g>
<rect x="${r2(-shade)}" y="${Y(high)}" width="4.5" height="${r2(height)}" fill="url(#m-left)"/>
<rect x="${r2(shade - 4.5)}" y="${Y(high)}" width="4.5" height="${r2(height)}" fill="url(#m-right)"/>
<rect x="${r2(-shade)}" y="${Y(high)}" width="${r2(2 * shade)}" height="2.2" fill="url(#m-top)"/>
${[-half, half].map(cx => roll(cx) + handle(cx) + wheel(cx, low - WOOD) + wheel(cx, high)).join('')}
${[-1, 1].map(s => box('m-edge', Math.min(s * side, s * (side + WOOD)), -LEG, Math.max(s * side, s * (side + WOOD)), FOOT + SIDE_TOP)).join('')}`;
  return { svg, view };
}

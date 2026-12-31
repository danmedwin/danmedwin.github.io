// Build your Torah: the steps, shown with the real pieces in 3D.
// The shapes come from the design files (tools/export-parts.py writes parts.json). All sizes are millimetres.
import * as T from './three.js';

const W = 3;                                   // the wood
const LEAN = 15 * Math.PI / 180, SHELF_UP = 18, WALL_N = 7.2, FX = 65.6;
const CX = 46.2, CZ = 11.2, ROLL = 9.7;        // middle of a roll: from the page's middle, and in front of the scroll's back; bending radius
const PAGE = 70, HP = 70, TOP = HP + 2 * W + 0.4;
const $ = id => document.getElementById(id);
const clamp = v => Math.min(1, Math.max(0, v)), smooth = v => { v = clamp(v); return v * v * (3 - 2 * v); }, mix = (a, b, t) => a + (b - a) * t;

// ---- The steps. moves: [what, start, end] in seconds. views: [when, look], each look being
// [turn, height (degrees), distance, aim x, y, z]. Every move goes from "not there yet" (0) to "in place" (1). ----
const ROLL_GLUE = 'First, put a thin line around the edges of the two small discs and along the two long edges of the stick.';
const STEPS = [
  { title: 'Find your pieces', time: 9, scene: 'done', spin: true,
    text: 'Gather the pieces in the list. Your burned page goes in near the end, so you can start while the laser is still running.',
    need: [['scroll', 1], ['stick', 2], ['wheel', 4], ['disc', 4], ['knob', 4], ['shelf', 1], ['wall', 1], ['side', 2]],
    views: [[0, [-28, 16, 330, 0, 62, 0]]] },
  { title: 'Join the wall to the shelf', time: 4.5, scene: 'stand', need: [['shelf', 1], ['wall', 1]],
    text: 'Turn the shelf so its two open notches face you. Push the two tabs under the wall down into the long slots behind the notches.',
    moves: [['wall', .8, 3.4]], views: [[0, [-30, 24, 390, 0, 70, 0]], [4, [-24, 20, 280, 0, 54, 0]]] },
  { title: 'Add the two sides', time: 5, scene: 'stand', need: [['side', 2]],
    text: 'Each side goes over two tabs, one on the shelf and one on the wall. The long slope goes at the back. Your stand is done.',
    glue: 'Put a dot on each tab.',
    moves: [['sideR', .6, 2.4], ['sideL', 2.2, 4]], views: [[0, [38, 22, 320, 0, 45, 0]], [2.2, [34, 20, 310, 0, 45, 0]], [4.2, [-30, 18, 300, 0, 42, 0]]] },
  { title: 'Put the small discs on the sticks', time: 5, scene: 'sticks', need: [['stick', 2], ['disc', 4]],
    text: 'Slide one small disc onto each end of both sticks. Stop when it reaches the wide part of the stick.',
    moves: [['discTop', .6, 2.4], ['discLow', 2.2, 4]], views: [[0, [-24, 24, 300, 0, 38, 8]], [2.4, [-20, 14, 290, 0, 38, 8]], [4, [-20, -8, 290, 0, 36, 8]]] },
  { title: 'Add the bottom wheels and feet', time: 6.2, scene: 'sticks', need: [['wheel', 2], ['knob', 2]],
    text: 'Pick a bottom end for each stick. Slide on a wheel, then push a small turned piece into the notch, crosswise, to make a foot. Leave the top ends empty for now.',
    glue: 'Put a dot in the notch before you push in the foot.',
    moves: [['wheelLow', .5, 2.4], ['foot', 2.5, 5]], views: [[0, [-20, -8, 300, 0, 26, 8]], [2.6, [-32, -14, 270, 0, 16, 8]], [5.2, [-26, 8, 290, 0, 34, 8]]] },
  { title: 'Roll the right side', glue: ROLL_GLUE, time: 13, scene: 'roll', need: [['scroll', 1]],
    text: ['Hold the scroll with its hooks pointing down. Set a stick against the slits on the right, with its wheel at the bottom.',
      'Bend the slits around the stick a little at a time. The strips between them are thin, so go slowly.',
      'Push both hooks through the slots in the page. Hold the page close to the slots while you push.',
      'Slide the hooks down until they lock.'], when: [0, 2.6, 7, 9.6],
    moves: [['stickR', .5, 2.4], ['curlR', 2.8, 8.6, .5], ['lockR', 10.4, 11.8]],
    views: [[0, [-8, 38, 330, 8, 38, 0]], [2.6, [10, 46, 270, 40, 38, 5]], [6.5, [-20, 52, 200, 40, 40, 8]], [8.8, [-24, 40, 190, 38, 38, 6]], [10.2, [152, 16, 190, 34, 38, 0]], [12.6, [152, 14, 185, 34, 37, 0]]] },
  { title: 'Roll the left side', glue: ROLL_GLUE, time: 11.5, scene: 'roll', need: [],
    text: ['Do the same on the left with the other stick.', 'Bend the slits around it slowly.', 'Push both hooks through their slots.', 'Slide them down to lock.'], when: [0, 2.2, 6, 8.4],
    moves: [['stickL', .4, 2], ['curlL', 2.3, 7.4, .5], ['lockL', 9.2, 10.5]],
    views: [[0, [8, 38, 320, -8, 38, 0]], [2.3, [-10, 46, 270, -36, 38, 5]], [5.6, [20, 52, 205, -36, 40, 8]], [7.6, [24, 40, 195, -34, 38, 6]], [9, [-152, 16, 195, -32, 38, 0]], [11, [-152, 14, 190, -32, 37, 0]]] },
  { title: 'Slide in your page', time: 5, scene: 'torah', need: [['page', 1]],
    text: 'Hold the scroll upright. Lower your page in from the top, in front of the blank wood, with the letters facing you. The rolls hold its sides.',
    moves: [['page', .7, 3.8]], views: [[0, [-26, 32, 330, 0, 62, 5]], [4, [-14, 18, 270, 0, 44, 5]]] },
  { title: 'Add the top wheels and knobs', time: 6.2, scene: 'torah', need: [['wheel', 2], ['knob', 2]],
    text: 'Slide a wheel onto the top of each stick, then push a turned piece into each notch, crosswise. The wheels keep your page in and the hooks locked.',
    glue: 'Put a dot in each notch before you push in the knob.',
    moves: [['wheelTop', .5, 2.5], ['knob', 2.6, 5.1]], views: [[0, [-24, 34, 310, 0, 60, 5]], [5.2, [-18, 20, 280, 0, 50, 5]]] },
  { title: 'Set your Torah on the stand', time: 6.5, scene: 'final', need: [],
    text: 'Lower it so both feet go through the notches and the wheels rest on the shelf. To carry it, lift it straight up by both handles.',
    moves: [['onStand', .8, 4.4]], views: [[0, [-34, 20, 430, 0, 85, 0]], [4.6, [-22, 14, 330, 0, 62, 0]]] },
];

// ---- Wood ----
function grain(size = 512) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = '#e4c696'; g.fillRect(0, 0, size, size);
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) {
    const x = rnd() * size, w = .5 + rnd() * 5, bend = (rnd() - .5) * 10;
    g.strokeStyle = rnd() < .55 ? `rgba(150,104,54,${.03 + rnd() * .1})` : `rgba(255,240,210,${.04 + rnd() * .1})`;
    g.lineWidth = w;
    for (const o of [-size, 0, size]) { g.beginPath(); g.moveTo(x + o, 0); g.bezierCurveTo(x + o + bend, size * .33, x + o - bend, size * .66, x + o, size); g.stroke(); }
  }
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.repeat.set(1 / 130, 1 / 130);
  return t;
}
let face, edge, slitMat, parts;
function flat(shape, turn = false) {           // a cut piece lying in its own drawing: x, y as cut, 0 to W deep
  const s = new T.Shape(shape.outline.map(p => new T.Vector2(...p)));
  for (const h of shape.holes) s.holes.push(new T.Path(h.map(p => new T.Vector2(...p))));
  const g = new T.ExtrudeGeometry(s, { depth: W, bevelEnabled: false, curveSegments: 8 });
  if (turn) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i)); }
  const m = new T.Mesh(g, [face, edge]);
  m.castShadow = m.receiveShadow = true;
  return m;
}
const group = (...kids) => { const g = new T.Group(); if (kids.length) g.add(...kids); return g; };

// ---- Half of the scroll: a flat piece that bends at its slits. Built for the right; the left is its mirror. ----
function half(data) {
  const long = [], slits = [], cols = [...new Set(data.slits.map(s => s[0][0]))].sort((a, b) => a - b);
  // Finds a point's place once the strip is bent by `curl` (0 flat, 1 rolled).
  const FULL = 1.5 * Math.PI, start = CX, end = CX + FULL * ROLL;
  const heading = (s, curl) => FULL * clamp((s - start) / (end - start)) * curl;
  let nodes = [];
  function bend(curl) {
    nodes = [{ s: cols[0], x: cols[0], z: W / 2, h: 0, m: 0 }];
    for (let i = 0; i < cols.length; i++) {
      const next = cols[i + 1] ?? cols[i] + 60, h = heading(cols[i] + 1.3, curl), n = nodes[i];
      n.m = (n.h + h) / 2;
      nodes.push({ s: next, x: n.x + Math.cos(h) * (next - cols[i]), z: n.z + Math.sin(h) * (next - cols[i]), h, m: h });
    }
  }
  const lift = (s, up) => 2.5 * up * smooth((s - 48) / 40);
  function place(s, y, out, up, arr, i) {      // out: distance from the middle of the wood, towards the front
    let x = s, z = W / 2, a = 0;
    if (s > cols[0]) {
      let k = 0; while (k < cols.length - 1 && s > cols[k + 1] + 1e-6) k++;
      const n = nodes[k], q = nodes[k + 1], d = s - n.s;
      x = n.x + Math.cos(q.h) * d; z = n.z + Math.sin(q.h) * d;
      a = d < 1e-3 ? n.m : Math.abs(s - q.s) < 1e-3 ? q.m : q.h;
    } else if (s > cols[0] - 1e-3) a = nodes[0].m;
    arr[i] = x - Math.sin(a) * out; arr[i + 1] = y + W + lift(s, up); arr[i + 2] = z + Math.cos(a) * out;
  }
  // Front, back and edges
  const pts = [], tri = [], rim = [], seen = new Map();
  for (const band of data.bands) {
    const at = pts.length; pts.push(...band);
    for (const f of T.ShapeUtils.triangulateShape(band.map(p => new T.Vector2(...p)), [])) tri.push(f.map(i => i + at));
    band.forEach((p, i) => {
      const q = band[(i + 1) % band.length], key = [p, q].map(String).sort().join('|');
      if (seen.has(key)) seen.get(key).shared = true; else seen.set(key, { p, q });
    });
  }
  // Two neighbouring bands can split a shared edge differently, so drop upright edges that sit on a column with wood on both sides.
  const solid = (s, y) => data.bands.some(b => { let c = false; for (let i = 0, j = b.length - 1; i < b.length; j = i++) if ((b[i][1] > y) !== (b[j][1] > y) && s < (b[j][0] - b[i][0]) * (y - b[i][1]) / (b[j][1] - b[i][1]) + b[i][0]) c = !c; return c; });
  for (const { p, q, shared } of seen.values()) {
    if (shared) continue;
    if (p[0] === q[0]) { const y = (p[1] + q[1]) / 2; if (p[0] === 0 || (solid(p[0] - .05, y) && solid(p[0] + .05, y))) continue; }
    rim.push([p, q]);
  }
  const uv = [], idx = [], n = pts.length;
  for (const o of [1, -1]) for (const p of pts) { long.push([p[0], p[1], o * W / 2]); uv.push(p[0], p[1]); }
  const area = f => { const [a, b, c] = f.map(i => pts[i]); return (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); };
  for (const f of tri) { const g = area(f) > 0 ? f : [f[0], f[2], f[1]]; idx.push(...g, g[0] + n, g[2] + n, g[1] + n); }
  const faces = idx.length;
  for (const [p, q] of rim) {
    const a = long.length;
    for (const [v, o] of [[p, 1], [q, 1], [q, -1], [p, -1]]) { long.push([...v, o * W / 2]); uv.push(v[0], v[1]); }
    idx.push(a, a + 2, a + 1, a, a + 3, a + 2);
  }
  const geo = new T.BufferGeometry(), pos = new Float32Array(long.length * 3);
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2));
  geo.setIndex(idx); geo.addGroup(0, faces, 0); geo.addGroup(faces, idx.length - faces, 1);
  const edges = edge.clone(); edges.side = T.DoubleSide;
  const wood = new T.Mesh(geo, [face, edges]); wood.castShadow = wood.receiveShadow = true;
  // Slits: dark lines on both faces that open on the outside as the wood bends
  for (const [[s, a], [, b]] of data.slits) for (const o of [1, -1]) slits.push([s, Math.max(0, a), Math.min(HP, b), o]);
  const sg = new T.BufferGeometry(), sp = new Float32Array(slits.length * 12), si = [];
  slits.forEach((_, i) => si.push(4 * i, 4 * i + 1, 4 * i + 2, 4 * i, 4 * i + 2, 4 * i + 3));
  sg.setAttribute('position', new T.BufferAttribute(sp, 3)); sg.setIndex(si);
  const lines = new T.Mesh(sg, slitMat);
  let last = '';
  function set(curl, up) {
    const now = curl + '|' + up; if (now === last) return; last = now;
    bend(curl);
    long.forEach(([s, y, o], i) => place(s, y, o, up, pos, i * 3));
    slits.forEach(([s, a, b, o], i) => {
      const w = (.38 + (o < 0 ? .4 : -.1) * curl) / 2, out = o * (W / 2 + .06);
      [[s - w, a], [s + w, a], [s + w, b], [s - w, b]].forEach(([u, y], k) => place(u, y, out, up, sp, i * 12 + k * 3));
    });
    geo.attributes.position.needsUpdate = sg.attributes.position.needsUpdate = true;
    geo.computeVertexNormals(); geo.computeBoundingSphere(); sg.computeBoundingSphere();
  }
  return { mesh: group(wood, lines), set };
}

// ---- The scene ----
let renderer, scene, camera, sun, fill, floor, P = {}, pageTexture;
function assemble() {
  scene = new T.Scene();
  camera = new T.PerspectiveCamera(28, 1, 10, 2000);
  scene.add(new T.HemisphereLight(0xffffff, 0x6b7780, 1.35));
  sun = new T.DirectionalLight(0xfff1dc, 2.3);
  sun.position.set(-130, 260, 190); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -170, right: 170, top: 190, bottom: -120, near: 50, far: 700 });
  sun.shadow.bias = -.0006; sun.shadow.normalBias = .25; sun.shadow.radius = 4;
  fill = new T.DirectionalLight(0xffffff, .75);      // moves with you, so the back isn't dark
  scene.add(sun, sun.target, fill, fill.target);
  floor = new T.Mesh(new T.PlaneGeometry(1400, 1400), new T.ShadowMaterial({ opacity: .32 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  scene.add(floor);

  // Stand. Inside `lean`, y runs up the Torah and z comes towards you; the whole of it leans back.
  P.stand = group(); P.lean = group(); P.lean.rotation.x = -LEAN; P.lean.position.y = SHELF_UP;
  P.shelf = flat(parts.shelf, true); P.shelf.rotation.x = -Math.PI / 2; P.shelf.position.y = -W;
  P.wall = flat(parts.wall); P.wallAt = group(P.wall); P.wall.position.z = -(WALL_N + W);
  P.lean.add(P.shelf, P.wallAt);
  for (const [k, x] of [['sideR', FX], ['sideL', -FX - W]]) { const m = flat(parts.side); m.rotation.y = Math.PI / 2; m.position.x = x; P[k] = group(m); P.stand.add(P[k]); }
  P.stand.add(P.lean);

  // Torah
  P.torah = group();
  P.rollR = half(parts.scroll); P.rollL = half(parts.scroll); P.rollL.mesh.scale.x = -1;
  P.scroll = group(P.rollR.mesh, P.rollL.mesh);
  P.torah.add(P.scroll);
  for (const [k, sgn] of [['R', 1], ['L', -1]]) {
    const h = P['handle' + k] = group(); h.position.set(sgn * CX, 0, CZ); P.torah.add(h);
    const upright = (shape, y, tight = 1) => { const m = flat(shape); m.position.set(0, y, -W / 2); m.scale.x = tight; return group(m); };
    const disk = (shape, tight = 1) => { const m = flat(shape); m.rotation.x = -Math.PI / 2; m.scale.set(tight, tight, 1); return group(m); };
    const cross = (y, flip) => { const m = flat(parts.knob); m.position.z = -W / 2; const g = group(m); g.rotation.y = Math.PI / 2; if (flip) g.rotation.z = Math.PI; const o = group(g); o.userData.y = y; return o; };
    h.add(P['stick' + k] = upright(parts.stick, -18, .93));
    h.add(P['discTop' + k] = disk(parts.disc, .92), P['discLow' + k] = disk(parts.disc, .92), P['wheelLow' + k] = disk(parts.wheel), P['wheelTop' + k] = disk(parts.wheel));
    h.add(P['foot' + k] = cross(0, true), P['knob' + k] = cross(TOP, false));
  }
  // The student's own page
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  pageTexture = new T.CanvasTexture(c); pageTexture.colorSpace = T.SRGBColorSpace; pageTexture.anisotropy = 8;
  const pg = flat({ outline: [[-PAGE / 2, 0], [PAGE / 2, 0], [PAGE / 2, HP], [-PAGE / 2, HP]], holes: [] });
  const ink = new T.Mesh(new T.PlaneGeometry(PAGE, HP), new T.MeshStandardMaterial({ map: pageTexture, transparent: true, roughness: 1 }));
  ink.position.set(0, HP / 2, W + .05); ink.receiveShadow = true;
  P.page = group(pg, ink);
  P.torah.add(P.page);
  scene.add(P.stand, P.torah);
}
function burn({ paths, w, h }) {
  const c = pageTexture.image, g = c.getContext('2d'), k = c.width / PAGE;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = '#3a200f';
  if (paths.length) { g.setTransform(k, 0, 0, k, (PAGE - w) / 2 * k, (HP - h) / 2 * k); for (const d of paths) g.fill(new Path2D(d)); }
  else { g.font = `${26 * k}px Stam`; g.textAlign = 'center'; g.direction = 'rtl'; g.fillText('תורה', c.width / 2, c.height * .6); }
  pageTexture.needsUpdate = true;
}

// ---- Where everything is at a moment of a step ----
const KEYS = STEPS.flatMap((s, i) => (s.moves || []).map(([k, a, b, ease]) => ({ k, i, a, b, ease })));
function values(step, t) {
  const v = {};
  for (const { k, i, a, b } of KEYS) v[k] = STEPS[step].scene === 'done' ? 1 : i < step ? 1 : i > step ? 0 : smooth((t - a) / (b - a));
  return v;
}
// A turned piece waits beside its stick, clear of the wheel going on, then moves over the end and into its notch.
function waiting(piece, v, side, y, dir) {
  piece.position.x = side * 34 * (1 - smooth(v / .55)); piece.position.y = y + dir * 20 * (1 - smooth((v - .55) / .45));
}
function pose(step, t) {
  const s = STEPS[step], v = values(step, t), away = (k, d) => (1 - v[k]) * d, scn = s.scene;
  const inStand = scn === 'stand' || scn === 'final' || scn === 'done';
  P.stand.visible = floor.visible = inStand;
  P.torah.visible = scn !== 'stand';
  // stand
  P.wallAt.position.y = away('wall', 62); P.wallAt.visible = true;
  P.sideR.position.x = away('sideR', 48); P.sideL.position.x = -away('sideL', 48);
  P.sideR.visible = v.sideR > 0 || s.title.includes('sides'); P.sideL.visible = P.sideR.visible;
  // torah: free in the air, or on the stand
  const T0 = P.torah;
  if (scn === 'final' || scn === 'done') {
    const up = scn === 'done' ? 0 : away('onStand', 95);
    T0.rotation.x = -LEAN;
    T0.position.set(0, SHELF_UP + Math.cos(LEAN) * up, -Math.sin(LEAN) * up);
  } else { T0.rotation.x = 0; T0.position.set(0, 0, 0); }
  P.scroll.visible = scn !== 'sticks';
  P.rollR.set(v.curlR, v.curlR * (1 - v.lockR)); P.rollL.set(v.curlL, v.curlL * (1 - v.lockL));
  for (const [k, sgn] of [['R', 1], ['L', -1]]) {
    const h = P['handle' + k], stick = scn === 'roll' ? v['stick' + k] : 1;
    h.visible = stick > 0; h.position.z = CZ + (1 - stick) * 75; h.position.x = sgn * CX;
    P['discTop' + k].position.y = W + HP - W - .15 + away('discTop', 48); P['discLow' + k].position.y = W + .15 - away('discLow', 48);
    P['wheelLow' + k].position.y = -away('wheelLow', 48); waiting(P['foot' + k], v.foot, sgn, 0, -1);
    P['wheelTop' + k].position.y = W + HP + .3 + away('wheelTop', 48); waiting(P['knob' + k], v.knob, sgn, TOP, 1);
    const has = (key, words) => v[key] > 0 || s.moves?.some(m => m[0] === key);
    P['wheelLow' + k].visible = has('wheelLow'); P['foot' + k].visible = has('foot');
    P['wheelTop' + k].visible = has('wheelTop'); P['knob' + k].visible = has('knob');
    P['discTop' + k].visible = P['discLow' + k].visible = has('discTop');
  }
  P.page.position.set(0, W + away('page', 84), W + .1);
  P.page.visible = v.page > 0 || s.moves?.some(m => m[0] === 'page') || false;
}

// ---- Looking ----
const user = { turn: 0, up: 0 };
function look(step, t) {
  const s = STEPS[step], vs = s.views;
  let i = 0; while (i < vs.length - 1 && t >= vs[i + 1][0]) i++;
  const a = vs[i], b = vs[Math.min(i + 1, vs.length - 1)], f = b === a ? 0 : smooth((t - a[0]) / (b[0] - a[0]));
  const L = a[1].map((n, k) => mix(n, b[1][k], f));
  if (s.spin) L[0] += 56 * smooth(t / s.time);
  const el = $('stage'), wide = el.clientWidth / Math.max(1, el.clientHeight), far = L[2] * Math.max(1, 1.22 / wide);
  const turn = (L[0] + user.turn) * Math.PI / 180, up = Math.max(-80, Math.min(85, L[1] + user.up)) * Math.PI / 180;
  camera.position.set(L[3] + far * Math.sin(turn) * Math.cos(up), L[4] + far * Math.sin(up), L[5] + far * Math.cos(turn) * Math.cos(up));
  camera.lookAt(L[3], L[4], L[5]);
  fill.position.copy(camera.position); fill.target.position.set(L[3], L[4], L[5]);
}

// ---- Playing ----
let step = 0, at = 0, playing = false, frame = 0, before = 0, isOpen = false, ready = false;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const ICONS = { again: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v5h5"/></svg>', pause: '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>', play: '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>' };
function draw() {
  if (ready) { pose(step, at); look(step, at); renderer.render(scene, camera); }
  const s = STEPS[step];
  $('scrub').value = Math.round(at / s.time * 1000);
  $('scrub').style.setProperty('--at', `${at / s.time * 100}%`);
  const text = Array.isArray(s.text) ? s.text[s.when.findLastIndex(w => at >= w)] : s.text;
  if ($('nowText').textContent !== text) $('nowText').textContent = text;
  $('nowGlue').hidden = !s.glue; if (s.glue && $('nowGlue').lastChild.textContent !== s.glue) $('nowGlue').lastChild.textContent = s.glue;
  const mode = playing ? 'pause' : at >= s.time ? 'again' : 'play';
  if ($('again').dataset.mode !== mode) {
    $('again').dataset.mode = mode; $('again').innerHTML = ICONS[mode];
    $('again').setAttribute('aria-label', { pause: 'Pause', play: 'Play', again: 'Play this step again' }[mode]);
  }
  $('recenter').hidden = !user.turn && !user.up;
}
function tick(now) {
  frame = 0;
  if (!isOpen) return;
  if (playing) {
    at = Math.min(STEPS[step].time, at + Math.min(.1, (now - before) / 1000)); before = now;
    if (at >= STEPS[step].time) playing = false;
  }
  draw();
  if (playing) frame = requestAnimationFrame(tick);
}
function play() { playing = true; before = performance.now(); if (!frame) frame = requestAnimationFrame(tick); }
function still() { if (!frame) frame = requestAnimationFrame(tick); }
function go(n, start = true) {
  step = Math.max(0, Math.min(STEPS.length - 1, n)); at = 0; user.turn = user.up = 0;
  const s = STEPS[step];
  $('nowTitle').textContent = s.title;
  [...$('stepList').children].forEach((li, i) => {
    li.className = i === step ? 'on' : i < step ? 'done' : '';
    if (i === step) li.firstChild.setAttribute('aria-current', 'step'); else li.firstChild.removeAttribute('aria-current');
  });
  $('back').disabled = step === 0;
  $('forward').textContent = step === STEPS.length - 1 ? 'Start over' : 'Next';
  // With reduced motion the step is shown finished; Play still works.
  if (calm.matches && !s.spin) { at = s.time; playing = false; still(); } else if (start && !calm.matches) play(); else { playing = false; still(); }
}

// ---- Controls ----
const NAMES = { scroll: 'scroll', stick: 'stick', wheel: 'wheel', disc: 'small disc', knob: 'turned piece', shelf: 'shelf', wall: 'wall', side: 'side', page: 'your page' };
function picture(name) {
  let d, b;
  const line = ps => 'M' + ps.map(p => `${p[0]} ${-p[1]}`).join('L') + 'Z';
  if (name === 'page') { d = 'M-35 0H35V-70H-35Z'; b = [-35, 0, 35, 70]; }
  else if (name === 'scroll') {
    const w = parts.scroll.half, slits = parts.scroll.slits.map(([p, q]) => `M${p[0]} ${-p[1]}V${-q[1]}M${-p[0]} ${-p[1]}V${-q[1]}`).join('');
    const ends = [1, -1].map(m => `M${m * 95} -22H${m * w}V-31H${m * 95}M${m * 95} -40H${m * w}V-49H${m * 95}`).join('');
    d = `M-95 0H95V-70H-95Z${ends}${slits}`; b = [-w, 0, w, 70];
  } else {
    const { outline, holes } = parts[name];
    d = [outline, ...holes].map(line).join('');
    b = [0, 1, 0, 1].map((k, i) => Math[i < 2 ? 'min' : 'max'](...outline.map(p => p[k])));
  }
  const k = .42, w = b[2] - b[0], h = b[3] - b[1];
  return `<svg width="${(w * k).toFixed(1)}" height="${(h * k).toFixed(1)}" viewBox="${b[0]} ${-b[3]} ${w} ${h}" fill-rule="evenodd" aria-hidden="true"><path d="${d}"/></svg>`;
}
function controls() {
  $('stepList').append(...STEPS.map((s, i) => {
    const li = document.createElement('li'), b = document.createElement('button');
    b.type = 'button'; b.innerHTML = `<span>${i || ''}</span><span>${s.title}</span>`; b.onclick = () => go(i);
    li.append(b);
    if (parts && s.need.length) {
      const d = document.createElement('div'); d.className = 'need';
      d.innerHTML = s.need.map(([n, c]) => `<div>${picture(n)}${n === 'page' ? '' : c + ' '}${NAMES[n]}${c > 1 ? 's' : ''}</div>`).join('');
      li.append(d);
    }
    return li;
  }));
  $('back').onclick = () => go(step - 1);
  $('forward').onclick = () => go(step === STEPS.length - 1 ? 0 : step + 1);
  $('again').onclick = () => { if (playing) { playing = false; still(); } else { if (at >= STEPS[step].time) at = 0; play(); } };
  $('scrub').oninput = e => { playing = false; at = e.target.value / 1000 * STEPS[step].time; still(); };
  $('recenter').onclick = () => { user.turn = user.up = 0; still(); };
  const c = $('scene'); let from = null;
  c.onpointerdown = e => { from = [e.clientX, e.clientY, user.turn, user.up]; c.setPointerCapture(e.pointerId); };
  c.onpointermove = e => {
    if (!from) return;
    user.turn = from[2] - (e.clientX - from[0]) * .4; user.up = Math.max(-90, Math.min(90, from[3] + (e.clientY - from[1]) * .3)); still();
  };
  c.onpointerup = c.onpointercancel = () => { from = null; };
  addEventListener('keydown', e => {
    if (!isOpen || e.target.matches('input, textarea, select') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'ArrowRight' && step < STEPS.length - 1) go(step + 1); else if (e.key === 'ArrowLeft' && step) go(step - 1);
  });
  new ResizeObserver(size).observe($('stage'));
}
function size() {
  if (!ready) return;
  const { clientWidth: w, clientHeight: h } = $('stage');
  if (!w || !h) return;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); still();
}

let setUp = null;
async function start() {
  parts = await (await fetch(new URL('./parts.json?v=2', import.meta.url))).json();
  controls();
  try {
    renderer = new T.WebGLRenderer({ canvas: $('scene'), antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    const map = grain();
    face = new T.MeshStandardMaterial({ map, roughness: .85 });
    edge = new T.MeshStandardMaterial({ color: 0x8a5a2c, roughness: .9 });        // the laser leaves the edges brown
    slitMat = new T.MeshBasicMaterial({ color: 0x4a2c14, side: T.DoubleSide });
    assemble(); ready = true;
  } catch (err) {
    console.error(err);
    $('stageNote').hidden = false; $('stageNote').textContent = 'This browser cannot show the animation. The written steps still work.';
  }
}
export async function open(page) {
  isOpen = true;
  const first = !setUp;
  await (setUp ??= start());
  if (ready) { await document.fonts.load('20px Stam', 'תורה').catch(() => {}); burn(page); size(); }
  go(first ? 0 : step);
}
export function page(p) { if (ready) { burn(p); if (isOpen) still(); } }      // the student's page changed
export function close() { isOpen = false; playing = false; }
export const steps = STEPS;

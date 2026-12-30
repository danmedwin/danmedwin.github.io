import { BOOKS, PORTIONS } from './portions.js';
import { chapter, prepare } from './text.js';
import { STYLES, loadFont, arrange } from './lettering.js';

// ---- The wood page, in millimetres. These come from the mini Torah's design files. ----
const PAGE = {
  cutW: 63.8, cutH: 70.1,   // red line as drawn, 0.2 mm per side allowed for the laser's cut
  textW: 57,  textH: 64,    // every letter stays inside this, centred
  visibleW: 61,             // the rolls hide the rest
  border: 1.5,              // blank edge around the cut line in the file
};
const SIZE = { min: 2, max: 8, step: 0.1, start: 3 };

const $ = id => document.getElementById(id);
const state = { portion: 0, start: null, style: 'trope', size: SIZE.start, whole: true, elohim: true, zoom: 'fit' };
const page = { ...PAGE };
let output = null, run = 0;

// ---- Settings carried in the link, so a teacher can set the page once for the class ----
const query = new URLSearchParams(location.search);
const num = (k, lo, hi) => { const n = parseFloat(query.get(k)); return n >= lo && n <= hi ? n : null; };
page.cutW = num('w', 20, 280) ?? page.cutW;   page.cutH = num('h', 20, 280) ?? page.cutH;
page.textW = Math.min(num('tw', 10, 280) ?? page.textW, page.cutW);
page.textH = Math.min(num('th', 10, 280) ?? page.textH, page.cutH);
if (query.get('names') === 'elohim') state.elohim = false;
if (query.get('verses') === 'fill') state.whole = false;
if (STYLES[query.get('style')]) state.style = query.get('style');
state.size = num('size', SIZE.min, SIZE.max) ?? state.size;
const wanted = PORTIONS.findIndex(p => slug(p[0]) === query.get('portion'));
if (wanted >= 0) state.portion = wanted;

function slug(name) { return name.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, ''); }

// ---- Verses ----
const pair = s => s.split(':').map(Number);
const aliyot = i => PORTIONS[i][3].split(' ').map(pair);
function portionVerses(i) {
  const book = PORTIONS[i][2], [c0, v0] = aliyot(i)[0], next = PORTIONS[i + 1];
  const end = next && next[2] === book ? aliyot(i + 1)[0] : [BOOKS[book].length + 1, 1];
  const list = [];
  for (let c = c0; c <= BOOKS[book].length; c++) {
    for (let v = c === c0 ? v0 : 1; v <= BOOKS[book][c - 1]; v++) {
      if (c > end[0] || (c === end[0] && v >= end[1])) return list;
      list.push([c, v]);
    }
  }
  return list;
}

// ---- Controls ----
const books = Object.keys(BOOKS);
for (const b of books) {
  const g = document.createElement('optgroup');
  g.label = b;
  PORTIONS.forEach((p, i) => { if (p[2] === b) g.append(new Option(`${p[0]}  ·  ${p[1]}`, i)); });
  $('portion').append(g);
}
function fillStart() {
  const list = portionVerses(state.portion), marks = aliyot(state.portion).map(String);
  state.start = list[0];
  $('start').replaceChildren(...list.map(([c, v]) => new Option(`${c}:${v}`, `${c}:${v}`)));
  $('aliyot').replaceChildren(...marks.map((m, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = i + 1; b.dataset.at = m.replace(',', ':');
    b.setAttribute('aria-label', `Aliyah ${i + 1}, starts at ${b.dataset.at}`);
    b.onclick = () => { state.start = pair(b.dataset.at); syncStart(); render(); };
    return b;
  }));
  syncStart();
}
function syncStart() {
  const at = state.start.join(':');
  $('start').value = at;
  for (const b of $('aliyot').children) b.setAttribute('aria-pressed', b.dataset.at === at);
}
function setSize(n) {
  if (!Number.isFinite(n)) return;
  state.size = Math.round(Math.min(SIZE.max, Math.max(SIZE.min, n)) * 10) / 10;
  $('sizeRange').value = state.size;
  if (document.activeElement !== $('sizeNumber')) $('sizeNumber').value = state.size;
  $('sizeRange').style.setProperty('--at', `${(state.size - SIZE.min) / (SIZE.max - SIZE.min) * 100}%`);
}

$('portion').value = state.portion;
$('portion').onchange = e => { state.portion = +e.target.value; fillStart(); render(); };
$('start').onchange = e => { state.start = pair(e.target.value); syncStart(); render(); };
for (const r of document.querySelectorAll('[name=style]')) {
  r.checked = r.value === state.style;
  r.onchange = () => { state.style = r.value; render(); };
}
for (const el of [$('sizeRange'), $('sizeNumber')]) { el.min = SIZE.min; el.max = SIZE.max; el.step = SIZE.step; }
$('sizeRange').oninput = e => { setSize(+e.target.value); render(); };
$('sizeNumber').oninput = e => { const n = parseFloat(e.target.value); if (n >= SIZE.min && n <= SIZE.max) { setSize(n); render(); } };
$('sizeNumber').onblur = e => { setSize(parseFloat(e.target.value)); $('sizeNumber').value = state.size; render(); };
$('sizeNumber').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };

for (const b of document.querySelectorAll('[data-zoom]')) {
  b.onclick = () => { state.zoom = b.dataset.zoom; showZoom(); };
}
function showZoom() {
  document.body.dataset.zoom = state.zoom;
  for (const b of document.querySelectorAll('[data-zoom]')) if (b !== document.body) b.setAttribute('aria-pressed', b.dataset.zoom === state.zoom);
}

// Teacher settings
const dims = { cutW: 'dimW', cutH: 'dimH', textW: 'dimTW', textH: 'dimTH' };
function showDims() { for (const [k, id] of Object.entries(dims)) $(id).value = page[k]; }
for (const [k, id] of Object.entries(dims)) {
  $(id).onchange = e => {
    const n = parseFloat(e.target.value);
    if (n >= (k.startsWith('cut') ? 20 : 10) && n <= 280) page[k] = n;
    page.textW = Math.min(page.textW, page.cutW); page.textH = Math.min(page.textH, page.cutH);
    showDims(); render();
  };
}
$('whole').checked = state.whole;
$('whole').onchange = e => { state.whole = e.target.checked; render(); };
$('elohim').checked = state.elohim;
$('elohim').onchange = e => { state.elohim = e.target.checked; render(); };
$('copyLink').onclick = async () => {
  const q = new URLSearchParams();
  for (const [k, p] of [['cutW', 'w'], ['cutH', 'h'], ['textW', 'tw'], ['textH', 'th']]) if (page[k] !== PAGE[k]) q.set(p, page[k]);
  if (!state.elohim) q.set('names', 'elohim');
  if (!state.whole) q.set('verses', 'fill');
  q.set('style', state.style); q.set('size', state.size);
  const link = `${location.origin}${location.pathname}?${q}`;
  try { await navigator.clipboard.writeText(link); $('linkNote').textContent = 'Copied. Students who open it start with these settings.'; }
  catch { $('linkNote').textContent = link; }
};

// ---- Drawing ----
const file = () => ({ w: +(page.cutW + 2 * page.border).toFixed(3), h: +(page.cutH + 2 * page.border).toFixed(3) });

function svgFile() {
  const { w, h } = file(), b = page.border;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}">
<g id="engrave-text" fill="#000000" stroke="none">
${output.paths.map(d => `<path d="${d}"/>`).join('\n')}
</g>
<path id="outline-cut-last" d="M${b} ${b}H${+(b + page.cutW).toFixed(3)}V${+(b + page.cutH).toFixed(3)}H${b}Z" fill="none" stroke="#ff0000" stroke-width="0.1"/>
</svg>
`;
}

function draw(paths) {
  const { w, h } = file(), b = page.border, hidden = Math.max(0, (page.cutW - PAGE.visibleW) / 2);
  const shade = page.cutW === PAGE.cutW && hidden
    ? `<rect class="roll" x="${b}" y="${b}" width="${hidden}" height="${page.cutH}"/><rect class="roll" x="${b + page.cutW - hidden}" y="${b}" width="${hidden}" height="${page.cutH}"/>` : '';
  const svg = $('preview');
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.style.setProperty('--w', w); svg.style.setProperty('--h', h);
  svg.innerHTML = `<defs><filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9 0.012" numOctaves="3" seed="7"/><feColorMatrix values="0 0 0 0 .48  0 0 0 0 .31  0 0 0 0 .14  0 0 0 .55 -.14"/></filter></defs>
<rect class="wood" x="${b}" y="${b}" width="${page.cutW}" height="${page.cutH}"/><rect x="${b}" y="${b}" width="${page.cutW}" height="${page.cutH}" filter="url(#grain)" opacity=".5"/>${shade}
<g class="burn">${paths.map(d => `<path d="${d}"/>`).join('')}</g>
<rect class="cut" x="${b}" y="${b}" width="${page.cutW}" height="${page.cutH}"/>`;
}

function say(main, detail = '', kind = '') {
  $('fit').textContent = main; $('detail').textContent = detail; $('status').dataset.kind = kind;
}

async function render() {
  const mine = ++run;
  output = null;
  $('download').disabled = true;
  $('next').hidden = true;
  document.body.classList.add('busy');
  const [name, , book] = PORTIONS[state.portion];
  const list = portionVerses(state.portion);
  const from = list.findIndex(([c, v]) => c === state.start[0] && v === state.start[1]);
  const area = { x: page.border + (page.cutW - page.textW) / 2, y: page.border + (page.cutH - page.textH) / 2, w: page.textW, h: page.textH };
  try {
    const font = await loadFont(STYLES[state.style].file);
    const verses = [], refs = [];
    let result, i = from, ch = null, text;
    // Add verses until the page is full.
    while (true) {
      const stop = Math.min(list.length, i + 4);
      for (; i < stop; i++) {
        const [c, v] = list[i];
        if (c !== ch) { text = await chapter(book, c); ch = c; }
        if (mine !== run) return;
        verses.push(prepare(text[v - 1], state.style, state.elohim)); refs.push(list[i]);
      }
      result = arrange(font, state.style, verses, state.size, area, state.whole);
      if (!result.all || i >= list.length) break;
    }
    if (mine !== run) return;
    draw(result.paths);
    document.body.classList.remove('busy');
    if (!result.words) { say('These letters are too big for the page.', 'Choose a smaller size.', 'warn'); return; }
    if (result.wide) { say('A word is wider than the page at this size.', 'Choose a smaller size.', 'warn'); return; }

    const a = refs[0], z = refs[result.count - 1];
    const range = result.count === 1 ? `${book} ${a.join(':')}` : `${book} ${a.join(':')} to ${a[0] === z[0] ? z[1] : z.join(':')}`;
    let detail = `${result.words} words on ${result.lines} ${result.lines === 1 ? 'line' : 'lines'}.`;
    let kind = '';
    if (result.partial) {
      kind = 'note';
      detail += result.count === 1 ? ' The page ends partway through the verse. Smaller letters will fit more.' : ' The last verse is cut off partway.';
    }
    if (result.all && i >= list.length) detail += ' That is the end of the portion.';
    say(`Fits ${range}`, detail, kind);
    $('preview').setAttribute('aria-label', `Preview of the wood page with ${range}`);
    output = { ...result, name: `torah-cut_${slug(name)}_${a.join('-')}_${state.style}_${state.size}mm.svg` };
    $('download').disabled = false;
  } catch (err) {
    if (mine !== run) return;
    console.error(err);
    draw([]);
    document.body.classList.remove('busy');
    say('The Torah text did not load.', 'Check the internet connection, then try again.', 'error');
  }
}
$('retry').onclick = render;

$('download').onclick = () => {
  if (!output) return;
  const url = URL.createObjectURL(new Blob([svgFile()], { type: 'image/svg+xml' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: output.name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  $('next').hidden = false;
  $('fileName').textContent = output.name;
};

setSize(state.size); showDims(); showZoom(); fillStart(); render();

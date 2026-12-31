import { BOOKS, PORTIONS } from './portions.js';
import { chapter, prepare, prepareOwn } from './text.js';
import { model } from './model.js?v=5';
import { STYLES, loadFont, arrange, centre } from './lettering.js';

// ---- The wood page, in millimetres. These come from the mini Torah's design files. ----
const PAGE = {
  cutW: 70.4, cutH: 70.4,   // red line as drawn, 0.2 mm per side allowed for the laser's cut
  textW: 48,  textH: 60,    // every letter stays inside this, centred. Teachers can change it, up to TEXT_MAX.
  visibleW: 67.6,           // the rolls hide the rest
  border: 1.5,              // blank edge around the cut line in the file
};
const TEXT_MAX = { textW: 67, textH: 68 }, TEXT_MIN = 10;   // the page itself is fixed: its size sets every other part's size
const SIZE = { min: 2, max: 4, step: 0.1, start: 3 };      // portion text; 2 mm was the smallest that read well in Dan's burn test
const OWN_MIN = 4;                                          // smallest letters for a name

const $ = id => document.getElementById(id);
const state = { mode: 'portion', own: '', ownSize: null, portion: 0, start: null, style: 'torah', size: SIZE.start, whole: false, elohim: true, view: 'torah' };
const page = { ...PAGE };
let output = null, run = 0, ownMost = 40;

// ---- Settings carried in the link, so a teacher can set the page once for the class ----
const query = new URLSearchParams(location.search);
const num = (k, lo, hi) => { const n = parseFloat(query.get(k)); return n >= lo && n <= hi ? n : null; };
page.textW = num('tw', TEXT_MIN, TEXT_MAX.textW) ?? page.textW;
page.textH = num('th', TEXT_MIN, TEXT_MAX.textH) ?? page.textH;
if (query.get('names') === 'elohim') state.elohim = false;
if (query.get('verses') === 'full') state.whole = true;
if (STYLES[query.get('style')]) state.style = query.get('style');
state.size = num('size', SIZE.min, SIZE.max) ?? state.size;
if (query.get('page') === 'name') state.mode = 'own';
if (state.mode === 'own' && state.style === 'trope') state.style = 'vowels';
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
// The slider serves both pages: 2 to 4 mm for a portion, or up to whatever fits for a name or letter.
const limits = () => state.mode === 'own' ? [Math.min(OWN_MIN, ownMost), ownMost] : [SIZE.min, SIZE.max];
function setSize(n) {
  if (!Number.isFinite(n)) return;
  const [lo, hi] = limits(), size = Math.round(Math.min(hi, Math.max(lo, n)) * 10) / 10;
  if (state.mode === 'own') state.ownSize = size; else state.size = size;
  showSize(size);
}
function showSize(size) {
  const [lo, hi] = limits();
  for (const el of [$('sizeRange'), $('sizeNumber')]) { el.min = lo; el.max = hi; el.step = SIZE.step; }
  $('sizeRange').value = size;
  if (document.activeElement !== $('sizeNumber')) $('sizeNumber').value = size;
  $('sizeRange').style.setProperty('--at', `${hi > lo ? (size - lo) / (hi - lo) * 100 : 100}%`);
}

// ---- A name or one letter ----
function showMode() {
  const own = state.mode === 'own';
  document.body.dataset.mode = state.mode;
  for (const el of document.querySelectorAll('[data-for]')) el.hidden = el.dataset.for !== state.mode;
  $('vowelKeys').hidden = state.style === 'torah';
  $('vowelsLabel').textContent = own ? 'With vowels' : 'Vowels';
  if (!own) showSize(state.size);
}
for (const r of document.querySelectorAll('[name=mode]')) {
  r.checked = r.value === state.mode;
  r.onchange = () => {
    state.mode = r.value;
    if (state.mode === 'own' && state.style === 'trope') pickStyle('vowels');
    showMode(); render();
  };
}
function pickStyle(style) {
  state.style = style;
  for (const r of document.querySelectorAll('[name=style]')) r.checked = r.value === style;
}
$('own').oninput = e => { state.own = e.target.value; render(); };
function type(text) {
  const box = $('own'), at = box.selectionStart, end = box.selectionEnd;
  if (text === null) box.setRangeText('', at === end ? Math.max(0, at - 1) : at, end, 'end');
  else if (box.value.length - (end - at) < box.maxLength) box.setRangeText(text, at, end, 'end');
  box.dispatchEvent(new Event('input'));
}
function key(label, name, text, cls = '') {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = label; b.className = cls;
  b.setAttribute('aria-label', name);
  b.onpointerdown = e => e.preventDefault();       // keeps the cursor in the text box
  b.onclick = () => type(text);
  return b;
}
$('letterKeys').append(...[...'אבגדהוזחטיכךלמםנןסעפףצץקרשת'].map(c => key(c, c, c)),
  key('Space', 'Space', ' ', 'wide'), key('New line', 'New line', '\n', 'wide'), key('Delete', 'Delete', null, 'wide'));
$('vowelKeys').append(...[['\u05b8', 'Kamatz'], ['\u05b7', 'Patach'], ['\u05b6', 'Segol'], ['\u05b5', 'Tzere'], ['\u05b4', 'Chirik'], ['\u05b9', 'Cholam'],
  ['\u05bb', 'Kubutz'], ['\u05b0', 'Shva'], ['\u05bc', 'Dagesh'], ['\u05b2', 'Chataf patach'], ['\u05b1', 'Chataf segol'], ['\u05b3', 'Chataf kamatz'],
  ['\u05c1', 'Shin dot', 'ש'], ['\u05c2', 'Sin dot', 'ש']].map(([m, name, on = 'ב']) => key(on + m, name, m)));

$('portion').value = state.portion;
$('portion').onchange = e => { state.portion = +e.target.value; fillStart(); render(); };
$('start').onchange = e => { state.start = pair(e.target.value); syncStart(); render(); };
for (const r of document.querySelectorAll('[name=style]')) {
  r.checked = r.value === state.style;
  r.onchange = () => { state.style = r.value; showMode(); render(); };
}
$('sizeRange').oninput = e => { setSize(+e.target.value); render(); };
$('sizeNumber').oninput = e => { const n = parseFloat(e.target.value); const [lo, hi] = limits(); if (n >= lo && n <= hi) { setSize(n); render(); } };
$('sizeNumber').onblur = e => { setSize(parseFloat(e.target.value)); $('sizeNumber').value = $('sizeRange').value; render(); };
$('sizeNumber').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };

let drawn = [], guide = null;
for (const b of $('views').children) b.onclick = () => { state.view = b.dataset.view; showView(); draw(drawn); };
function showView() {
  document.body.dataset.view = state.view;
  for (const b of $('views').children) b.setAttribute('aria-pressed', b.dataset.view === state.view);
}

// Teacher settings
const dims = { textW: 'dimTW', textH: 'dimTH' };
function showDims() { for (const [k, id] of Object.entries(dims)) $(id).value = page[k]; }
for (const [k, id] of Object.entries(dims)) {
  $(id).onchange = e => {
    const n = parseFloat(e.target.value);
    if (Number.isFinite(n)) page[k] = Math.min(TEXT_MAX[k], Math.max(TEXT_MIN, n));
    showDims(); render();
  };
}
$('reset').onclick = () => {
  page.textW = PAGE.textW; page.textH = PAGE.textH;
  $('elohim').checked = state.elohim = true;
  $('linkNote').textContent = 'Teacher settings are back to their defaults.';
  showDims(); render();
};
$('whole').checked = state.whole;
$('whole').onchange = e => { state.whole = e.target.checked; render(); };
$('elohim').checked = state.elohim;
$('elohim').onchange = e => { state.elohim = e.target.checked; render(); };
$('copyLink').onclick = async () => {
  const q = new URLSearchParams();
  for (const [k, p] of [['textW', 'tw'], ['textH', 'th']]) if (page[k] !== PAGE[k]) q.set(p, page[k]);
  if (!state.elohim) q.set('names', 'elohim');
  if (state.whole) q.set('verses', 'full');
  if (state.mode === 'own') q.set('page', 'name'); else q.set('size', state.size);
  q.set('style', state.style);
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

const GRAIN = `<defs><filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9 0.012" numOctaves="3" seed="7"/><feColorMatrix values="0 0 0 0 .48  0 0 0 0 .31  0 0 0 0 .14  0 0 0 .55 -.14"/></filter></defs>`;

function draw(paths) {
  drawn = paths;
  const { w, h } = file(), b = page.border, inModel = state.view === 'torah';
  const wood = `x="${b}" y="${b}" width="${page.cutW}" height="${page.cutH}"`;
  let hidden = '';
  if (!inModel) {
    const t = (PAGE.cutW - PAGE.visibleW) / 2;
    hidden = [b, b + page.cutW - t].map(x => `<rect class="roll" x="${x}" y="${b}" width="${t}" height="${page.cutH}"/>`).join('');
  }
  let svg = `${GRAIN}
<rect class="wood" ${wood}/><rect ${wood} filter="url(#grain)" opacity=".5"/>${hidden}
<g class="burn">${paths.map(d => `<path d="${d}"/>`).join('')}</g>${inModel ? '' : `<rect class="cut" ${wood}/>`}`;
  let view = { x: 0, y: 0, w, h };
  if (inModel) ({ svg, view } = model(page, svg));
  const el = $('preview');
  el.setAttribute('viewBox', [view.x, view.y, view.w, view.h].map(n => +n.toFixed(2)).join(' '));
  el.style.setProperty('--w', view.w.toFixed(2)); el.style.setProperty('--h', view.h.toFixed(2));
  el.innerHTML = svg;
  guide?.then(g => g.page({ paths, w, h })).catch(() => {});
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
  const area = { x: page.border + (page.cutW - page.textW) / 2, y: page.border + (page.cutH - page.textH) / 2, w: page.textW, h: page.textH };
  if (state.mode === 'own') return renderOwn(mine, area);
  const [name, , book] = PORTIONS[state.portion];
  const list = portionVerses(state.portion);
  const from = list.findIndex(([c, v]) => c === state.start[0] && v === state.start[1]);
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
      detail += ` The page ends partway through verse ${z[1]}.`;
      if (state.whole) detail += ' Choose smaller letters to fit all of it.';
    }
    if (result.all && i >= list.length) detail += ' That is the end of the portion.';
    say(`Fits ${range}`, detail, kind);
    $('preview').setAttribute('aria-label', `Preview of the mini Torah page with ${range}`);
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

async function renderOwn(mine, area) {
  try {
    const font = await loadFont(STYLES[state.style].file);
    if (mine !== run) return;
    const { lines, dropped } = prepareOwn(state.own, state.style, state.elohim);
    document.body.classList.remove('busy');
    if (!lines.length) {
      draw([]);
      say(dropped ? 'This page burns Hebrew letters only.' : 'Type a Hebrew name or one letter.', 'You can use the letter buttons.', dropped ? 'warn' : '');
      return;
    }
    const result = centre(font, state.style, lines, state.ownSize, area);
    ownMost = result.most;
    showSize(result.size);
    draw(result.paths);
    const count = lines.length === 1 ? '1 line' : `${lines.length} lines`;
    say('Centered on the page', `${count}, letters ${result.size} mm tall.${dropped ? ' Anything that is not Hebrew was left out.' : ''}`);
    $('preview').setAttribute('aria-label', `Preview of the mini Torah page with ${lines.join(', ')}`);
    output = { paths: result.paths, name: `torah-cut_${lines.join('').length === 1 ? 'letter' : 'name'}_${state.style}_${result.size}mm.svg` };
    $('download').disabled = false;
  } catch (err) {
    if (mine !== run) return;
    console.error(err);
    draw([]);
    document.body.classList.remove('busy');
    say('The lettering did not load.', 'Check the internet connection, then try again.', 'error');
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

// ---- The two halves of the site: burning the page and building the Torah. The 3D part loads only when it's opened. ----
async function showHalf() {
  const build = location.hash === '#build';
  $('burn').hidden = build; $('build').hidden = !build;
  for (const a of document.querySelectorAll('.top a')) {
    if ((a.hash === '#build') === build) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  document.title = build ? 'Build your Torah · Torah Cut' : 'Torah Cut';
  scrollTo(0, 0);
  if (build) {
    guide ??= import('./build/build.js?v=5');
    guide.catch(() => { guide = null; $('stageNote').hidden = false; $('stageNote').textContent = 'The animation did not load. The written steps still work.'; });
    (await guide).open({ paths: drawn, w: file().w, h: file().h });
  } else (await guide)?.close();
}
addEventListener('hashchange', showHalf);

showMode(); showDims(); showView(); fillStart(); render(); showHalf();

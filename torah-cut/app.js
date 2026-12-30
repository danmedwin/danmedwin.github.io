import { BOOKS, PORTIONS } from './portions.js';
import { chapter, prepare, prepareOwn } from './text.js';
import { model } from './model.js';
import { SHELF, layShelf, shelfParts, shelfPicture } from './shelf.js';
import { STYLES, loadFont, arrange, centre } from './lettering.js';

// ---- The wood page, in millimetres. These come from the mini Torah's design files. ----
const PAGE = {
  cutW: 63.8, cutH: 70.1,   // red line as drawn, 0.2 mm per side allowed for the laser's cut
  textW: 48,  textH: 60,    // every letter stays inside this, centred. Teachers can change it, up to TEXT_MAX.
  visibleW: 61,             // the rolls hide the rest
  border: 1.5,              // blank edge around the cut line in the file
};
const TEXT_MAX = { textW: 61, textH: 68 }, TEXT_MIN = 10;   // the page itself is fixed: its size sets every other part's size
const SIZE = { min: 2, max: 4, step: 0.1, start: 3 };      // portion text; 2 mm was the smallest that read well in Dan's burn test
const OWN_MIN = 4;                                          // smallest letters for a name

const $ = id => document.getElementById(id);
const state = { part: 'page', file: 'both', mode: 'portion', own: '', ownSize: null, portion: 0, start: null, style: 'torah', size: SIZE.start, whole: false, elohim: true, view: 'torah' };
const page = { ...PAGE };
const output = { page: null, shelf: null };
let shelfPaths = [], shelfOk = false, shelfRun = 0;
let run = 0, ownMost = 40;

// ---- Settings carried in the link, so a teacher can set the page once for the class ----
const query = new URLSearchParams(location.search);
const num = (k, lo, hi) => { const n = parseFloat(query.get(k)); return n >= lo && n <= hi ? n : null; };
page.textW = num('tw', TEXT_MIN, TEXT_MAX.textW) ?? page.textW;
page.textH = num('th', TEXT_MIN, TEXT_MAX.textH) ?? page.textH;
if (query.get('names') === 'elohim') state.elohim = false;
if (query.get('verses') === 'full') state.whole = true;
if (STYLES[query.get('style')]) state.style = query.get('style');
state.size = num('size', SIZE.min, SIZE.max) ?? state.size;
if (['page', 'shelf', 'blank'].includes(query.get('file'))) state.file = query.get('file');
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
  const shelf = state.part === 'shelf';
  document.body.dataset.part = state.part;
  (shelf ? $('shelfKeys') : $('own').parentElement).append($('keys'));
  $('vowelKeys').hidden = !shelf && state.style === 'torah';
  showReady();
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
  const box = state.part === 'shelf' ? shelfField : $('own'), at = box.selectionStart, end = box.selectionEnd;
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
$('letterKeys').children[28].id = 'lineKey';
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

let drawn = [];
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
  if (state.file !== 'both') q.set('file', state.file);
  q.set('style', state.style);
  const link = `${location.origin}${location.pathname}?${q}`;
  try { await navigator.clipboard.writeText(link); $('linkNote').textContent = 'Copied. Students who open it start with these settings.'; }
  catch { $('linkNote').textContent = link; }
};

// ---- Drawing ----
const file = () => ({ w: +(page.cutW + 2 * page.border).toFixed(3), h: +(page.cutH + 2 * page.border).toFixed(3) });

// One laser file with the page, the shelf, or both (the shelf under the page). Steps run in order of colour:
// black engraves, then blue and red cut. Red outlines come last so nothing shifts before its lettering is done.
const APART = 3;       // wood between the two pieces
function svgFile(kind) {
  const size = file(), b = page.border, hasPage = kind === 'both' || kind === 'page', cutShelf = kind === 'both' || kind === 'shelf';
  const px = kind === 'both' ? (SHELF.w - size.w) / 2 : 0, sy = kind === 'both' ? size.h - 2 * b + APART : 0;
  const w = hasPage && !cutShelf ? size.w : SHELF.w, h = +(hasPage ? (cutShelf ? sy + SHELF.h : size.h) : SHELF.h).toFixed(3);
  const n = v => +v.toFixed(3), shelf = shelfParts(), text = [], holes = [], outlines = [];
  const group = (x, y, inner) => `<g transform="translate(${n(x)} ${n(y)})">${inner}</g>`;
  if (hasPage) {
    text.push(group(px, 0, output.page.paths.map(d => `<path d="${d}"/>`).join('\n')));
    outlines.push(group(px, 0, `<path d="M${b} ${b}H${n(b + page.cutW)}V${n(b + page.cutH)}H${b}Z"/>`));
  }
  if (kind !== 'page') text.push(group(shelf.textAt[0], sy + shelf.textAt[1], shelfPaths.map(d => `<path d="${d}"/>`).join('\n')));
  if (cutShelf) {
    holes.push(group(0, sy, `<path d="${shelf.holes}"/>`));
    outlines.push(group(0, sy, `<path d="${shelf.outline}"/>`));
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}">
<g id="engrave-text" fill="#000000" stroke="none">
${text.join('\n')}
</g>${holes.length ? `
<g id="holes" fill="none" stroke="#0000ff" stroke-width="0.1">${holes.join('')}</g>` : ''}${outlines.length ? `
<g id="outline-cut-last" fill="none" stroke="#ff0000" stroke-width="0.1">${outlines.join('')}</g>` : ''}
</svg>
`;
}
// Whether the chosen file can be made now. A blank shelf is fine beside a page, but not on its own.
function ready() {
  if (state.file === 'page') return !!output.page;
  if (state.file === 'both') return !!output.page && shelfOk;
  return !!output.shelf;
}
function showReady() {
  $('download').disabled = !ready();
  $('nudge').hidden = state.file === 'page' || state.part === 'shelf' || !!$('shelfName').value.trim();
}

const GRAIN = `<defs><filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9 0.012" numOctaves="3" seed="7"/><feColorMatrix values="0 0 0 0 .48  0 0 0 0 .31  0 0 0 0 .14  0 0 0 .55 -.14"/></filter></defs>`;

function draw(paths) {
  drawn = paths;
  const el = $('preview');
  if (state.part === 'shelf' && state.view !== 'torah') {
    el.setAttribute('viewBox', `0 0 ${SHELF.w} ${SHELF.h}`);
    el.style.setProperty('--w', SHELF.w); el.style.setProperty('--h', SHELF.h);
    el.innerHTML = GRAIN + shelfPicture(shelfPaths, state.file !== 'blank');
    return;
  }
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
  if (inModel) ({ svg, view } = model(page, svg, SHELF, shelfPicture(shelfPaths, false)));
  el.setAttribute('viewBox', [view.x, view.y, view.w, view.h].map(n => +n.toFixed(2)).join(' '));
  el.style.setProperty('--w', view.w.toFixed(2)); el.style.setProperty('--h', view.h.toFixed(2));
  el.innerHTML = svg;
}

// Each piece keeps its own message. The one being worked on is shown.
const messages = { page: ['Loading the text…', '', ''], shelf: ['', '', ''] };
function say(main, detail = '', kind = '', part = 'page') { messages[part] = [main, detail, kind]; showStatus(); }
function showStatus() {
  const [main, detail, kind] = messages[state.part];
  $('fit').textContent = main; $('detail').textContent = detail; $('status').dataset.kind = kind;
  showReady();
}

// ---- The shelf ----
const shelfFields = ['shelfName', 'shelfPortion', 'shelfVerses'].map($);
let shelfField = shelfFields[0];
const filled = { shelfPortion: '', shelfVerses: '' };
// The portion and verses follow the page. A student's own wording stays until the page changes.
function fillShelf(portion, verses) {
  for (const [id, text] of [['shelfPortion', portion], ['shelfVerses', verses]]) {
    if (text !== filled[id]) $(id).value = filled[id] = text;
  }
  return renderShelf();
}
async function renderShelf() {
  const mine = ++shelfRun;
  output.shelf = null; shelfOk = false;
  const [name, portion, verses] = shelfFields.map(f => f.value.trim());
  try {
    const result = await layShelf([name, [portion, verses].filter(Boolean).join(' · ')], state.elohim);
    if (mine !== shelfRun) return;
    shelfPaths = result.paths;
    shelfOk = !result.missing;
    if (result.missing) say(`The lettering has no “${result.missing}”.`, 'Take it out to continue.', 'warn', 'shelf');
    else if (!result.paths.length) say('Type a name for the shelf.', '', '', 'shelf');
    else {
      output.shelf = true;
      const sizes = result.sizes.map(s => s.toFixed(1));
      if (Math.min(...result.sizes) < SIZE.min) say('These letters may be too small to read.', `The smallest are ${Math.min(...result.sizes).toFixed(1)} mm. Shorter text makes them bigger.`, 'warn', 'shelf');
      else say('Fits the front of the shelf', name && sizes[1] ? `Name ${sizes[0]} mm tall, second line ${sizes[1]} mm.` : `Letters ${sizes[0]} mm tall.`, '', 'shelf');
    }
  } catch (err) {
    if (mine !== shelfRun) return;
    console.error(err);
    shelfPaths = [];
    say('The lettering did not load.', 'Check the internet connection, then try again.', 'error', 'shelf');
  }
  draw(drawn);
}
for (const f of shelfFields) {
  f.onfocus = () => { shelfField = f; };
  f.oninput = () => { $('next').hidden = true; renderShelf(); };
}
$('file').value = state.file;
$('file').onchange = e => { state.file = e.target.value; $('next').hidden = true; showReady(); draw(drawn); };
$('addName').onclick = () => { document.querySelector('[name=part][value=shelf]').click(); $('shelfName').focus(); };
for (const r of document.querySelectorAll('[name=part]')) {
  r.checked = r.value === state.part;
  r.onchange = () => {
    state.part = r.value;
    $('next').hidden = true;
    if (state.view === 'page' && state.part === 'shelf' || state.view === 'real') state.view = state.part === 'shelf' ? 'page' : 'torah';
    showView(); showMode(); showStatus(); draw(drawn);
  };
}

async function render() {
  const mine = ++run;
  output.page = null;
  $('download').disabled = state.file === 'page' || state.file === 'both';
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
    output.page = { ...result, name: `torah-cut_${slug(name)}_${a.join('-')}_${state.style}_${state.size}mm.svg` };
    showStatus();
    fillShelf(`${name} · ${PORTIONS[state.portion][1]}`, range.replace(' to ', '–'));
  } catch (err) {
    if (mine !== run) return;
    console.error(err);
    draw([]);
    document.body.classList.remove('busy');
    say('The Torah text did not load.', 'Check the internet connection, then try again.', 'error');
  }
}

async function renderOwn(mine, area) {
  fillShelf('', '');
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
    output.page = { paths: result.paths, name: `torah-cut_${lines.join('').length === 1 ? 'letter' : 'name'}_${state.style}_${result.size}mm.svg` };
    showStatus();
  } catch (err) {
    if (mine !== run) return;
    console.error(err);
    draw([]);
    document.body.classList.remove('busy');
    say('The lettering did not load.', 'Check the internet connection, then try again.', 'error');
  }
}
$('retry').onclick = () => { render(); renderShelf(); };

$('download').onclick = () => {
  if (!ready()) return;
  const kind = state.file, who = slug($('shelfName').value);
  const name = kind === 'page' ? output.page.name
    : kind === 'both' ? output.page.name.replace('torah-cut_', `torah-cut_${who ? who + '_' : ''}`) : `torah-cut_${who ? who + '_' : ''}${kind === 'shelf' ? 'shelf' : 'shelf-lettering'}.svg`;
  const url = URL.createObjectURL(new Blob([svgFile(kind)], { type: 'image/svg+xml' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  $('next').hidden = false;
  $('fileName').textContent = name;
  const black = '<li>Set the <i class="k"></i> black letters to <b>Engrave</b>.</li>', red = 'the <i class="r"></i> red outline';
  const build = '<li>When you build the stand, slide the shelf in with the lettering facing up, at the front.</li>';
  $('steps').innerHTML = kind === 'blank' ? `<li>Lay the blank shelf in the machine. The two plus-shaped holes sit a little closer to its front edge. Turn that edge toward you.</li>
<li>Upload the file and drag the letters onto the front strip, between the edge and the holes.</li>${black}${build}`
    : `<li>Upload the file and place it on your wood.</li>${black}
<li>Set ${kind === 'page' ? red : `the <i class="b"></i> blue holes and the <i class="r"></i> red outline${kind === 'both' ? 's' : ''}`} to <b>Cut</b>, and make sure red runs last.</li>${kind === 'page' ? '' : build}`;
};

showMode(); showDims(); showView(); fillStart(); render();

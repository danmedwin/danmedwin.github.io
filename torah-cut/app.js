import { BOOKS, PORTIONS } from './portions.js';
import { chapter, prepare, prepareOwn, excerpt, showQuote } from './text.js?v=7';
import { model } from './model.js?v=7';
import { STYLES, loadFont, arrange, centre, fill } from './lettering.js?v=7';
import { QUOTES } from './quotes.js?v=7';
import { LINE, layLine, writeDate, writeVerses } from './line.js?v=7';

// ---- The wood page, in millimetres. These come from the mini Torah's design files. ----
const PAGE = {
  cutW: 70.4, cutH: 70.4,   // red line as drawn, 0.2 mm per side allowed for the laser's cut
  textW: 48,  textH: 60,    // every letter stays inside this, centred. Teachers can change it, up to TEXT_MAX.
  visibleW: 67.6,           // the rolls hide the rest
  border: 1.5,              // blank edge around the cut line in the file
};
const TEXT_MAX = { textW: 67, textH: 68 }, TEXT_MIN = 10;   // the page itself is fixed: its size sets every other part's size
const SIZE = { min: 2, max: 4, step: 0.1, start: 3 };      // portion text; 2 mm was the smallest that read well in Dan's burn test
const OWN_MIN = 4;                                          // smallest letters for a name or a quote, if there is room
const LINE_GAP = 2.8;                                       // between the Torah text and the small line under it

const $ = id => document.getElementById(id);
const state = { mode: 'portion', own: '', ownSize: null, quote: 0, verse: null, quoteSize: null,
  line: { on: false, name: '', date: '', hebrew: false, portion: true, verses: false, size: LINE.start }, portion: 0, start: null, style: 'torah', size: SIZE.start, whole: false, elohim: true, view: 'torah' };
const page = { ...PAGE };
let output = null, run = 0, ownMost = 40, line = null;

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
if (query.get('page') === 'quote') state.mode = 'quote';
if (query.get('line') === 'yes') state.line.on = true;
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
  $('linePortion').append(g.cloneNode(true));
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
  fillQuotes();
}

// ---- One quote ----
function fillQuotes() {
  state.quote = 0; state.quoteSize = null;
  const list = portionVerses(state.portion);
  state.verse = list[0];
  const span = (cls, text, more = {}) => Object.assign(document.createElement('span'), { className: cls, textContent: text, ...more });
  const row = (i, ...kids) => {
    const label = document.createElement('label'), pick = Object.assign(document.createElement('input'), { type: 'radio', name: 'quote', value: i, checked: i === state.quote });
    pick.onchange = () => { state.quote = i; state.quoteSize = null; render(); };
    label.append(pick, ...kids);
    return label;
  };
  const rows = QUOTES[PORTIONS[state.portion][0]].map((q, i) => row(i, span('he', showQuote(q.hebrew, state.elohim), { lang: 'he', dir: 'rtl' }),
    span('meaning', q.meaning), span('sound', q.sound), span('at', q.at.join(':'))));
  const any = document.createElement('select');
  any.append(...list.map(v => new Option(v.join(':'), v.join(':'))));
  any.setAttribute('aria-label', 'Verse');
  const last = row(-1, span('meaning', 'Another verse', { style: 'grid-column: auto' }), any);
  last.className = 'any';
  any.onchange = () => { state.verse = pair(any.value); last.querySelector('input').checked = true; state.quote = -1; state.quoteSize = null; render(); };
  $('quotes').replaceChildren(...rows, last);
}
function syncStart() {
  const at = state.start.join(':');
  $('start').value = at;
  for (const b of $('aliyot').children) b.setAttribute('aria-pressed', b.dataset.at === at);
}
// The slider serves both pages: 2 to 4 mm for a portion, or up to whatever fits for a name or letter.
const limits = () => state.mode !== 'portion' ? [Math.min(OWN_MIN, ownMost), ownMost] : [SIZE.min, SIZE.max];
function setSize(n) {
  if (!Number.isFinite(n)) return;
  const [lo, hi] = limits(), size = Math.round(Math.min(hi, Math.max(lo, n)) * 10) / 10;
  if (state.mode === 'own') state.ownSize = size; else if (state.mode === 'quote') state.quoteSize = size; else state.size = size;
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
  for (const el of document.querySelectorAll('[data-for]')) el.hidden = !el.dataset.for.split(' ').includes(state.mode);
  $('vowelKeys').hidden = state.style === 'torah';
  $('vowelsLabel').textContent = own ? 'With vowels' : 'Vowels';
  if (state.mode === 'portion') showSize(state.size);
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
function type(text, box) {
  const at = box.selectionStart, end = box.selectionEnd;
  if (text === null) box.setRangeText('', at === end ? Math.max(0, at - 1) : at, end, 'end');
  else if (box.value.length - (end - at) < box.maxLength) box.setRangeText(text, at, end, 'end');
  box.dispatchEvent(new Event('input'));
}
function key(label, name, text, cls = '', box = 'own') {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = label; b.className = cls;
  b.setAttribute('aria-label', name);
  b.onpointerdown = e => e.preventDefault();       // keeps the cursor in the text box
  b.onclick = () => type(text, $(box));
  return b;
}
const ALEPHBET = [...'אבגדהוזחטיכךלמםנןסעפףצץקרשת'];
$('letterKeys').append(...ALEPHBET.map(c => key(c, c, c)),
  key('Space', 'Space', ' ', 'wide'), key('New line', 'New line', '\n', 'wide'), key('Delete', 'Delete', null, 'wide'));
$('vowelKeys').append(...[['\u05b8', 'Kamatz'], ['\u05b7', 'Patach'], ['\u05b6', 'Segol'], ['\u05b5', 'Tzere'], ['\u05b4', 'Chirik'], ['\u05b9', 'Cholam'],
  ['\u05bb', 'Kubutz'], ['\u05b0', 'Shva'], ['\u05bc', 'Dagesh'], ['\u05b2', 'Chataf patach'], ['\u05b1', 'Chataf segol'], ['\u05b3', 'Chataf kamatz'],
  ['\u05c1', 'Shin dot', 'ש'], ['\u05c2', 'Sin dot', 'ש']].map(([m, name, on = 'ב']) => key(on + m, name, m)));

// ---- The small line at the bottom of the page ----
$('lineKeys').append(...ALEPHBET.map(c => key(c, c, c, '', 'lineName')),
  key('Space', 'Space', ' ', 'wide', 'lineName'), key('Delete', 'Delete', null, 'wide', 'lineName'));
$('lineKeysOn').onclick = () => {
  const show = $('lineKeys').hidden;
  $('lineKeys').hidden = !show;
  $('lineKeysOn').textContent = show ? 'Hide Hebrew letters' : 'Show Hebrew letters';
  $('lineKeysOn').setAttribute('aria-expanded', show);
};
$('lineOn').checked = state.line.on; $('line').hidden = !state.line.on;
$('lineOn').onchange = e => { state.line.on = e.target.checked; $('line').hidden = !state.line.on; render(); };
$('lineName').oninput = e => { state.line.name = e.target.value; render(); };
$('lineDate').onchange = e => { state.line.date = e.target.value; render(); };
$('linePortionOn').onchange = e => { state.line.portion = e.target.checked; render(); };
$('lineVersesOn').onchange = e => { state.line.verses = e.target.checked; render(); };
for (const r of document.querySelectorAll('[name=lang]')) r.onchange = () => { state.line.hebrew = r.value === 'he'; render(); };
const setLine = n => { state.line.size = Math.round(Math.min(+$('lineSize').max, Math.max(LINE.min, n)) * 10) / 10; render(); };
$('lineSize').oninput = e => setLine(+e.target.value);
$('lineSizeBox').oninput = e => { const n = parseFloat(e.target.value); if (n >= LINE.min && n <= +e.target.max) setLine(n); };
$('lineSizeBox').onchange = e => { const n = parseFloat(e.target.value); e.target.value = $('lineSize').value; if (Number.isFinite(n)) setLine(n); };
$('lineSizeBox').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
function showLine() {
  $('lineNote').textContent = !line ? '' : line.failed ? 'The lettering for this line did not load. Check the internet connection.' : line.missing ? `This line can't burn “${line.missing}”. Take it out of the name.`
    : !line.paths.length ? 'Add a name, or something else to show.' : line.size < LINE.min - 0.05 ? 'This is too much to read well. Leave something out.' : '';
  if (!line?.paths.length) return;
  const lo = Math.min(LINE.min, line.most), hi = line.most, now = Math.min(hi, Math.round(line.size * 10) / 10);
  for (const el of [$('lineSize'), $('lineSizeBox')]) { el.min = lo; el.max = hi; }
  $('lineSize').value = now;
  if (document.activeElement !== $('lineSizeBox')) $('lineSizeBox').value = now;
  $('lineSize').style.setProperty('--at', `${hi > lo ? (now - lo) / (hi - lo) * 100 : 100}%`);
}
// verses: the first and last verse on the page, or null for a name or letter
async function makeLine(verses) {
  const p = state.line, bottom = page.border + page.cutH;
  if (!p.on) return null;
  const [english, hebrew, book] = PORTIONS[state.portion];
  const parts = [p.name.trim(), p.portion && (p.hebrew ? [`פרשת ${hebrew}`, hebrew] : [`Parashat ${english}`, english]), p.verses && verses && writeVerses(book, ...verses, p.hebrew), writeDate(p.date, p.hebrew)];
  try { return await layLine(parts, p.size, state.elohim, page.border + page.cutW / 2, bottom); }
  catch (err) { console.error(err); return { paths: [], top: bottom, failed: true }; }
}
// The Torah text gives up only the height that the small line needs.
const above = (area, made) => made?.paths.length ? { ...area, h: Math.min(area.h, made.top - LINE_GAP - area.y) } : area;

function setPortion(i) { state.portion = i; $('portion').value = $('linePortion').value = i; fillStart(); render(); }
$('portion').value = $('linePortion').value = state.portion;
$('portion').onchange = $('linePortion').onchange = e => setPortion(+e.target.value);
$('start').onchange = e => { state.start = pair(e.target.value); syncStart(); render(); };
for (const r of document.querySelectorAll('[name=style]')) {
  r.checked = r.value === state.style;
  r.onchange = () => { state.style = r.value; state.quoteSize = null; showMode(); render(); };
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
$('elohim').onchange = e => { state.elohim = e.target.checked; fillQuotes(); render(); };
$('copyLink').onclick = async () => {
  const q = new URLSearchParams();
  for (const [k, p] of [['textW', 'tw'], ['textH', 'th']]) if (page[k] !== PAGE[k]) q.set(p, page[k]);
  if (!state.elohim) q.set('names', 'elohim');
  if (state.whole) q.set('verses', 'full');
  if (state.mode === 'own') q.set('page', 'name'); else if (state.mode === 'quote') q.set('page', 'quote'); else q.set('size', state.size);
  if (state.line.on) q.set('line', 'yes');
  q.set('style', state.style);
  const link = `${location.origin}${location.pathname}?${q}`;
  try { await navigator.clipboard.writeText(link); $('linkNote').textContent = 'Copied. Students who open it start with these settings.'; }
  catch { $('linkNote').textContent = link; }
};

// ---- Drawing ----
const sheet = () => ({ w: +(page.cutW + 2 * page.border).toFixed(3), h: +(page.cutH + 2 * page.border).toFixed(3) });

function svgFile() {
  const { w, h } = sheet(), b = page.border;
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
  const { w, h } = sheet(), b = page.border, inModel = state.view === 'torah';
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
  guide?.then(g => g.page({ paths, ...sheet() })).catch(() => {});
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
  if (state.mode === 'quote') return renderQuote(mine, area);
  const [name, , book] = PORTIONS[state.portion];
  const list = portionVerses(state.portion);
  const from = list.findIndex(([c, v]) => c === state.start[0] && v === state.start[1]);
  try {
    const font = await loadFont(STYLES[state.style].file);
    const verses = [], refs = [];
    let result, i = from, ch = null, text, small = await makeLine([list[from], list[from]]);
    // Add verses until the page is full.
    while (true) {
      const stop = Math.min(list.length, i + 4);
      for (; i < stop; i++) {
        const [c, v] = list[i];
        if (c !== ch) { text = await chapter(book, c); ch = c; }
        if (mine !== run) return;
        verses.push(prepare(text[v - 1], state.style, state.elohim)); refs.push(list[i]);
      }
      result = arrange(font, state.style, verses, state.size, above(area, small), state.whole);
      if (!result.all || i >= list.length) break;
    }
    // The small line can name the verses, and it can need a second line to do it. That takes room from the text, so go round again.
    const a = refs[0], last = () => refs[result.count - 1] || a;
    let z = last(), next = await makeLine([a, z]);
    while (next && next.top < small.top - 0.01) {
      small = next;
      result = arrange(font, state.style, verses, state.size, above(area, small), state.whole);
      z = last(); next = await makeLine([a, z]);
    }
    if (mine !== run) return;
    line = next; showLine();
    if (line) result.paths.push(...line.paths);
    draw(result.paths);
    document.body.classList.remove('busy');
    if (!result.words) { say('These letters are too big for the page.', 'Choose a smaller size.', 'warn'); return; }
    if (result.wide) { say('A word is wider than the page at this size.', 'Choose a smaller size.', 'warn'); return; }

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
    allowDownload();
  } catch (err) {
    if (mine !== run) return;
    console.error(err);
    draw([]);
    document.body.classList.remove('busy');
    say('The Torah text did not load.', 'Check the internet connection, then try again.', 'error');
  }
}

// Everything on the small line has to be burnable too.
const allowDownload = () => { $('download').disabled = !!(line?.missing || line?.failed); };

async function renderQuote(mine, area) {
  const [name, , book] = PORTIONS[state.portion], quote = QUOTES[name][state.quote], [c, v] = quote ? quote.at : state.verse;
  try {
    const [font, text] = await Promise.all([loadFont(STYLES[state.style].file), chapter(book, c)]);
    if (mine !== run) return;
    let words = prepare(text[v - 1], state.style, state.elohim);
    if (quote) words = excerpt(words, quote.hebrew);
    if (!words) throw new Error(`Quote not found in ${book} ${c}:${v}`);
    const small = await makeLine([[c, v], [c, v]]);
    if (mine !== run) return;
    line = small; showLine();
    const result = fill(font, state.style, words, state.quoteSize, above(area, line));
    if (line) result.paths.push(...line.paths);
    ownMost = result.most;
    showSize(result.size);
    draw(result.paths);
    document.body.classList.remove('busy');
    const tiny = result.size < SIZE.min;
    say(`${book} ${c}:${v}`, tiny ? 'This verse is too long to read well on the wood. Choose a shorter one.' : `Letters ${result.size} mm tall, on ${result.lines} ${result.lines === 1 ? 'line' : 'lines'}.`, tiny ? 'warn' : '');
    $('preview').setAttribute('aria-label', `Preview of the mini Torah page with a quote from ${book} ${c}:${v}`);
    if (tiny) return;
    output = { paths: result.paths, name: `torah-cut_${slug(name)}_quote_${c}-${v}_${state.style}_${result.size}mm.svg` };
    allowDownload();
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
    const small = await makeLine(null);
    if (mine !== run) return;
    line = small; showLine();
    const { lines, dropped } = prepareOwn(state.own, state.style, state.elohim);
    document.body.classList.remove('busy');
    if (!lines.length) {
      draw(line?.paths || []);
      say(dropped ? 'This page burns Hebrew letters only.' : 'Type a Hebrew name or one letter.', 'You can use the letter buttons.', dropped ? 'warn' : '');
      return;
    }
    const result = centre(font, state.style, lines, state.ownSize, above(area, line));
    if (line) result.paths.push(...line.paths);
    ownMost = result.most;
    showSize(result.size);
    draw(result.paths);
    const count = lines.length === 1 ? '1 line' : `${lines.length} lines`;
    say('Centered on the page', `${count}, letters ${result.size} mm tall.${dropped ? ' Anything that is not Hebrew was left out.' : ''}`);
    $('preview').setAttribute('aria-label', `Preview of the mini Torah page with ${lines.join(', ')}`);
    output = { paths: result.paths, name: `torah-cut_${lines.join('').length === 1 ? 'letter' : 'name'}_${state.style}_${result.size}mm.svg` };
    allowDownload();
  } catch (err) {
    if (mine !== run) return;
    console.error(err);
    draw([]);
    document.body.classList.remove('busy');
    say('The lettering did not load.', 'Check the internet connection, then try again.', 'error');
  }
}
$('retry').onclick = render;

function save(svg, name) {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  $('next').hidden = false;
  $('fileName').textContent = name;
}
$('download').onclick = () => { if (output) save(svgFile(), output.name); };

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
    guide ??= import('./build/build.js?v=7');
    guide.catch(() => { guide = null; $('stageNote').hidden = false; $('stageNote').textContent = 'The animation did not load. The written steps still work.'; });
    (await guide).open({ paths: drawn, ...sheet() });
  } else (await guide)?.close();
}
addEventListener('hashchange', showHalf);

showMode(); showDims(); showView(); fillStart(); render(); showHalf();

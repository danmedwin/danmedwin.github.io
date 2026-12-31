// Gets Torah text and prepares it for the three lettering styles.
import { BOOKS } from './portions.js';

const VERSION = "hebrew|Tanach with Ta'amei Hamikra";
const memory = new Map();

// A saved copy in text/<Book>.json is used first, if the site has one (see tools/save-text.mjs).
// Otherwise each chapter comes straight from Sefaria and is kept in this browser for next time.
const savedBooks = new Map();
function savedBook(book) {
  if (!savedBooks.has(book)) {
    savedBooks.set(book, fetch(`text/${book}.json`).then(r => (r.ok ? r.json() : null)).catch(() => null));
  }
  return savedBooks.get(book);
}

export function chapter(book, ch) {
  const key = `${book}.${ch}`;
  if (!memory.has(key)) {
    const job = load(book, ch, key);
    memory.set(key, job);
    job.catch(() => memory.delete(key));
  }
  return memory.get(key);
}

async function load(book, ch, key) {
  const saved = await savedBook(book);
  if (saved) return saved[ch - 1];
  const slot = `torah-cut:1:${key}`;
  try { const hit = JSON.parse(localStorage.getItem(slot)); if (hit) return hit; } catch {}
  const res = await fetch(`https://www.sefaria.org/api/v3/texts/${key}?version=${encodeURIComponent(VERSION)}`);
  if (!res.ok) throw new Error(`Sefaria answered ${res.status}`);
  const verses = (await res.json()).versions?.[0]?.text;
  if (!Array.isArray(verses) || verses.length !== BOOKS[book][ch - 1]) throw new Error('Unexpected text from Sefaria');
  try { localStorage.setItem(slot, JSON.stringify(verses)); } catch {}
  return verses;
}

// Everything but the dots that scribes write over certain words (\u05c4), such as Genesis 33:4.
const MARKS = /[\u0591-\u05bd\u05bf\u05c1\u05c2\u05c5\u05c7]/g;
const TROPE = /[\u0591-\u05af\u05bd]/g;
const letters = w => w.replace(/[^\u05d0-\u05ea]/g, '');

// Splits a word into letters, each with the marks that follow it.
const clusters = w => w.match(/[\u05d0-\u05ea][^\u05d0-\u05ea]*/g) || [];

// Pieces may be ruined or thrown away, so God's name is not spelled out.
export function guardName(word, elohim = true) {
  const plain = letters(word);
  if (/^[ושהכלבמ]{0,3}יהוה$/.test(plain)) {
    const c = clusters(word), prefix = c.slice(0, -4).join('');
    const trope = (c.slice(-4).join('').match(/[\u0591-\u05af]/g) || []).join('');
    const after = word.match(/[\u05c0\u05c3]+$/)?.[0] || '';
    return `${prefix}ה${trope}\u05f3${after}`;
  }
  if (plain === 'יה') {
    const c = clusters(word);
    return `${c[0]}\u2011${c[1]}`;
  }
  if (elohim && /^[ושהכלבמ]{0,3}אל(הים|הי|היך|היכם|הינו|היו|היה|היהם|הימו|והי|וה)$/.test(plain)) {
    const c = clusters(word);
    const i = c.findIndex((x, n) => x[0] === 'ל' && c[n - 1]?.[0] === 'א') + 1;
    const at = c[i][0] === 'ו' ? i + 1 : i;
    c[at] = 'ק' + c[at].slice(1).replace('\u05bc', '');
    return c.join('');
  }
  return word;
}

// Cleans up text a student typed. Returns { lines, dropped }; dropped is true if anything wasn't Hebrew.
export function prepareOwn(typed, style, elohim = true) {
  const plain = typed.replace(/[\u200c-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/[\u2018\u2019']/g, '\u05f3')
    .replace(/[\u201c\u201d"]/g, '\u05f4').replace(/[-\u2010-\u2015]/g, '\u05be');
  const hebrew = plain.replace(/[^\u05d0-\u05ea\u05b0-\u05bc\u05be\u05c1\u05c2\u05c7\u05f3\u05f4\s]/g, '');
  const lines = hebrew.split('\n').map(line => {
    const words = line.trim().split(/\s+/).filter(w => letters(w)).map(w => guardName(w, elohim));
    const text = words.join(' ');
    return style === 'torah' ? text.replace(MARKS, '') : text;
  }).filter(Boolean);
  return { lines, dropped: hebrew.length !== plain.length };
}

// Finds a quote's words (from quotes.js) in a prepared verse. Returns null if the verse doesn't have them.
export function excerpt(units, hebrew, elohim = true) {
  const want = hebrew.split(' '), bare = want.map(letters);
  const at = units.findIndex((_, i) => bare.every((w, j) => units[i + j]?.k === w));
  if (at < 0) return null;
  return bare.map((_, j) => {
    const u = units[at + j];
    return { ...u, join: j > 0 && u.join, t: want[j][0] === '*' ? guardStarred(u.t, elohim) : u.t };
  });
}
// The two names of God that can't be told from ordinary words by their spelling alone.
const guardStarred = (t, elohim) => !elohim ? t : letters(t) === 'אל' ? t.replace('א', 'ק') : t.replace('ה', 'ק');
// A quote as it is shown in the list.
export const showQuote = (hebrew, elohim = true) => hebrew.split(' ').map(w => w[0] === '*' ? guardStarred(w.slice(1), elohim) : guardName(w, elohim)).join(' ');

// Returns the words of one verse as { t: text, join, gap }. join is true after a maqaf, where there is no space.
// gap is 'open' or 'closed' where a Torah scroll has a paragraph break after the word.
export function prepare(raw, style, elohim = true) {
  let s = raw.replace(/<sup[\s\S]*?<\/sup>/g, '').replace(/<[^>]+>/g, '').replace(/&nbsp;|&thinsp;/g, ' ').replace(/[\u200c-\u200f]/g, '');
  s = s.replace(/[({]([פס])\1*[)}]/g, ' {$1} ').replace(/[()]/g, ' ');
  // "written [read]": a scroll keeps the written word, a printed page shows the word as read.
  if (style === 'torah') s = s.replace(/\[[^\]]*\]/g, ' ');
  else s = s.replace(/[^\s\u05be[\]]+\u05be? ?\[([^\]]*)\]/g, '$1').replace(/[[\]]/g, '').replace(/\u05be\s+/g, '\u05be');

  if (style === 'torah') s = s.replace(/[\u05be\u05c0\u05c3]/g, ' ');
  if (style === 'vowels') s = s.replace(/\u05c0/g, ' ');
  const units = [];
  for (const chunk of s.replace(/ \u05c0/g, '\u05c0').split(/\s+/).filter(Boolean)) {
    if (/^{[פס]}$/.test(chunk)) {
      if (units.length) units.at(-1).gap = chunk[1] === 'פ' ? 'open' : 'closed';
      continue;
    }
    const parts = chunk.split(/(?<=\u05be)/);
    parts.forEach((p, i) => {
      const maqaf = p.endsWith('\u05be');
      const k = letters(p);
      let w = guardName(maqaf ? p.slice(0, -1) : p, elohim);
      if (style === 'torah') w = w.replace(MARKS, '');
      if (style === 'vowels') w = w.replace(TROPE, '');
      if (w) units.push({ t: maqaf ? w + '\u05be' : w, join: i > 0, k });
    });
  }
  return units;
}

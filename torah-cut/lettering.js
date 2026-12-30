// Turns Hebrew text into laser-ready outlines and arranges it on the page. All measurements are millimetres.
import * as hb from './harfbuzz/index.mjs';

export const STYLES = {
  trope:  { file: 'TaameyAshkenaz-Bold.ttf', up: 1.52, down: 0.62, pitch: 2.12 },
  vowels: { file: 'TaameyAshkenaz-Bold.ttf', up: 1.47, down: 0.62, pitch: 2.0 },
  torah:  { file: 'StamAshkenazCLM.ttf',     up: 1.62, down: 0.62, pitch: 1.9 },
};

const fonts = new Map();
export function loadFont(file) {
  if (!fonts.has(file)) {
    const job = fetch(`fonts/${file}`).then(async r => {
      if (!r.ok) throw new Error(`Font ${file} is missing`);
      return new Lettering(await r.arrayBuffer());
    });
    fonts.set(file, job);
    job.catch(() => fonts.delete(file));
  }
  return fonts.get(file);
}

export class Lettering {
  constructor(bytes) {
    this.font = new hb.Font(new hb.Face(new hb.Blob(bytes)));
    this.words = new Map();
    this.glyphs = new Map();
    // Letter height is the height of a he, so 3 mm means the same thing in every style.
    const he = this.shape('ה');
    this.unit = Math.max(...he.glyphs.flatMap(g => this.outline(g.id).flatMap(c => c.p.filter((_, i) => i % 2))));
    this.space = this.shape(' ').advance / this.unit;
    this.words.clear();
    this.hasGeresh = this.shape('\u05f3').glyphs[0].id !== 0;
  }
  shape(text) {
    const buf = new hb.Buffer();
    buf.addText(text);
    buf.setDirection(hb.Direction.RTL);
    buf.setScript('Hebr');
    hb.shape(this.font, buf);
    const pos = buf.getGlyphPositions();
    let x = 0;
    const glyphs = buf.getGlyphInfos().map((info, i) => {
      const g = { id: info.codepoint, x: x + pos[i].xOffset, y: pos[i].yOffset };
      x += pos[i].xAdvance;
      return g;
    });
    return { glyphs, advance: x };
  }
  outline(id) {
    if (!this.glyphs.has(id)) {
      const cmds = [];
      for (const [, op, nums] of this.font.glyphToPath(id).matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
        cmds.push({ op, p: (nums.match(/-?[\d.]+(?:e-?\d+)?/g) || []).map(Number) });
      }
      this.glyphs.set(id, cmds);
    }
    return this.glyphs.get(id);
  }
  // Words are measured once at letter height 1 and scaled afterwards.
  word(text) {
    if (!this.words.has(text)) {
      // The scroll font has no geresh or maqaf, so its apostrophe and hyphen stand in.
      const s = this.shape(this.hasGeresh ? text.replaceAll('\u2011', '\u05be') : text.replaceAll('\u05f3', "'").replaceAll('\u2011', '-'));
      if (s.glyphs.some(g => g.id === 0)) throw new Error(`The font cannot draw "${text}"`);
      // Some letters lean past their own width (the flag of a lamed, for example). over/under say how far.
      const xs = s.glyphs.flatMap(g => this.outline(g.id).flatMap(c => c.p.filter((_, i) => i % 2 === 0).map(x => x + g.x)));
      const left = Math.max(0, -Math.min(0, ...xs)) / this.unit, right = Math.max(0, Math.max(0, ...xs) - s.advance) / this.unit;
      this.words.set(text, { glyphs: s.glyphs, w: s.advance / this.unit, left, right });
    }
    return this.words.get(text);
  }
  path(text, h, left, base) {
    const k = h / this.unit;
    let d = '';
    for (const g of this.word(text).glyphs) {
      for (const { op, p } of this.outline(g.id)) {
        d += op;
        for (let i = 0; i < p.length; i += 2) {
          d += `${i ? ' ' : ''}${+(left + (g.x + p[i]) * k).toFixed(3)} ${+(base - (g.y + p[i + 1]) * k).toFixed(3)}`;
        }
      }
    }
    return d;
  }
}

// Breaks verses into lines. verses: one list of words per verse, from prepare() in text.js.
function breakLines(font, verses, h, width, scroll) {
  const lines = [];
  let line = { items: [], w: 0 };
  const push = end => { if (line.items.length) lines.push({ ...line, end }); line = { items: [], w: 0 }; };
  let wide = false;
  for (const [v, verse] of verses.entries()) {
    for (const u of verse) {
      const m = font.word(u.t), w = m.w * h, lean = m.left * h;
      if (w + lean + m.right * h > width) wide = true;
      const lead = !line.items.length ? 0 : u.join ? 0 : font.space * h + (line.hole || 0);
      if (line.items.length && line.w + lead + w + lean > width) push(false);
      const first = !line.items.length;
      if (first) line.w = m.right * h;
      line.lean = lean;
      line.items.push({ t: u.t, w, v, lead: first ? 0 : lead, stretch: !first && !u.join });
      line.w += (first ? 0 : lead) + w;
      line.hole = scroll && u.gap === 'closed' ? 4 * h : 0;
      if (scroll && u.gap === 'open') push(true);
    }
  }
  push(true);
  return { lines, wide };
}

export function arrange(font, style, verses, h, area, wholeVerses) {
  const m = STYLES[style], scroll = style === 'torah';
  const rows = Math.max(0, Math.floor((area.h - (m.up + m.down) * h) / (m.pitch * h) + 1e-6) + 1);
  const usable = area.h >= (m.up + m.down) * h ? rows : 0;
  let { lines, wide } = breakLines(font, verses, h, area.w, scroll);
  const all = lines.length <= usable;
  let count = verses.length, partial = false;
  if (!all) {
    const lastItem = lines.slice(0, usable).flatMap(l => l.items).at(-1);
    const next = lines[usable].items[0];
    const done = !lastItem ? 0 : next.v === lastItem.v ? lastItem.v : lastItem.v + 1;
    if (wholeVerses && done > 0) {
      count = done;
      lines = breakLines(font, verses.slice(0, done), h, area.w, scroll).lines;
    } else {
      lines = lines.slice(0, usable);
      partial = lastItem && next.v === lastItem.v;
      count = lastItem ? lastItem.v + 1 : 0;
    }
  }
  // Leftover height is shared between the lines, up to a point, so the page looks filled.
  const used = (m.up + m.down) * h + m.pitch * h * (lines.length - 1);
  const extra = lines.length > 1 ? Math.min((area.h - used) / (lines.length - 1), m.pitch * h * 0.22) : 0;
  const pitch = m.pitch * h + extra;
  const paths = lines.map((l, i) => {
    const base = area.y + m.up * h + i * pitch;
    const slots = l.items.filter(x => x.stretch).length;
    const slack = l.end || !slots ? 0 : (area.w - l.w - l.lean) / slots;
    let right = area.x + area.w - font.word(l.items[0].t).right * h, d = '';
    for (const it of l.items) {
      right -= it.lead + (it.stretch ? slack : 0);
      d += font.path(it.t, h, right - it.w, base);
      right -= it.w;
    }
    return d;
  });
  return { paths, lines: lines.length, count, partial, all, wide, words: lines.reduce((n, l) => n + l.items.length, 0) };
}

// Saves all five books from Sefaria into text/, so the page works without reaching Sefaria.
// Run from the torah-cut folder:  node tools/save-text.mjs
import { mkdir, writeFile } from 'node:fs/promises';
import { BOOKS } from '../portions.js';

const version = encodeURIComponent("hebrew|Tanach with Ta'amei Hamikra");
await mkdir('text', { recursive: true });
for (const [book, lengths] of Object.entries(BOOKS)) {
  const chapters = [];
  for (let c = 1; c <= lengths.length; c++) {
    const res = await fetch(`https://www.sefaria.org/api/v3/texts/${book}.${c}?version=${version}`);
    if (!res.ok) throw new Error(`${book} ${c}: Sefaria answered ${res.status}`);
    const verses = (await res.json()).versions?.[0]?.text;
    if (verses?.length !== lengths[c - 1]) throw new Error(`${book} ${c}: expected ${lengths[c - 1]} verses, got ${verses?.length}`);
    chapters.push(verses);
  }
  await writeFile(`text/${book}.json`, JSON.stringify(chapters));
  console.log(`${book}: ${chapters.length} chapters saved`);
}

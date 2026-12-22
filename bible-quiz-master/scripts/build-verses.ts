/**
 * Builds src/data/verses.json for Verse Master from content/memory-verses.txt and the KJV.
 * Fails if a reference does not exist, appears twice, or the verse is too long to arrange.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { BOOK_NAMES } from "../src/lib/catalog";
import type { MemoryVerse } from "../src/lib/verses";
import { ROOT, loadKjv, lookupVerses, parseReference } from "./lib/bank";

export const FREE_VERSES = 30;
const MAX_WORDS = 60;

export function buildVerses(): { verses: MemoryVerse[]; problems: string[] } {
  const kjv = loadKjv();
  const lines = readFileSync(path.join(ROOT, "content/memory-verses.txt"), "utf8").split("\n");
  const verses: MemoryVerse[] = [];
  const problems: string[] = [];
  const seen = new Set<string>();
  lines.forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith("#")) return;
    const [ref, theme] = line.split("|").map((s) => s.trim());
    const p = parseReference(ref);
    const text = lookupVerses(kjv, ref);
    if (!p || !text || !BOOK_NAMES.includes(p.book)) return void problems.push(`line ${i + 1}: ${ref} is not a KJV reference`);
    if (seen.has(ref)) return void problems.push(`line ${i + 1}: ${ref} is listed twice`);
    if (!theme) return void problems.push(`line ${i + 1}: ${ref} has no theme`);
    const words = text.split(/\s+/).length;
    if (words > MAX_WORDS) return void problems.push(`line ${i + 1}: ${ref} has ${words} words (max ${MAX_WORDS})`);
    seen.add(ref);
    verses.push({ ref, book: p.book, theme, text, free: verses.length < FREE_VERSES });
  });
  return { verses, problems };
}

if (require.main === module) {
  const { verses, problems } = buildVerses();
  if (problems.length) {
    for (const p of problems) console.error(`PROBLEM ${p}`);
    process.exit(1);
  }
  writeFileSync(path.join(ROOT, "src/data/verses.json"), JSON.stringify(verses, null, 1) + "\n");
  console.log(`Verses: ${verses.length} (${verses.filter((v) => v.free).length} free)`);
}

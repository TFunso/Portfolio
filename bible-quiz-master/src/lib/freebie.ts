import { BOOK_NAMES } from "./catalog";
import { mulberry32, shuffle } from "./quiz";
import type { Question } from "./types";

export const FREEBIE_COUNT = 50;

/**
 * The 50 questions in the free PDF: no true/false, as many books as possible before any book
 * repeats, in Bible order. The same bank always gives the same list, with the same option order.
 */
export function pickFreebie(pool: Question[], count = FREEBIE_COUNT): Question[] {
  const usable = shuffle(pool.filter((q) => q.type !== "tf"), mulberry32(50));
  const byBook = new Map<string, Question[]>();
  for (const q of usable) byBook.set(q.book, [...(byBook.get(q.book) ?? []), q]);
  const picked: Question[] = [];
  const answers = new Set<string>();
  for (let round = 0; picked.length < count && round < usable.length; round++) {
    for (const list of byBook.values()) {
      const q = list[round];
      if (!q || picked.length >= count || answers.has(q.answer.toLowerCase())) continue;
      answers.add(q.answer.toLowerCase());
      picked.push(q);
    }
  }
  if (picked.length < count) throw new Error(`Only ${picked.length} suitable verified questions; ${count} are needed.`);
  return picked
    .sort((a, b) => BOOK_NAMES.indexOf(a.book) - BOOK_NAMES.indexOf(b.book) || a.chapter - b.chapter || a.verseStart - b.verseStart)
    .map((q) => ({ ...q, options: q.options.length ? shuffle(q.options, mulberry32(parseInt(q.id.slice(2, 10), 16))) : q.options }));
}

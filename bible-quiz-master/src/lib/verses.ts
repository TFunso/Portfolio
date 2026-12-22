/**
 * Verse Master activities, generated from the KJV text of each memory verse.
 * Pure and seeded: the same verse and seed always give the same round.
 */
import { mulberry32, shuffle } from "./quiz";
import { normalize } from "./text";

export interface MemoryVerse {
  ref: string;
  book: string;
  theme: string;
  text: string;
  free: boolean;
}

export interface BlankRound {
  kind: "blank";
  words: string[];
  blankIndex: number;
  answer: string;
  options: string[];
}
export interface ArrangeRound {
  kind: "arrange";
  chunks: string[]; // in the right order
  shuffled: number[]; // indexes into chunks, in display order
}
export interface PickRound {
  kind: "reference" | "book";
  text: string;
  answer: string;
  options: string[];
}
export type VerseRound = BlankRound | ArrangeRound | PickRound;

const STOP = new Set(
  "the and of to in that unto for is be he his him with not shall it a all they them i my me thy thee thou ye you we our us but as by are was this which from on have hath so an or at if their there were will what who whom whose when then than out up into".split(" "),
);

/** Strips punctuation from the edges of a word for comparing; keeps it for display. */
export const bare = (w: string) => w.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, "");

export function words(text: string): string[] {
  return text.split(/\s+/).filter(Boolean);
}

function candidateIndexes(ws: string[]): number[] {
  const idx = ws.map((w, i) => ({ w: bare(w), i })).filter(({ w }) => w.length >= 4 && !STOP.has(w.toLowerCase()));
  return idx.length ? idx.map((x) => x.i) : ws.map((_, i) => i);
}

/** A missing-word round. `exclude` keeps a second round from blanking the same word. */
export function blankRound(v: MemoryVerse, pool: MemoryVerse[], seed: number, exclude: number[] = []): BlankRound {
  const rand = mulberry32(seed);
  const ws = words(v.text);
  const choices = candidateIndexes(ws).filter((i) => !exclude.includes(i));
  const blankIndex = shuffle(choices.length ? choices : candidateIndexes(ws), rand)[0];
  const answer = bare(ws[blankIndex]);
  const target = answer.length;
  const inVerse = new Set(ws.map((w) => normalize(bare(w))));
  const distractors = new Map<string, string>();
  for (const other of shuffle(pool, rand)) {
    if (other.ref === v.ref) continue;
    for (const w of words(other.text).map(bare)) {
      const n = normalize(w);
      if (w.length < 3 || STOP.has(n) || inVerse.has(n) || distractors.has(n)) continue;
      if (Math.abs(w.length - target) <= 3) distractors.set(n, /^[A-Z]/.test(answer) ? w[0].toUpperCase() + w.slice(1) : w.toLowerCase());
      if (distractors.size >= 12) break;
    }
    if (distractors.size >= 12) break;
  }
  const options = shuffle([answer, ...shuffle([...distractors.values()], rand).slice(0, 3)], rand);
  return { kind: "blank", words: ws, blankIndex, answer, options };
}

/** Splits the verse into 4-8 phrases of roughly equal length to put back in order. */
export function arrangeRound(v: MemoryVerse, seed: number): ArrangeRound {
  const rand = mulberry32(seed);
  const ws = words(v.text);
  const target = Math.min(8, Math.max(4, Math.round(ws.length / 4)));
  const size = Math.ceil(ws.length / target);
  const chunks: string[] = [];
  for (let i = 0; i < ws.length; i += size) chunks.push(ws.slice(i, i + size).join(" "));
  const order = chunks.map((_, i) => i);
  let shuffled = shuffle(order, rand);
  for (let tries = 0; tries < 5 && shuffled.every((x, i) => x === i); tries++) shuffled = shuffle(order, rand);
  return { kind: "arrange", chunks, shuffled };
}

export function pickRound(kind: "reference" | "book", v: MemoryVerse, pool: MemoryVerse[], seed: number): PickRound {
  const rand = mulberry32(seed);
  const answer = kind === "reference" ? v.ref : v.book;
  const others = new Set<string>();
  for (const o of shuffle(pool, rand)) {
    const x = kind === "reference" ? o.ref : o.book;
    if (x !== answer) others.add(x);
    if (others.size >= 3) break;
  }
  return { kind, text: v.text, answer, options: shuffle([answer, ...others], rand) };
}

/** True when the tapped order of phrases reads the same as the verse (equal phrases may swap). */
export function arrangeIsCorrect(r: ArrangeRound, picked: number[]): boolean {
  return picked.length === r.chunks.length && picked.map((i) => r.chunks[i]).join(" ") === r.chunks.join(" ");
}

/** The five learning steps used to master one verse. */
export function masterySteps(v: MemoryVerse, pool: MemoryVerse[], seed: number): VerseRound[] {
  const first = blankRound(v, pool, seed);
  const second = blankRound(v, pool, seed + 1, [first.blankIndex]);
  return [first, second, arrangeRound(v, seed + 2), pickRound("reference", v, pool, seed + 3)];
}

/** A mixed quiz across a set of verses. */
export function verseQuiz(pool: MemoryVerse[], count: number, seed: number): { verse: MemoryVerse; round: VerseRound }[] {
  const rand = mulberry32(seed);
  return shuffle(pool, rand)
    .slice(0, count)
    .map((verse, i) => {
      const k = i % 3;
      const s = seed * 31 + i;
      const round = k === 0 ? blankRound(verse, pool, s) : k === 1 ? pickRound("reference", verse, pool, s) : pickRound("book", verse, pool, s);
      return { verse, round };
    });
}

/** "F G s l t w" style prompt: the first letter of each word, for reciting from memory. */
export function firstLetters(text: string): string {
  return words(text)
    .map((w) => {
      const b = bare(w);
      return b ? w.replace(b, b[0]) : w;
    })
    .join(" ");
}

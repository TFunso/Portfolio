/**
 * Question bank compiler: parses the source files in content/questions, checks every
 * question against the KJV text, applies human review decisions, and returns the bank.
 * Node-only (used by build scripts and tests).
 */
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";
import { CATEGORIES, agesFor, testamentOf, BOOK_NAMES } from "../../src/lib/catalog";
import type { Difficulty, Question, QuestionType, Status } from "../../src/lib/types";
import { normalize } from "../../src/lib/text";

export { normalize };

export const ROOT = path.resolve(__dirname, "../..");
export const CONTENT_DIR = path.join(ROOT, "content/questions");
export const REVIEWS_FILE = path.join(ROOT, "data/reviews.json");
export const KJV_FILE = path.join(ROOT, "data/kjv.json");

type Kjv = { name: string; chapters: string[][] }[];

export interface Review {
  decision: "approved" | "rejected";
  reviewer: string;
  date: string;
  contentHash: string;
  note?: string;
}

export interface ParsedLine {
  file: string;
  line: number;
  reference: string;
  type: string;
  difficulty: string;
  category: string;
  question: string;
  answer: string;
  options: string;
  evidence: string;
}

export interface Problem {
  file: string;
  line: number;
  reference: string;
  message: string;
}

const TYPES: QuestionType[] = ["mc", "tf", "fib", "who_said", "which_book"];
const DIFFS: Difficulty[] = ["easy", "medium", "hard"];

export function loadKjv(file = KJV_FILE): Kjv {
  return JSON.parse(readFileSync(file, "utf8"));
}

export function loadReviews(file = REVIEWS_FILE): Record<string, Review> {
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
}

export function parseReference(ref: string) {
  const m = ref.match(/^(.+?) (\d+):(\d+)(?:-(\d+))?$/);
  if (!m) return null;
  const [, book, ch, vs, ve] = m;
  return { book, chapter: Number(ch), verseStart: Number(vs), verseEnd: Number(ve ?? vs) };
}

export function lookupVerses(kjv: Kjv, ref: string): string | null {
  const p = parseReference(ref);
  if (!p) return null;
  const book = kjv.find((b) => b.name === p.book);
  const chapter = book?.chapters[p.chapter - 1];
  if (!chapter || p.verseEnd < p.verseStart) return null;
  const verses = chapter.slice(p.verseStart - 1, p.verseEnd);
  if (verses.length !== p.verseEnd - p.verseStart + 1) return null;
  return verses.join(" ");
}

export function parseSourceText(text: string, file: string): ParsedLine[] {
  const out: ParsedLine[] = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (!line || line.startsWith("#")) return;
    const f = line.split("|").map((x) => x.trim());
    if (f.length !== 8) {
      out.push({ file, line: i + 1, reference: f[0] ?? "", type: "__bad__", difficulty: "", category: "", question: line, answer: "", options: "", evidence: String(f.length) });
      return;
    }
    const [reference, type, difficulty, category, question, answer, options, evidence] = f;
    out.push({ file, line: i + 1, reference, type, difficulty, category, question, answer, options, evidence });
  });
  return out;
}

export function loadSource(dir = CONTENT_DIR): ParsedLine[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith(".txt"))
    .sort()
    .flatMap((f) => parseSourceText(readFileSync(path.join(dir, f), "utf8"), f));
}

const hash = (s: string, n = 10) => createHash("sha256").update(s).digest("hex").slice(0, n);

export function questionId(reference: string, question: string) {
  return "q_" + hash(normalize(reference) + "|" + normalize(question));
}

export function contentHash(p: ParsedLine) {
  return hash([p.reference, p.type, p.question, p.answer, p.options, p.evidence].join("|"), 16);
}

export interface CompileResult {
  questions: Question[];
  problems: Problem[];
  warnings: Problem[];
}

export function compile(lines: ParsedLine[], kjv: Kjv, reviews: Record<string, Review>): CompileResult {
  const questions: Question[] = [];
  const problems: Problem[] = [];
  const warnings: Problem[] = [];
  const seenText = new Map<string, ParsedLine>();
  const seenIds = new Set<string>();

  for (const p of lines) {
    const err = (message: string) => problems.push({ file: p.file, line: p.line, reference: p.reference, message });
    if (p.type === "__bad__") {
      err(`expected 8 fields separated by "|", found ${p.evidence}`);
      continue;
    }
    const before = problems.length;
    const ref = parseReference(p.reference);
    if (!ref) err(`bad reference format "${p.reference}" (use "Book 1:2" or "Book 1:2-3")`);
    else if (!BOOK_NAMES.includes(ref.book)) err(`unknown book "${ref.book}"`);
    if (!TYPES.includes(p.type as QuestionType)) err(`unknown type "${p.type}"`);
    if (!DIFFS.includes(p.difficulty as Difficulty)) err(`unknown difficulty "${p.difficulty}"`);
    if (!CATEGORIES[p.category]) err(`unknown category "${p.category}" (add it to src/lib/catalog.ts)`);
    if (!p.question) err("question is empty");
    if (!p.answer) err("answer is empty");
    if (!p.evidence) err("evidence phrase is required");

    const accepted = p.answer.split("/").map((a) => a.trim()).filter(Boolean);
    const distractors = p.options.split(";").map((o) => o.trim()).filter(Boolean);
    let options: string[] = [];
    if (p.type === "tf") {
      if (!["True", "False"].includes(p.answer)) err('true/false answer must be "True" or "False"');
      options = ["True", "False"];
    } else if (p.type === "fib") {
      if (!p.question.includes("____")) err('fill-in-the-blank question must contain "____"');
    } else if (TYPES.includes(p.type as QuestionType)) {
      if (distractors.length < 2) err("choice questions need at least 2 wrong options separated by ;");
      if (distractors.some((d) => normalize(d) === normalize(accepted[0] ?? ""))) err("an option repeats the correct answer");
      if (new Set(distractors.map(normalize)).size !== distractors.length) err("duplicate options");
      options = [accepted[0], ...distractors];
    }

    let verseText = "";
    if (ref) {
      const v = lookupVerses(kjv, p.reference);
      if (v === null) err(`reference ${p.reference} does not exist in the KJV`);
      else {
        verseText = v;
        const nv = normalize(v);
        for (const ev of p.evidence.split(";").map((e) => e.trim()).filter(Boolean)) {
          if (!nv.includes(normalize(ev))) err(`evidence phrase not found in ${p.reference}: "${ev}"`);
        }
      }
    }

    const id = questionId(p.reference, p.question);
    if (seenIds.has(id)) err(`duplicate question (same reference and wording as another)`);
    const key = normalize(p.question);
    const prev = seenText.get(key);
    if (prev && !seenIds.has(id)) warnings.push({ file: p.file, line: p.line, reference: p.reference, message: `same question text as ${prev.file}:${prev.line}` });
    seenText.set(key, p);
    seenIds.add(id);

    const chash = contentHash(p);
    let status: Status = problems.length > before ? "draft" : "auto_checked";
    const review = reviews[id];
    let reviewedBy: string | undefined;
    let reviewedAt: string | undefined;
    if (review && status === "auto_checked") {
      if (review.contentHash !== chash) {
        warnings.push({ file: p.file, line: p.line, reference: p.reference, message: "edited after review; needs review again" });
      } else {
        status = review.decision === "approved" ? "verified" : "rejected";
        reviewedBy = review.reviewer;
        reviewedAt = review.date;
      }
    }
    if (status === "draft" || !ref) continue;

    const difficulty = p.difficulty as Difficulty;
    questions.push({
      id,
      reference: p.reference,
      book: ref.book,
      chapter: ref.chapter,
      verseStart: ref.verseStart,
      verseEnd: ref.verseEnd,
      testament: testamentOf(ref.book),
      type: p.type as QuestionType,
      difficulty,
      category: p.category,
      ages: agesFor(difficulty),
      question: p.question,
      answer: accepted[0],
      acceptedAnswers: accepted,
      options,
      evidence: p.evidence.split(";").map((e) => e.trim()).filter(Boolean),
      verseText,
      translation: "KJV",
      status,
      reviewedBy,
      reviewedAt,
      contentHash: chash,
    });
  }
  return { questions, problems, warnings };
}

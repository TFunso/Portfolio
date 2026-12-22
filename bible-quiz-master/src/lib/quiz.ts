import { normalize, levenshtein } from "./text";
import type { Question, Quiz, QuizQuestion, QuizSettings, Status } from "./types";

export const QUIZ_LENGTHS = [5, 10, 20, 25, 30, 50, 100];
export const MAX_QUESTIONS = 100;

export const DEFAULT_SETTINGS: QuizSettings = {
  books: [],
  testament: "all",
  categories: [],
  difficulties: [],
  types: [],
  age: "all",
  count: 10,
  timeLimitMinutes: 0,
  feedback: "immediate",
  seed: 1,
};

/** Small, fast seeded PRNG so a quiz can be rebuilt exactly from its settings (shareable links). */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: T[], rand: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const STATUS_RANK: Record<Status, number> = { rejected: -1, draft: 0, auto_checked: 1, verified: 2 };

export function matches(q: Question, s: QuizSettings, minStatus: Status = "auto_checked"): boolean {
  return (
    STATUS_RANK[q.status] >= STATUS_RANK[minStatus] &&
    (s.books.length === 0 || s.books.includes(q.book)) &&
    (s.testament === "all" || q.testament === s.testament) &&
    (s.categories.length === 0 || s.categories.includes(q.category)) &&
    (s.difficulties.length === 0 || s.difficulties.includes(q.difficulty)) &&
    (s.types.length === 0 || s.types.includes(q.type)) &&
    (s.age === "all" || q.ages.includes(s.age))
  );
}

/** The client-facing form of a question; choice order is shuffled with the quiz's seed. */
export function toQuizQuestion(q: Question, rand: () => number): QuizQuestion {
  return {
    id: q.id,
    reference: q.reference,
    type: q.type,
    difficulty: q.difficulty,
    category: q.category,
    question: q.question,
    options: q.type === "tf" ? ["True", "False"] : q.type === "fib" ? [] : shuffle(q.options, rand),
    answer: q.answer,
    acceptedAnswers: q.acceptedAnswers,
    verseText: q.verseText,
    status: q.status,
  };
}

export const STATUS_OK = (q: Question, minStatus: Status) => STATUS_RANK[q.status] >= STATUS_RANK[minStatus];

/**
 * Builds a quiz from the bank. Never invents questions: if fewer match than requested,
 * the quiz is shorter and `shortfall` says by how many.
 */
export function generateQuiz(bank: Question[], settings: QuizSettings, minStatus: Status = "auto_checked"): Quiz {
  const count = Math.max(1, Math.min(MAX_QUESTIONS, Math.floor(settings.count)));
  const rand = mulberry32(settings.seed);
  const pool = bank.filter((q) => matches(q, settings, minStatus));
  const picked = shuffle(pool, rand).slice(0, count);
  const questions = picked.map((q) => toQuizQuestion(q, rand));
  return { settings: { ...settings, count }, questions, available: pool.length, shortfall: count - questions.length };
}

/** Typed answers: exact after normalizing, or one letter off for words of 5+ letters (spelling slips only). */
export function isCorrect(q: Pick<QuizQuestion, "type" | "answer" | "acceptedAnswers">, given: string): boolean {
  const g = normalize(given);
  if (!g) return false;
  return q.acceptedAnswers.some((a) => {
    const n = normalize(a);
    if (n === g) return true;
    return q.type === "fib" && n.length >= 5 && levenshtein(n, g) <= 1;
  });
}

export interface ScoreSummary {
  correct: number;
  total: number;
  percent: number;
  byCategory: Record<string, { correct: number; total: number }>;
}

export function score(questions: QuizQuestion[], answers: Record<string, string>): ScoreSummary {
  const byCategory: ScoreSummary["byCategory"] = {};
  let correct = 0;
  for (const q of questions) {
    const ok = isCorrect(q, answers[q.id] ?? "");
    if (ok) correct++;
    const c = (byCategory[q.category] ??= { correct: 0, total: 0 });
    c.total++;
    if (ok) c.correct++;
  }
  const total = questions.length;
  return { correct, total, percent: total ? Math.round((correct / total) * 100) : 0, byCategory };
}

/** Settings <-> URL query string, so a quiz can be shared or printed from a link. */
export function settingsToQuery(s: QuizSettings): string {
  const p = new URLSearchParams();
  if (s.books.length) p.set("books", s.books.join(","));
  if (s.testament !== "all") p.set("t", s.testament);
  if (s.categories.length) p.set("cat", s.categories.join(","));
  if (s.difficulties.length) p.set("d", s.difficulties.join(","));
  if (s.types.length) p.set("type", s.types.join(","));
  if (s.age !== "all") p.set("age", s.age);
  p.set("n", String(s.count));
  if (s.timeLimitMinutes) p.set("min", String(s.timeLimitMinutes));
  if (s.feedback !== "immediate") p.set("fb", s.feedback);
  p.set("seed", String(s.seed));
  return p.toString();
}

export function settingsFromQuery(q: URLSearchParams | Record<string, string | string[] | undefined>): QuizSettings {
  const get = (k: string) => {
    if (q instanceof URLSearchParams) return q.get(k) ?? undefined;
    const v = q[k];
    return Array.isArray(v) ? v[0] : v;
  };
  const list = (k: string) => (get(k) ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  const num = (k: string, d: number) => {
    const n = Number(get(k));
    return Number.isFinite(n) && n > 0 ? n : d;
  };
  const t = get("t");
  const age = get("age");
  return {
    books: list("books"),
    testament: t === "OT" || t === "NT" ? t : "all",
    categories: list("cat"),
    difficulties: list("d").filter((x): x is QuizSettings["difficulties"][number] => ["easy", "medium", "hard"].includes(x)),
    types: list("type").filter((x): x is QuizSettings["types"][number] => ["mc", "tf", "fib", "who_said", "which_book"].includes(x)),
    age: age === "kids" || age === "teens" || age === "adults" ? age : "all",
    count: Math.min(MAX_QUESTIONS, Math.floor(num("n", DEFAULT_SETTINGS.count))),
    timeLimitMinutes: Math.min(180, Math.floor(num("min", 0))),
    feedback: get("fb") === "end" ? "end" : "immediate",
    seed: Math.floor(num("seed", 1)),
  };
}

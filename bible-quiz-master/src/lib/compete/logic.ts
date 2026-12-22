import { mulberry32, toQuizQuestion } from "../quiz";
import type { Question, QuizQuestion } from "../types";

export const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O, 1/I
export const SECONDS_CHOICES = [10, 20, 30, 45, 60];
export const QUESTION_COUNTS = [5, 10, 15, 20, 30];
export const GRACE_MS = 1500; // allowance for network delay after the timer ends
export const BASE_POINTS = 500;
export const SPEED_POINTS = 500;

export type CompState = "lobby" | "question" | "reveal" | "finished";

export function makeCode(randomBytes: Uint8Array): string {
  return Array.from(randomBytes.slice(0, 6), (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
}
export const normalizeCode = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);

/** A correct answer earns 500, plus up to 500 more for answering quickly. Wrong or late earns 0. */
export function pointsFor(correct: boolean, elapsedMs: number, seconds: number): number {
  if (!correct) return 0;
  const limit = seconds * 1000;
  if (elapsedMs > limit + GRACE_MS) return 0;
  const speed = 1 - Math.min(Math.max(elapsedMs, 0), limit) / limit;
  return BASE_POINTS + Math.round(SPEED_POINTS * speed);
}

/** Rebuilds a competition's questions identically on every request: same order, same option order. */
export function buildQuestions(byId: Map<string, Question>, ids: string[], seed: number): QuizQuestion[] {
  return ids.flatMap((id, i) => {
    const q = byId.get(id);
    return q ? [toQuizQuestion(q, mulberry32(seed + i * 7919))] : [];
  });
}

/** What players see while a question is open: no answer, no verse. */
export function publicQuestion(q: QuizQuestion) {
  return { id: q.id, reference: q.reference, type: q.type, difficulty: q.difficulty, category: q.category, question: q.question, options: q.options };
}

/** Player names: trimmed, single spaces, 1–24 characters, letters/numbers/basic punctuation. */
export function cleanName(v: unknown): string {
  if (typeof v !== "string") return "";
  return v.normalize("NFKC").replace(/[^\p{L}\p{N} .'\-_]/gu, "").replace(/\s+/g, " ").trim().slice(0, 24);
}

export interface Ranked { id: string; name: string; team: string | null; score: number }
export function leaderboard<T extends Ranked>(players: T[]): (T & { rank: number })[] {
  const sorted = [...players].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  let rank = 0;
  return sorted.map((p, i) => {
    if (i === 0 || p.score !== sorted[i - 1].score) rank = i + 1;
    return { ...p, rank };
  });
}

/** Team standings by average score, so a bigger team doesn't win just by being bigger. */
export function teamStandings(players: Ranked[], teams: string[]) {
  return teams
    .map((name) => {
      const members = players.filter((p) => p.team === name);
      const total = members.reduce((s, p) => s + p.score, 0);
      return { name, members: members.length, total, average: members.length ? Math.round(total / members.length) : 0 };
    })
    .sort((a, b) => b.average - a.average || b.total - a.total);
}

/**
 * Question selection for the game modes. Pure and seeded, like generateQuiz: the server
 * calls these with the questions the player's plan allows.
 */
import { ADVENTURE_QUESTIONS, type AdventureLevel } from "./adventure";
import { KNOWLEDGE, type Knowledge } from "./progress";
import { STATUS_OK, mulberry32, shuffle, toQuizQuestion } from "./quiz";
import type { Difficulty, Question, QuestionType, QuizQuestion, Status } from "./types";

/** Types that can be answered with a tap (no typing): used for speed and group play. */
export const TAP_TYPES: QuestionType[] = ["mc", "tf", "who_said", "which_book"];
/** Types with four options, so "remove two wrong answers" works: used for Jacob's Ladder. */
export const FOUR_OPTION_TYPES: QuestionType[] = ["mc", "who_said", "which_book"];

const usable = (bank: Question[], minStatus: Status) => bank.filter((q) => STATUS_OK(q, minStatus));

/** Takes `count` questions, preferring the given difficulties and topping up from the rest. */
export function pickPreferring(pool: Question[], preferred: Difficulty[], count: number, rand: () => number): Question[] {
  const first = shuffle(pool.filter((q) => preferred.includes(q.difficulty)), rand);
  const rest = shuffle(pool.filter((q) => !preferred.includes(q.difficulty)), rand);
  return [...first, ...rest].slice(0, count);
}

export function adventureSet(bank: Question[], level: AdventureLevel, knowledge: Knowledge, seed: number, minStatus: Status): QuizQuestion[] {
  const rand = mulberry32(seed);
  const pool = usable(bank, minStatus).filter(level.includes);
  return pickPreferring(pool, KNOWLEDGE[knowledge].difficulties, ADVENTURE_QUESTIONS, rand).map((q) => toQuizQuestion(q, rand));
}

export const LADDER_POINTS = [100, 200, 300, 400, 500, 1000, 1500, 2000, 3000, 5000, 7500, 10000, 15000, 25000, 50000];
export const LADDER_MILESTONES = [5, 10]; // rungs whose points are kept if a later answer is wrong
export const LADDER_TIERS: Difficulty[] = ["easy", "medium", "hard"];
const LADDER_PER_TIER = 5;
const LADDER_SPARES = 3; // for the "skip" lifeline

export interface LadderSet {
  tiers: { difficulty: Difficulty; questions: QuizQuestion[] }[];
}

export function ladderSet(bank: Question[], seed: number, minStatus: Status): LadderSet {
  const rand = mulberry32(seed);
  const pool = usable(bank, minStatus).filter((q) => FOUR_OPTION_TYPES.includes(q.type) && q.options.length === 4);
  return {
    tiers: LADDER_TIERS.map((difficulty) => ({
      difficulty,
      questions: shuffle(pool.filter((q) => q.difficulty === difficulty), rand)
        .slice(0, LADDER_PER_TIER + LADDER_SPARES)
        .map((q) => toQuizQuestion(q, rand)),
    })),
  };
}

/** Points kept when a climb ends on a wrong answer after `cleared` rungs. */
export function ladderKeptPoints(cleared: number): number {
  const safe = [...LADDER_MILESTONES].reverse().find((m) => cleared >= m);
  return safe ? LADDER_POINTS[safe - 1] : 0;
}

export const SPEED_DURATIONS = [30, 60, 120, 300];

export function speedSet(bank: Question[], seed: number, minStatus: Status, count = 150): QuizQuestion[] {
  const rand = mulberry32(seed);
  const pool = usable(bank, minStatus).filter((q) => TAP_TYPES.includes(q.type) && q.difficulty !== "hard");
  return shuffle(pool, rand).slice(0, count).map((q) => toQuizQuestion(q, rand));
}

/** Smart Practice: a pool per difficulty so the client can step up or down after each answer. */
export function smartSet(bank: Question[], seed: number, minStatus: Status, perDifficulty = 20): Record<Difficulty, QuizQuestion[]> {
  const rand = mulberry32(seed);
  const pool = usable(bank, minStatus);
  const out = {} as Record<Difficulty, QuizQuestion[]>;
  for (const d of ["easy", "medium", "hard"] as Difficulty[]) {
    out[d] = shuffle(pool.filter((q) => q.difficulty === d), rand).slice(0, perDifficulty).map((q) => toQuizQuestion(q, rand));
  }
  return out;
}

/** Family Bible Night and live competitions: tap answers only, chosen difficulties. */
export function groupSet(bank: Question[], difficulties: Difficulty[], count: number, seed: number, minStatus: Status): QuizQuestion[] {
  const rand = mulberry32(seed);
  const pool = usable(bank, minStatus).filter((q) => TAP_TYPES.includes(q.type));
  return pickPreferring(pool, difficulties, count, rand).map((q) => toQuizQuestion(q, rand));
}

/**
 * Smart Practice rule: two right in a row steps up a difficulty, two wrong in a row steps down.
 */
export function nextDifficulty(current: Difficulty, recent: boolean[]): Difficulty {
  const order: Difficulty[] = ["easy", "medium", "hard"];
  const i = order.indexOf(current);
  const last2 = recent.slice(-2);
  if (last2.length === 2 && last2.every(Boolean)) return order[Math.min(2, i + 1)];
  if (last2.length === 2 && last2.every((x) => !x)) return order[Math.max(0, i - 1)];
  return current;
}

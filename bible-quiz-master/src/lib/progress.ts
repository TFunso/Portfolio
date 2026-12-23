/**
 * Player progress: XP, levels, streaks, badges, topic strengths and personal bests.
 * Pure functions only. The browser keeps a copy in localStorage; signed-in players also
 * keep one in the database, and `mergeProgress` combines the two without double counting.
 */
import type { Difficulty } from "./types";

export type Audience = "kids" | "teens" | "adults" | "mixed";
export type Knowledge = "beginner" | "developing" | "intermediate" | "advanced" | "expert";
export type Mode = "quiz" | "daily" | "adventure" | "ladder" | "speed" | "verse" | "family" | "smart" | "compete" | "class";

export type Goal = "basics" | "knowledge" | "memorize" | "compete" | "family";

export interface Profile {
  name: string;
  audience: Audience;
  knowledge: Knowledge;
  onboarded: boolean;
  goal?: Goal; // optional: players who set up before goals existed have none
}

export interface AnswerRecord {
  id?: string; // question id, for anonymous per-question answer statistics
  category: string;
  difficulty: Difficulty;
  correct: boolean;
}

export interface GameResult {
  mode: Mode;
  title: string;
  answers: AnswerRecord[];
  day?: string; // daily: the quiz's day key
  levelId?: number; // adventure
  rung?: number; // ladder: rungs cleared, 0-15
  points?: number; // ladder: points kept
  durationSec?: number; // speed
  verseRef?: string; // verse
  verseMastered?: boolean; // verse: every step right in one run
  beatChallenge?: boolean; // beat a friend's challenge link
}

export interface Tally {
  correct: number;
  total: number;
}

export interface HistoryEntry {
  at: string;
  mode: Mode;
  title: string;
  correct: number;
  total: number;
  xp: number;
}

export interface Progress {
  version: 1;
  profile: Profile;
  xp: number;
  stats: { games: number; answered: number; correct: number; perfect: number; family: number; challengesWon: number };
  streak: { current: number; best: number; lastDay: string | null; freezes: number; freezeWeek: string | null; freezesUsed: number };
  topics: Record<string, Tally>;
  difficulty: Record<Difficulty, Tally>;
  adventure: Record<string, { best: number; stars: number; passedAt?: string }>;
  ladder: { bestRung: number; bestPoints: number; climbs: number };
  speed: Record<string, number>; // seconds -> best correct
  verses: Record<string, { best: number; mastered: boolean; at: string }>;
  daily: Record<string, number>; // day key -> percent
  badges: Record<string, string>; // badge id -> earned at
  history: HistoryEntry[]; // newest first
  updatedAt: string;
}

export const KNOWLEDGE: Record<Knowledge, { label: string; description: string; difficulties: Difficulty[] }> = {
  beginner: { label: "Beginner", description: "New to the Bible, or starting fresh", difficulties: ["easy"] },
  developing: { label: "Developing", description: "Know the main stories", difficulties: ["easy", "medium"] },
  intermediate: { label: "Intermediate", description: "Read the Bible regularly", difficulties: ["medium"] },
  advanced: { label: "Advanced", description: "Know the details well", difficulties: ["medium", "hard"] },
  expert: { label: "Bible Expert", description: "Ready for competition questions", difficulties: ["hard"] },
};
export const KNOWLEDGE_ORDER: Knowledge[] = ["beginner", "developing", "intermediate", "advanced", "expert"];

export const AUDIENCES: Record<Audience, string> = {
  kids: "Children",
  teens: "Teenagers",
  adults: "Adults",
  mixed: "Mixed ages",
};

export const GOALS: Record<Goal, { label: string; description: string; icon: string }> = {
  basics: { label: "Learn the Bible basics", description: "Work through the big stories, Genesis to Revelation", icon: "🧭" },
  knowledge: { label: "Grow my Bible knowledge", description: "Practise the topics I find hardest", icon: "🧠" },
  memorize: { label: "Memorize Scripture", description: "Learn verses by heart", icon: "📖" },
  compete: { label: "Prepare for competitions", description: "Harder questions, against the clock", icon: "🏆" },
  family: { label: "Play with family and friends", description: "Games for everyone on one screen", icon: "👨‍👩‍👧" },
};
export const GOAL_ORDER: Goal[] = ["basics", "knowledge", "memorize", "compete", "family"];

export const XP_FOR: Record<Difficulty, number> = { easy: 10, medium: 15, hard: 20 };
export const PASS_PERCENT = 80;
const HISTORY_MAX = 50;
const DAILY_KEEP = 120;

const emptyTally = (): Tally => ({ correct: 0, total: 0 });

export function newProgress(now = new Date()): Progress {
  return {
    version: 1,
    profile: { name: "", audience: "adults", knowledge: "developing", onboarded: false },
    xp: 0,
    stats: { games: 0, answered: 0, correct: 0, perfect: 0, family: 0, challengesWon: 0 },
    streak: { current: 0, best: 0, lastDay: null, freezes: 1, freezeWeek: null, freezesUsed: 0 },
    topics: {},
    difficulty: { easy: emptyTally(), medium: emptyTally(), hard: emptyTally() },
    adventure: {},
    ladder: { bestRung: 0, bestPoints: 0, climbs: 0 },
    speed: {},
    verses: {},
    daily: {},
    badges: {},
    history: [],
    updatedAt: now.toISOString(),
  };
}

/** Fills in anything missing from older or partial saved data. */
export function normalizeProgress(raw: unknown, now = new Date()): Progress {
  const base = newProgress(now);
  if (!raw || typeof raw !== "object") return base;
  const p = raw as Partial<Progress>;
  return {
    ...base,
    ...p,
    version: 1,
    profile: cleanProfile({ ...base.profile, ...p.profile }),
    stats: { ...base.stats, ...p.stats },
    streak: { ...base.streak, ...p.streak },
    difficulty: { ...base.difficulty, ...p.difficulty },
    ladder: { ...base.ladder, ...p.ladder },
    topics: { ...p.topics },
    adventure: { ...p.adventure },
    speed: { ...p.speed },
    verses: { ...p.verses },
    daily: { ...p.daily },
    badges: { ...p.badges },
    history: Array.isArray(p.history) ? p.history.slice(0, HISTORY_MAX) : [],
  };
}

function cleanProfile(profile: Profile): Profile {
  if (profile.goal === undefined || GOAL_ORDER.includes(profile.goal)) return profile;
  const { goal: _drop, ...rest } = profile;
  return rest;
}

// ---------- dates (the player's local calendar) ----------

export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

/** Monday of the week containing the date, as a day key. */
export function weekKey(d: Date): string {
  const m = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  m.setDate(m.getDate() - ((m.getDay() + 6) % 7));
  return dayKey(m);
}

/**
 * One free pass a week covers a single missed day, so a busy day does not wipe out a streak.
 * The best streak is never lost.
 */
export function updateStreak(s: Progress["streak"], now: Date): { streak: Progress["streak"]; usedFreeze: boolean; extended: boolean } {
  const today = dayKey(now);
  const week = weekKey(now);
  const next = { ...s };
  if (next.freezeWeek !== week) {
    next.freezes = 1;
    next.freezeWeek = week;
  }
  if (next.lastDay === today) return { streak: next, usedFreeze: false, extended: false };
  let usedFreeze = false;
  const gap = next.lastDay ? daysBetween(next.lastDay, today) : Infinity;
  if (gap === 1) next.current += 1;
  else if (gap === 2 && next.freezes > 0) {
    next.freezes -= 1;
    next.freezesUsed += 1;
    next.current += 1;
    usedFreeze = true;
  } else next.current = 1;
  next.best = Math.max(next.best, next.current);
  next.lastDay = today;
  return { streak: next, usedFreeze, extended: true };
}

// ---------- levels ----------

const TITLES = ["Seeker", "Learner", "Reader", "Student", "Scribe", "Scholar", "Teacher", "Elder", "Sage", "Master"];

export const xpForLevel = (level: number) => 50 * level * (level - 1);

export function levelInfo(xp: number) {
  let level = 1;
  while (xp >= xpForLevel(level + 1)) level++;
  const floor = xpForLevel(level);
  const next = xpForLevel(level + 1);
  return {
    level,
    title: TITLES[Math.min(level, TITLES.length) - 1],
    xpIntoLevel: xp - floor,
    xpForNext: next - floor,
    percent: Math.round(((xp - floor) / (next - floor)) * 100),
  };
}

// ---------- badges ----------

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  tier: "gold" | "royal";
  earned: (p: Progress, r?: GameResult) => boolean;
}

const passedLevels = (p: Progress) => Object.values(p.adventure).filter((a) => a.passedAt).length;
const masteredVerses = (p: Progress) => Object.values(p.verses).filter((v) => v.mastered).length;
const tally = (r: GameResult) => r.answers.filter((a) => a.correct).length;

export const BADGES: Badge[] = [
  { id: "first-steps", name: "First Steps", description: "Finish your first game", icon: "👣", tier: "gold", earned: (p) => p.stats.games >= 1 },
  { id: "perfect", name: "Perfect Score", description: "Get every answer right in a game of 10 or more questions", icon: "💯", tier: "royal", earned: (_p, r) => !!r && r.answers.length >= 10 && tally(r) === r.answers.length },
  { id: "streak-3", name: "Three in a Row", description: "Play on 3 days in a row", icon: "🔥", tier: "gold", earned: (p) => p.streak.best >= 3 },
  { id: "streak-7", name: "Faithful Week", description: "Play on 7 days in a row", icon: "🕯️", tier: "gold", earned: (p) => p.streak.best >= 7 },
  { id: "streak-30", name: "Steadfast", description: "Play on 30 days in a row", icon: "⛰️", tier: "royal", earned: (p) => p.streak.best >= 30 },
  { id: "daily-7", name: "Daily Bread", description: "Complete 7 Daily Challenges", icon: "🍞", tier: "gold", earned: (p) => Object.keys(p.daily).length >= 7 },
  { id: "answers-100", name: "Century", description: "Answer 100 questions correctly", icon: "📜", tier: "gold", earned: (p) => p.stats.correct >= 100 },
  { id: "answers-500", name: "Well Versed", description: "Answer 500 questions correctly", icon: "📚", tier: "royal", earned: (p) => p.stats.correct >= 500 },
  { id: "topic-master", name: "Topic Master", description: "Answer 20+ questions in one topic with 80% or more right", icon: "🎯", tier: "royal", earned: (p) => Object.values(p.topics).some((t) => t.total >= 20 && t.correct / t.total >= 0.8) },
  { id: "adventure-1", name: "Pathfinder", description: "Pass your first Bible Adventure level", icon: "🧭", tier: "gold", earned: (p) => passedLevels(p) >= 1 },
  { id: "adventure-4", name: "Halfway There", description: "Pass 4 Bible Adventure levels", icon: "🗺️", tier: "gold", earned: (p) => passedLevels(p) >= 4 },
  { id: "adventure-8", name: "Journey Complete", description: "Pass all 8 Bible Adventure levels", icon: "👑", tier: "royal", earned: (p) => passedLevels(p) >= 8 },
  { id: "three-stars", name: "Shining Light", description: "Earn 3 stars on an Adventure level", icon: "⭐", tier: "gold", earned: (p) => Object.values(p.adventure).some((a) => a.stars >= 3) },
  { id: "ladder-5", name: "First Milestone", description: "Climb to rung 5 on Jacob's Ladder", icon: "🪜", tier: "gold", earned: (p) => p.ladder.bestRung >= 5 },
  { id: "ladder-10", name: "Climbing Higher", description: "Climb to rung 10 on Jacob's Ladder", icon: "☁️", tier: "gold", earned: (p) => p.ladder.bestRung >= 10 },
  { id: "ladder-15", name: "Top of the Ladder", description: "Climb all 15 rungs of Jacob's Ladder", icon: "✨", tier: "royal", earned: (p) => p.ladder.bestRung >= 15 },
  { id: "speed-10", name: "Quick Thinker", description: "Get 10 right in a 60-second Speed Challenge", icon: "⚡", tier: "gold", earned: (p) => (p.speed["60"] ?? 0) >= 10 },
  { id: "speed-20", name: "Lightning", description: "Get 20 right in a 60-second Speed Challenge", icon: "🌩️", tier: "royal", earned: (p) => (p.speed["60"] ?? 0) >= 20 },
  { id: "verse-1", name: "Hidden in My Heart", description: "Master your first memory verse", icon: "💛", tier: "gold", earned: (p) => masteredVerses(p) >= 1 },
  { id: "verse-10", name: "Memory Keeper", description: "Master 10 memory verses", icon: "🗝️", tier: "gold", earned: (p) => masteredVerses(p) >= 10 },
  { id: "verse-30", name: "Living Word", description: "Master 30 memory verses", icon: "📖", tier: "royal", earned: (p) => masteredVerses(p) >= 30 },
  { id: "challenge-win", name: "Friendly Rival", description: "Beat a friend's score from a challenge link", icon: "🤝", tier: "gold", earned: (p) => p.stats.challengesWon >= 1 },
  { id: "family-night", name: "Family Night", description: "Play a Family Bible Night game", icon: "🏠", tier: "gold", earned: (p) => p.stats.family >= 1 },
  { id: "level-5", name: "Scribe", description: "Reach level 5", icon: "🪶", tier: "gold", earned: (p) => levelInfo(p.xp).level >= 5 },
  { id: "level-10", name: "Master", description: "Reach level 10", icon: "🏆", tier: "royal", earned: (p) => levelInfo(p.xp).level >= 10 },
];

export const badgeById = (id: string) => BADGES.find((b) => b.id === id);

// ---------- recording a result ----------

export interface Gains {
  xp: number;
  breakdown: { label: string; xp: number }[];
  newBadges: Badge[];
  levelBefore: number;
  levelAfter: number;
  usedFreeze: boolean;
  streak: number;
  personalBest?: string;
  passed?: boolean;
  stars?: number;
}

export function starsFor(percent: number): number {
  if (percent >= 100) return 3;
  if (percent >= 90) return 2;
  if (percent >= PASS_PERCENT) return 1;
  return 0;
}

export function recordResult(prev: Progress, r: GameResult, now = new Date()): { progress: Progress; gains: Gains } {
  const p: Progress = structuredClone(prev);
  const breakdown: Gains["breakdown"] = [];
  const correct = tally(r);
  const total = r.answers.length;
  const percent = total ? Math.round((correct / total) * 100) : 0;
  const levelBefore = levelInfo(p.xp).level;
  let personalBest: string | undefined;
  let passed: boolean | undefined;
  let stars: number | undefined;

  // answers
  let answerXp = 0;
  for (const a of r.answers) {
    const t = (p.topics[a.category] ??= emptyTally());
    t.total++;
    p.difficulty[a.difficulty].total++;
    if (a.correct) {
      t.correct++;
      p.difficulty[a.difficulty].correct++;
      answerXp += XP_FOR[a.difficulty];
    }
  }
  if (answerXp) breakdown.push({ label: `${correct} correct answer${correct === 1 ? "" : "s"}`, xp: answerXp });
  p.stats.games++;
  p.stats.answered += total;
  p.stats.correct += correct;
  if (total >= 5 && correct === total) {
    p.stats.perfect++;
    breakdown.push({ label: "Perfect score", xp: 25 });
  }

  // streak and first game of the day
  const firstToday = p.streak.lastDay !== dayKey(now);
  const s = updateStreak(p.streak, now);
  p.streak = s.streak;
  if (firstToday) breakdown.push({ label: "First game today", xp: 10 });

  // mode extras
  if (r.mode === "daily" && r.day && p.daily[r.day] === undefined) {
    p.daily[r.day] = percent;
    breakdown.push({ label: "Daily Challenge complete", xp: 20 });
    const keys = Object.keys(p.daily).sort();
    for (const k of keys.slice(0, Math.max(0, keys.length - DAILY_KEEP))) delete p.daily[k];
  }
  if (r.mode === "adventure" && r.levelId !== undefined) {
    const key = String(r.levelId);
    const a = (p.adventure[key] ??= { best: 0, stars: 0 });
    stars = starsFor(percent);
    passed = percent >= PASS_PERCENT;
    if (passed && !a.passedAt) {
      a.passedAt = now.toISOString();
      breakdown.push({ label: "Level passed", xp: 50 });
    }
    if (stars > a.stars) {
      breakdown.push({ label: `${stars - a.stars} new star${stars - a.stars === 1 ? "" : "s"}`, xp: 10 * (stars - a.stars) });
      a.stars = stars;
    }
    if (percent > a.best) a.best = percent;
  }
  if (r.mode === "ladder") {
    const rung = r.rung ?? 0;
    p.ladder.climbs++;
    if (rung) breakdown.push({ label: `Climbed ${rung} rung${rung === 1 ? "" : "s"}`, xp: rung * 5 });
    if (rung > p.ladder.bestRung) {
      p.ladder.bestRung = rung;
      personalBest = `New best: rung ${rung}`;
    }
    p.ladder.bestPoints = Math.max(p.ladder.bestPoints, r.points ?? 0);
  }
  if (r.mode === "speed" && r.durationSec) {
    const key = String(r.durationSec);
    if (correct > (p.speed[key] ?? 0)) {
      if (p.speed[key] !== undefined) breakdown.push({ label: "New personal best", xp: 15 });
      p.speed[key] = correct;
      personalBest = `New best: ${correct} in ${r.durationSec} seconds`;
    }
  }
  if (r.mode === "verse" && r.verseRef) {
    const v = p.verses[r.verseRef] ?? { best: 0, mastered: false, at: now.toISOString() };
    if (r.verseMastered && !v.mastered) {
      breakdown.push({ label: "Verse mastered", xp: 30 });
      v.mastered = true;
    }
    v.best = Math.max(v.best, percent);
    v.at = now.toISOString();
    p.verses[r.verseRef] = v;
  }
  if (r.mode === "family") p.stats.family++;
  if (r.beatChallenge) {
    p.stats.challengesWon++;
    breakdown.push({ label: "Beat a friend's challenge", xp: 20 });
  }

  const xp = breakdown.reduce((n, b) => n + b.xp, 0);
  p.xp += xp;

  // badges last, so they see the updated totals
  const newBadges = BADGES.filter((b) => !p.badges[b.id] && b.earned(p, r));
  for (const b of newBadges) p.badges[b.id] = now.toISOString();

  p.history = [{ at: now.toISOString(), mode: r.mode, title: r.title, correct, total, xp }, ...p.history].slice(0, HISTORY_MAX);
  p.updatedAt = now.toISOString();

  return {
    progress: p,
    gains: { xp, breakdown, newBadges, levelBefore, levelAfter: levelInfo(p.xp).level, usedFreeze: s.usedFreeze, streak: p.streak.current, personalBest, passed, stars },
  };
}

// ---------- insights ----------

export function topicInsights(p: Progress, minAnswers = 5) {
  const rows = Object.entries(p.topics)
    .filter(([, t]) => t.total >= minAnswers)
    .map(([category, t]) => ({ category, ...t, percent: Math.round((t.correct / t.total) * 100) }));
  return {
    weak: rows.filter((r) => r.percent < 60).sort((a, b) => a.percent - b.percent),
    strong: rows.filter((r) => r.percent >= 80).sort((a, b) => b.percent - a.percent),
    all: rows.sort((a, b) => a.percent - b.percent),
  };
}

export interface Recommendation {
  kind: "foundation" | "stay" | "harder" | "level-up";
  title: string;
  message: string;
  difficulties: Difficulty[];
  suggestKnowledge?: Knowledge;
}

/**
 * Transparent rule, no guesswork: 0-49% step back, 50-69% stay, 70-84% mix in harder
 * questions, 85%+ move up a level. Thresholds live here so they can be tuned after testing.
 */
export function recommend(percent: number, knowledge: Knowledge): Recommendation {
  const i = KNOWLEDGE_ORDER.indexOf(knowledge);
  const current = KNOWLEDGE[knowledge].difficulties;
  if (percent < 50) {
    const down = KNOWLEDGE_ORDER[Math.max(0, i - 1)];
    return {
      kind: "foundation",
      title: "Build your foundations",
      message: "Read the verse under each answer you missed, then try a set of easier questions on the same topics.",
      difficulties: KNOWLEDGE[down].difficulties,
      suggestKnowledge: down !== knowledge ? down : undefined,
    };
  }
  if (percent < 70) return { kind: "stay", title: "Keep practising at this level", message: "You're getting there. Another round at this level will lock it in.", difficulties: current };
  if (percent < 85) {
    const up = KNOWLEDGE_ORDER[Math.min(KNOWLEDGE_ORDER.length - 1, i + 1)];
    const mixed = Array.from(new Set([...current, ...KNOWLEDGE[up].difficulties]));
    return { kind: "harder", title: "Ready for a few harder questions", message: "Strong result. Next round mixes in some harder questions.", difficulties: mixed };
  }
  const up = KNOWLEDGE_ORDER[Math.min(KNOWLEDGE_ORDER.length - 1, i + 1)];
  return {
    kind: "level-up",
    title: up !== knowledge ? `Move up to ${KNOWLEDGE[up].label}` : "Excellent work",
    message: up !== knowledge ? "You're answering confidently. Try the next knowledge level." : "You're at the top level. Try Jacob's Ladder or a Speed Challenge.",
    difficulties: KNOWLEDGE[up].difficulties,
    suggestKnowledge: up !== knowledge ? up : undefined,
  };
}

// ---------- merging (device + account) ----------

const maxTally = (a?: Tally, b?: Tally): Tally => (!a ? b ?? emptyTally() : !b ? a : a.total >= b.total ? a : b);

function mergeRecord<T>(a: Record<string, T>, b: Record<string, T>, pick: (x: T | undefined, y: T | undefined) => T): Record<string, T> {
  const out: Record<string, T> = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) out[k] = pick(a[k], b[k]);
  return out;
}

/**
 * Combines two copies of progress (for example, play on this device before signing in, and
 * the copy saved to the account). Totals take the larger side rather than adding, so nothing
 * is counted twice; bests take the best; badges and history are combined.
 */
export function mergeProgress(x: Progress, y: Progress): Progress {
  const [older, newer] = x.updatedAt <= y.updatedAt ? [x, y] : [y, x];
  const earliest = (a?: string, b?: string) => (!a ? b : !b ? a : a < b ? a : b);
  const historyKey = (h: HistoryEntry) => `${h.at}|${h.mode}|${h.title}`;
  const history = new Map<string, HistoryEntry>();
  for (const h of [...newer.history, ...older.history]) if (!history.has(historyKey(h))) history.set(historyKey(h), h);
  return {
    version: 1,
    profile: newer.profile.onboarded || !older.profile.onboarded ? newer.profile : older.profile,
    xp: Math.max(x.xp, y.xp),
    stats: Object.fromEntries(Object.keys(newer.stats).map((k) => [k, Math.max(x.stats[k as keyof Progress["stats"]] ?? 0, y.stats[k as keyof Progress["stats"]] ?? 0)])) as Progress["stats"],
    streak: { ...newer.streak, best: Math.max(x.streak.best, y.streak.best) },
    topics: mergeRecord(x.topics, y.topics, maxTally),
    difficulty: { easy: maxTally(x.difficulty.easy, y.difficulty.easy), medium: maxTally(x.difficulty.medium, y.difficulty.medium), hard: maxTally(x.difficulty.hard, y.difficulty.hard) },
    adventure: mergeRecord(x.adventure, y.adventure, (a, b) => ({
      best: Math.max(a?.best ?? 0, b?.best ?? 0),
      stars: Math.max(a?.stars ?? 0, b?.stars ?? 0),
      passedAt: earliest(a?.passedAt, b?.passedAt),
    })),
    ladder: { bestRung: Math.max(x.ladder.bestRung, y.ladder.bestRung), bestPoints: Math.max(x.ladder.bestPoints, y.ladder.bestPoints), climbs: Math.max(x.ladder.climbs, y.ladder.climbs) },
    speed: mergeRecord(x.speed, y.speed, (a, b) => Math.max(a ?? 0, b ?? 0)),
    verses: mergeRecord(x.verses, y.verses, (a, b) => ({
      best: Math.max(a?.best ?? 0, b?.best ?? 0),
      mastered: !!(a?.mastered || b?.mastered),
      at: (a?.at ?? "") > (b?.at ?? "") ? a!.at : b?.at ?? a!.at,
    })),
    daily: mergeRecord(x.daily, y.daily, (a, b) => Math.max(a ?? 0, b ?? 0)),
    badges: mergeRecord(x.badges, y.badges, (a, b) => earliest(a, b)!),
    history: [...history.values()].sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, HISTORY_MAX),
    updatedAt: newer.updatedAt,
  };
}

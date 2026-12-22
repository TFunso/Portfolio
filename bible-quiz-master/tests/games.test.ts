import { describe, expect, it } from "vitest";
import bankJson from "@/data/questions.json";
import versesJson from "@/data/verses.json";
import { LEVELS } from "@/lib/adventure";
import { FOUR_OPTION_TYPES, LADDER_POINTS, TAP_TYPES, adventureSet, groupSet, ladderKeptPoints, ladderSet, nextDifficulty, smartSet, speedSet } from "@/lib/games";
import type { Question } from "@/lib/types";
import { arrangeIsCorrect, arrangeRound, blankRound, firstLetters, masterySteps, pickRound, verseQuiz, type MemoryVerse } from "@/lib/verses";

const bank = bankJson as Question[];
const verses = versesJson as MemoryVerse[];

describe("Bible Adventure", () => {
  it("every level has enough questions for a fresh-feeling 10-question round", () => {
    for (const level of LEVELS) {
      const pool = bank.filter(level.includes);
      expect(pool.length, level.title).toBeGreaterThanOrEqual(40);
    }
  });

  it("every question belongs to exactly one level", () => {
    for (const q of bank) expect(LEVELS.filter((l) => l.includes(q)).length, q.reference).toBe(1);
  });

  it("serves 10 questions from the level, preferring the player's knowledge level", () => {
    const set = adventureSet(bank, LEVELS[0], "beginner", 7, "auto_checked");
    expect(set).toHaveLength(10);
    expect(set.every((q) => q.difficulty === "easy")).toBe(true);
    const ids = new Set(bank.filter(LEVELS[0].includes).map((q) => q.id));
    expect(set.every((q) => ids.has(q.id))).toBe(true);
    expect(adventureSet(bank, LEVELS[0], "beginner", 7, "auto_checked")).toEqual(set);
  });

  it("serves nothing unreviewed when only verified questions are allowed", () => {
    expect(adventureSet(bank, LEVELS[0], "beginner", 7, "verified").every((q) => q.status === "verified")).toBe(true);
  });
});

describe("Jacob's Ladder", () => {
  it("has 5 questions plus spares per tier, all four-option", () => {
    const set = ladderSet(bank, 3, "auto_checked");
    expect(set.tiers.map((t) => t.difficulty)).toEqual(["easy", "medium", "hard"]);
    for (const t of set.tiers) {
      expect(t.questions.length).toBeGreaterThanOrEqual(6);
      expect(t.questions.every((q) => FOUR_OPTION_TYPES.includes(q.type) && q.options.length === 4 && q.difficulty === t.difficulty)).toBe(true);
    }
  });

  it("keeps milestone points", () => {
    expect(LADDER_POINTS).toHaveLength(15);
    expect(ladderKeptPoints(4)).toBe(0);
    expect(ladderKeptPoints(5)).toBe(LADDER_POINTS[4]);
    expect(ladderKeptPoints(12)).toBe(LADDER_POINTS[9]);
  });
});

describe("Speed, Smart Practice and group play", () => {
  it("speed uses tap answers only and no hard questions", () => {
    const set = speedSet(bank, 1, "auto_checked");
    expect(set.length).toBeGreaterThan(100);
    expect(set.every((q) => TAP_TYPES.includes(q.type) && q.difficulty !== "hard")).toBe(true);
  });

  it("smart practice has a pool for each difficulty and steps after two in a row", () => {
    const s = smartSet(bank, 1, "auto_checked");
    expect(s.easy.length && s.medium.length && s.hard.length).toBeTruthy();
    expect(nextDifficulty("easy", [true, true])).toBe("medium");
    expect(nextDifficulty("hard", [true, true])).toBe("hard");
    expect(nextDifficulty("medium", [false, false])).toBe("easy");
    expect(nextDifficulty("medium", [true, false])).toBe("medium");
    expect(nextDifficulty("medium", [true])).toBe("medium");
  });

  it("group play never needs typing", () => {
    const set = groupSet(bank, ["easy"], 20, 5, "auto_checked");
    expect(set).toHaveLength(20);
    expect(set.every((q) => TAP_TYPES.includes(q.type) && q.difficulty === "easy")).toBe(true);
  });
});

describe("Verse Master", () => {
  const john = verses.find((v) => v.ref === "John 3:16")!;

  it("has 105 verses with 30 free", () => {
    expect(verses.length).toBe(105);
    expect(verses.filter((v) => v.free).length).toBe(30);
  });

  it("blanks a real word and offers three different distractors", () => {
    for (let seed = 1; seed < 30; seed++) {
      const r = blankRound(john, verses, seed);
      expect(r.options).toContain(r.answer);
      expect(new Set(r.options.map((o) => o.toLowerCase())).size).toBe(4);
      expect(r.words[r.blankIndex]).toContain(r.answer);
    }
  });

  it("never blanks the same word twice in one mastery run", () => {
    for (const v of verses) {
      const [a, b] = masterySteps(v, verses, 11) as [ReturnType<typeof blankRound>, ReturnType<typeof blankRound>];
      expect(a.blankIndex).not.toBe(b.blankIndex);
    }
  });

  it("arrange rounds split into 4 to 8 phrases and are shuffled", () => {
    for (const v of verses) {
      const r = arrangeRound(v, 9);
      expect(r.chunks.join(" ")).toBe(v.text);
      expect(r.chunks.length).toBeGreaterThanOrEqual(Math.min(4, v.text.split(/\s+/).length) - 1);
      expect(r.chunks.length).toBeLessThanOrEqual(8);
      expect(arrangeIsCorrect(r, r.chunks.map((_, i) => i))).toBe(true);
      if (r.chunks.length > 1) expect(arrangeIsCorrect(r, [...r.chunks.keys()].reverse())).toBe(false);
    }
  });

  it("reference and book rounds include the answer once", () => {
    const r = pickRound("reference", john, verses, 4);
    expect(r.options.filter((o) => o === "John 3:16")).toHaveLength(1);
    const b = pickRound("book", john, verses, 4);
    expect(b.options.filter((o) => o === "John")).toHaveLength(1);
    expect(b.options).toHaveLength(4);
  });

  it("builds a mixed verse quiz and first-letter prompts", () => {
    expect(verseQuiz(verses, 10, 2)).toHaveLength(10);
    expect(firstLetters("Jesus wept.")).toBe("J w.");
  });
});

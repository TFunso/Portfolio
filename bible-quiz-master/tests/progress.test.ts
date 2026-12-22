import { describe, expect, it } from "vitest";
import {
  BADGES,
  dayKey,
  levelInfo,
  mergeProgress,
  newProgress,
  normalizeProgress,
  recommend,
  recordResult,
  starsFor,
  topicInsights,
  updateStreak,
  weekKey,
  type AnswerRecord,
  type GameResult,
} from "@/lib/progress";

const at = (iso: string) => new Date(`${iso}T12:00:00`);
const answers = (correct: number, total: number, difficulty: AnswerRecord["difficulty"] = "easy", category = "characters"): AnswerRecord[] =>
  Array.from({ length: total }, (_, i) => ({ category, difficulty, correct: i < correct }));
const game = (r: Partial<GameResult> & Pick<GameResult, "answers">): GameResult => ({ mode: "quiz", title: "Test", ...r });

describe("streaks", () => {
  it("counts consecutive days and keeps the best", () => {
    let s = newProgress().streak;
    s = updateStreak(s, at("2026-03-02")).streak;
    s = updateStreak(s, at("2026-03-03")).streak;
    s = updateStreak(s, at("2026-03-03")).streak; // same day: no change
    expect(s.current).toBe(2);
    expect(s.best).toBe(2);
  });

  it("uses the weekly free pass for one missed day", () => {
    let s = newProgress().streak;
    s = updateStreak(s, at("2026-03-02")).streak; // Monday
    s = updateStreak(s, at("2026-03-03")).streak;
    const r = updateStreak(s, at("2026-03-05")); // missed Wednesday
    expect(r.usedFreeze).toBe(true);
    expect(r.streak.current).toBe(3);
    expect(r.streak.freezes).toBe(0);
  });

  it("restarts after a missed day once the free pass is used, but keeps the best", () => {
    let s = newProgress().streak;
    for (const d of ["2026-03-02", "2026-03-03", "2026-03-05"]) s = updateStreak(s, at(d)).streak;
    const r = updateStreak(s, at("2026-03-07")); // another single missed day, same week
    expect(r.usedFreeze).toBe(false);
    expect(r.streak.current).toBe(1);
    expect(r.streak.best).toBe(3);
  });

  it("restarts after two or more missed days", () => {
    let s = newProgress().streak;
    s = updateStreak(s, at("2026-03-02")).streak;
    expect(updateStreak(s, at("2026-03-05")).streak.current).toBe(1);
  });

  it("refills the free pass each new week", () => {
    expect(weekKey(at("2026-03-08"))).toBe("2026-03-02"); // Sunday belongs to the week starting Monday
    let s = newProgress().streak;
    for (const d of ["2026-03-02", "2026-03-04"]) s = updateStreak(s, at(d)).streak; // pass used
    expect(s.freezes).toBe(0);
    s = updateStreak(s, at("2026-03-05")).streak;
    const r = updateStreak(s, at("2026-03-10")); // new week, missed Monday 9th... gap 5 -> restart
    expect(r.streak.freezes).toBe(1);
  });

  it("uses local calendar days", () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });
});

describe("levels", () => {
  it("follows 0, 100, 300, 600 XP", () => {
    expect(levelInfo(0).level).toBe(1);
    expect(levelInfo(99).level).toBe(1);
    expect(levelInfo(100).level).toBe(2);
    expect(levelInfo(300).level).toBe(3);
    expect(levelInfo(150).percent).toBe(25);
    expect(levelInfo(100_000).title).toBe("Master");
  });
});

describe("recordResult", () => {
  it("awards XP by difficulty plus bonuses and the first-game badge", () => {
    const { progress, gains } = recordResult(newProgress(), game({ answers: [...answers(2, 2, "easy"), ...answers(1, 1, "hard")] }), at("2026-03-02"));
    expect(gains.xp).toBe(10 + 10 + 20 + 10); // answers + first game today
    expect(progress.xp).toBe(gains.xp);
    expect(gains.newBadges.map((b) => b.id)).toContain("first-steps");
    expect(progress.stats).toMatchObject({ games: 1, answered: 3, correct: 3 });
    expect(progress.history[0]).toMatchObject({ correct: 3, total: 3, xp: gains.xp });
  });

  it("gives the first-game bonus once a day", () => {
    const p1 = recordResult(newProgress(), game({ answers: answers(0, 3) }), at("2026-03-02")).progress;
    const { gains } = recordResult(p1, game({ answers: answers(0, 3) }), at("2026-03-02"));
    expect(gains.xp).toBe(0);
  });

  it("awards the perfect badge only for 10+ questions", () => {
    const short = recordResult(newProgress(), game({ answers: answers(5, 5) }), at("2026-03-02"));
    expect(short.gains.newBadges.map((b) => b.id)).not.toContain("perfect");
    const long = recordResult(newProgress(), game({ answers: answers(10, 10) }), at("2026-03-02"));
    expect(long.gains.newBadges.map((b) => b.id)).toContain("perfect");
  });

  it("passes an Adventure level at 80% and tracks stars", () => {
    const fail = recordResult(newProgress(), game({ mode: "adventure", levelId: 1, answers: answers(7, 10) }), at("2026-03-02"));
    expect(fail.gains.passed).toBe(false);
    expect(fail.progress.adventure["1"].passedAt).toBeUndefined();
    const pass = recordResult(fail.progress, game({ mode: "adventure", levelId: 1, answers: answers(9, 10) }), at("2026-03-02"));
    expect(pass.gains.passed).toBe(true);
    expect(pass.gains.stars).toBe(2);
    expect(pass.progress.adventure["1"]).toMatchObject({ best: 90, stars: 2 });
    expect(pass.gains.newBadges.map((b) => b.id)).toContain("adventure-1");
    expect(starsFor(79)).toBe(0);
    expect(starsFor(100)).toBe(3);
  });

  it("records each Daily Challenge day once", () => {
    const a = recordResult(newProgress(), game({ mode: "daily", day: "20260302", answers: answers(6, 10) }), at("2026-03-02"));
    expect(a.progress.daily["20260302"]).toBe(60);
    const b = recordResult(a.progress, game({ mode: "daily", day: "20260302", answers: answers(10, 10) }), at("2026-03-02"));
    expect(b.progress.daily["20260302"]).toBe(60);
    expect(b.gains.breakdown.map((x) => x.label)).not.toContain("Daily Challenge complete");
  });

  it("tracks ladder and speed personal bests", () => {
    const l = recordResult(newProgress(), game({ mode: "ladder", rung: 10, points: 5000, answers: answers(10, 11, "medium") }), at("2026-03-02"));
    expect(l.progress.ladder).toMatchObject({ bestRung: 10, bestPoints: 5000, climbs: 1 });
    expect(l.gains.newBadges.map((b) => b.id)).toEqual(expect.arrayContaining(["ladder-5", "ladder-10"]));
    const s1 = recordResult(newProgress(), game({ mode: "speed", durationSec: 60, answers: answers(12, 14) }), at("2026-03-02"));
    expect(s1.progress.speed["60"]).toBe(12);
    expect(s1.gains.newBadges.map((b) => b.id)).toContain("speed-10");
    const s2 = recordResult(s1.progress, game({ mode: "speed", durationSec: 60, answers: answers(13, 14) }), at("2026-03-02"));
    expect(s2.gains.personalBest).toContain("13");
    expect(s2.gains.breakdown.map((x) => x.label)).toContain("New personal best");
  });

  it("masters a verse once", () => {
    const a = recordResult(newProgress(), game({ mode: "verse", verseRef: "John 3:16", verseMastered: true, answers: answers(4, 4) }), at("2026-03-02"));
    expect(a.progress.verses["John 3:16"].mastered).toBe(true);
    expect(a.gains.newBadges.map((b) => b.id)).toContain("verse-1");
    const b = recordResult(a.progress, game({ mode: "verse", verseRef: "John 3:16", verseMastered: true, answers: answers(4, 4) }), at("2026-03-02"));
    expect(b.gains.breakdown.map((x) => x.label)).not.toContain("Verse mastered");
  });

  it("does not change the input", () => {
    const p = newProgress();
    recordResult(p, game({ answers: answers(3, 3) }), at("2026-03-02"));
    expect(p.xp).toBe(0);
  });

  it("has unique badge ids", () => {
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(BADGES.length);
  });
});

describe("insights and recommendations", () => {
  it("finds weak and strong topics with enough answers", () => {
    let p = newProgress();
    p = recordResult(p, game({ answers: answers(1, 6, "easy", "prophets") }), at("2026-03-02")).progress;
    p = recordResult(p, game({ answers: answers(6, 6, "easy", "miracles") }), at("2026-03-02")).progress;
    p = recordResult(p, game({ answers: answers(1, 2, "easy", "kings") }), at("2026-03-02")).progress;
    const i = topicInsights(p);
    expect(i.weak.map((x) => x.category)).toEqual(["prophets"]);
    expect(i.strong.map((x) => x.category)).toEqual(["miracles"]);
  });

  it("uses the 50 / 70 / 85 thresholds", () => {
    expect(recommend(40, "intermediate")).toMatchObject({ kind: "foundation", suggestKnowledge: "developing" });
    expect(recommend(60, "intermediate").kind).toBe("stay");
    expect(recommend(75, "intermediate")).toMatchObject({ kind: "harder", difficulties: ["medium", "hard"] });
    expect(recommend(90, "intermediate")).toMatchObject({ kind: "level-up", suggestKnowledge: "advanced" });
    expect(recommend(95, "expert").suggestKnowledge).toBeUndefined();
    expect(recommend(10, "beginner").suggestKnowledge).toBeUndefined();
  });
});

describe("merging device and account progress", () => {
  it("never double counts and keeps the best of both", () => {
    const base = recordResult(newProgress(), game({ answers: answers(5, 5) }), at("2026-03-02")).progress;
    const device = recordResult(base, game({ mode: "adventure", levelId: 1, answers: answers(10, 10) }), at("2026-03-03")).progress;
    const account = recordResult(base, game({ mode: "speed", durationSec: 60, answers: answers(11, 12) }), at("2026-03-04")).progress;
    const m = mergeProgress(device, account);
    expect(m.xp).toBe(Math.max(device.xp, account.xp));
    expect(m.adventure["1"].stars).toBe(3);
    expect(m.speed["60"]).toBe(11);
    expect(Object.keys(m.badges)).toEqual(expect.arrayContaining(["first-steps", "adventure-1", "three-stars", "speed-10"]));
    expect(m.history.length).toBe(3); // shared first game counted once
    expect(m.updatedAt).toBe(account.updatedAt);
    expect(mergeProgress(account, device)).toEqual(m);
  });

  it("repairs partial saved data", () => {
    const p = normalizeProgress({ xp: 40, profile: { name: "Ada" } });
    expect(p.xp).toBe(40);
    expect(p.profile).toMatchObject({ name: "Ada", knowledge: "developing" });
    expect(p.difficulty.hard).toEqual({ correct: 0, total: 0 });
    expect(normalizeProgress("junk").xp).toBe(0);
  });
});

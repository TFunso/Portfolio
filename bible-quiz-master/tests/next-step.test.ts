import { describe, expect, it } from "vitest";
import { dailyKey, dailyScore, liveStreak, nextStep } from "@/lib/next-step";
import { newProgress, normalizeProgress, type Goal, type Progress } from "@/lib/progress";

const withGoal = (goal?: Goal, patch: Partial<Progress> = {}): Progress => {
  const p = newProgress();
  return { ...p, ...patch, profile: { ...p.profile, onboarded: true, goal } };
};

describe("liveStreak", () => {
  const p = (lastDay: string | null, current: number, freezes = 0) => ({ ...newProgress(), streak: { ...newProgress().streak, lastDay, current, freezes } });
  const now = new Date("2027-01-10T12:00:00");

  it("shows the streak when played today or yesterday", () => {
    expect(liveStreak(p("2027-01-10", 4), now)).toBe(4);
    expect(liveStreak(p("2027-01-09", 4), now)).toBe(4);
  });

  it("keeps it for one missed day only if a free pass is left", () => {
    expect(liveStreak(p("2027-01-08", 4, 1), now)).toBe(4);
    expect(liveStreak(p("2027-01-08", 4, 0), now)).toBe(0);
  });

  it("shows zero once the streak has lapsed or was never started", () => {
    expect(liveStreak(p("2027-01-01", 9, 1), now)).toBe(0);
    expect(liveStreak(p(null, 0), now)).toBe(0);
  });
});

describe("daily challenge status", () => {
  it("uses the same UTC day key as the /daily quiz seed", () => {
    expect(dailyKey(new Date("2027-01-01T03:00:00Z"))).toBe("20270101");
  });

  it("reports today's score or null", () => {
    const now = new Date("2027-01-01T15:00:00Z");
    expect(dailyScore(newProgress(), now)).toBeNull();
    expect(dailyScore({ ...newProgress(), daily: { "20270101": 80 } }, now)).toBe(80);
  });
});

describe("nextStep", () => {
  it("basics (and no goal) continues Bible Adventure at the first level not passed", () => {
    expect(nextStep(withGoal("basics")).href).toBe("/adventure/1");
    const p = withGoal(undefined, { adventure: { "1": { best: 90, stars: 3, passedAt: "2027-01-01" }, "2": { best: 60, stars: 1 } } });
    const step = nextStep(p);
    expect(step.href).toBe("/adventure/2");
    expect(step.reason).toContain("60%");
  });

  it("basics moves to Smart Practice once every level is passed", () => {
    const adventure = Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8].map((id) => [String(id), { best: 90, stars: 3, passedAt: "2027-01-01" }]));
    expect(nextStep(withGoal("basics", { adventure })).href).toBe("/practice");
  });

  it("knowledge practises the weakest topic, or Smart Practice with no data yet", () => {
    expect(nextStep(withGoal("knowledge")).href).toBe("/practice");
    const p = withGoal("knowledge", { topics: { places: { correct: 2, total: 10 }, people: { correct: 5, total: 10 } } });
    const step = nextStep(p, 42);
    expect(step.href).toMatch(/^\/quiz\?/);
    expect(new URLSearchParams(step.href.split("?")[1]).get("seed")).toBe("42");
    expect(step.href).toContain("places");
    expect(step.reason).toContain("20%");
  });

  it("memorize, compete and family point to their games", () => {
    expect(nextStep(withGoal("memorize")).href).toBe("/verses");
    expect(nextStep(withGoal("compete")).href).toBe("/ladder");
    expect(nextStep(withGoal("compete", { ladder: { bestRung: 15, bestPoints: 1, climbs: 3 } })).href).toBe("/speed");
    expect(nextStep(withGoal("family")).href).toBe("/family");
  });
});

describe("saved goal", () => {
  it("keeps a valid goal and drops an unknown one", () => {
    const base = newProgress();
    expect(normalizeProgress({ ...base, profile: { ...base.profile, goal: "memorize" } }).profile.goal).toBe("memorize");
    expect(normalizeProgress({ ...base, profile: { ...base.profile, goal: "hack" } }).profile).not.toHaveProperty("goal");
    expect(normalizeProgress({ ...base, profile: { name: "A" } }).profile.goal).toBeUndefined();
  });
});

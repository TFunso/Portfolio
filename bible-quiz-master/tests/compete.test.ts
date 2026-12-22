import { describe, expect, it } from "vitest";
import bankJson from "../src/data/questions.json";
import { CODE_ALPHABET, buildQuestions, cleanName, leaderboard, makeCode, normalizeCode, pointsFor, publicQuestion, teamStandings } from "../src/lib/compete/logic";
import type { Question } from "../src/lib/types";

const bank = bankJson as Question[];
const byId = new Map(bank.map((q) => [q.id, q]));

describe("competition rules", () => {
  it("makes 6-character codes from the unambiguous alphabet", () => {
    const code = makeCode(new Uint8Array([0, 31, 32, 200, 255, 7]));
    expect(code).toHaveLength(6);
    for (const c of code) expect(CODE_ALPHABET).toContain(c);
    expect(normalizeCode(" ab-c 12x9 ")).toBe("ABC12X");
  });

  it("scores 500 to 1000 for a correct answer, faster is more", () => {
    expect(pointsFor(true, 0, 20)).toBe(1000);
    expect(pointsFor(true, 10_000, 20)).toBe(750);
    expect(pointsFor(true, 20_000, 20)).toBe(500);
    expect(pointsFor(true, 21_000, 20)).toBe(500); // within grace
    expect(pointsFor(true, 30_000, 20)).toBe(0); // too late
    expect(pointsFor(false, 1000, 20)).toBe(0);
  });

  it("rebuilds the same questions and option order every time", () => {
    const ids = bank.slice(0, 5).map((q) => q.id);
    const a = buildQuestions(byId, ids, 42);
    const b = buildQuestions(byId, ids, 42);
    expect(a.map((q) => q.options)).toEqual(b.map((q) => q.options));
    expect(a.map((q) => q.id)).toEqual(ids);
  });

  it("never sends the answer to players during a question", () => {
    const [q] = buildQuestions(byId, [bank[0].id], 1);
    const pub = publicQuestion(q) as Record<string, unknown>;
    expect(pub.answer).toBeUndefined();
    expect(pub.acceptedAnswers).toBeUndefined();
    expect(pub.verseText).toBeUndefined();
  });

  it("cleans player names", () => {
    expect(cleanName("  Ana   Maria  ")).toBe("Ana Maria");
    expect(cleanName("<script>x</script>")).toBe("scriptxscript");
    expect(cleanName("Zoë 🎉")).toBe("Zoë");
    expect(cleanName("a".repeat(40))).toHaveLength(24);
    expect(cleanName(42)).toBe("");
  });

  it("ranks ties together and averages team scores", () => {
    const players = [
      { id: "1", name: "A", team: "Lions", score: 900 },
      { id: "2", name: "B", team: "Lions", score: 100 },
      { id: "3", name: "C", team: "Lambs", score: 900 },
    ];
    expect(leaderboard(players).map((p) => [p.name, p.rank])).toEqual([["A", 1], ["C", 1], ["B", 3]]);
    expect(teamStandings(players, ["Lions", "Lambs"])[0]).toMatchObject({ name: "Lambs", average: 900 });
  });
});

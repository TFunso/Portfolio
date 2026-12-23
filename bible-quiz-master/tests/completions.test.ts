import { describe, expect, it } from "vitest";
import { summarizeCompletions, type CompletionRow } from "@/lib/completions";

const now = new Date("2026-12-23T12:00:00Z");
const row = (day: string, game: string, band: string, first: boolean, count: number): CompletionRow => ({ day, game, band, first_game: first, count });

describe("summarizeCompletions", () => {
  const rows = [
    row("2026-12-23", "daily", "80-100%", true, 3),
    row("2026-12-23", "daily", "60-79%", false, 2),
    row("2026-12-20", "adventure", "0-39%", false, 4),
    row("2026-12-10", "quiz", "40-59%", true, 1), // inside 30 days, outside 7
    row("2026-10-01", "quiz", "80-100%", false, 50), // older than 30 days: ignored
  ];
  const s = summarizeCompletions(rows, now);

  it("totals the last 7 and 30 days", () => {
    expect(s.last7).toEqual({ finished: 9, firstGames: 3 });
    expect(s.last30).toEqual({ finished: 10, firstGames: 4 });
  });

  it("ranks games and orders score ranges", () => {
    expect(s.byGame.map(({ game, count }) => ({ game, count }))).toEqual([{ game: "daily", count: 5 }, { game: "adventure", count: 4 }, { game: "quiz", count: 1 }]);
    expect(s.byBand.map((b) => b.band)).toEqual(["80-100%", "60-79%", "40-59%", "0-39%"]);
  });

  it("gives 14 days, oldest first, with empty days as zero", () => {
    expect(s.byDay).toHaveLength(14);
    expect(s.byDay[13]).toEqual({ day: "2026-12-23", finished: 5, firstGames: 3 });
    expect(s.byDay[12]).toEqual({ day: "2026-12-22", finished: 0, firstGames: 0 });
  });

  it("handles no data", () => {
    expect(summarizeCompletions([], now).last30).toEqual({ finished: 0, firstGames: 0 });
  });
});

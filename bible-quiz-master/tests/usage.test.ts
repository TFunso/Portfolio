import { afterEach, describe, expect, it, vi } from "vitest";
import { clearStarted, markStarted, returnCheck, trackGameCompleted } from "@/lib/analytics";
import { summarizeCompletions } from "@/lib/completions";

describe("returnCheck", () => {
  it("remembers the day of the first game", () => {
    expect(returnCheck(null, true, "2026-12-20")).toEqual({ state: { firstDay: "2026-12-20" }, returned: false });
  });
  it("counts a game on a later day within 7 days, once", () => {
    const first = { firstDay: "2026-12-20" };
    const r = returnCheck(first, false, "2026-12-27");
    expect(r.returned).toBe(true);
    expect(returnCheck(r.state, false, "2026-12-27").returned).toBe(false);
  });
  it("does not count the same day, after 7 days, or players from before tracking", () => {
    expect(returnCheck({ firstDay: "2026-12-20" }, false, "2026-12-20").returned).toBe(false);
    expect(returnCheck({ firstDay: "2026-12-20" }, false, "2026-12-28").returned).toBe(false);
    expect(returnCheck(null, false, "2026-12-21")).toEqual({ state: null, returned: false });
  });
});

describe("markStarted", () => {
  afterEach(() => { vi.unstubAllGlobals(); clearStarted(); });
  const setup = () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response("{}")));
    vi.stubGlobal("window", {});
    vi.stubGlobal("fetch", fetchMock);
    const started = () => fetchMock.mock.calls.filter((c) => (c as unknown as [string])[0] === "/api/usage").map((c) => JSON.parse((c as unknown as [string, RequestInit])[1].body as string));
    return started;
  };

  it("counts once per round and again after the round finishes", () => {
    const started = setup();
    markStarted("quiz");
    markStarted("quiz");
    expect(started()).toEqual([{ event: "started", game: "quiz" }]);
    trackGameCompleted("quiz", 5, 10, false);
    markStarted("quiz");
    expect(started()).toHaveLength(2);
  });

  it("counts again after leaving the page without finishing", () => {
    const started = setup();
    markStarted("ladder");
    clearStarted();
    markStarted("ladder");
    expect(started()).toHaveLength(2);
  });
});

describe("summary with started and returned", () => {
  const now = new Date("2026-12-23T12:00:00Z");
  it("works out finished out of started and the return rate", () => {
    const s = summarizeCompletions(
      [{ day: "2026-12-23", game: "quiz", band: "60-79%", first_game: true, count: 4 }],
      now,
      [
        { day: "2026-12-23", event: "started", game: "quiz", count: 5 },
        { day: "2026-12-22", event: "started", game: "speed", count: 2 },
        { day: "2026-12-23", event: "returned", game: "quiz", count: 1 },
        { day: "2026-10-01", event: "started", game: "quiz", count: 99 },
      ],
    );
    expect(s.byGame).toEqual([
      { game: "quiz", count: 4, started: 5, percent: 80 },
      { game: "speed", count: 0, started: 2, percent: 0 },
    ]);
    expect(s.returning).toEqual({ players: 1, firstGames: 4, percent: 25 });
  });
});

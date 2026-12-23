import { afterEach, describe, expect, it, vi } from "vitest";
import { scoreBand, track, trackGameCompleted } from "@/lib/analytics";

describe("analytics", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("bands scores", () => {
    expect(scoreBand(10, 10)).toBe("80-100%");
    expect(scoreBand(8, 10)).toBe("80-100%");
    expect(scoreBand(7, 10)).toBe("60-79%");
    expect(scoreBand(4, 10)).toBe("40-59%");
    expect(scoreBand(0, 10)).toBe("0-39%");
    expect(scoreBand(0, 0)).toBe("no score");
  });

  it("does nothing without a browser or without the analytics script", () => {
    expect(() => track("x")).not.toThrow();
    vi.stubGlobal("window", {});
    expect(() => track("x")).not.toThrow();
  });

  it("sends a completion event, plus a first-game event only the first time", () => {
    const va = vi.fn();
    vi.stubGlobal("window", { va });
    trackGameCompleted("daily", 9, 10, true);
    expect(va).toHaveBeenCalledWith("event", { name: "Quiz Completed", data: { game: "daily", score: "80-100%" } });
    expect(va).toHaveBeenCalledWith("event", { name: "First Quiz Completed", data: { game: "daily" } });
    va.mockClear();
    trackGameCompleted("quiz", 3, 10, false);
    expect(va).toHaveBeenCalledTimes(1);
  });

  it("posts an anonymous counter to our own API", () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response("{}")));
    vi.stubGlobal("window", {});
    vi.stubGlobal("fetch", fetchMock);
    trackGameCompleted("adventure", 8, 10, false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/completions");
    expect(JSON.parse(init.body as string)).toEqual({ game: "adventure", score: "80-100%", first: false });
  });

  it("never throws if the analytics call fails", () => {
    vi.stubGlobal("window", { va: () => { throw new Error("blocked"); } });
    expect(() => trackGameCompleted("quiz", 1, 2, false)).not.toThrow();
  });
});

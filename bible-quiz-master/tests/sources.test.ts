import { afterEach, describe, expect, it, vi } from "vitest";
import { clearStarted, markStarted, trackVisit } from "@/lib/analytics";
import { cleanSource, firstTouch, sourceFromQuery, summarizeSources } from "@/lib/sources";

describe("cleanSource", () => {
  it("keeps known sources and short post ids", () => {
    expect(sourceFromQuery("?utm_source=YouTube&utm_content=quiz-01-forgive")).toEqual({ source: "youtube", content: "quiz-01-forgive" });
  });
  it("files unknown sources under other and drops odd post ids", () => {
    expect(cleanSource("newsletter.example", "Jane Doe <jane@x.com>")).toEqual({ source: "other", content: "" });
    expect(cleanSource("tiktok", "a".repeat(41))).toEqual({ source: "tiktok", content: "" });
  });
  it("is null without a source", () => {
    expect(sourceFromQuery("?utm_content=x")).toBeNull();
  });
});

describe("firstTouch", () => {
  const first = { source: "instagram", content: "a", day: "2027-01-01" } as const;
  const later = { source: "youtube", content: "b" } as const;
  it("keeps the first link for 30 days, then takes the new one", () => {
    expect(firstTouch(first, later, "2027-01-30")).toBe(first);
    expect(firstTouch(first, later, "2027-01-31")).toEqual({ ...later, day: "2027-01-31" });
    expect(firstTouch(first, null, "2027-02-15")).toBeNull();
  });
});

describe("tagged visits", () => {
  afterEach(() => { vi.unstubAllGlobals(); clearStarted(); });
  const store = () => {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
  };

  it("counts a visit once per tab and sends the source with later counters", () => {
    const fetchMock = vi.fn((_url: string, _init: RequestInit) => Promise.resolve(new Response("{}")));
    vi.stubGlobal("window", {});
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("localStorage", store());
    vi.stubGlobal("sessionStorage", store());
    trackVisit("?utm_source=facebook&utm_content=church-1");
    trackVisit("?utm_source=facebook&utm_content=church-1");
    trackVisit("?n=10");
    markStarted("daily");
    const from = { source: "facebook", content: "church-1" };
    expect(fetchMock.mock.calls.map((c) => JSON.parse(c[1].body as string))).toEqual([
      { event: "visit", from },
      { event: "started", game: "daily", from },
    ]);
  });
});

describe("summarizeSources", () => {
  it("joins counters and purchases per post", () => {
    const row = (event: string, count: number, content = "a") => ({ day: "2027-01-02", source: "youtube", content, event, count });
    const s = summarizeSources(
      [row("visit", 5), row("visit", 2), row("finished", 3), row("visit", 9, "b")],
      [{ source: "youtube", source_content: "a", amount_total: 1999, currency: "usd" }, { source: null, source_content: null, amount_total: 500, currency: "usd" }],
    );
    expect(s.map((x) => [x.content, x.visits, x.finished, x.purchases])).toEqual([["a", 7, 3, 1], ["b", 9, 0, 0]]);
    expect(s[0].revenue).toEqual({ usd: 1999 });
  });
});

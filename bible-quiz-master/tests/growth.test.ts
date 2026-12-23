import { afterEach, describe, expect, it, vi } from "vitest";
import { reportSignup, trackOnce, trackVisit } from "@/lib/analytics";
import { challengeLink, challengeText, decodeChallenge } from "@/lib/challenge";
import { pickFreebie } from "@/lib/freebie";
import { summarizePeriod, type ReportData } from "@/lib/report";
import questions from "@/data/questions.json";
import type { Question } from "@/lib/types";

describe("challenge links", () => {
  it("keeps the quiz, adds the score and a share tag, and drops the sharer's own tags", () => {
    const url = new URL(challengeLink("https://q.example", "n=10&seed=7&daily=1&utm_source=tiktok&utm_content=a&fbclid=z", { name: "Ann", correct: 9, total: 10 }));
    expect(url.pathname).toBe("/quiz");
    expect([...url.searchParams.keys()].sort()).toEqual(["ch", "n", "seed", "utm_content", "utm_source"]);
    expect(url.searchParams.get("utm_source")).toBe("share");
    expect(decodeChallenge(url.searchParams.get("ch"))).toEqual({ name: "Ann", correct: 9, total: 10 });
    expect(challengeText(9, 10)).toBe("I scored 9/10 on Bible Quiz Master. Can you beat my score?");
  });
});

describe("page events", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("counts a visit, a page and a sign-up check once per tab, under the remembered source", () => {
    const store = () => {
      const m = new Map<string, string>();
      return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
    };
    const fetchMock = vi.fn((_url: string, _init: RequestInit) => Promise.resolve(new Response("{}")));
    vi.stubGlobal("window", {});
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("localStorage", store());
    vi.stubGlobal("sessionStorage", store());
    trackVisit("?utm_source=youtube&utm_content=v1");
    trackVisit("?utm_source=youtube&utm_content=v1");
    trackVisit("");
    trackOnce("premium_view");
    trackOnce("premium_view");
    reportSignup();
    reportSignup();
    const from = { source: "youtube", content: "v1" };
    expect(fetchMock.mock.calls.map(([url, init]) => [url, JSON.parse(init.body as string)])).toEqual([
      ["/api/usage", { event: "visit", from }],
      ["/api/usage", { event: "premium_view", from }],
      ["/api/me/source", { from }],
    ]);
  });
});

describe("summarizePeriod", () => {
  const row = (day: string, source: string, event: string, count: number) => ({ day, source, content: "", event, count });
  const data: ReportData = {
    completions: [{ day: "2027-01-07", count: 4 }, { day: "2026-12-31", count: 100 }],
    usage: [{ day: "2027-01-07", event: "started", count: 8 }, { day: "2027-01-07", event: "returned", count: 1 }],
    sources: [row("2027-01-01", "youtube", "visit", 10), row("2027-01-07", "direct", "visit", 30), row("2027-01-07", "youtube", "checkout", 2)],
    signups: [{ created_at: "2027-01-07T23:59:00Z" }],
    purchases: [
      { created_at: "2027-01-07T10:00:00Z", refunded_at: null, source: "youtube", amount_total: 1900, currency: "usd" },
      { created_at: "2027-01-07T11:00:00Z", refunded_at: null, source: null, amount_total: 500, currency: "usd" },
      { created_at: "2027-01-07T12:00:00Z", refunded_at: "2027-01-07T13:00:00Z", source: "youtube", amount_total: 1900, currency: "usd" },
    ],
    inquiries: null,
  };
  it("counts only the days asked for, leaves out refunds and keeps unmeasured numbers empty", () => {
    const p = summarizePeriod(data, "2027-01-07", 7);
    expect(p.from).toBe("2027-01-01");
    expect(p.totals).toMatchObject({ visits: 40, quizStarts: 8, quizCompletions: 4, registrations: 1, returningPlayers: 1, checkouts: 2, purchases: 2, inquiries: null });
    expect(p.revenue).toEqual({ usd: 2400 });
    expect(p.attributedRevenue).toEqual({ usd: 1900 });
    expect(p.rates).toEqual({ startPerVisit: 20, completionPerStart: 50, signupPerVisit: 2.5, purchasePerCheckout: 100 });
    expect(p.platforms.map((x) => [x.source, x.visits, x.purchases])).toEqual([["direct", 30, 1], ["youtube", 10, 1]]);
  });
});

describe("free PDF questions", () => {
  const verified = (questions as Question[]).filter((q) => q.status === "verified");
  it("is 50 verified questions, the same each time, each with its reference", () => {
    const a = pickFreebie(verified);
    expect(a).toHaveLength(50);
    expect(new Set(a.map((q) => q.id)).size).toBe(50);
    expect(a.every((q) => q.reference && q.answer && q.type !== "tf" && (!q.options.length || q.options.includes(q.answer)))).toBe(true);
    expect(pickFreebie(verified).map((q) => q.id)).toEqual(a.map((q) => q.id));
  });
});

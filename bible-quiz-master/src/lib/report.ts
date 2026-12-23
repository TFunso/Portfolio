/**
 * Totals and rates for the admin page and the weekly report. A number is null when it can't be
 * measured (a table that isn't there yet), never zero.
 */
import type { SourceRow } from "./sources";

export interface DayCount { day: string; count: number; event?: string }
export interface PurchaseRow { created_at: string; refunded_at: string | null; source: string | null; amount_total: number | null; currency: string | null }

export interface ReportData {
  completions: DayCount[] | null;
  usage: DayCount[] | null;
  sources: SourceRow[] | null;
  signups: { created_at: string }[] | null;
  purchases: PurchaseRow[] | null;
  inquiries: { created_at: string }[] | null;
}

export const METRICS = ["visits", "quizStarts", "quizCompletions", "registrations", "returningPlayers", "premiumViews", "checkouts", "purchases", "emailRequests", "inquiries", "shares"] as const;
export type Metric = (typeof METRICS)[number];
export type Totals = Record<Metric, number | null>;

export interface Period {
  from: string;
  to: string;
  totals: Totals;
  platforms: ({ source: string } & Record<"visits" | "quizStarts" | "quizCompletions" | "registrations" | "premiumViews" | "checkouts" | "purchases" | "inquiries", number>)[];
  /** Cents by currency: all sales, and sales that arrived by a tagged link. */
  revenue: Record<string, number>;
  attributedRevenue: Record<string, number>;
  rates: Record<"startPerVisit" | "completionPerStart" | "signupPerVisit" | "purchasePerCheckout", number | null>;
}

const addDays = (day: string, n: number) => new Date(Date.parse(day) + n * 86_400_000).toISOString().slice(0, 10);
const sum = (rows: DayCount[] | null, keep: (r: DayCount) => boolean) => (rows ? rows.filter(keep).reduce((a, r) => a + r.count, 0) : null);
const percent = (part: number | null, whole: number | null) => (part === null || !whole ? null : Math.round((part / whole) * 1000) / 10);

/** `days` whole days ending on `to` (YYYY-MM-DD, UTC). */
export function summarizePeriod(data: ReportData, to: string, days: number): Period {
  const from = addDays(to, 1 - days);
  const inside = (day: string) => day.slice(0, 10) >= from && day.slice(0, 10) <= to;
  const sourceRows = data.sources?.filter((r) => inside(r.day)) ?? null;
  const event = (name: string) => sum(sourceRows, (r) => r.event === name);
  const sold = data.purchases?.filter((p) => !p.refunded_at && inside(p.created_at)) ?? null;
  const count = (rows: { created_at: string }[] | null) => (rows ? rows.filter((r) => inside(r.created_at)).length : null);

  const totals: Totals = {
    visits: event("visit"),
    quizStarts: sum(data.usage, (r) => r.event === "started" && inside(r.day)),
    quizCompletions: sum(data.completions, (r) => inside(r.day)),
    registrations: count(data.signups),
    returningPlayers: sum(data.usage, (r) => r.event === "returned" && inside(r.day)),
    premiumViews: event("premium_view"),
    checkouts: event("checkout"),
    purchases: sold ? sold.length : null,
    emailRequests: event("subscribe"),
    inquiries: count(data.inquiries),
    shares: event("share"),
  };

  const fields = { visit: "visits", started: "quizStarts", finished: "quizCompletions", signup: "registrations", premium_view: "premiumViews", checkout: "checkouts", inquiry: "inquiries" } as const;
  const platforms = new Map<string, Period["platforms"][number]>();
  const platform = (source: string) => {
    let p = platforms.get(source);
    if (!p) platforms.set(source, (p = { source, visits: 0, quizStarts: 0, quizCompletions: 0, registrations: 0, premiumViews: 0, checkouts: 0, purchases: 0, inquiries: 0 }));
    return p;
  };
  for (const r of sourceRows ?? []) {
    const f = fields[r.event as keyof typeof fields];
    if (f) platform(r.source)[f] += r.count;
  }

  const revenue: Record<string, number> = {};
  const attributedRevenue: Record<string, number> = {};
  for (const p of sold ?? []) {
    const source = p.source ?? "direct";
    platform(source).purchases++;
    if (!p.amount_total) continue;
    const c = p.currency ?? "usd";
    revenue[c] = (revenue[c] ?? 0) + p.amount_total;
    if (source !== "direct") attributedRevenue[c] = (attributedRevenue[c] ?? 0) + p.amount_total;
  }

  return {
    from,
    to,
    totals,
    platforms: [...platforms.values()].sort((a, b) => b.visits - a.visits || b.quizCompletions - a.quizCompletions),
    revenue,
    attributedRevenue,
    rates: {
      startPerVisit: percent(totals.quizStarts, totals.visits),
      completionPerStart: percent(totals.quizCompletions, totals.quizStarts),
      signupPerVisit: percent(totals.registrations, totals.visits),
      purchasePerCheckout: percent(totals.purchases, totals.checkouts),
    },
  };
}

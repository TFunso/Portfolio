/**
 * Which post brought a player: the utm_source and utm_content of the tagged link they arrived
 * by. Kept on the device for 30 days (first tagged link wins) and sent with the anonymous
 * counters. No names, emails or device ids.
 */
export const SOURCES = ["youtube", "instagram", "facebook", "tiktok", "whatsapp", "email", "share", "other", "direct"] as const;
export interface Source { source: (typeof SOURCES)[number]; content: string }

const KEY = "bqm-source-v1";
export const SOURCE_DAYS = 30;
const DAY_MS = 86_400_000;
const CONTENT = /^[a-z0-9][a-z0-9_-]{0,39}$/;

/** Accepts only a known source name and a short post id; anything else is dropped. */
export function cleanSource(source: unknown, content: unknown): Source | null {
  if (typeof source !== "string" || !source) return null;
  const s = SOURCES.find((x) => x === source.toLowerCase()) ?? "other";
  const c = typeof content === "string" ? content.toLowerCase() : "";
  return { source: s, content: CONTENT.test(c) ? c : "" };
}

export const sourceFromQuery = (search: string): Source | null => {
  const q = new URLSearchParams(search);
  return cleanSource(q.get("utm_source"), q.get("utm_content"));
};

type Stored = Source & { day: string };
const fresh = (s: Stored, today: string) => (Date.parse(today) - Date.parse(s.day)) / DAY_MS < SOURCE_DAYS;

/** The first tagged link wins until it is SOURCE_DAYS old. */
export function firstTouch(stored: Stored | null, incoming: Source | null, today: string): Stored | null {
  if (stored && fresh(stored, today)) return stored;
  return incoming ? { ...incoming, day: today } : null;
}

const today = () => new Date().toISOString().slice(0, 10);
function read(): Stored | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null") as Stored | null;
  } catch {
    return null;
  }
}

/** The source to send with a counter, or undefined for players who didn't come from a tagged link. */
export function currentSource(): Source | undefined {
  if (typeof localStorage === "undefined") return undefined;
  const s = read();
  if (!s || !fresh(s, today())) return undefined;
  return cleanSource(s.source, s.content) ?? undefined;
}

export function rememberSource(incoming: Source): void {
  try {
    const next = firstTouch(read(), incoming, today());
    if (next) localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage blocked: the visit is still counted */
  }
}

// ---- Admin summary ----

export const SOURCE_EVENTS = ["visit", "started", "finished", "first_finished", "checkout", "premium_view", "signup", "subscribe", "inquiry", "share"] as const;
export type SourceEvent = (typeof SOURCE_EVENTS)[number];

export interface SourceRow { day: string; source: string; content: string; event: string; count: number }
export interface SourcePurchase { source: string | null; source_content: string | null; amount_total: number | null; currency: string | null }
export interface SourceSummary {
  source: string; content: string;
  visits: number; started: number; finished: number; firstGames: number; checkouts: number; purchases: number;
  premiumViews: number; signups: number; subscribes: number; inquiries: number; shares: number;
  revenue: Record<string, number>;
}

/** One line per source and post, most visited first. Inputs should cover the period shown. */
export function summarizeSources(rows: SourceRow[], purchases: SourcePurchase[]): SourceSummary[] {
  const byKey = new Map<string, SourceSummary>();
  const line = (source: string, content: string) => {
    const key = `${source}/${content}`;
    let l = byKey.get(key);
    if (!l) byKey.set(key, (l = { source, content, visits: 0, started: 0, finished: 0, firstGames: 0, checkouts: 0, purchases: 0, premiumViews: 0, signups: 0, subscribes: 0, inquiries: 0, shares: 0, revenue: {} }));
    return l;
  };
  const field = { visit: "visits", started: "started", finished: "finished", first_finished: "firstGames", checkout: "checkouts", premium_view: "premiumViews", signup: "signups", subscribe: "subscribes", inquiry: "inquiries", share: "shares" } as const;
  for (const r of rows) {
    const f = field[r.event as SourceEvent];
    if (f) line(r.source, r.content)[f] += r.count;
  }
  for (const p of purchases) {
    if (!p.source) continue;
    const l = line(p.source, p.source_content ?? "");
    l.purchases++;
    if (p.amount_total) l.revenue[p.currency ?? "usd"] = (l.revenue[p.currency ?? "usd"] ?? 0) + p.amount_total;
  }
  return [...byKey.values()].sort((a, b) => b.purchases - a.purchases || b.visits - a.visits || b.finished - a.finished);
}

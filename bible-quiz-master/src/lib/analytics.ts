/**
 * Custom events for Vercel Web Analytics, sent through the `window.va` queue set up in
 * layout.tsx (the same call @vercel/analytics' track() makes). Nothing personal is sent:
 * no names, emails, answers or IDs, only the kind of game and a score band.
 * Outside Vercel (local dev, tests) window.va is missing and this does nothing.
 */
export const GAMES = ["quiz", "daily", "adventure", "ladder", "speed", "verse", "family", "smart", "compete", "class"] as const;
export const BANDS = ["0-39%", "40-59%", "60-79%", "80-100%", "no score"] as const;

import { currentSource, rememberSource, sourceFromQuery } from "./sources";

type EventData = Record<string, string | number | boolean | null>;

export function track(name: string, data?: EventData): void {
  if (typeof window === "undefined") return;
  const va = (window as unknown as { va?: (event: "event", payload: { name: string; data?: EventData }) => void }).va;
  try {
    va?.("event", { name, data });
  } catch {
    /* analytics must never break a game */
  }
}

/** Banded so the dashboard groups results into a few readable rows. */
export function scoreBand(correct: number, total: number): (typeof BANDS)[number] {
  if (!total) return "no score";
  const p = (correct / total) * 100;
  if (p >= 80) return "80-100%";
  if (p >= 60) return "60-79%";
  if (p >= 40) return "40-59%";
  return "0-39%";
}

export const USAGE_EVENTS = ["started", "returned"] as const;
export type UsageEvent = (typeof USAGE_EVENTS)[number];

function post(url: string, body: object): void {
  if (typeof fetch !== "function" || typeof window === "undefined") return;
  try {
    fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), keepalive: true }).catch(() => {});
  } catch {
    /* never break a game */
  }
}

// Games started on this page and not yet finished. Cleared when the game finishes or the page changes.
const open = new Set<string>();

/** Call on the player's first answer of a round; counts once until the round finishes or they leave the page. */
export function markStarted(game: (typeof GAMES)[number]): void {
  if (open.has(game)) return;
  open.add(game);
  post("/api/usage", { event: "started", game, from: currentSource() });
}

export function clearStarted(): void {
  open.clear();
}

/** Remembered on this device only: the UTC day of the first finished game and whether a return was counted. */
export interface ReturnState { firstDay: string; returned?: boolean }
const RETURN_KEY = "bqm-analytics-v1";
const DAY_MS = 86_400_000;

/**
 * A player "came back within 7 days" the first time they finish a game on a later UTC day, at
 * most 7 days after their first game. Counted once per player (per device). Players who started
 * before this was added have no first day here and are never counted.
 */
export function returnCheck(state: ReturnState | null, firstGame: boolean, today: string): { state: ReturnState | null; returned: boolean } {
  if (firstGame) return { state: { firstDay: today }, returned: false };
  if (!state || state.returned || today <= state.firstDay) return { state, returned: false };
  const days = (Date.parse(today) - Date.parse(state.firstDay)) / DAY_MS;
  if (days > 7) return { state, returned: false };
  return { state: { ...state, returned: true }, returned: true };
}

function checkReturn(game: string, firstGame: boolean): void {
  if (typeof localStorage === "undefined") return;
  try {
    const raw = localStorage.getItem(RETURN_KEY);
    const before = raw ? (JSON.parse(raw) as ReturnState) : null;
    const { state, returned } = returnCheck(before, firstGame, new Date().toISOString().slice(0, 10));
    if (state && state !== before) localStorage.setItem(RETURN_KEY, JSON.stringify(state));
    if (returned) post("/api/usage", { event: "returned", game });
  } catch {
    /* storage blocked: skip */
  }
}

/** Call once when the app loads. A tagged link is counted once per browser tab and remembered. */
export function trackVisit(search: string): void {
  const tagged = sourceFromQuery(search);
  if (tagged) rememberSource(tagged);
  // A new tagged link is its own visit; otherwise one visit per tab, under the remembered source.
  const from = tagged ?? currentSource();
  if (!once(tagged ? `visit:${tagged.source}/${tagged.content}` : "visit")) return;
  if (tagged) once("visit");
  post("/api/usage", { event: "visit", from });
}

/** True the first time this browser tab asks about a key. */
function once(key: string): boolean {
  try {
    if (sessionStorage.getItem(`bqm-${key}`)) return false;
    sessionStorage.setItem(`bqm-${key}`, "1");
  } catch {
    /* storage blocked: count it anyway */
  }
  return true;
}

export const PAGE_EVENTS = ["premium_view", "share"] as const;
export type PageEvent = (typeof PAGE_EVENTS)[number];

/** The Plans page or the share button, counted once per tab. */
export function trackOnce(event: PageEvent): void {
  if (typeof window === "undefined" || !once(event)) return;
  post("/api/usage", { event, from: currentSource() });
}

/** Tells the server which post a brand-new account came from. The server counts it once. */
export function reportSignup(): void {
  if (typeof window === "undefined" || !once("signup-check")) return;
  post("/api/me/source", { from: currentSource() });
}

/** One event for every finished game; a second the first time a player finishes any game. Also counted in Supabase. */
export function trackGameCompleted(game: string, correct: number, total: number, firstGame: boolean): void {
  const score = scoreBand(correct, total);
  track("Quiz Completed", { game, score });
  if (firstGame) track("First Quiz Completed", { game });
  // Our own anonymous counter in Supabase (Vercel custom events need a paid plan to view).
  post("/api/completions", { game, score, first: firstGame, from: currentSource() });
  open.delete(game);
  checkReturn(game, firstGame);
}

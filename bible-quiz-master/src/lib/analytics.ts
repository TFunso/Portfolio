/**
 * Custom events for Vercel Web Analytics, sent through the `window.va` queue set up in
 * layout.tsx (the same call @vercel/analytics' track() makes). Nothing personal is sent:
 * no names, emails, answers or IDs, only the kind of game and a score band.
 * Outside Vercel (local dev, tests) window.va is missing and this does nothing.
 */
export const GAMES = ["quiz", "daily", "adventure", "ladder", "speed", "verse", "family", "smart", "compete", "class"] as const;
export const BANDS = ["0-39%", "40-59%", "60-79%", "80-100%", "no score"] as const;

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

/** One event for every finished game; a second the first time a player finishes any game. Also counted in Supabase. */
export function trackGameCompleted(game: string, correct: number, total: number, firstGame: boolean): void {
  const score = scoreBand(correct, total);
  track("Quiz Completed", { game, score });
  if (firstGame) track("First Quiz Completed", { game });
  // Our own anonymous counter in Supabase (Vercel custom events need a paid plan to view).
  if (typeof fetch === "function" && typeof window !== "undefined") {
    fetch("/api/completions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ game, score, first: firstGame }), keepalive: true }).catch(() => {});
  }
}

/** Turns the anonymous game_completions counters into the Admin page summary. */
export interface CompletionRow { day: string; game: string; band: string; first_game: boolean; count: number }

export interface UsageRow { day: string; event: string; game: string; count: number }

export interface CompletionSummary {
  last7: { finished: number; firstGames: number };
  last30: { finished: number; firstGames: number };
  /** started: first answer given; percent: finished / started, null when nothing was counted as started. */
  byGame: { game: string; count: number; started: number; percent: number | null }[];
  /** Players who came back within 7 days of their first game, against first games in the same 30 days. */
  returning: { players: number; firstGames: number; percent: number | null };
  byBand: { band: string; count: number }[];
  byDay: { day: string; finished: number; firstGames: number }[];
}

export const GAME_LABELS: Record<string, string> = {
  quiz: "Bible quiz",
  daily: "Daily Challenge",
  adventure: "Bible Adventure",
  ladder: "Jacob's Ladder",
  speed: "Speed Challenge",
  verse: "Memory verses",
  family: "Family Bible Night",
  smart: "Smart Practice",
  compete: "Live competition",
  class: "Class quiz",
};

const BAND_ORDER = ["80-100%", "60-79%", "40-59%", "0-39%", "no score"];
const dayKey = (d: Date) => d.toISOString().slice(0, 10);

/** `rows` should cover the last 30 days; `now` is injectable for tests. Days are UTC. */
export function summarizeCompletions(rows: CompletionRow[], now = new Date(), usage: UsageRow[] = []): CompletionSummary {
  const start = (days: number) => dayKey(new Date(now.getTime() - (days - 1) * 86_400_000));
  const from7 = start(7);
  const from30 = start(30);
  const recent = rows.filter((r) => r.day >= from30);
  const total = (rs: CompletionRow[]) => ({ finished: rs.reduce((n, r) => n + r.count, 0), firstGames: rs.filter((r) => r.first_game).reduce((n, r) => n + r.count, 0) });
  const tally = (key: (r: CompletionRow) => string) => {
    const m = new Map<string, number>();
    for (const r of recent) m.set(key(r), (m.get(key(r)) ?? 0) + r.count);
    return m;
  };
  const games = tally((r) => r.game);
  const bands = tally((r) => r.band);
  const byDay = Array.from({ length: 14 }, (_, i) => {
    const day = dayKey(new Date(now.getTime() - (13 - i) * 86_400_000));
    return { day, ...total(recent.filter((r) => r.day === day)) };
  });
  const usage30 = usage.filter((u) => u.day >= from30);
  const started = new Map<string, number>();
  for (const u of usage30) if (u.event === "started") started.set(u.game, (started.get(u.game) ?? 0) + u.count);
  const names = new Set([...games.keys(), ...started.keys()]);
  const pct = (a: number, b: number) => (b > 0 ? Math.min(100, Math.round((a / b) * 100)) : null);
  const last30 = total(recent);
  const returned = usage30.filter((u) => u.event === "returned").reduce((n, u) => n + u.count, 0);
  return {
    last7: total(recent.filter((r) => r.day >= from7)),
    last30,
    byGame: [...names]
      .map((game) => {
        const count = games.get(game) ?? 0;
        const s = started.get(game) ?? 0;
        return { game, count, started: s, percent: pct(count, s) };
      })
      .sort((a, b) => b.count - a.count || b.started - a.started),
    returning: { players: returned, firstGames: last30.firstGames, percent: pct(returned, last30.firstGames) },
    byBand: BAND_ORDER.filter((b) => bands.has(b)).map((band) => ({ band, count: bands.get(band)! })),
    byDay,
  };
}

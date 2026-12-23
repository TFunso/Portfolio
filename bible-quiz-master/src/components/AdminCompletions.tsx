import { GAME_LABELS, type CompletionSummary } from "@/lib/completions";

/** Admin panel for the anonymous finished-game counters. */
export
function AdminCompletions({ c }: { c: CompletionSummary | null }) {
  if (!c) {
    return (
      <section className="card space-y-2">
        <h2 className="text-xl font-bold">Finished games</h2>
        <p className="notice">Not set up yet: run <code>supabase/migrations/0003_game_completions.sql</code> in the Supabase SQL Editor.</p>
      </section>
    );
  }
  const peak = Math.max(1, ...c.byDay.map((d) => d.finished));
  const most = Math.max(1, ...c.byGame.map((g) => g.count));
  return (
    <section className="card space-y-5" aria-labelledby="finished">
      <div>
        <h2 id="finished" className="text-xl font-bold">Finished games</h2>
        <p className="text-sm muted">Anonymous counts: no names, emails or answers. Days are UTC. A game counts as started at the first answer, so finished out of started shows how many people quit part-way.</p>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[["Finished, last 7 days", c.last7.finished], ["First games, last 7 days", c.last7.firstGames], ["Finished, last 30 days", c.last30.finished], ["First games, last 30 days", c.last30.firstGames]].map(([k, v]) => (
          <div key={k as string} className="rounded-xl bg-ink/5 p-3"><p className="text-xs muted">{k}</p><p className="text-xl font-bold">{v}</p></div>
        ))}
      </div>
      <div className="rounded-xl bg-royal-soft p-4">
        <p className="text-sm font-semibold text-royal-ink">Came back within 7 days (30 days)</p>
        <p className="mt-1 text-2xl font-bold">
          {c.returning.players} of {c.returning.firstGames} new players{c.returning.percent !== null && <span className="text-base font-semibold muted"> · {c.returning.percent}%</span>}
        </p>
        <p className="mt-1 text-xs muted">Counted once per player when they finish a game on a later day, within a week of their first. Recent new players may still come back, so the last week reads low.</p>
      </div>
      <div>
        <h3 className="label">Last 14 days</h3>
        <ol className="mt-2 flex h-28 items-end gap-1" aria-label="Finished games per day">
          {c.byDay.map((d) => (
            <li key={d.day} className="flex h-full flex-1 flex-col justify-end" title={`${d.day}: ${d.finished} finished, ${d.firstGames} first games`}>
              <span className="sr-only">{d.day}: {d.finished} finished, {d.firstGames} first games</span>
              <span aria-hidden className="block rounded-t bg-royal" style={{ height: `${(d.finished / peak) * 100}%`, minHeight: d.finished ? 3 : 0 }} />
            </li>
          ))}
        </ol>
        <p className="mt-1 flex justify-between text-xs muted"><span>{c.byDay[0].day.slice(5)}</span><span>today</span></p>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <div>
          <h3 className="label">By game (30 days)</h3>
          {c.byGame.length === 0 ? <p className="text-sm muted">No finished games yet.</p> : (
            <ul className="mt-2 space-y-2 text-sm">
              {c.byGame.map((g) => (
                <li key={g.game}>
                  <div className="flex justify-between gap-2">
                    <span>{GAME_LABELS[g.game] ?? g.game}</span>
                    <span className="text-right"><span className="font-semibold">{g.count} finished</span>{g.started > 0 && <span className="muted"> of {g.started} started ({g.percent}%)</span>}</span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-ink/10"><div className="h-full rounded-full bg-gold" style={{ width: `${(g.count / most) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <h3 className="label">Scores (30 days)</h3>
          {c.byBand.length === 0 ? <p className="text-sm muted">No scores yet.</p> : (
            <ul className="mt-2 space-y-1 text-sm">
              {c.byBand.map((b) => <li key={b.band} className="flex justify-between rounded-lg bg-ink/5 px-3 py-1.5"><span>{b.band}</span><span className="font-semibold">{b.count}</span></li>)}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

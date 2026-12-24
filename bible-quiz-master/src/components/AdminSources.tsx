import type { SourceSummary } from "@/lib/sources";

const money = (revenue: Record<string, number>) =>
  Object.entries(revenue).map(([c, v]) => new Intl.NumberFormat(undefined, { style: "currency", currency: c.toUpperCase() }).format(v / 100)).join(" + ");

/** Admin table: which post or link brought visitors, players and buyers in the last 30 days. */
export function AdminSources({ sources }: { sources: SourceSummary[] | null }) {
  return (
    <section className="card space-y-3" aria-labelledby="sources">
      <h2 id="sources" className="text-xl font-bold">Where players come from (30 days)</h2>
      {!sources ? (
        <p className="notice">Not set up yet: run <code>supabase/migrations/0005_post_sources.sql</code> in the Supabase SQL Editor.</p>
      ) : sources.length === 0 ? (
        <p className="muted">Nothing yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left muted">
                {["Source", "Post", "Visits", "Started", "Finished", "First games", "Sign-ups", "Plans views", "Emails", "Inquiries", "Shares", "Checkouts", "Purchases"].map((h) => <th key={h} className="py-1 pr-3 font-semibold">{h}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {sources.map((s) => (
                <tr key={`${s.source}/${s.content}`}>
                  <td className="py-1 pr-3">{s.source}</td>
                  <td className="py-1 pr-3">{s.content || "–"}</td>
                  {[s.visits, s.started, s.finished, s.firstGames, s.signups, s.premiumViews, s.subscribes, s.inquiries, s.shares, s.checkouts].map((n, i) => <td key={i} className="py-1 pr-3">{n}</td>)}
                  <td className="py-1 pr-3">{s.purchases}{s.purchases > 0 && money(s.revenue) ? ` · ${money(s.revenue)}` : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs muted">Counts are per browser. “direct” means no tagged link: someone who sees a post and later types the address, or signs in on another device, is counted there.</p>
    </section>
  );
}

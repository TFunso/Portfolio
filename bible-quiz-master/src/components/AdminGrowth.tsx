import type { Period } from "@/lib/report";

export interface Inquiry { id: number; created_at: string; name: string; email: string; church: string; city: string; state: string; message: string; source: string | null; handled: boolean }

const money = (revenue: Record<string, number>) =>
  Object.entries(revenue).map(([c, v]) => new Intl.NumberFormat(undefined, { style: "currency", currency: c.toUpperCase() }).format(v / 100)).join(" + ") || "–";
const show = (n: number | null, suffix = "") => (n === null ? "Not measured" : `${n}${suffix}`);

const COLUMNS = [["Platform", "source"], ["Visits", "visits"], ["Starts", "quizStarts"], ["Completions", "quizCompletions"], ["Sign-ups", "registrations"], ["Plans views", "premiumViews"], ["Checkouts", "checkouts"], ["Purchases", "purchases"], ["Inquiries", "inquiries"]] as const;

/** Admin: the 30-day funnel by platform, the email list, and church inquiries. */
export function AdminGrowth({ period, subscribers, inquiries, onHandled }: { period: Period; subscribers: number | null; inquiries: Inquiry[] | null; onHandled: (id: number) => void }) {
  const t = period.totals;
  const tiles: [string, string][] = [
    ["Visits", show(t.visits)], ["Quiz starts", show(t.quizStarts)], ["Quiz completions", show(t.quizCompletions)], ["New accounts", show(t.registrations)],
    ["Returning players", show(t.returningPlayers)], ["Plans page views", show(t.premiumViews)], ["Purchases", show(t.purchases)], ["Revenue from tagged links", money(period.attributedRevenue)],
    ["Email subscribers", show(subscribers)], ["Demo requests", show(t.inquiries)],
    ["Starts per visit", show(period.rates.startPerVisit, "%")], ["Finished per start", show(period.rates.completionPerStart, "%")],
    ["Sign-ups per visit", show(period.rates.signupPerVisit, "%")], ["Purchases per checkout", show(period.rates.purchasePerCheckout, "%")],
  ];
  return (
    <>
      <section className="card space-y-3" aria-labelledby="growth">
        <h2 id="growth" className="text-xl font-bold">Growth ({period.from} to {period.to})</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {tiles.map(([k, v]) => <div key={k} className="rounded-lg bg-ink/5 p-3"><p className="text-xs muted">{k}</p><p className="text-lg font-bold">{v}</p></div>)}
        </div>
        {period.platforms.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left muted">{COLUMNS.map(([h]) => <th key={h} className="py-1 pr-3 font-semibold">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-ink/10">
                {period.platforms.map((p) => <tr key={p.source}>{COLUMNS.map(([h, k]) => <td key={h} className="py-1 pr-3">{p[k]}</td>)}</tr>)}
              </tbody>
            </table>
          </div>
        )}
        <a className="btn-primary btn-sm inline-block" href="/api/admin/report" download>Download last week&apos;s numbers</a>
      </section>
      <section className="card space-y-3" aria-labelledby="inquiries">
        <h2 id="inquiries" className="text-xl font-bold">Church and school inquiries</h2>
        {inquiries === null ? (
          <p className="notice">Not set up yet: run <code>supabase/migrations/0006_growth.sql</code> in the Supabase SQL Editor.</p>
        ) : inquiries.length === 0 ? <p className="muted">None open.</p> : (
          <ul className="divide-y divide-ink/10">
            {inquiries.map((i) => (
              <li key={i.id} className="space-y-1 py-3 text-sm">
                <p className="font-semibold">{i.church}{i.city || i.state ? ` · ${[i.city, i.state].filter(Boolean).join(", ")}` : ""}</p>
                <p>{i.name} · <a className="underline" href={`mailto:${i.email}`}>{i.email}</a></p>
                {i.message && <p className="rounded bg-gold-soft p-2">{i.message}</p>}
                <p className="text-xs muted">{new Date(i.created_at).toLocaleString()} · from {i.source ?? "direct"}</p>
                <button className="btn-ghost btn-sm" onClick={() => onHandled(i.id)}>Mark handled</button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

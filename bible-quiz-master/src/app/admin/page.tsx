"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AdminCompletions } from "@/components/AdminCompletions";
import { AdminLeaderboard } from "@/components/AdminLeaderboard";
import { AdminGrowth, type Inquiry } from "@/components/AdminGrowth";
import { AdminSources } from "@/components/AdminSources";
import type { Period } from "@/lib/report";
import type { CompletionSummary } from "@/lib/completions";
import type { SourceSummary } from "@/lib/sources";

interface Data {
  counts: { players: number; saved: number; paid: number; purchases: number; refunds: number; openReports: number; webReviews: number };
  revenue: Record<string, number>;
  bank: { total: number; verified: number };
  reports: { id: number; question_id: string; message: string; created_at: string; reference?: string; question?: string; answer?: string }[];
  flagged: { questionId: string; attempts: number; percent: number; reference?: string; question?: string; answer?: string }[];
  staff: { id: string; display_name: string; role: string; email: string }[];
  completions: CompletionSummary | null;
  sources: SourceSummary[] | null;
  growth: { period: Period; subscribers: number | null };
  inquiries: Inquiry[] | null;
}

export default function AdminPage() {
  const [data, setData] = useState<Data | null>(null);
  const [status, setStatus] = useState<number | null>(null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("reviewer");
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await fetch("/api/admin", { cache: "no-store" });
    setStatus(r.status);
    if (r.ok) setData(await r.json());
  }, []);
  useEffect(() => { load(); }, [load]);

  const post = async (body: object, ok: string) => {
    setMsg(null);
    const r = await fetch("/api/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const d = (await r.json().catch(() => ({}))) as { error?: string };
    setMsg(r.ok ? ok : d.error ?? "Something went wrong.");
    if (r.ok) load();
  };

  if (status === 401) return <div className="card mx-auto max-w-lg">Please <Link href="/account" className="underline">sign in</Link>.</div>;
  if (status === 403) return <div className="card mx-auto max-w-lg">Admins only.</div>;
  if (status === 503) return <div className="card mx-auto max-w-lg">Accounts aren&apos;t set up yet. See docs/SETUP.md.</div>;
  if (!data) return <p>Loading…</p>;

  const money = Object.entries(data.revenue).map(([c, v]) => new Intl.NumberFormat(undefined, { style: "currency", currency: c.toUpperCase() }).format(v / 100)).join(" + ") || "–";
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Admin</h1>
      <section className="grid grid-cols-2 gap-3 md:grid-cols-4" aria-label="Totals">
        {[["Accounts", data.counts.players], ["Paid accounts", data.counts.paid], ["Purchases (last 500)", `${data.counts.purchases} · ${money}${data.counts.refunds ? ` (${data.counts.refunds} refunded)` : ""}`], ["Verified questions", `${data.bank.verified}/${data.bank.total}`]].map(([k, v]) => (
          <div key={k as string} className="card p-4"><p className="text-xs muted">{k}</p><p className="text-xl font-bold">{v}</p></div>
        ))}
      </section>

      <AdminCompletions c={data.completions} />

      <AdminGrowth period={data.growth.period} subscribers={data.growth.subscribers} inquiries={data.inquiries} onHandled={(id) => post({ action: "handled", id }, "Marked as handled.")} />

      <AdminSources sources={data.sources} />

      <AdminLeaderboard />

      <section className="card space-y-2">
        <h2 className="text-xl font-bold">Question review decisions</h2>
        <p className="text-sm muted">Decisions made on the Review page reach the live question bank once they&apos;re added to the project. Download them here and send the file to whoever maintains the question bank.</p>
        <a className="btn-primary btn-sm inline-block" href="/api/admin/reviews" download>Download review decisions</a>
      </section>

      <section className="card space-y-3">
        <h2 className="text-xl font-bold">Problem reports ({data.reports.length})</h2>
        {data.reports.length === 0 ? <p className="muted">None open.</p> : (
          <ul className="divide-y divide-ink/10">
            {data.reports.map((r) => (
              <li key={r.id} className="space-y-1 py-3">
                <p className="text-xs muted">{r.reference} · {r.question_id} · {new Date(r.created_at).toLocaleString()}</p>
                <p className="font-semibold">{r.question}</p>
                <p className="text-sm">Answer: {r.answer}</p>
                <p className="rounded bg-gold-soft p-2 text-sm">“{r.message}”</p>
                <button className="btn-ghost btn-sm" onClick={() => post({ action: "resolve", id: r.id }, "Marked as resolved.")}>Mark resolved</button>
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs muted">To fix a question, edit it in content/questions and rebuild. Its review resets automatically because the wording changed.</p>
      </section>

      <section className="card space-y-3">
        <h2 className="text-xl font-bold">Most-missed questions</h2>
        <p className="text-sm muted">Questions with at least 15 answers, lowest score first. A very low score often means a confusing question or a wrong answer key.</p>
        {data.flagged.length === 0 ? <p className="muted">Not enough answers yet.</p> : (
          <ul className="divide-y divide-ink/10 text-sm">
            {data.flagged.map((f) => <li key={f.questionId} className="py-2"><span className="font-semibold">{f.percent}%</span> of {f.attempts} · {f.reference}: {f.question} <span className="muted">(answer: {f.answer})</span></li>)}
          </ul>
        )}
      </section>

      <section className="card space-y-3">
        <h2 className="text-xl font-bold">Team</h2>
        <ul className="text-sm">{data.staff.map((s) => <li key={s.id}>{s.email || s.id} · <strong>{s.role}</strong>{s.display_name && ` · ${s.display_name}`}</li>)}</ul>
        <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); post({ action: "role", email, role }, `Updated ${email}.`); }}>
          <label className="grow"><span className="label">Email (they must have signed in once)</span><input className="field" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <label><span className="label">Role</span><select className="field" value={role} onChange={(e) => setRole(e.target.value)}><option value="reviewer">Reviewer</option><option value="admin">Admin</option><option value="player">Player (remove)</option></select></label>
          <button className="btn-primary">Save</button>
        </form>
        {msg && <p role="status">{msg}</p>}
      </section>
    </div>
  );
}


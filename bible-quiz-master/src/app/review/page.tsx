"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

interface ReviewQ {
  id: string; reference: string; book: string; type: string; difficulty: string; category: string;
  question: string; answer: string; acceptedAnswers: string[]; options: string[]; verseText: string;
  review: { decision: string; note: string | null; reviewer_name: string; created_at: string } | null;
}
interface Data { reviewerName: string; counts: { pending: number; webDecisions: number; verified: number; total: number }; books: string[]; questions: ReviewQ[] }

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

export default function ReviewPage() {
  const [data, setData] = useState<Data | null>(null);
  const [status, setStatus] = useState<number | null>(null);
  const [scope, setScope] = useState<"pending" | "decided">("pending");
  const [book, setBook] = useState("");
  const [name, setName] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await fetch(`/api/review?scope=${scope}&book=${encodeURIComponent(book)}`, { cache: "no-store" });
    setStatus(r.status);
    if (!r.ok) return;
    const d = (await r.json()) as Data;
    setData(d);
    setName((n) => n || d.reviewerName);
  }, [scope, book]);
  useEffect(() => { load(); }, [load]);
  // When the last card on screen is decided, fetch the next batch instead of showing an empty page.
  const emptyWithMore = scope === "pending" && !!data && data.questions.length === 0 && data.counts.pending > 0;
  useEffect(() => { if (emptyWithMore) load(); }, [emptyWithMore, load]);

  const decide = async (q: ReviewQ, decision: "approved" | "rejected") => {
    setError(null);
    setBusy(q.id);
    const r = await fetch("/api/review", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ questionId: q.id, decision, note: notes[q.id] ?? "", reviewerName: name }) });
    setBusy(null);
    if (!r.ok) return setError(((await r.json().catch(() => ({}))) as { error?: string }).error ?? "Could not save.");
    setData((d) => d && { ...d, counts: { ...d.counts, pending: d.counts.pending - (scope === "pending" ? 1 : 0) }, questions: scope === "pending" ? d.questions.filter((x) => x.id !== q.id) : d.questions });
    if (scope === "decided") load();
  };

  if (status === 401) return <div className="card mx-auto max-w-lg">Please <Link href="/account" className="underline">sign in</Link> to review questions.</div>;
  if (status === 403) return <div className="card mx-auto max-w-lg">This page is for question reviewers. Ask an admin to give your account the reviewer role.</div>;
  if (status === 503) return <div className="card mx-auto max-w-lg">Accounts aren&apos;t set up on this site yet. Use <code>npm run bank:review</code> instead.</div>;
  if (!data) return <p>Loading…</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Review questions</h1>
        <p className="mt-1 muted">{data.counts.verified} of {data.counts.total} verified in the live bank · {data.counts.pending} waiting · {data.counts.webDecisions} decided here, waiting to be added to the bank</p>
      </div>
      <section className="card grid gap-4 sm:grid-cols-3">
        <label><span className="label">Your name (saved with each decision)</span><input className="field" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} /></label>
        <label><span className="label">Show</span>
          <select className="field" value={scope} onChange={(e) => setScope(e.target.value as "pending" | "decided")}><option value="pending">Waiting for review</option><option value="decided">Decided here</option></select>
        </label>
        <label><span className="label">Book</span>
          <select className="field" value={book} onChange={(e) => setBook(e.target.value)}><option value="">All books</option>{data.books.map((b) => <option key={b}>{b}</option>)}</select>
        </label>
      </section>
      <p className="text-sm muted">For each question check: one defensible answer, wrong options clearly wrong, wording fits the difficulty, and the verse really says it.</p>
      {error && <p className="text-bad" role="alert">{error}</p>}
      {data.questions.length === 0 && (emptyWithMore ? <p className="card">Loading the next questions…</p> : <p className="card">Nothing here. {scope === "pending" ? "Every question has a decision." : ""}</p>)}
      <ul className="space-y-4">
        {data.questions.map((q) => {
          const inVerse = q.type === "tf" || q.acceptedAnswers.some((a) => norm(q.verseText).includes(norm(a)));
          return (
            <li key={q.id} className="card space-y-3">
              <p className="text-xs muted">{q.reference} (KJV) · {q.type} · {q.difficulty} · {q.category} · {q.id}</p>
              <blockquote className="verse">{q.verseText}</blockquote>
              <p className="text-lg font-semibold">{q.question}</p>
              {q.options.length > 0 && <ul className="flex flex-wrap gap-2 text-sm">{q.options.map((o) => <li key={o} className={`rounded-lg px-2 py-1 ${o === q.answer ? "bg-ok-soft font-semibold" : "bg-ink/5"}`}>{o}</li>)}</ul>}
              <p>Answer: <strong>{q.acceptedAnswers.join(" / ")}</strong>{!inVerse && <span className="ml-2 rounded bg-gold-soft px-2 py-0.5 text-xs text-gold-ink">answer wording isn&apos;t in the verse: check it</span>}</p>
              {q.review && <p className="text-sm">Decided: <strong>{q.review.decision}</strong> by {q.review.reviewer_name}{q.review.note && ` · “${q.review.note}”`}</p>}
              <input className="field" placeholder="Note (required reason if rejecting)" maxLength={300} value={notes[q.id] ?? ""} onChange={(e) => setNotes((n) => ({ ...n, [q.id]: e.target.value }))} />
              <div className="flex gap-2">
                <button className="btn-primary btn-sm" disabled={busy === q.id || name.trim().length < 2} onClick={() => decide(q, "approved")}>Approve</button>
                <button className="btn-ghost btn-sm" disabled={busy === q.id || name.trim().length < 2 || !(notes[q.id] ?? "").trim()} onClick={() => decide(q, "rejected")}>Reject</button>
              </div>
            </li>
          );
        })}
      </ul>
      {scope === "pending" && data.questions.length > 0 && <button className="btn-ghost" onClick={load}>Load more</button>}
      <p className="text-sm muted">Decisions made here reach the live bank when the site owner runs <code>npm run bank:pull-reviews</code> and redeploys, so every approval is kept in the project&apos;s history.</p>
    </div>
  );
}

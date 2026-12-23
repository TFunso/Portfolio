"use client";
import { PremiumBadge } from "@/components/PremiumBadge";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useProgress } from "@/components/ProgressProvider";

interface Saved { code: string; title: string; token: string; createdAt: string }
interface Results {
  title: string; closesAt: string | null; closed: boolean; count: number;
  submissions: { name: string; correct: number; total: number; submittedAt: string }[];
  questions: { id: string; reference: string; question: string; answer: string; percent: number | null }[];
}
const KEY = "bqm-class";
const loadSaved = (): Saved[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; } };

function csv(r: Results) {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const rows = [["Name", "Score", "Out of", "Percent", "Handed in"], ...r.submissions.map((s) => [s.name, s.correct, s.total, Math.round((s.correct / s.total) * 100), new Date(s.submittedAt).toLocaleString()])];
  return rows.map((row) => row.map(esc).join(",")).join("\n");
}

function ResultsView({ saved }: { saved: Saved }) {
  const [data, setData] = useState<Results | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    const r = await fetch(`/api/class/${saved.code}?t=${encodeURIComponent(saved.token)}`, { cache: "no-store" });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) setError(d.error ?? "Could not load results."); else setData(d);
  }, [saved]);
  useEffect(() => { load(); const t = setInterval(load, 15000); return () => clearInterval(t); }, [load]);
  if (error) return <p className="card text-bad">{error}</p>;
  if (!data) return <p>Loading results…</p>;
  const avg = data.submissions.length ? Math.round(data.submissions.reduce((s, x) => s + x.correct / x.total, 0) / data.submissions.length * 100) : null;
  const download = () => {
    const url = URL.createObjectURL(new Blob([csv(data)], { type: "text/csv" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `${data.title.replace(/[^\w ]/g, "")} results.csv` });
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">{data.title}</h1>
          <p className="muted">{data.submissions.length} handed in{avg !== null && ` · class average ${avg}%`} · {data.closed ? "closed" : data.closesAt ? `open until ${new Date(data.closesAt).toLocaleDateString()}` : "open"}</p>
        </div>
        <div className="flex gap-2">
          <button className="btn-ghost btn-sm" onClick={load}>Refresh</button>
          <button className="btn-primary btn-sm" disabled={!data.submissions.length} onClick={download}>Download CSV</button>
        </div>
      </div>
      <ShareLink code={saved.code} />
      <section className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b border-ink/10"><th className="py-2">Name</th><th>Score</th><th>Handed in</th></tr></thead>
          <tbody>
            {data.submissions.map((s, i) => (
              <tr key={i} className="border-b border-ink/5"><td className="py-2 font-semibold">{s.name}</td><td>{s.correct}/{s.total} ({Math.round((s.correct / s.total) * 100)}%)</td><td className="muted">{new Date(s.submittedAt).toLocaleString()}</td></tr>
            ))}
            {!data.submissions.length && <tr><td colSpan={3} className="py-4 muted">No answers yet. Share the link with your class.</td></tr>}
          </tbody>
        </table>
      </section>
      <section className="card space-y-2">
        <h2 className="text-xl font-bold">Question by question</h2>
        <ol className="space-y-2 text-sm">
          {data.questions.map((q, i) => (
            <li key={q.id} className="flex gap-3">
              <span className={`w-12 shrink-0 font-bold ${q.percent === null ? "muted" : q.percent < 50 ? "text-bad" : "text-ok"}`}>{q.percent === null ? "–" : `${q.percent}%`}</span>
              <span>{i + 1}. {q.question} <span className="muted">({q.answer} · {q.reference})</span></span>
            </li>
          ))}
        </ol>
        <p className="text-xs muted">Low scores show what to go over together next time.</p>
      </section>
    </div>
  );
}

function ShareLink({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window !== "undefined" ? `${location.origin}/c/${code}` : `/c/${code}`;
  return (
    <div className="notice flex flex-wrap items-center gap-3">
      <span>Student link: <strong className="break-all">{url}</strong></span>
      <button className="btn-ghost btn-sm" onClick={() => navigator.clipboard?.writeText(url).then(() => setCopied(true))}>{copied ? "Copied" : "Copy"}</button>
    </div>
  );
}

function ClassPage() {
  const params = useSearchParams();
  const { me } = useProgress();
  const [saved, setSaved] = useState<Saved[]>([]);
  const [title, setTitle] = useState("");
  const [days, setDays] = useState(7);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => setSaved(loadSaved()), []);

  const resultsCode = params.get("results");
  const fromGenerator = params.has("seed");
  const viewing = saved.find((s) => s.code === resultsCode);
  if (resultsCode) return viewing ? <ResultsView saved={viewing} /> : <p className="card">This quiz&apos;s results can only be opened on the device that created it.</p>;

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const r = await fetch("/api/class", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, query: params.toString(), closesInDays: days }) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setError(d.error ?? "Could not create the quiz.");
    const next = [{ code: d.code, title: title || "Bible quiz", token: d.ownerToken, createdAt: new Date().toISOString() }, ...loadSaved()].slice(0, 50);
    localStorage.setItem(KEY, JSON.stringify(next));
    setSaved(next);
    location.assign(`/class?results=${d.code}`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Class quizzes</h1>
        <p className="mt-1 muted">Set a quiz, share one link, and see every student&apos;s score in one place. Students don&apos;t need accounts.</p>
      </div>
      {me && me.plan !== "church" ? (
        <div className="card space-y-2">
          <p><PremiumBadge plan="Church" /> Class quizzes are part of the <strong>Church</strong> plan.</p>
          <Link href="/pricing" className="btn-gold btn-sm">See plans</Link>
        </div>
      ) : fromGenerator ? (
        <form className="card space-y-4" onSubmit={create}>
          <p className="text-sm muted">Using the questions you chose in the generator ({params.get("n") ?? "10"} questions).</p>
          <label className="block"><span className="label">Title students will see</span><input className="field" required maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Sunday school: Moses" /></label>
          <label className="block"><span className="label">Open for</span>
            <select className="field" value={days} onChange={(e) => setDays(Number(e.target.value))}>{[1, 3, 7, 14, 30].map((d) => <option key={d} value={d}>{d} day{d > 1 ? "s" : ""}</option>)}</select>
          </label>
          {error && <p className="text-bad" role="alert">{error}</p>}
          <button className="btn-royal w-full" disabled={busy}>{busy ? "Creating…" : "Create class quiz"}</button>
        </form>
      ) : (
        <Link href="/generate" className="btn-royal">Choose questions in the generator</Link>
      )}
      {saved.length > 0 && (
        <section className="card space-y-2">
          <h2 className="text-xl font-bold">Your class quizzes</h2>
          <ul className="divide-y divide-ink/10">
            {saved.map((s) => <li key={s.code} className="flex items-center justify-between py-2"><span>{s.title} <span className="text-xs muted">{new Date(s.createdAt).toLocaleDateString()}</span></span><Link href={`/class?results=${s.code}`} className="text-sm font-semibold underline">Results</Link></li>)}
          </ul>
          <p className="text-xs muted">Saved on this device. Results are deleted 90 days after a quiz is created.</p>
        </section>
      )}
    </div>
  );
}

export default function Page() {
  return <Suspense fallback={<p>Loading…</p>}><ClassPage /></Suspense>;
}

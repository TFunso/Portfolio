"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useProgress } from "@/components/ProgressProvider";

interface Q { id: string; reference: string; type: string; question: string; options: string[] }
interface Info { code: string; title: string; closed: boolean; closesAt: string | null; timeLimitMinutes: number; count: number; questions: Q[] }
interface Result { correct: number; total: number; results: { id: string; reference: string; question: string; given: string; answer: string; verseText: string; correct: boolean }[] }

export default function ClassQuiz({ params }: { params: { code: string } }) {
  const code = params.code.toUpperCase();
  const doneKey = `bqm-class-done-${code}`;
  const { progress } = useProgress();
  const [info, setInfo] = useState<Info | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [started, setStarted] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const autoSubmitted = useRef(false);

  useEffect(() => {
    fetch(`/api/class/${code}`, { cache: "no-store" }).then(async (r) => {
      const d = await r.json().catch(() => ({}));
      if (!r.ok) setError(d.error ?? "Could not load the quiz."); else setInfo(d);
    }).catch(() => setError("Could not load the quiz. Check your connection."));
    try { const saved = localStorage.getItem(doneKey); if (saved) setResult(JSON.parse(saved)); } catch { /* ignore */ }
  }, [code, doneKey]);
  useEffect(() => { if (!name && progress.profile.name) setName(progress.profile.name); }, [progress.profile.name, name]);
  useEffect(() => { if (!endsAt) return; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [endsAt]);

  const submit = async () => {
    setBusy(true);
    setError(null);
    const r = await fetch(`/api/class/${code}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, answers }) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setError(d.error ?? "Could not hand in. Try again.");
    setResult(d);
    localStorage.setItem(doneKey, JSON.stringify(d));
    window.scrollTo(0, 0);
  };
  const left = endsAt ? Math.max(0, Math.ceil((endsAt - now) / 1000)) : null;
  useEffect(() => {
    if (left === 0 && !result && !autoSubmitted.current) { autoSubmitted.current = true; submit(); }
  }); // eslint-disable-line react-hooks/exhaustive-deps

  if (result) {
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <section className="card text-center">
          <p className="eyebrow text-royal-ink">Handed in</p>
          <p className="mt-2 font-serif text-6xl font-bold">{result.correct}/{result.total}</p>
          <p className="mt-2 muted">Your teacher can see your score. Here are the answers:</p>
        </section>
        <ol className="space-y-3">
          {result.results.map((r, i) => (
            <li key={r.id} className={`card space-y-1 border-l-4 ${r.correct ? "border-l-ok" : "border-l-bad"}`}>
              <p className="font-semibold">{i + 1}. {r.question}</p>
              <p className="text-sm">{r.correct ? "✓ " : `✗ You said: ${r.given || "(no answer)"} · `}Answer: <strong>{r.answer}</strong></p>
              <p className="verse text-sm">{r.verseText} <span className="not-italic muted">({r.reference})</span></p>
            </li>
          ))}
        </ol>
        <Link href="/play" className="btn-gold">Play more Bible games</Link>
      </div>
    );
  }
  if (error && !info) return <div className="card mx-auto max-w-md">{error}</div>;
  if (!info) return <p>Loading…</p>;
  if (info.closed) return <div className="card mx-auto max-w-md">This quiz has closed. Ask your teacher if you need more time.</div>;

  if (!started) {
    return (
      <form className="card mx-auto max-w-md space-y-4" onSubmit={(e) => { e.preventDefault(); setStarted(true); if (info.timeLimitMinutes) setEndsAt(Date.now() + info.timeLimitMinutes * 60_000); }}>
        <p className="eyebrow text-royal-ink">Class quiz</p>
        <h1 className="text-2xl font-bold">{info.title}</h1>
        <p className="muted">{info.count} questions{info.timeLimitMinutes ? ` · ${info.timeLimitMinutes} minutes` : ""}. You can hand in once.</p>
        <label className="block"><span className="label">Your name (your teacher will see it)</span><input className="field text-lg" required maxLength={24} value={name} onChange={(e) => setName(e.target.value)} /></label>
        <button className="btn-gold w-full" disabled={!name.trim()}>Start</button>
      </form>
    );
  }

  const answered = info.questions.filter((q) => (answers[q.id] ?? "").trim()).length;
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="sticky top-0 z-10 flex items-center justify-between rounded-b-xl bg-canvas/95 py-2 backdrop-blur">
        <span className="font-semibold">{info.title}</span>
        <span className="text-sm">{answered}/{info.count} answered{left !== null && <> · <strong className={left < 60 ? "text-bad" : ""}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</strong></>}</span>
      </div>
      <ol className="space-y-4">
        {info.questions.map((q, i) => (
          <li key={q.id} className="card space-y-3">
            <p className="font-semibold"><span className="muted">{i + 1}.</span> {q.question}</p>
            {q.options.length ? (
              <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label={`Question ${i + 1}`}>
                {q.options.map((o) => (
                  <button key={o} type="button" role="radio" aria-checked={answers[q.id] === o} onClick={() => setAnswers((a) => ({ ...a, [q.id]: o }))}
                    className={`rounded-xl border-2 px-3 py-2 text-left ${answers[q.id] === o ? "border-royal bg-royal-soft font-semibold" : "border-ink/15 bg-surface"}`}>{o}</button>
                ))}
              </div>
            ) : (
              <input className="field" aria-label={`Answer to question ${i + 1}`} maxLength={100} value={answers[q.id] ?? ""} onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))} />
            )}
          </li>
        ))}
      </ol>
      {error && <p className="text-bad" role="alert">{error}</p>}
      <button className="btn-gold w-full" disabled={busy} onClick={() => (answered < info.count && !confirm(`You've answered ${answered} of ${info.count}. Hand in anyway?`) ? null : submit())}>{busy ? "Handing in…" : "Hand in"}</button>
    </div>
  );
}

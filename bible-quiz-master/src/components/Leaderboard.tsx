"use client";
import { Art } from "./Art";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { OPTION_SHAPES, OPTION_STYLES } from "@/components/compete";
import { play } from "@/lib/sound";

const KEY = "bqm-leaderboard-v1";

interface Row { name: string; score: number; days: number; rank: number; you: boolean }
interface Snapshot {
  day: string; week: string; weekEnds: string; total: number; seconds: number; players: number;
  board: Row[]; champions: Row[];
  me: { name: string; hidden: boolean; rank: number | null; score: number; days: number; today: { answered: number; correct: number; score: number; done: boolean } } | null;
}
interface Question { day: string; index: number; total: number; question: { question: string; options: string[] }; deadline: number }
interface Result { correct: boolean; points: number; answer: string; reference: string; verseText: string; score: number; done: boolean; picked: string }

const readToken = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
const saveToken = (t: string | null) => { try { t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY); } catch { /* private browsing */ } };
const nice = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString(undefined, { month: "short", day: "numeric", timeZone: "UTC" });

async function call<T>(body?: object): Promise<T> {
  const token = readToken();
  const r = await fetch("/api/leaderboard", {
    method: body ? "POST" : "GET",
    cache: "no-store",
    headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(token ? { "x-leaderboard-token": token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error ?? "Connection problem.");
  return d as T;
}

export function Leaderboard() {
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [name, setName] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState<Question | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [left, setLeft] = useState(0);

  const load = useCallback(async () => {
    const s = await call<Snapshot>();
    setSnap(s);
    return s;
  }, []);

  useEffect(() => {
    (async () => {
      try {
        if (!(await load()).me) {
          const back = await call<{ token: string | null }>({ action: "restore" });
          if (back.token) { saveToken(back.token); await load(); }
        }
      } catch (e) {
        setMsg((e as Error).message);
      }
    })();
  }, [load]);

  const run = async (work: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setMsg(null);
    try { await work(); } catch (e) { setMsg((e as Error).message); setQ(null); setResult(null); await load().catch(() => {}); }
    setBusy(false);
  };

  const next = () => run(async () => {
    const d = await call<Omit<Question, "deadline"> & { remainingMs: number }>({ action: "question" });
    setResult(null);
    setLeft(Math.ceil(d.remainingMs / 1000));
    setQ({ ...d, deadline: Date.now() + d.remainingMs });
  });

  const answer = (option: string) => run(async () => {
    if (!q) return;
    const d = await call<Omit<Result, "picked">>({ action: "answer", day: q.day, index: q.index, answer: option });
    play(d.correct ? "correct" : "wrong");
    setResult({ ...d, picked: option });
  });

  // Count down, and score the question as missed when time runs out.
  useEffect(() => {
    if (!q || result) return;
    const t = setInterval(() => setLeft(Math.max(0, Math.ceil((q.deadline - Date.now()) / 1000))), 200);
    return () => clearInterval(t);
  }, [q, result]);
  useEffect(() => {
    if (q && !result && left === 0 && !busy) answer("");
  });

  const join = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      const d = await call<{ token: string }>({ action: "join", name });
      saveToken(d.token);
      await load();
    });
  };

  const finish = () => run(async () => { setQ(null); setResult(null); await load(); window.scrollTo(0, 0); });

  const leave = () => run(async () => {
    if (!window.confirm("Remove your nickname and points from the leaderboard? This can't be undone.")) return;
    await call({ action: "leave" });
    saveToken(null);
    setName("");
    await load();
  });

  if (!snap) return <p role="status">{msg ?? "Loading…"}</p>;

  if (q) {
    return (
      <div className="mx-auto max-w-lg space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm muted">Question {q.index + 1} of {q.total}</span>
          {!result && <span className={`grid h-12 w-12 place-items-center rounded-full text-xl font-bold text-white ${left <= 5 ? "bg-bad" : "bg-royal"}`}>{left}</span>}
        </div>
        <p className="text-xl font-bold">{q.question.question}</p>
        {!result ? (
          <div className="grid gap-3">
            {q.question.options.map((o, i) => (
              <button key={o} onClick={() => answer(o)} disabled={busy} className={`flex min-h-16 items-center gap-3 rounded-2xl px-4 py-3 text-left text-lg font-semibold shadow ${OPTION_STYLES[i % 4]}`}>
                <span aria-hidden>{OPTION_SHAPES[i % 4]}</span>{o}
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-4" role="status">
            <div className={`card space-y-2 text-center ${result.correct ? "bg-ok-soft" : "bg-bad-soft"}`}>
              <p className="text-2xl font-bold">{result.correct ? `Correct! +${result.points}` : result.picked ? "Not this time" : "Time's up"}</p>
              <p>Answer: <strong>{result.answer}</strong> <span className="text-sm muted">({result.reference})</span></p>
              <p className="font-serif text-sm italic">{result.verseText}</p>
            </div>
            <p className="text-center font-semibold">Today: {result.score.toLocaleString()} points</p>
            <button className="btn-gold w-full text-lg" onClick={result.done ? finish : next} disabled={busy} autoFocus>{result.done ? "See the leaderboard" : "Next question"}</button>
          </div>
        )}
      </div>
    );
  }

  const me = snap.me;
  return (
    <div className="mx-auto max-w-lg space-y-5">
      <div>
        <h1 className="text-3xl font-bold">Weekly Leaderboard</h1>
        <p className="mt-1 muted">{nice(snap.week)} to {nice(snap.weekEnds)} · {snap.players} player{snap.players === 1 ? "" : "s"} so far</p>
      </div>

      {snap.champions.length > 0 && (
        <p className="card bg-gold-soft text-center"><Art e="🏆" className="mr-1 h-6 w-6 align-text-bottom" /> Last week&apos;s champion{snap.champions.length > 1 ? "s" : ""}: <strong>{snap.champions.map((c) => c.name).join(", ")}</strong> with {snap.champions[0].score.toLocaleString()} points</p>
      )}

      {!me ? (
        <form className="card space-y-3" onSubmit={join}>
          <p>{snap.total} questions a day, the same for everyone. Faster right answers score more, and your points add up all week.</p>
          <label className="block"><span className="label">Your nickname</span><input className="field text-lg" maxLength={20} value={name} onChange={(e) => setName(e.target.value)} placeholder="Not your full name" /></label>
          <p className="text-xs muted">Everyone can see your nickname and points. Don&apos;t use your full name. <Link href="/privacy" className="underline">Privacy</Link></p>
          <button className="btn-gold w-full text-lg" disabled={busy || !name.trim()}>{busy ? "Joining…" : "Join the leaderboard"}</button>
        </form>
      ) : me.hidden ? (
        <p className="notice">This nickname was removed from the leaderboard.</p>
      ) : (
        <div className="card space-y-3 text-center">
          <p className="text-lg font-bold">{me.name}{me.rank && <> · #{me.rank} with {me.score.toLocaleString()} points</>}</p>
          {me.today.done ? (
            <p className="muted">Today: {me.today.correct} of {snap.total} right, {me.today.score.toLocaleString()} points. A new quiz opens at midnight Pacific time.</p>
          ) : (
            <>
              <button className="btn-gold w-full text-lg" onClick={next} disabled={busy}>{me.today.answered ? "Finish today's quiz" : "Play today's quiz"}</button>
              <p className="text-sm muted">{snap.total} questions, {snap.seconds} seconds each. You get one try a day.</p>
            </>
          )}
        </div>
      )}
      {msg && <p className="text-bad" role="alert">{msg}</p>}

      {snap.board.length === 0 ? (
        <p className="card text-center muted">No scores yet this week. Be the first!</p>
      ) : (
        <ol className="space-y-1" aria-label="This week's leaderboard">
          {snap.board.map((r) => (
            <li key={r.name} className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2 ${r.you ? "bg-gold-soft font-bold" : "bg-ink/5"}`}>
              <span><span className="mr-2 inline-block w-6 text-right font-bold">{r.rank}</span>{r.name}</span>
              <span className="text-right"><span className="font-semibold tabular-nums">{r.score.toLocaleString()}</span> <span className="text-xs muted">· {r.days} day{r.days === 1 ? "" : "s"}</span></span>
            </li>
          ))}
        </ol>
      )}

      {me && !me.hidden && <button className="text-sm underline muted" onClick={leave}>Remove my name from the leaderboard</button>}
    </div>
  );
}

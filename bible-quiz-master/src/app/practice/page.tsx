"use client";
import Link from "next/link";
import { markStarted } from "@/lib/analytics";
import { useEffect, useRef, useState } from "react";
import { useProgress } from "@/components/ProgressProvider";
import { QuestionView } from "@/components/QuestionView";
import { ReportProblem } from "@/components/ReportProblem";
import { Rewards, ScoreRing, scoreHeadline } from "@/components/Rewards";
import { DIFFICULTIES } from "@/lib/catalog";
import { nextDifficulty } from "@/lib/games";
import { KNOWLEDGE, type AnswerRecord, type Gains } from "@/lib/progress";
import { isCorrect } from "@/lib/quiz";
import { play } from "@/lib/sound";
import type { Difficulty, QuizQuestion } from "@/lib/types";

const ROUND = 15;

export default function SmartPractice() {
  const { progress, record } = useProgress();
  const [pools, setPools] = useState<Record<Difficulty, QuizQuestion[]> | null>(null);
  const [error, setError] = useState(false);
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const [used, setUsed] = useState<Set<string>>(new Set());
  const [current, setCurrent] = useState<QuizQuestion | null>(null);
  const [given, setGiven] = useState<string | undefined>();
  const [recent, setRecent] = useState<boolean[]>([]);
  const [log, setLog] = useState<(AnswerRecord & { d: Difficulty })[]>([]);
  const [shift, setShift] = useState<string | null>(null);
  const [gains, setGains] = useState<Gains | null>(null);
  const [finished, setFinished] = useState(false);
  const recorded = useRef(false);

  const load = () => {
    setError(false);
    fetch(`/api/play?mode=smart&seed=${Math.floor(Math.random() * 1e9) + 1}`)
      .then((r) => r.json())
      .then((d) => {
        const start = KNOWLEDGE[progress.profile.knowledge].difficulties[0];
        setPools(d.pools);
        setDifficulty(start);
        setUsed(new Set());
        setLog([]);
        setRecent([]);
        setGiven(undefined);
        setGains(null);
        setShift(null);
        setFinished(false);
        recorded.current = false;
        setCurrent(pick(d.pools, start, new Set()));
      })
      .catch(() => setError(true));
  };
  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  function pick(p: Record<Difficulty, QuizQuestion[]>, d: Difficulty, seen: Set<string>): QuizQuestion | null {
    const order: Difficulty[] = [d, ...(["easy", "medium", "hard"] as Difficulty[]).filter((x) => x !== d)];
    for (const x of order) {
      const q = p[x].find((q) => !seen.has(q.id));
      if (q) return q;
    }
    return null;
  }

  const done = finished || (pools && !current);
  useEffect(() => {
    if (!done || recorded.current || !log.length) return;
    recorded.current = true;
    setGains(record({ mode: "smart", title: "Smart Practice", answers: log }));
  }, [done, log, record]);

  const answer = (v: string) => {
    if (!current || given !== undefined) return;
    markStarted("smart");
    const ok = isCorrect(current, v);
    play(ok ? "correct" : "wrong");
    setGiven(v);
    setLog((l) => [...l, { id: current.id, category: current.category, difficulty: current.difficulty, correct: ok, d: current.difficulty }]);
    setRecent((r) => [...r, ok]);
  };

  const next = () => {
    if (!pools || !current) return;
    if (log.length >= ROUND) return setFinished(true);
    const seen = new Set(used).add(current.id);
    const nd = nextDifficulty(difficulty, recent);
    const order: Difficulty[] = ["easy", "medium", "hard"];
    setShift(nd === difficulty ? null : order.indexOf(nd) > order.indexOf(difficulty) ? `Two in a row! Stepping up to ${DIFFICULTIES[nd]}` : `Stepping down to ${DIFFICULTIES[nd]} for a moment`);
    if (nd !== difficulty) setRecent([]);
    setDifficulty(nd);
    setUsed(seen);
    setGiven(undefined);
    setCurrent(pick(pools, nd, seen));
  };

  if (error) return <div className="card">Could not load questions. <button className="underline" onClick={load}>Try again</button></div>;
  if (!pools) return <p>Loading…</p>;

  if (done) {
    const right = log.filter((l) => l.correct).length;
    const levels = (["easy", "medium", "hard"] as Difficulty[]).map((d) => ({ d, n: log.filter((l) => l.d === d).length, right: log.filter((l) => l.d === d && l.correct).length }));
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <section className="card text-center">
          <p className="eyebrow text-royal-ink">Smart Practice</p>
          <div className="mt-3"><ScoreRing correct={right} total={log.length} /></div>
          <h1 className="mt-4 text-3xl font-bold">{scoreHeadline(log.length ? Math.round((right / log.length) * 100) : 0).title}</h1>
          <p className="mt-2 muted">You finished at {DIFFICULTIES[difficulty]} level.</p>
          <ul className="mx-auto mt-4 grid max-w-sm grid-cols-3 gap-2 text-sm">
            {levels.map((x) => <li key={x.d} className="rounded-lg bg-ink/5 p-2"><span className="block font-semibold">{DIFFICULTIES[x.d]}</span>{x.right}/{x.n}</li>)}
          </ul>
          <div className="mt-5 flex justify-center gap-3">
            <button className="btn-royal" onClick={load}>Practise again</button>
            <Link href="/learn" className="btn-ghost">Back to Learn</Link>
          </div>
        </section>
        {gains && <Rewards gains={gains} xpTotal={progress.xp} />}
      </div>
    );
  }

  if (!current) return null;
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-semibold">Smart Practice · {log.length + (given ? 0 : 1)} of {ROUND}</span>
        <span className="rounded-full bg-royal-soft px-3 py-1 font-semibold text-royal-ink">Now: {DIFFICULTIES[difficulty]}</span>
      </div>
      {shift && !given && <p className="rounded-xl bg-ink/5 px-4 py-2 text-sm animate-slide-up" role="status">{shift}</p>}
      <QuestionView key={current.id} q={current} given={given} reveal={given !== undefined} onAnswer={answer} large={progress.profile.audience === "kids"} />
      {given !== undefined && <ReportProblem questionId={current.id} />}
      {given !== undefined && <div className="flex justify-end"><button className="btn-royal" autoFocus onClick={next}>{log.length >= ROUND ? "See result" : "Next"}</button></div>}
    </div>
  );
}

"use client";
import Link from "next/link";
import { markStarted } from "@/lib/analytics";
import { useEffect, useRef, useState } from "react";
import { useProgress } from "@/components/ProgressProvider";
import { QuestionView, Verse } from "@/components/QuestionView";
import { Rewards } from "@/components/Rewards";
import { SPEED_DURATIONS } from "@/lib/games";
import type { Gains } from "@/lib/progress";
import { isCorrect } from "@/lib/quiz";
import { play } from "@/lib/sound";
import type { QuizQuestion } from "@/lib/types";

type Phase = "pick" | "countdown" | "running" | "done" | "error";
const label = (s: number) => (s < 60 ? `${s} seconds` : s === 60 ? "1 minute" : `${s / 60} minutes`);

export default function SpeedPage() {
  const { progress, record } = useProgress();
  const [duration, setDuration] = useState(60);
  const [phase, setPhase] = useState<Phase>("pick");
  const [count, setCount] = useState(3);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<{ q: QuizQuestion; given: string; ok: boolean }[]>([]);
  const [flash, setFlash] = useState<string | undefined>();
  const [left, setLeft] = useState(0);
  const [gains, setGains] = useState<Gains | null>(null);
  const endsAt = useRef(0);
  const recorded = useRef(false);

  const start = async () => {
    try {
      const d = await fetch(`/api/play?mode=speed&seed=${Math.floor(Math.random() * 1e9) + 1}`).then((r) => r.json());
      setQuestions(d.questions);
      setIndex(0);
      setResults([]);
      setGains(null);
      recorded.current = false;
      setCount(3);
      setPhase("countdown");
    } catch {
      setPhase("error");
    }
  };

  useEffect(() => {
    if (phase !== "countdown") return;
    if (count === 0) {
      endsAt.current = Date.now() + duration * 1000;
      setLeft(duration);
      setPhase("running");
      return;
    }
    play("tick");
    const t = setTimeout(() => setCount((c) => c - 1), 700);
    return () => clearTimeout(t);
  }, [phase, count, duration]);

  useEffect(() => {
    if (phase !== "running") return;
    const t = setInterval(() => {
      const s = Math.max(0, Math.ceil((endsAt.current - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) setPhase("done");
    }, 200);
    return () => clearInterval(t);
  }, [phase]);

  useEffect(() => {
    if (phase !== "done" || recorded.current) return;
    recorded.current = true;
    setGains(record({ mode: "speed", durationSec: duration, title: `Speed Challenge (${label(duration)})`, answers: results.map((r) => ({ id: r.q.id, category: r.q.category, difficulty: r.q.difficulty, correct: r.ok })) }));
  }, [phase, duration, results, record]);

  const q = questions[index];
  const answer = (v: string) => {
    if (!q || flash !== undefined || phase !== "running") return;
    markStarted("speed");
    const ok = isCorrect(q, v);
    play(ok ? "correct" : "wrong");
    setFlash(v);
    setResults((r) => [...r, { q, given: v, ok }]);
    setTimeout(() => {
      setFlash(undefined);
      if (index + 1 >= questions.length) setPhase("done");
      else setIndex((i) => i + 1);
    }, ok ? 250 : 600);
  };

  const right = results.filter((r) => r.ok).length;

  if (phase === "pick" || phase === "error") {
    return (
      <div className="mx-auto max-w-xl space-y-5">
        <p className="eyebrow text-gold-ink">Game</p>
        <h1 className="text-4xl font-bold">Speed Challenge</h1>
        <p className="muted">Answer as many as you can before time runs out. Wrong answers cost nothing but time.</p>
        <fieldset>
          <legend className="label">Time</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {SPEED_DURATIONS.map((s) => (
              <button key={s} type="button" aria-pressed={duration === s} onClick={() => setDuration(s)} className={`rounded-xl border-2 px-3 py-4 text-center ${duration === s ? "border-primary bg-ink/5 font-bold" : "border-ink/15 bg-surface"}`}>
                {label(s)}
                <span className="block text-xs muted">{progress.speed[String(s)] !== undefined ? `Best ${progress.speed[String(s)]}` : "No score yet"}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <button className="btn-gold w-full" onClick={start}>Go</button>
        {phase === "error" && <p className="text-bad">Could not load the questions. Check your connection.</p>}
      </div>
    );
  }

  if (phase === "countdown") {
    return (
      <div className="grid min-h-[50vh] place-items-center" aria-live="assertive">
        <p className="font-serif text-8xl font-bold animate-pop-in" key={count}>{count || "Go!"}</p>
      </div>
    );
  }

  if (phase === "done") {
    const missed = results.filter((r) => !r.ok);
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <section className="card text-center">
          <p className="eyebrow text-gold-ink">Speed Challenge · {label(duration)}</p>
          <p className="mt-2 font-serif text-6xl font-bold">{right}</p>
          <p className="muted">right out of {results.length} answered</p>
          <div className="mt-5 flex justify-center gap-3">
            <button className="btn-gold" onClick={start}>Go again</button>
            <button className="btn-ghost" onClick={() => setPhase("pick")}>Change time</button>
            <Link href="/play" className="btn-ghost">More games</Link>
          </div>
        </section>
        {gains && <Rewards gains={gains} xpTotal={progress.xp} />}
        {missed.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-xl font-bold">What you missed</h2>
            {missed.map(({ q: x, given }) => (
              <article key={x.id} className="card">
                <h3 className="font-sans font-semibold">{x.question}</h3>
                <p className="mt-1 text-sm">You said <strong>{given}</strong>. Answer: <strong>{x.answer}</strong></p>
                <Verse q={x} />
              </article>
            ))}
          </section>
        )}
      </div>
    );
  }

  if (!q) return null;
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between">
        <span className={`rounded-full px-4 py-1.5 font-mono text-2xl font-bold ${left <= 10 ? "bg-bad-soft text-bad" : "bg-ink/5"}`} role="timer" aria-label="Seconds left">{left}s</span>
        <span className="text-lg font-semibold">✓ {right}</span>
      </div>
      <QuestionView key={q.id} q={q} given={flash} reveal={flash !== undefined} onAnswer={answer} showMeta={false} showVerse={false} large={progress.profile.audience === "kids"} />
    </div>
  );
}

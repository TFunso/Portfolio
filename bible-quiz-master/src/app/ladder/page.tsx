"use client";
import { Art } from "@/components/Art";
import Link from "next/link";
import { markStarted } from "@/lib/analytics";
import { useEffect, useRef, useState } from "react";
import { useProgress } from "@/components/ProgressProvider";
import { QuestionView } from "@/components/QuestionView";
import { Rewards } from "@/components/Rewards";
import { LADDER_MILESTONES, LADDER_POINTS, ladderKeptPoints, type LadderSet } from "@/lib/games";
import type { AnswerRecord, Gains } from "@/lib/progress";
import { isCorrect, mulberry32, shuffle } from "@/lib/quiz";
import { play } from "@/lib/sound";
import type { QuizQuestion } from "@/lib/types";

type Lifeline = "remove" | "hint" | "skip" | "second";
const LIFELINES: { id: Lifeline; label: string; icon: string; help: string }[] = [
  { id: "remove", label: "Remove two", icon: "✂️", help: "Takes away two wrong answers" },
  { id: "hint", label: "Scripture hint", icon: "📜", help: "Shows the book and chapter" },
  { id: "skip", label: "Skip", icon: "⏭️", help: "Swap for another question" },
  { id: "second", label: "Second chance", icon: "🔁", help: "One retry if you answer wrong" },
];
type Phase = "intro" | "loading" | "climbing" | "over" | "error";
const fmt = (n: number) => n.toLocaleString();

export default function LadderPage() {
  const { progress, record } = useProgress();
  const [phase, setPhase] = useState<Phase>("intro");
  const [set, setSet] = useState<LadderSet | null>(null);
  const [rung, setRung] = useState(0); // rungs cleared
  const [pointer, setPointer] = useState([0, 0, 0]); // question index per tier
  const [used, setUsed] = useState<Lifeline[]>([]);
  const [hidden, setHidden] = useState<string[]>([]);
  const [hint, setHint] = useState<string | null>(null);
  const [secondArmed, setSecondArmed] = useState(false);
  const [given, setGiven] = useState<string | undefined>();
  const [log, setLog] = useState<AnswerRecord[]>([]);
  const [end, setEnd] = useState<{ points: number; reason: "wrong" | "walked" | "top" | "empty" } | null>(null);
  const [gains, setGains] = useState<Gains | null>(null);
  const seedRef = useRef(1);
  const recorded = useRef(false);

  const start = async () => {
    setPhase("loading");
    seedRef.current = Math.floor(Math.random() * 1e9) + 1;
    try {
      const d = await fetch(`/api/play?mode=ladder&seed=${seedRef.current}`).then((r) => r.json());
      setSet(d.ladder);
      setRung(0);
      setPointer([0, 0, 0]);
      setUsed([]);
      setHidden([]);
      setHint(null);
      setSecondArmed(false);
      setGiven(undefined);
      setLog([]);
      setEnd(null);
      setGains(null);
      recorded.current = false;
      setPhase("climbing");
    } catch {
      setPhase("error");
    }
  };

  const tier = Math.min(2, Math.floor(rung / 5));
  const q: QuizQuestion | undefined = set?.tiers[tier]?.questions[pointer[tier]];
  const spareLeft = !!set && pointer[tier] + 1 < set.tiers[tier].questions.length;

  useEffect(() => {
    if (phase === "climbing" && set && !q && !end) setEnd({ points: rung ? LADDER_POINTS[rung - 1] : 0, reason: "empty" });
  }, [phase, set, q, end, rung]);

  useEffect(() => {
    if (!end || recorded.current) return;
    recorded.current = true;
    setPhase("over");
    setGains(record({ mode: "ladder", title: "Jacob's Ladder", rung, points: end.points, answers: log }));
  }, [end, rung, log, record]);

  const applyLifeline = (id: Lifeline) => {
    if (!q || used.includes(id) || given !== undefined) return;
    if (id === "skip" && !spareLeft) return;
    setUsed((u) => [...u, id]);
    if (id === "remove") {
      const wrong = q.options.filter((o) => o !== q.answer && !hidden.includes(o));
      setHidden((h) => [...h, ...shuffle(wrong, mulberry32(seedRef.current + rung)).slice(0, 2)]);
    } else if (id === "hint") setHint(q.reference.split(":")[0]);
    else if (id === "skip") {
      setPointer((p) => p.map((x, i) => (i === tier ? x + 1 : x)));
      setHidden([]);
      setHint(null);
    } else setSecondArmed(true);
  };

  const answer = (v: string) => {
    if (!q || given !== undefined) return;
    markStarted("ladder");
    const ok = isCorrect(q, v);
    if (!ok && secondArmed) {
      setSecondArmed(false);
      setHidden((h) => [...h, v]);
      play("wrong");
      return;
    }
    play(ok ? "correct" : "wrong");
    setGiven(v);
    setLog((l) => [...l, { id: q.id, category: q.category, difficulty: q.difficulty, correct: ok }]);
  };

  const climb = () => {
    if (!q || given === undefined) return;
    const cleared = rung + 1;
    if (!isCorrect(q, given)) return setEnd({ points: ladderKeptPoints(rung), reason: "wrong" });
    if (cleared >= LADDER_POINTS.length) {
      setRung(cleared);
      return setEnd({ points: LADDER_POINTS[cleared - 1], reason: "top" });
    }
    setRung(cleared);
    setPointer((p) => p.map((x, i) => (i === tier ? x + 1 : x)));
    setGiven(undefined);
    setHidden([]);
    setHint(null);
    setSecondArmed(false);
  };

  const Ladder = () => (
    <ol className="space-y-1 text-sm" aria-label="The ladder">
      {LADDER_POINTS.map((p, i) => ({ p, n: i + 1 })).reverse().map(({ p, n }) => {
        const current = n === rung + 1 && phase === "climbing";
        const cleared = n <= rung;
        return (
          <li key={n} className={`flex justify-between rounded-lg px-3 py-1 ${current ? "bg-royal font-bold text-white" : cleared ? "bg-gold-soft" : ""} ${LADDER_MILESTONES.includes(n) && !current ? "font-semibold text-gold-ink" : ""}`} aria-current={current ? "step" : undefined}>
            <span>{n}</span>
            <span>{fmt(p)}{LADDER_MILESTONES.includes(n) ? " ◆" : ""}</span>
          </li>
        );
      })}
    </ol>
  );

  if (phase === "intro" || phase === "loading" || phase === "error") {
    return (
      <div className="mx-auto grid max-w-4xl gap-8 md:grid-cols-[1fr_240px]">
        <div className="space-y-4">
          <p className="eyebrow text-royal-ink">Game</p>
          <h1 className="text-4xl font-bold">Jacob&apos;s Ladder</h1>
          <p className="muted">“And he dreamed, and behold a ladder set up on the earth, and the top of it reached to heaven.” (Genesis 28:12)</p>
          <ul className="space-y-2 text-ink/85">
            <li>• 15 rungs: 5 easy, 5 intermediate, 5 advanced questions.</li>
            <li>• Answer wrong and the climb ends. Rungs 5 and 10 are milestones (◆): once you pass one, you keep its points.</li>
            <li>• Walk away at any time and keep what you&apos;ve earned.</li>
            <li>• Four lifelines, each usable once per climb.</li>
          </ul>
          <div className="grid grid-cols-2 gap-2">
            {LIFELINES.map((l) => (
              <div key={l.id} className="rounded-xl bg-ink/5 p-3 text-sm"><Art e={l.icon} className="h-5 w-5 align-text-bottom" /> <strong>{l.label}</strong><br /><span className="muted">{l.help}</span></div>
            ))}
          </div>
          {progress.ladder.bestRung > 0 && <p className="text-sm">Your best: rung {progress.ladder.bestRung}, {fmt(progress.ladder.bestPoints)} points.</p>}
          <button className="btn-royal w-full sm:w-auto" onClick={start} disabled={phase === "loading"}>{phase === "loading" ? "Loading…" : "Start climbing"}</button>
          {phase === "error" && <p className="text-bad">Could not load the questions. Check your connection.</p>}
          <p className="text-xs muted">Points are for fun only. There is no money or wagering in this game.</p>
        </div>
        <div className="card hidden p-4 md:block"><Ladder /></div>
      </div>
    );
  }

  if (phase === "over" && end) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <section className="card text-center">
          <p className="eyebrow text-royal-ink">Jacob&apos;s Ladder</p>
          <p className="mt-3"><Art e={end.reason === "top" ? "✨" : end.reason === "walked" ? "🚶" : "🪜"} className="h-16 w-16" /></p>
          <h1 className="mt-2 text-3xl font-bold">
            {end.reason === "top" ? "You reached the top!" : end.reason === "walked" ? "You walked away" : end.reason === "empty" ? "The ladder ran out of questions" : "The climb is over"}
          </h1>
          <p className="mt-2 font-serif text-4xl font-bold">{fmt(end.points)} points</p>
          <p className="mt-1 muted">Rungs cleared: {rung} of 15</p>
          {end.reason === "wrong" && q && <p className="mt-3 text-sm">The answer was <strong>{q.answer}</strong> ({q.reference}).</p>}
          <div className="mt-5 flex justify-center gap-3">
            <button className="btn-royal" onClick={start}>Climb again</button>
            <Link href="/play" className="btn-ghost">More games</Link>
          </div>
        </section>
        {gains && <Rewards gains={gains} xpTotal={progress.xp} />}
      </div>
    );
  }

  if (!q) return <p>Loading…</p>;
  const revealed = given !== undefined;
  const right = revealed && isCorrect(q, given!);
  return (
    <div className="mx-auto grid max-w-5xl gap-6 md:grid-cols-[1fr_220px]">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-semibold">Rung {rung + 1} of 15 · for {fmt(LADDER_POINTS[rung])} points</span>
          <span className="muted">Banked: {fmt(rung ? LADDER_POINTS[rung - 1] : 0)} · Safe: {fmt(ladderKeptPoints(rung))}</span>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Lifelines">
          {LIFELINES.map((l) => {
            const off = used.includes(l.id) || revealed || (l.id === "skip" && !spareLeft);
            return (
              <button key={l.id} type="button" disabled={off} onClick={() => applyLifeline(l.id)} title={l.help} className={`chip ${l.id === "second" && secondArmed ? "border-royal bg-royal-soft text-royal-ink" : "border-ink/20 bg-surface"} disabled:opacity-40`}>
                <Art e={l.icon} className="h-5 w-5 align-text-bottom" /> {l.label}{used.includes(l.id) ? " (used)" : ""}
              </button>
            );
          })}
        </div>
        {hint && <p className="notice"><Art e="📜" className="mr-1 h-5 w-5 align-text-bottom" /> Scripture hint: look in <strong>{hint}</strong>.</p>}
        {secondArmed && <p className="rounded-xl bg-royal-soft px-4 py-2 text-sm text-royal-ink">Second chance is on: if you answer wrong, you can try again.</p>}
        <QuestionView key={q.id} q={q} given={given} reveal={revealed} hidden={hidden} onAnswer={answer} />
        <div className="flex flex-wrap justify-between gap-3">
          {!revealed && rung > 0 ? <button className="btn-ghost" onClick={() => setEnd({ points: LADDER_POINTS[rung - 1], reason: "walked" })}>Walk away with {fmt(LADDER_POINTS[rung - 1])}</button> : <span />}
          {revealed && (
            <button className="btn-royal" autoFocus onClick={climb}>
              {right ? (rung + 1 >= 15 ? "Reach the top" : `Climb to rung ${rung + 2}`) : "See result"}
            </button>
          )}
        </div>
      </div>
      <div className="card hidden p-4 md:block"><Ladder /></div>
    </div>
  );
}

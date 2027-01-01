"use client";
import { Art } from "@/components/Art";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useProgress } from "@/components/ProgressProvider";
import { QuestionView } from "@/components/QuestionView";
import { Confetti } from "@/components/Rewards";
import { isCorrect } from "@/lib/quiz";
import { play } from "@/lib/sound";
import type { Difficulty, QuizQuestion } from "@/lib/types";

const COLORS = ["bg-royal", "bg-gold", "bg-ok", "bg-bad"];
const ICONS = ["🦁", "🐑", "🕊️", "🐟"];
const LEVELS: { id: string; label: string; help: string; d: Difficulty[] }[] = [
  { id: "kids", label: "Children", help: "Easy questions", d: ["easy"] },
  { id: "mixed", label: "Mixed ages", help: "Easy and intermediate", d: ["easy", "medium"] },
  { id: "adults", label: "Adults", help: "Intermediate and advanced", d: ["medium", "hard"] },
];
const POINTS: Record<Difficulty, number> = { easy: 1, medium: 2, hard: 3 };

type Phase = "setup" | "loading" | "playing" | "over" | "error";

export default function FamilyNight() {
  const { record } = useProgress();
  const [phase, setPhase] = useState<Phase>("setup");
  const [teams, setTeams] = useState(["Team 1", "Team 2"]);
  const [level, setLevel] = useState(LEVELS[1]);
  const [rounds, setRounds] = useState(5);
  const [steal, setSteal] = useState(true);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [scores, setScores] = useState<number[]>([]);
  const [given, setGiven] = useState<string | undefined>();
  const [stealing, setStealing] = useState<number | null>(null);
  const [wrong, setWrong] = useState<string | undefined>();
  const [message, setMessage] = useState<string | null>(null);
  const recorded = useRef(false);

  const start = async () => {
    setPhase("loading");
    try {
      const n = teams.length * rounds;
      const d = await fetch(`/api/play?mode=family&d=${level.d.join(",")}&n=${n + teams.length * 2}&seed=${Math.floor(Math.random() * 1e9) + 1}`).then((r) => r.json());
      setQuestions(d.questions);
      setScores(teams.map(() => 0));
      setIndex(0);
      setGiven(undefined);
      setStealing(null);
      setMessage(null);
      recorded.current = false;
      setPhase("playing");
    } catch {
      setPhase("error");
    }
  };

  const total = teams.length * rounds;
  const turnTeam = index % teams.length;
  const q = questions[index];
  const answeringTeam = stealing ?? turnTeam;

  useEffect(() => {
    if (phase !== "over" || recorded.current) return;
    recorded.current = true;
    record({ mode: "family", title: "Family Bible Night", answers: [] });
  }, [phase, record]);

  const answer = (v: string) => {
    if (!q || given !== undefined) return;
    const ok = isCorrect(q, v);
    play(ok ? "correct" : "wrong");
    if (ok) {
      setScores((s) => s.map((x, i) => (i === answeringTeam ? x + POINTS[q.difficulty] : x)));
      setMessage(`${teams[answeringTeam]} scores ${POINTS[q.difficulty]} point${POINTS[q.difficulty] > 1 ? "s" : ""}!${stealing !== null ? " Stolen!" : ""}`);
      setGiven(v);
    } else if (steal && stealing === null && teams.length > 1 && q.type !== "tf") {
      const next = (turnTeam + 1) % teams.length;
      setStealing(next);
      setWrong(v);
      setMessage(`Not quite. ${teams[next]}, can you steal it?`);
    } else {
      setMessage(null);
      setGiven(v);
    }
  };

  const next = () => {
    setGiven(undefined);
    setStealing(null);
    setWrong(undefined);
    setMessage(null);
    if (index + 1 >= Math.min(total, questions.length)) setPhase("over");
    else setIndex((i) => i + 1);
  };

  if (phase === "setup" || phase === "loading" || phase === "error") {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <p className="eyebrow text-gold-ink">Family Bible Night</p>
          <h1 className="mt-1 text-3xl font-bold">Play together on one screen</h1>
          <p className="mt-2 muted">Teams take turns. Easy questions score 1 point, intermediate 2, advanced 3. Put it on a TV or laptop and gather round.</p>
        </div>
        <section className="card space-y-5">
          <fieldset>
            <legend className="label">Teams</legend>
            <div className="space-y-2">
              {teams.map((t, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span aria-hidden className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${COLORS[i]}`}><Art e={ICONS[i]} /></span>
                  <label className="sr-only" htmlFor={`team-${i}`}>Team {i + 1} name</label>
                  <input id={`team-${i}`} className="field" maxLength={24} value={t} onChange={(e) => setTeams((ts) => ts.map((x, j) => (j === i ? e.target.value : x)))} />
                  {teams.length > 2 && <button type="button" className="btn-ghost btn-sm" aria-label={`Remove ${t}`} onClick={() => setTeams((ts) => ts.filter((_, j) => j !== i))}>✕</button>}
                </div>
              ))}
              {teams.length < 4 && <button type="button" className="btn-ghost btn-sm" onClick={() => setTeams((ts) => [...ts, `Team ${ts.length + 1}`])}>+ Add a team</button>}
            </div>
          </fieldset>
          <fieldset>
            <legend className="label">Questions for</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {LEVELS.map((l) => (
                <button key={l.id} type="button" aria-pressed={level.id === l.id} onClick={() => setLevel(l)} className={`rounded-xl border-2 px-3 py-3 text-left ${level.id === l.id ? "border-primary bg-ink/5" : "border-ink/15 bg-surface"}`}>
                  <span className="block font-semibold">{l.label}</span>
                  <span className="text-sm muted">{l.help}</span>
                </button>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              <span className="label">Questions per team</span>
              <select className="field" value={rounds} onChange={(e) => setRounds(Number(e.target.value))}>
                {[3, 5, 8, 10].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <label className="flex items-center gap-3 self-end pb-3">
              <input type="checkbox" className="h-5 w-5" checked={steal} onChange={(e) => setSteal(e.target.checked)} />
              <span>Next team can steal a missed question</span>
            </label>
          </div>
          <button className="btn-gold w-full" onClick={start} disabled={phase === "loading" || teams.some((t) => !t.trim())}>{phase === "loading" ? "Loading…" : "Start the game"}</button>
          {phase === "error" && <p className="text-bad">Could not load questions. Check your connection.</p>}
        </section>
      </div>
    );
  }

  const Board = () => (
    <ul className="grid gap-2" style={{ gridTemplateColumns: `repeat(${teams.length}, minmax(0, 1fr))` }} aria-label="Scores">
      {teams.map((t, i) => (
        <li key={i} className={`rounded-xl p-3 text-center ${i === answeringTeam && phase === "playing" ? "ring-4 ring-gold" : ""} bg-surface border border-ink/10`}>
          <span aria-hidden className={`mx-auto mb-1 grid h-9 w-9 place-items-center rounded-full ${COLORS[i]}`}><Art e={ICONS[i]} className="h-7 w-7" /></span>
          <span className="block truncate text-sm font-semibold">{t}</span>
          <span className="block font-serif text-3xl font-bold">{scores[i]}</span>
        </li>
      ))}
    </ul>
  );

  if (phase === "over") {
    const top = Math.max(...scores);
    const winners = teams.filter((_, i) => scores[i] === top);
    return (
      <div className="mx-auto max-w-3xl space-y-6 text-center">
        <Confetti fire />
        <p><Art e="🏆" className="h-20 w-20" /></p>
        <h1 className="text-4xl font-bold">{winners.length > 1 ? `It's a tie: ${winners.join(" and ")}!` : `${winners[0]} wins!`}</h1>
        <Board />
        <div className="flex justify-center gap-3">
          <button className="btn-gold" onClick={start}>Play again</button>
          <button className="btn-ghost" onClick={() => setPhase("setup")}>Change teams</button>
          <Link href="/play" className="btn-ghost">More games</Link>
        </div>
      </div>
    );
  }

  if (!q) return null;
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Board />
      <div className="flex items-center justify-between text-sm">
        <span className="text-lg font-bold"><Art e={ICONS[answeringTeam]} className="mr-1 h-7 w-7 align-text-bottom" /> {teams[answeringTeam]}&apos;s {stealing !== null ? "steal" : "turn"}</span>
        <span className="muted">Question {index + 1} of {Math.min(total, questions.length)} · worth {POINTS[q.difficulty]}</span>
      </div>
      <QuestionView key={`${q.id}-${stealing}`} q={q} given={given} reveal={given !== undefined} onAnswer={answer} hidden={wrong && given === undefined ? [wrong] : []} large showMeta={false} />
      {message && <p className="text-center text-xl font-bold" role="status">{message}</p>}
      {given !== undefined && <div className="flex justify-end"><button className="btn-gold" autoFocus onClick={next}>{index + 1 >= Math.min(total, questions.length) ? "Final scores" : "Next question"}</button></div>}
    </div>
  );
}

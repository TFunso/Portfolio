"use client";
import { PremiumBadge } from "@/components/PremiumBadge";
import { markStarted } from "@/lib/analytics";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useProgress } from "@/components/ProgressProvider";
import { ProgressBar, QuestionView } from "@/components/QuestionView";
import { ReportProblem } from "@/components/ReportProblem";
import { Rewards } from "@/components/Rewards";
import { LEVELS, levelById } from "@/lib/adventure";
import { KNOWLEDGE, PASS_PERCENT, type Gains } from "@/lib/progress";
import { isCorrect } from "@/lib/quiz";
import { play } from "@/lib/sound";
import type { QuizQuestion } from "@/lib/types";

type Phase = "intro" | "loading" | "playing" | "done" | "locked" | "error";

export default function AdventureLevel() {
  const { id } = useParams<{ id: string }>();
  const level = levelById(Number(id));
  const { progress, record } = useProgress();
  const [phase, setPhase] = useState<Phase>("intro");
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [gains, setGains] = useState<Gains | null>(null);
  const recorded = useRef(false);

  const start = useCallback(async () => {
    if (!level) return;
    setPhase("loading");
    const seed = Math.floor(Math.random() * 1e9) + 1;
    try {
      const d = await fetch(`/api/play?mode=adventure&level=${level.id}&k=${progress.profile.knowledge}&seed=${seed}`).then((r) => r.json());
      if (d.locked) return setPhase("locked");
      setQuestions(d.questions);
      setIndex(0);
      setAnswers({});
      setGains(null);
      recorded.current = false;
      setPhase("playing");
    } catch {
      setPhase("error");
    }
  }, [level, progress.profile.knowledge]);

  const q = questions[index];
  const given = q ? answers[q.id] : undefined;
  const correct = questions.filter((x) => isCorrect(x, answers[x.id] ?? "")).length;
  const percent = questions.length ? Math.round((correct / questions.length) * 100) : 0;

  useEffect(() => {
    if (phase !== "done" || recorded.current || !level) return;
    recorded.current = true;
    setGains(
      record({
        mode: "adventure",
        levelId: level.id,
        title: `Adventure: ${level.title}`,
        answers: questions.map((x) => ({ id: x.id, category: x.category, difficulty: x.difficulty, correct: isCorrect(x, answers[x.id] ?? "") })),
      }),
    );
  }, [phase, level, questions, answers, record]);

  if (!level) return <div className="card">That level does not exist. <Link href="/adventure" className="underline">Back to the map</Link></div>;
  const nextLevel = LEVELS.find((l) => l.id === level.id + 1);

  if (phase === "intro" || phase === "loading" || phase === "error" || phase === "locked") {
    return (
      <div className="mx-auto max-w-xl space-y-5 text-center">
        <span aria-hidden className="text-6xl">{level.icon}</span>
        <p className="eyebrow text-royal-ink">Level {level.id} · {level.subtitle}</p>
        <h1 className="text-3xl font-bold">{level.title}</h1>
        <p className="muted">{level.summary}</p>
        <p className="text-sm">10 questions at {KNOWLEDGE[progress.profile.knowledge].label} level · {PASS_PERCENT}% to pass · unlimited retries</p>
        {phase === "locked" ? (
          <div className="notice"><PremiumBadge /> This level is part of Premium. <Link href="/pricing" className="font-semibold underline">See plans</Link></div>
        ) : (
          <button className="btn-royal w-full sm:w-auto" onClick={start} disabled={phase === "loading"}>{phase === "loading" ? "Loading…" : "Begin"}</button>
        )}
        {phase === "error" && <p className="text-bad">Could not load the questions. Check your connection.</p>}
        <p><Link href="/adventure" className="text-sm underline">Back to the map</Link></p>
      </div>
    );
  }

  if (phase === "done") {
    const passedNow = percent >= PASS_PERCENT;
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <section className="card text-center">
          <p className="eyebrow text-royal-ink">Level {level.id}: {level.title}</p>
          <p className="mt-3 text-5xl" aria-label={`${gains?.stars ?? 0} stars`}>
            {[1, 2, 3].map((i) => <span key={i} aria-hidden className={i <= (gains?.stars ?? 0) ? "text-gold" : "text-ink/15"}>★</span>)}
          </p>
          <p className="mt-2 font-serif text-5xl font-bold">{percent}%</p>
          <p className="mt-2 muted">{correct} of {questions.length} correct</p>
          <p className={`mt-3 font-semibold ${passedNow ? "text-ok" : "text-bad"}`}>
            {passedNow ? (nextLevel ? `Level passed! ${nextLevel.title} is unlocked.` : "You've completed the whole journey!") : `You need ${PASS_PERCENT}% to pass. Read the verses below, then try again.`}
          </p>
          <div className="mt-5 flex flex-col justify-center gap-3 sm:flex-row">
            {passedNow && nextLevel && <Link href={`/adventure/${nextLevel.id}`} className="btn-royal">Next level</Link>}
            <button className="btn-primary" onClick={start}>{passedNow ? "Play again for more stars" : "Try again"}</button>
            {passedNow && <Link href={`/certificate?kind=adventure&level=${level.id}`} className="btn-ghost">Get certificate</Link>}
            <Link href="/adventure" className="btn-ghost">Map</Link>
          </div>
        </section>
        {gains && <Rewards gains={gains} xpTotal={progress.xp} />}
        <section className="space-y-3">
          <h2 className="text-xl font-bold">Review</h2>
          {questions.map((x) => (
            <QuestionView key={x.id} q={x} given={answers[x.id]} reveal onAnswer={() => {}} showMeta={false} headingLevel="h2" />
          ))}
        </section>
      </div>
    );
  }

  const revealed = given !== undefined;
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center justify-between text-sm">
        <span className="font-semibold">{level.icon} {level.title} · {index + 1} of {questions.length}</span>
        <span className="muted">{correct} right</span>
      </div>
      <ProgressBar value={index + (revealed ? 1 : 0)} max={questions.length} tone="royal" />
      <QuestionView
        key={q.id}
        q={q}
        given={given}
        reveal={revealed}
        large={progress.profile.audience === "kids"}
        onAnswer={(v) => {
          if (revealed) return;
          markStarted("adventure");
          setAnswers((a) => ({ ...a, [q.id]: v }));
          play(isCorrect(q, v) ? "correct" : "wrong");
        }}
      />
      {revealed && <ReportProblem questionId={q.id} />}
      {revealed && (
        <div className="flex justify-end">
          <button className="btn-royal" autoFocus onClick={() => (index + 1 >= questions.length ? setPhase("done") : setIndex(index + 1))}>
            {index + 1 >= questions.length ? "See result" : "Next question"}
          </button>
        </div>
      )}
    </div>
  );
}

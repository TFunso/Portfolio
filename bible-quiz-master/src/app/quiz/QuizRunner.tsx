"use client";
import { Art } from "@/components/Art";
import Link from "next/link";
import { markStarted } from "@/lib/analytics";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChallengeFriend, Recommendation } from "@/components/AfterGame";
import { useProgress } from "@/components/ProgressProvider";
import { ProgressBar, QuestionView, Verse } from "@/components/QuestionView";
import { ReportProblem } from "@/components/ReportProblem";
import { Rewards, ScoreRing, scoreHeadline } from "@/components/Rewards";
import { useQuiz } from "@/components/useQuiz";
import { CATEGORIES } from "@/lib/catalog";
import { challengeOutcome, decodeChallenge } from "@/lib/challenge";
import type { Gains } from "@/lib/progress";
import { isCorrect, score, settingsFromQuery, settingsToQuery } from "@/lib/quiz";
import { play } from "@/lib/sound";

function formatTime(s: number) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function QuizRunner() {
  const params = useSearchParams();
  const router = useRouter();
  const query = params.toString();
  const isDaily = params.get("daily") === "1";
  const challenge = useMemo(() => decodeChallenge(params.get("ch")), [params]);
  const { data, error } = useQuiz(query);
  const { record, progress } = useProgress();

  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [finished, setFinished] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [gains, setGains] = useState<Gains | null>(null);
  const recordedFor = useRef<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const quiz = data?.quiz;
  const questions = useMemo(() => quiz?.questions ?? [], [quiz]);
  const q = questions[index];
  const immediate = quiz?.settings.feedback !== "end";

  const reset = useCallback(() => {
    setIndex(0);
    setAnswers({});
    setChecked({});
    setFinished(false);
    setGains(null);
    setSecondsLeft(quiz?.settings.timeLimitMinutes ? quiz.settings.timeLimitMinutes * 60 : null);
    setAttempt((a) => a + 1);
  }, [quiz]);

  useEffect(() => reset(), [reset]);

  useEffect(() => {
    if (secondsLeft === null || finished) return;
    if (secondsLeft <= 0) {
      setFinished(true);
      return;
    }
    const t = setTimeout(() => setSecondsLeft((s) => (s === null ? s : s - 1)), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft, finished]);

  // Record the result once per attempt.
  useEffect(() => {
    if (!finished || !quiz || !questions.length) return;
    const key = `${query}#${attempt}`;
    if (recordedFor.current === key) return;
    recordedFor.current = key;
    const result = score(questions, answers);
    const outcome = challenge ? challengeOutcome(challenge, result.correct, result.total) : null;
    setGains(
      record({
        mode: isDaily ? "daily" : "quiz",
        title: isDaily ? "Daily Challenge" : challenge ? `Challenge from ${challenge.name}` : "Quiz",
        day: isDaily ? String(quiz.settings.seed) : undefined,
        beatChallenge: outcome === "won",
        answers: questions.map((x) => ({ id: x.id, category: x.category, difficulty: x.difficulty, correct: isCorrect(x, answers[x.id] ?? "") })),
      }),
    );
  }, [finished, quiz, questions, answers, isDaily, challenge, record, query, attempt]);

  const choose = useCallback(
    (value: string) => {
      if (!q || (immediate && checked[q.id])) return;
      markStarted(isDaily ? "daily" : "quiz");
      setAnswers((a) => ({ ...a, [q.id]: value }));
      if (immediate) {
        setChecked((c) => ({ ...c, [q.id]: true }));
        play(isCorrect(q, value) ? "correct" : "wrong");
      }
    },
    [q, immediate, checked, isDaily],
  );

  const next = () => {
    if (index + 1 >= questions.length) setFinished(true);
    else setIndex(index + 1);
  };

  if (error) return <div className="card text-center">{error}</div>;
  if (!data || !quiz) return <p aria-live="polite">Loading quiz…</p>;

  if (questions.length === 0) {
    return (
      <div className="card space-y-4 text-center">
        <h1 className="text-2xl font-bold">No questions match those choices yet</h1>
        <p className="muted">Try fewer filters, another book, or a different difficulty.</p>
        <Link href="/generate" className="btn-primary">Change choices</Link>
      </div>
    );
  }

  const newSeed = () => `/quiz?${settingsToQuery({ ...settingsFromQuery(params), seed: Math.floor(Math.random() * 1e9) + 1 })}`;
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the URL is still in the address bar */
    }
  };

  if (finished) {
    const result = score(questions, answers);
    const answeredCount = questions.filter((x) => answers[x.id]).length;
    const outcome = challenge ? challengeOutcome(challenge, result.correct, result.total) : null;
    return (
      <div className="space-y-6">
        <section className="card text-center">
          <p className="label">{isDaily ? "Daily Challenge result" : "Your result"}</p>
          <div className="mt-3"><ScoreRing correct={result.correct} total={result.total} /></div>
          <h1 className="mt-4 text-3xl font-bold">{scoreHeadline(result.percent).title}</h1>
          <p className="mt-1 muted">{scoreHeadline(result.percent).note}</p>
          {answeredCount < result.total && <p className="mt-1 text-sm muted">{result.total - answeredCount} question{result.total - answeredCount === 1 ? "" : "s"} left unanswered.</p>}
          {challenge && outcome && (
            <p className={`mx-auto mt-4 max-w-md rounded-xl px-4 py-3 font-semibold ${outcome === "won" ? "bg-ok-soft text-ok" : outcome === "lost" ? "bg-bad-soft text-bad" : "bg-ink/5"}`} role="status">
              {outcome === "won" && `You beat ${challenge.name}'s ${challenge.correct}/${challenge.total}!`}
              {outcome === "tied" && `You tied with ${challenge.name} at ${challenge.correct}/${challenge.total}.`}
              {outcome === "lost" && `${challenge.name} scored ${challenge.correct}/${challenge.total}. Retake it to try again.`}
              {outcome === "different" && `${challenge.name} played ${challenge.total} questions and you played ${result.total}, so the scores can't be compared.`}
            </p>
          )}
          <div className="no-print mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row sm:items-start">
            <ChallengeFriend query={query} correct={result.correct} total={result.total} />
            <button className="btn-primary" onClick={reset}>Retake this quiz</button>
            {!isDaily && <button className="btn-ghost" onClick={() => router.push(newSeed())}>New questions</button>}
          </div>
        </section>

        {gains && <Rewards gains={gains} xpTotal={progress.xp} />}
        <Recommendation percent={result.percent} answers={questions.map((x) => ({ category: x.category, difficulty: x.difficulty, correct: isCorrect(x, answers[x.id] ?? "") }))} />

        <section className="card">
          <h2 className="text-xl font-bold">By topic</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {Object.entries(result.byCategory).map(([cat, c]) => (
              <li key={cat} className="flex justify-between rounded-lg bg-ink/5 px-3 py-2 text-sm">
                <span>{CATEGORIES[cat] ?? cat}</span>
                <span className="font-semibold">{c.correct}/{c.total}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold">Review your answers</h2>
          {questions.map((x, i) => {
            const ok = isCorrect(x, answers[x.id] ?? "");
            return (
              <article key={x.id} className={`card border-l-4 ${ok ? "border-l-ok" : "border-l-bad"}`}>
                <p className="text-sm text-ink/60">Question {i + 1} · {ok ? "Correct" : "Missed"}</p>
                <h3 className="mt-1 font-sans text-lg font-semibold">{x.question}</h3>
                <p className="mt-2 text-sm">Your answer: <strong>{answers[x.id] || "no answer"}</strong></p>
                {!ok && <p className="text-sm">Correct answer: <strong>{x.answer}</strong></p>}
                <Verse q={x} />
                <ReportProblem questionId={x.id} />
              </article>
            );
          })}
        </section>
      </div>
    );
  }

  const given = answers[q.id];
  const isChecked = !!(immediate && checked[q.id]);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {challenge && index === 0 && !given && (
        <p className="rounded-xl bg-royal-soft px-4 py-3 text-sm font-semibold text-royal-ink" role="status">
          <Art e="⚔️" className="mr-1 h-5 w-5 align-text-bottom" /> {challenge.name} scored {challenge.correct}/{challenge.total} on this quiz. Can you beat it?
        </p>
      )}
      {(quiz.shortfall > 0 || data.capped) && (
        <p className="notice" role="status">
          {data.capped && <>The free plan allows {data.maxQuestions} questions per quiz. <Link href="/pricing" className="font-semibold underline">Upgrade for up to 100</Link>. </>}
          {quiz.shortfall > 0 && <>Only {questions.length} checked question{questions.length === 1 ? "" : "s"} match your choices, so this quiz is shorter than requested.</>}
        </p>
      )}

      <div className="flex items-center justify-between text-sm">
        <span className="font-semibold">{isDaily ? "Daily Challenge · " : ""}Question {index + 1} of {questions.length}</span>
        {secondsLeft !== null && (
          <span className={`rounded-full px-3 py-1 font-mono ${secondsLeft < 60 ? "bg-bad-soft text-bad" : "bg-ink/5"}`} role="timer" aria-label="Time left">
            {formatTime(secondsLeft)}
          </span>
        )}
      </div>
      <ProgressBar value={index} max={questions.length} />

      <QuestionView
        q={q}
        given={given}
        reveal={isChecked}
        large={progress.profile.audience === "kids"}
        submitLabel={immediate ? "Check" : "Save answer"}
        onAnswer={(value) => {
          choose(value);
          if (!immediate) setTimeout(next, q.type === "fib" ? 0 : 150);
        }}
      />
      {isChecked && <ReportProblem questionId={q.id} />}

      <div className="flex items-center justify-between gap-3">
        {!immediate ? <button className="btn-ghost" disabled={index === 0} onClick={() => setIndex(index - 1)}>Back</button> : <span />}
        <div className="flex gap-3">
          {!immediate && <button className="btn-ghost" onClick={() => setFinished(true)}>Finish</button>}
          {(isChecked || !immediate) && (
            <button className="btn-primary" onClick={next} autoFocus={isChecked}>
              {index + 1 >= questions.length ? "See results" : immediate ? "Next question" : given ? "Next" : "Skip"}
            </button>
          )}
        </div>
      </div>

      <div className="no-print flex flex-wrap justify-center gap-4 pt-4 text-sm text-ink/60">
        <button className="inline-flex min-h-[44px] items-center px-2 underline" onClick={copyLink}>{copied ? "Link copied" : "Copy link to this quiz"}</button>
        <Link className="inline-flex min-h-[44px] items-center px-2 underline" href={`/print?${query}`}>Print this quiz</Link>
      </div>
    </div>
  );
}

"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CATEGORIES, DIFFICULTIES, TYPES } from "@/lib/catalog";
import { isCorrect, score, settingsFromQuery, settingsToQuery } from "@/lib/quiz";
import type { QuizQuestion } from "@/lib/types";
import { useQuiz } from "@/components/useQuiz";

const LETTERS = "ABCDEFGH";

function formatTime(s: number) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function Verse({ q }: { q: QuizQuestion }) {
  return (
    <blockquote className="verse mt-4 text-sm not-italic">
      <p className="italic">{q.verseText}</p>
      <footer className="mt-2 text-xs font-semibold not-italic text-navy/70">{q.reference} (KJV)</footer>
    </blockquote>
  );
}

/** Own component, keyed by question, so each question starts with its own input state. */
function TypedAnswer({ initial, locked, submitLabel, onSubmit }: { initial: string; locked: boolean; submitLabel: string; onSubmit: (v: string) => void }) {
  const [draft, setDraft] = useState(initial);
  return (
    <form
      className="mt-5 flex flex-col gap-3 sm:flex-row"
      onSubmit={(e) => {
        e.preventDefault();
        if (draft.trim()) onSubmit(draft.trim());
      }}
    >
      <label className="sr-only" htmlFor="answer">Your answer</label>
      <input id="answer" autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} disabled={locked} autoComplete="off" className="flex-1 rounded-lg border border-navy/20 px-4 py-3 text-lg" placeholder="Type the missing word" />
      {!locked && <button className="btn-primary" type="submit">{submitLabel}</button>}
    </form>
  );
}

export function QuizRunner() {
  const params = useSearchParams();
  const router = useRouter();
  const query = params.toString();
  const isDaily = params.get("daily") === "1";
  const { data, error } = useQuiz(query);

  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [finished, setFinished] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  const quiz = data?.quiz;
  const questions = useMemo(() => quiz?.questions ?? [], [quiz]);
  const q = questions[index];
  const immediate = quiz?.settings.feedback !== "end";

  // reset when the quiz changes
  useEffect(() => {
    setIndex(0);
    setAnswers({});
    setChecked({});
    setFinished(false);
    setSecondsLeft(quiz?.settings.timeLimitMinutes ? quiz.settings.timeLimitMinutes * 60 : null);
  }, [quiz]);

  useEffect(() => {
    if (secondsLeft === null || finished) return;
    if (secondsLeft <= 0) {
      setFinished(true);
      return;
    }
    const t = setTimeout(() => setSecondsLeft((s) => (s === null ? s : s - 1)), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft, finished]);


  const choose = useCallback(
    (value: string) => {
      if (!q || (immediate && checked[q.id])) return;
      setAnswers((a) => ({ ...a, [q.id]: value }));
      if (immediate) setChecked((c) => ({ ...c, [q.id]: true }));
    },
    [q, immediate, checked],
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
        <p className="text-navy/75">Try fewer filters, another book, or a different difficulty.</p>
        <Link href="/generate" className="btn-primary">Change choices</Link>
      </div>
    );
  }

  const newSeed = () => `/quiz?${settingsToQuery({ ...settingsFromQuery(params), seed: Math.floor(Math.random() * 1e9) + 1 })}`;
  const shareUrl = typeof window !== "undefined" ? window.location.href : "";
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the URL is still in the address bar */
    }
  };

  if (finished) {
    const result = score(questions, answers);
    const answeredCount = questions.filter((x) => answers[x.id]).length;
    return (
      <div className="space-y-6">
        <section className="card text-center">
          <p className="label">{isDaily ? "Daily quiz result" : "Your result"}</p>
          <p className="font-serif text-6xl font-bold">{result.percent}%</p>
          <p className="mt-2 text-navy/75">
            {result.correct} of {result.total} correct{answeredCount < result.total ? ` (${result.total - answeredCount} unanswered)` : ""}
          </p>
          <div className="no-print mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <button className="btn-primary" onClick={() => { setIndex(0); setAnswers({}); setChecked({}); setFinished(false); setSecondsLeft(quiz.settings.timeLimitMinutes ? quiz.settings.timeLimitMinutes * 60 : null); }}>
              Retake this quiz
            </button>
            {!isDaily && <button className="btn-ghost" onClick={() => router.push(newSeed())}>New questions, same choices</button>}
            <Link href="/generate" className="btn-ghost">Build another quiz</Link>
          </div>
        </section>

        <section className="card">
          <h2 className="text-xl font-bold">By topic</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {Object.entries(result.byCategory).map(([cat, c]) => (
              <li key={cat} className="flex justify-between rounded-lg bg-navy-50 px-3 py-2 text-sm">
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
              <article key={x.id} className={`card border-l-4 ${ok ? "border-l-green-600" : "border-l-red-600"}`}>
                <p className="text-sm text-navy/60">Question {i + 1} · {ok ? "Correct" : "Missed"}</p>
                <h3 className="mt-1 font-sans text-lg font-semibold">{x.question}</h3>
                <p className="mt-2 text-sm">Your answer: <strong>{answers[x.id] || "no answer"}</strong></p>
                {!ok && <p className="text-sm">Correct answer: <strong>{x.answer}</strong></p>}
                <Verse q={x} />
              </article>
            );
          })}
        </section>
      </div>
    );
  }

  const given = answers[q.id];
  const isChecked = immediate && checked[q.id];
  const right = isChecked && isCorrect(q, given ?? "");
  const progress = Math.round((index / questions.length) * 100);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {(quiz.shortfall > 0 || data.capped) && (
        <p className="rounded-lg bg-gold-50 px-4 py-3 text-sm" role="status">
          {data.capped && <>The free plan allows {data.maxQuestions} questions per quiz. <Link href="/unlock" className="font-semibold underline">Unlock more</Link>. </>}
          {quiz.shortfall > 0 && <>Only {questions.length} checked question{questions.length === 1 ? "" : "s"} match your choices, so this quiz is shorter than requested.</>}
        </p>
      )}

      <div className="flex items-center justify-between text-sm">
        <span className="font-semibold">{isDaily ? "Daily quiz · " : ""}Question {index + 1} of {questions.length}</span>
        {secondsLeft !== null && (
          <span className={`rounded-full px-3 py-1 font-mono ${secondsLeft < 60 ? "bg-red-100 text-red-800" : "bg-navy-50"}`} role="timer" aria-label="Time left">
            {formatTime(secondsLeft)}
          </span>
        )}
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-navy/10" aria-hidden>
        <div className="h-full bg-gold transition-all" style={{ width: `${progress}%` }} />
      </div>

      <article className="card">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold">
          {TYPES[q.type]} · {DIFFICULTIES[q.difficulty]} · {CATEGORIES[q.category] ?? q.category}
        </p>
        <h1 className="mt-2 font-sans text-xl font-semibold leading-snug sm:text-2xl">{q.question}</h1>
        {q.status !== "verified" && <p className="mt-1 text-xs text-navy/50">Passed the automatic KJV check; awaiting human review.</p>}

        {q.type === "fib" ? (
          <TypedAnswer
            key={q.id}
            initial={given ?? ""}
            locked={!!isChecked}
            submitLabel={immediate ? "Check" : "Save answer"}
            onSubmit={(value) => {
              choose(value);
              if (!immediate) next();
            }}
          />
        ) : (
          <div className="mt-5 grid gap-3" role="group" aria-label="Answer choices">
            {q.options.map((opt, i) => {
              const selected = given === opt;
              let style = selected ? "border-navy bg-navy-50" : "border-navy/15 bg-white hover:border-navy/50";
              if (isChecked && opt === q.answer) style = "border-green-600 bg-green-50";
              else if (isChecked && selected) style = "border-red-600 bg-red-50";
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={isChecked}
                  aria-pressed={selected}
                  onClick={() => {
                    choose(opt);
                    if (!immediate) setTimeout(next, 150);
                  }}
                  className={`flex items-center gap-3 rounded-xl border-2 px-4 py-3 text-left transition ${style}`}
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-navy/10 text-sm font-bold">{LETTERS[i]}</span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>
        )}

        {isChecked && (
          <div className="mt-5" aria-live="polite">
            <p className={`font-semibold ${right ? "text-green-700" : "text-red-700"}`}>
              {right ? "Correct!" : <>Not quite. The answer is <strong>{q.answer}</strong>.</>}
            </p>
            <Verse q={q} />
          </div>
        )}
      </article>

      <div className="flex items-center justify-between gap-3">
        {!immediate ? (
          <button className="btn-ghost" disabled={index === 0} onClick={() => setIndex(index - 1)}>Back</button>
        ) : <span />}
        <div className="flex gap-3">
          {!immediate && <button className="btn-ghost" onClick={() => setFinished(true)}>Finish</button>}
          {(isChecked || !immediate) && (
            <button className="btn-primary" onClick={next}>{index + 1 >= questions.length ? "See results" : immediate ? "Next question" : given ? "Next" : "Skip"}</button>
          )}
        </div>
      </div>

      <div className="no-print flex flex-wrap justify-center gap-4 pt-4 text-sm text-navy/60">
        <button className="underline" onClick={copyLink}>{copied ? "Link copied" : "Copy link to this quiz"}</button>
        <Link className="underline" href={`/print?${query}`}>Print this quiz</Link>
      </div>
    </div>
  );
}

"use client";
import { useState } from "react";
import { CATEGORIES, DIFFICULTIES, TYPES } from "@/lib/catalog";
import { isCorrect } from "@/lib/quiz";
import type { QuizQuestion } from "@/lib/types";

export const LETTERS = "ABCDEFGH";
const LETTER_COLORS = ["bg-[#2F6FE0]", "bg-[#D6335A]", "bg-[#7648E2]", "bg-[#C2620A]"];

export function Verse({ q }: { q: Pick<QuizQuestion, "verseText" | "reference"> }) {
  return (
    <blockquote className="verse mt-4 text-sm not-italic">
      <p className="italic">{q.verseText}</p>
      <footer className="mt-2 text-xs font-semibold not-italic text-ink/70">{q.reference} (KJV)</footer>
    </blockquote>
  );
}

/** Own component, keyed by question, so each question starts with its own input state. */
export function TypedAnswer({ initial, locked, submitLabel, onSubmit }: { initial: string; locked: boolean; submitLabel: string; onSubmit: (v: string) => void }) {
  const [draft, setDraft] = useState(initial);
  return (
    <form
      className="mt-5 flex flex-col gap-3 sm:flex-row"
      onSubmit={(e) => {
        e.preventDefault();
        if (draft.trim()) onSubmit(draft.trim());
      }}
    >
      <label className="sr-only" htmlFor="answer">
        Your answer
      </label>
      <input id="answer" autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} disabled={locked} autoComplete="off" autoCapitalize="off" className="field flex-1 text-lg" placeholder="Type the missing word" />
      {!locked && (
        <button className="btn-primary" type="submit">
          {submitLabel}
        </button>
      )}
    </form>
  );
}

interface Props {
  q: QuizQuestion;
  given?: string;
  /** Show right/wrong colouring and the verse. */
  reveal: boolean;
  onAnswer: (value: string) => void;
  /** Options taken away by a lifeline. */
  hidden?: string[];
  large?: boolean;
  showMeta?: boolean;
  submitLabel?: string;
  /** Show the verse with the reveal (off for fast games). */
  showVerse?: boolean;
  headingLevel?: "h1" | "h2";
}

export function QuestionView({ q, given, reveal, onAnswer, hidden = [], large, showMeta = true, submitLabel = "Check", showVerse = true, headingLevel = "h1" }: Props) {
  const right = reveal && isCorrect(q, given ?? "");
  const Heading = headingLevel;
  return (
    <article className="card animate-slide-up" key={q.id}>
      {showMeta && (
        <p className="eyebrow text-gold-ink">
          {TYPES[q.type]} · {DIFFICULTIES[q.difficulty]} · {CATEGORIES[q.category] ?? q.category}
        </p>
      )}
      <Heading className={`mt-2 font-serif font-bold leading-snug ${large ? "text-2xl sm:text-3xl" : "text-xl sm:text-2xl"}`}>{q.question}</Heading>
      {q.status !== "verified" && showMeta && <p className="mt-1 text-xs text-ink/50">Passed the automatic KJV check; awaiting human review.</p>}

      {q.type === "fib" ? (
        <TypedAnswer key={q.id} initial={given ?? ""} locked={reveal} submitLabel={submitLabel} onSubmit={onAnswer} />
      ) : (
        <div className={`mt-5 grid gap-3 ${large ? "sm:grid-cols-2" : ""}`} role="group" aria-label="Answer choices">
          {q.options.map((opt, i) => {
            const gone = hidden.includes(opt);
            const selected = given === opt;
            let style = selected ? "border-edge bg-royal-soft" : "border-edge bg-surface hover:brightness-105";
            if (reveal && opt === q.answer) style = "border-ok bg-ok-soft";
            else if (reveal && selected) style = "border-bad bg-bad-soft animate-shake";
            else if (reveal) style = "border-edge bg-surface opacity-60";
            return (
              <button
                key={opt}
                type="button"
                disabled={reveal || gone}
                aria-pressed={selected}
                onClick={() => onAnswer(opt)}
                className={`flex items-center gap-3 rounded-2xl border-[3px] font-bold text-left shadow-btn transition active:translate-y-1 active:shadow-btn-down disabled:active:translate-y-0 ${large ? "min-h-[64px] px-5 py-4 text-lg" : "min-h-[52px] px-4 py-3"} ${style} ${gone ? "invisible" : ""}`}
              >
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl border-2 border-edge font-serif font-extrabold text-white ${LETTER_COLORS[i % 4]}`}>{LETTERS[i]}</span>
                <span>{opt}</span>
              </button>
            );
          })}
        </div>
      )}

      {reveal && (
        <div className="mt-5" aria-live="polite">
          <p className={`font-semibold ${right ? "text-ok" : "text-bad"}`}>
            {right ? "Correct!" : (
              <>
                Not quite. The answer is <strong>{q.answer}</strong>.
              </>
            )}
          </p>
          {showVerse && <Verse q={q} />}
        </div>
      )}
    </article>
  );
}

export function ProgressBar({ value, max, tone = "gold" }: { value: number; max: number; tone?: "gold" | "royal" }) {
  const pct = max ? Math.round((value / max) * 100) : 0;
  return (
    <div className="h-2 overflow-hidden rounded-full bg-ink/10" aria-hidden>
      <div className={`h-full transition-all duration-500 ${tone === "royal" ? "bg-royal" : "bg-gold"}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

"use client";
import { useState } from "react";
import { play } from "@/lib/sound";
import { arrangeIsCorrect, type VerseRound } from "@/lib/verses";

/** One Verse Master round. Calls onDone once with whether it was right first time. */
export function VerseRoundView({ round, reference, onDone }: { round: VerseRound; reference: string; onDone: (ok: boolean) => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [order, setOrder] = useState<number[]>([]);
  const [checked, setChecked] = useState<boolean | null>(null);

  const finish = (ok: boolean) => {
    setChecked(ok);
    play(ok ? "correct" : "wrong");
  };

  if (round.kind === "arrange") {
    const remaining = round.shuffled.filter((i) => !order.includes(i));
    return (
      <div className="space-y-4">
        <p className="font-semibold">Tap the phrases in the right order.</p>
        <div className="min-h-[96px] rounded-xl border-2 border-dashed border-ink/20 p-3 font-serif text-lg leading-relaxed" aria-live="polite">
          {order.length === 0 && <span className="text-sm text-ink/40">Your verse builds here</span>}
          {order.map((i, pos) => (
            <button key={i} type="button" disabled={checked !== null} onClick={() => setOrder((o) => o.filter((_, p) => p !== pos))} className="mr-1.5 mt-1.5 rounded-lg bg-royal-soft px-2 py-1 text-royal-ink">
              {round.chunks[i]}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {remaining.map((i) => (
            <button key={i} type="button" onClick={() => setOrder((o) => [...o, i])} className="rounded-lg border-2 border-ink/15 bg-surface px-3 py-2 text-left font-serif">
              {round.chunks[i]}
            </button>
          ))}
        </div>
        {checked === null ? (
          <button className="btn-royal" disabled={remaining.length > 0} onClick={() => finish(arrangeIsCorrect(round, order))}>Check</button>
        ) : (
          <Result ok={checked} correct={round.chunks.join(" ")} reference={reference} onNext={() => onDone(checked)} />
        )}
      </div>
    );
  }

  const options = round.options;
  const answer = round.answer;
  return (
    <div className="space-y-4">
      {round.kind === "blank" ? (
        <>
          <p className="font-semibold">Which word is missing?</p>
          <p className="font-serif text-xl leading-relaxed">
            {round.words.map((w, i) =>
              i === round.blankIndex ? (
                <span key={i} className="mx-1 inline-block min-w-[4rem] border-b-2 border-royal text-center font-bold text-royal-ink">{picked ? (checked ? w : "____") : "____"}</span>
              ) : (
                <span key={i}>{w} </span>
              ),
            )}
          </p>
        </>
      ) : (
        <>
          <p className="font-semibold">{round.kind === "reference" ? "Where is this verse?" : "Which book is this verse in?"}</p>
          <blockquote className="verse text-lg">{round.text}</blockquote>
        </>
      )}
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((o) => {
          let style = "border-ink/15 bg-surface hover:border-ink/50";
          if (checked !== null && o === answer) style = "border-ok bg-ok-soft";
          else if (checked !== null && o === picked) style = "border-bad bg-bad-soft";
          return (
            <button
              key={o}
              type="button"
              disabled={checked !== null}
              onClick={() => {
                setPicked(o);
                finish(o === answer);
              }}
              className={`min-h-[52px] rounded-xl border-2 px-4 py-3 text-left ${style}`}
            >
              {o}
            </button>
          );
        })}
      </div>
      {checked !== null && <Result ok={checked} correct={round.kind === "blank" ? round.words.join(" ") : answer} reference={reference} onNext={() => onDone(checked)} />}
    </div>
  );
}

function Result({ ok, correct, reference, onNext }: { ok: boolean; correct: string; reference: string; onNext: () => void }) {
  return (
    <div className="space-y-3" aria-live="polite">
      <p className={`font-semibold ${ok ? "text-ok" : "text-bad"}`}>{ok ? "Correct!" : "Not quite."}</p>
      {!ok && (
        <p className="verse text-base">
          {correct} <span className="not-italic text-sm font-semibold">({reference})</span>
        </p>
      )}
      <button className="btn-royal" autoFocus onClick={onNext}>Continue</button>
    </div>
  );
}

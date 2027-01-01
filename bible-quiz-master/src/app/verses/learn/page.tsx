"use client";
import { Art } from "@/components/Art";
import Link from "next/link";
import { markStarted } from "@/lib/analytics";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useProgress } from "@/components/ProgressProvider";
import { Rewards } from "@/components/Rewards";
import { useVerses } from "@/components/useVerses";
import { VerseRoundView } from "@/components/VerseRound";
import type { Gains } from "@/lib/progress";
import { firstLetters, masterySteps } from "@/lib/verses";

function Learn() {
  const params = useSearchParams();
  const ref = params.get("ref") ?? "";
  const { verses, error } = useVerses();
  const { progress, record } = useProgress();
  const verse = verses?.find((v) => v.ref === ref);
  const [seed, setSeed] = useState(1);
  const steps = useMemo(() => (verse && verses ? masterySteps(verse, verses, seed) : []), [verse, verses, seed]);
  const [step, setStep] = useState(-1); // -1 = read
  const [results, setResults] = useState<boolean[]>([]);
  const [hints, setHints] = useState(false);
  const [gains, setGains] = useState<Gains | null>(null);
  const recorded = useRef(false);

  useEffect(() => setSeed(Math.floor(Math.random() * 1e6) + 1), [ref]);

  const done = step >= steps.length && steps.length > 0;
  useEffect(() => {
    if (!done || recorded.current || !verse) return;
    recorded.current = true;
    setGains(record({ mode: "verse", verseRef: verse.ref, verseMastered: results.every(Boolean), title: `Verse: ${verse.ref}`, answers: results.map((ok) => ({ category: "verses", difficulty: "easy", correct: ok })) }));
  }, [done, verse, results, record]);

  if (error) return <p className="text-bad">Could not load the verses.</p>;
  if (!verses) return <p>Loading…</p>;
  if (!verse) return <div className="card">That verse isn&apos;t in your set. <Link href="/verses" className="underline">Choose a verse</Link></div>;

  const restart = () => {
    setSeed((s) => s + 7);
    setStep(-1);
    setResults([]);
    setGains(null);
    recorded.current = false;
  };
  const nextVerse = verses.find((v) => v.ref !== verse.ref && !progress.verses[v.ref]?.mastered);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="flex items-center justify-between text-sm">
        <Link href="/verses" className="underline">All verses</Link>
        <span className="muted">{step < 0 ? "Read" : done ? "Done" : `Step ${step + 1} of ${steps.length}`}</span>
      </div>
      <div className="flex gap-1.5" aria-hidden>
        {[-1, ...steps.map((_, i) => i)].map((i) => (
          <span key={i} className={`h-2 flex-1 rounded-full ${i < step || done ? (i >= 0 && results[i] === false ? "bg-bad" : "bg-royal") : i === step ? "bg-royal/50" : "bg-ink/10"}`} />
        ))}
      </div>

      {step < 0 && (
        <section className="card space-y-4 animate-slide-up">
          <p className="eyebrow text-royal-ink">{verse.theme}</p>
          <h1 className="text-2xl font-bold">{verse.ref}</h1>
          <p className="font-serif text-2xl leading-relaxed">{hints ? firstLetters(verse.text) : verse.text}</p>
          <p className="text-sm muted">Read it aloud two or three times. Then try saying it with only the first letters showing.</p>
          <div className="flex flex-wrap gap-3">
            <button className="btn-ghost btn-sm" onClick={() => setHints((h) => !h)}>{hints ? "Show the full verse" : "Show first letters only"}</button>
            <button className="btn-royal" onClick={() => setStep(0)}>I&apos;m ready</button>
          </div>
        </section>
      )}

      {step >= 0 && !done && (
        <section className="card animate-slide-up" key={`${seed}-${step}`}>
          <VerseRoundView
            round={steps[step]}
            reference={verse.ref}
            onDone={(ok) => {
              markStarted("verse");
              setResults((r) => [...r, ok]);
              setStep((s) => s + 1);
            }}
          />
        </section>
      )}

      {done && (
        <>
          <section className="card space-y-3 text-center">
            <p><Art e={results.every(Boolean) ? "💛" : "📖"} className="h-16 w-16" /></p>
            <h1 className="text-2xl font-bold">{results.every(Boolean) ? `${verse.ref} mastered!` : `${results.filter(Boolean).length} of ${results.length} right first time`}</h1>
            <p className="font-serif text-lg italic">{verse.text}</p>
            {!results.every(Boolean) && <p className="text-sm muted">Go through it once more with every step right to master it.</p>}
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button className="btn-royal" onClick={restart}>{results.every(Boolean) ? "Practise again" : "Try again"}</button>
              {nextVerse && <Link href={`/verses/learn?ref=${encodeURIComponent(nextVerse.ref)}`} className="btn-ghost">Next verse: {nextVerse.ref}</Link>}
            </div>
          </section>
          {gains && <Rewards gains={gains} xpTotal={progress.xp} />}
        </>
      )}
    </div>
  );
}

export default function LearnVersePage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Learn />
    </Suspense>
  );
}

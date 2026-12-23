"use client";
import Link from "next/link";
import { markStarted } from "@/lib/analytics";
import { useEffect, useMemo, useRef, useState } from "react";
import { useProgress } from "@/components/ProgressProvider";
import { ProgressBar } from "@/components/QuestionView";
import { Rewards } from "@/components/Rewards";
import { useVerses } from "@/components/useVerses";
import { VerseRoundView } from "@/components/VerseRound";
import type { Gains } from "@/lib/progress";
import { verseQuiz } from "@/lib/verses";

const COUNT = 10;

export default function VerseQuizPage() {
  const { verses, error } = useVerses();
  const { progress, record } = useProgress();
  const [seed, setSeed] = useState(0);
  const rounds = useMemo(() => (verses && seed ? verseQuiz(verses, COUNT, seed) : []), [verses, seed]);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);
  const [gains, setGains] = useState<Gains | null>(null);
  const recorded = useRef(false);

  useEffect(() => setSeed(Math.floor(Math.random() * 1e6) + 1), []);
  const done = rounds.length > 0 && index >= rounds.length;
  useEffect(() => {
    if (!done || recorded.current) return;
    recorded.current = true;
    setGains(record({ mode: "verse", title: "Verse quiz", answers: results.map((ok) => ({ category: "verses", difficulty: "medium", correct: ok })) }));
  }, [done, results, record]);

  if (error) return <p className="text-bad">Could not load the verses.</p>;
  if (!rounds.length) return <p>Loading…</p>;

  if (done) {
    const right = results.filter(Boolean).length;
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <section className="card text-center">
          <p className="eyebrow text-royal-ink">Verse quiz</p>
          <p className="mt-2 font-serif text-6xl font-bold">{right}/{rounds.length}</p>
          <div className="mt-5 flex justify-center gap-3">
            <button className="btn-royal" onClick={() => { setSeed((s) => s + 13); setIndex(0); setResults([]); setGains(null); recorded.current = false; }}>Play again</button>
            <Link href="/verses" className="btn-ghost">Learn verses</Link>
          </div>
        </section>
        {gains && <Rewards gains={gains} xpTotal={progress.xp} />}
      </div>
    );
  }

  const r = rounds[index];
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex justify-between text-sm"><span className="font-semibold">Verse quiz · {index + 1} of {rounds.length}</span><span className="muted">{results.filter(Boolean).length} right</span></div>
      <ProgressBar value={index} max={rounds.length} tone="royal" />
      <section className="card" key={`${seed}-${index}`}>
        <VerseRoundView round={r.round} reference={r.verse.ref} onDone={(ok) => { markStarted("verse"); setResults((x) => [...x, ok]); setIndex((i) => i + 1); }} />
      </section>
    </div>
  );
}

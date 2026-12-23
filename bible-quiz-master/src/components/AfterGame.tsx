"use client";
import Link from "next/link";
import { useState } from "react";
import { CATEGORIES } from "@/lib/catalog";
import { trackOnce } from "@/lib/analytics";
import { challengeLink, challengeText } from "@/lib/challenge";
import { KNOWLEDGE, recommend, type AnswerRecord } from "@/lib/progress";
import { settingsToQuery, DEFAULT_SETTINGS } from "@/lib/quiz";
import { useProgress } from "./ProgressProvider";

const randomSeed = () => Math.floor(Math.random() * 1e9) + 1;

/** Next steps after a game: the adaptive recommendation and practice for weak topics. */
export function Recommendation({ percent, answers }: { percent: number; answers: AnswerRecord[] }) {
  const { progress, updateProfile } = useProgress();
  const [switched, setSwitched] = useState(false);
  const rec = recommend(percent, progress.profile.knowledge);
  const byTopic = new Map<string, { correct: number; total: number }>();
  for (const a of answers) {
    const t = byTopic.get(a.category) ?? { correct: 0, total: 0 };
    t.total++;
    if (a.correct) t.correct++;
    byTopic.set(a.category, t);
  }
  const weak = [...byTopic.entries()].filter(([, t]) => t.total >= 2 && t.correct / t.total < 0.6).map(([c]) => c).slice(0, 3);
  const quizHref = (extra: Partial<typeof DEFAULT_SETTINGS>) => `/quiz?${settingsToQuery({ ...DEFAULT_SETTINGS, difficulties: rec.difficulties, count: 10, seed: randomSeed(), ...extra })}`;
  return (
    <section className="card space-y-3 border-royal/30" aria-labelledby="next-step">
      <p className="eyebrow text-royal-ink">Recommended next</p>
      <h2 id="next-step" className="text-xl font-bold">{rec.title}</h2>
      <p className="muted">{rec.message}</p>
      <div className="flex flex-wrap gap-2">
        <Link href={quizHref({})} className="btn-royal btn-sm">Play 10 recommended questions</Link>
        {rec.suggestKnowledge && !switched && (
          <button
            className="btn-ghost btn-sm"
            onClick={() => {
              updateProfile({ knowledge: rec.suggestKnowledge, onboarded: true });
              setSwitched(true);
            }}
          >
            Switch my level to {KNOWLEDGE[rec.suggestKnowledge].label}
          </button>
        )}
        {switched && rec.suggestKnowledge && <span className="self-center text-sm text-ok">Level set to {KNOWLEDGE[rec.suggestKnowledge].label}.</span>}
      </div>
      {weak.length > 0 && (
        <div className="pt-2">
          <p className="text-sm font-semibold">Practise what you missed</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {weak.map((c) => (
              <Link key={c} href={quizHref({ categories: [c], difficulties: KNOWLEDGE[progress.profile.knowledge].difficulties })} className="chip-off">
                {CATEGORIES[c] ?? c}
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

/** Copy or share a link that gives a friend the same questions and the score to beat. */
export function ChallengeFriend({ query, correct, total }: { query: string; correct: number; total: number }) {
  const { progress } = useProgress();
  const [state, setState] = useState<"idle" | "copied" | "error">("idle");
  const share = async () => {
    const url = challengeLink(window.location.origin, query, { name: progress.profile.name || "A friend", correct, total });
    const text = challengeText(correct, total);
    trackOnce("share");
    try {
      if (navigator.share) await navigator.share({ title: "Bible quiz challenge", text, url });
      else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setState("copied");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setState("error"); // AbortError: the player closed the share sheet
    }
  };
  return (
    <div className="flex flex-col items-center gap-1">
      <button className="btn-gold" onClick={share}>Challenge a friend</button>
      {progress.profile.name && <span className="text-xs muted">The link shows your score and the name “{progress.profile.name}”.</span>}
      {state === "copied" && <span role="status" className="text-sm text-ok">Challenge link copied. Paste it in a message.</span>}
      {state === "error" && <span role="status" className="text-sm muted">Sharing was blocked. Copy this page&apos;s link instead.</span>}
    </div>
  );
}

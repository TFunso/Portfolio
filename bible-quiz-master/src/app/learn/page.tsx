"use client";
import { Icon } from "@/components/Icon";
import { PremiumBadge } from "@/components/PremiumBadge";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ProgressBar } from "@/components/ProgressBar";
import { useProgress } from "@/components/ProgressProvider";
import { useVerses } from "@/components/useVerses";
import { LEVELS } from "@/lib/adventure";
import { masteredVerseCount, nextAdventureLevel, nextStep, passedLevelCount } from "@/lib/next-step";
import { BOOKS, CATEGORIES } from "@/lib/catalog";
import { GOALS, KNOWLEDGE, topicInsights } from "@/lib/progress";
import { DEFAULT_SETTINGS, settingsToQuery } from "@/lib/quiz";
import type { QuizSettings } from "@/lib/types";

export default function LearnPage() {
  const router = useRouter();
  const { progress, ready } = useProgress();
  const insights = topicInsights(progress);
  const { verses, locked } = useVerses();
  const [seed] = useState(() => Math.floor(Math.random() * 1e9) + 1);
  const isNew = !progress.profile.onboarded && progress.stats.games === 0;
  const next = nextStep(progress, seed);
  const goal = progress.profile.goal;
  const mastered = masteredVerseCount(progress);
  const verseTotal = verses ? verses.length + locked : null;
  const passed = passedLevelCount(progress);
  const nextLevel = nextAdventureLevel(progress);
  const accuracy = progress.stats.answered ? Math.round((progress.stats.correct / progress.stats.answered) * 100) : null;
  const go = (patch: Partial<QuizSettings>) =>
    router.push(`/quiz?${settingsToQuery({ ...DEFAULT_SETTINGS, difficulties: KNOWLEDGE[progress.profile.knowledge].difficulties, count: 10, ...patch, seed: Math.floor(Math.random() * 1e9) + 1 })}`);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Learn</h1>
        <p className="mt-1 muted">Study at your own pace. Every answer shows the verse it comes from.</p>
      </div>

      {ready && (
        <section className="rounded-3xl bg-brand p-6 text-on-brand sm:p-8" aria-labelledby="continue">
          <p className="eyebrow text-gold">{isNew ? "Start here" : goal ? `Your goal: ${GOALS[goal].label}` : "Recommended for you"}</p>
          <h2 id="continue" className="mt-2 text-2xl font-bold">{isNew ? "Start your Bible journey" : "Continue your Bible journey"}</h2>
          <p className="mt-3 text-lg font-semibold">{next.label}</p>
          <p className="mt-1 text-on-brand/80">{next.reason}</p>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <Link href={next.href} className="btn-gold">{isNew ? "Start" : "Continue"}</Link>
            {isNew ? (
              <Link href="/start" className="btn border border-on-brand/30 text-on-brand hover:bg-white/10">Set up in 20 seconds</Link>
            ) : !goal ? (
              <Link href="/settings#goal" className="btn border border-on-brand/30 text-on-brand hover:bg-white/10">Choose a learning goal</Link>
            ) : null}
          </div>
        </section>
      )}

      <section className="card space-y-4" aria-labelledby="journey">
        <h2 id="journey" className="text-xl font-bold">Your learning journey</h2>
        {ready ? (
          <div className="grid gap-5 sm:grid-cols-3">
            <div>
              <p className="flex justify-between text-sm font-semibold"><span>Bible Adventure</span><span>{passed} / {LEVELS.length} levels</span></p>
              <div className="mt-2"><ProgressBar value={passed} max={LEVELS.length} label="Bible Adventure levels passed" tone="gold" /></div>
              <Link href={nextLevel ? `/adventure/${nextLevel.id}` : "/adventure"} className="mt-2 inline-block text-sm font-semibold text-royal-ink underline">
                {nextLevel ? `Next: ${nextLevel.title}` : "All levels passed. Replay for stars"}
              </Link>
            </div>
            <div>
              <p className="flex justify-between text-sm font-semibold"><span>Memory verses</span><span>{mastered}{verseTotal !== null ? ` / ${verseTotal}` : ""} mastered</span></p>
              <div className="mt-2"><ProgressBar value={mastered} max={verseTotal ?? 1} label="Memory verses mastered" /></div>
              <Link href="/verses" className="mt-2 inline-block text-sm font-semibold text-royal-ink underline">{mastered ? "Learn your next verse" : "Learn your first verse"}</Link>
            </div>
            <div>
              <p className="flex justify-between text-sm font-semibold"><span>Jacob&apos;s Ladder</span><span>best {progress.ladder.bestRung} / 15 rungs</span></p>
              <div className="mt-2"><ProgressBar value={progress.ladder.bestRung} max={15} label="Best Jacob's Ladder climb" tone="gold" /></div>
              <Link href="/ladder" className="mt-2 inline-block text-sm font-semibold text-royal-ink underline">{progress.ladder.climbs ? "Climb again" : "Take your first climb"}</Link>
            </div>
          </div>
        ) : (
          <p className="text-sm muted">Loading your progress…</p>
        )}
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <Link href="/verses" className="card group flex flex-col transition hover:shadow-md">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-royal text-white shadow-sm"><Icon name="book" /></span>
          <h2 className="mt-3 text-xl font-bold group-hover:underline">Verse Master</h2>
          <p className="mt-1 text-sm muted">Memorize Scripture: fill the gap, put the verse in order, match it to its reference.</p>
          {ready && verseTotal !== null && (
            <div className="mt-3">
              <p className="mb-1 text-xs font-semibold text-royal-ink">{mastered} / {verseTotal} verses mastered</p>
              <ProgressBar value={mastered} max={verseTotal} label="Memory verses mastered" />
              {locked > 0 && <p className="mt-1 text-xs muted">{verses!.length} free · {locked} more with <PremiumBadge /></p>}
            </div>
          )}
          <span className="btn-royal btn-sm mt-4 self-start">Start practising</span>
        </Link>
        <Link href="/practice" className="card group flex flex-col transition hover:shadow-md">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gold text-[#14213D] shadow-sm"><Icon name="target" /></span>
          <h2 className="mt-3 text-xl font-bold group-hover:underline">Smart Practice</h2>
          <p className="mt-1 text-sm muted">Questions get harder after two right in a row and easier after two wrong, so you&apos;re always at the edge of what you know.</p>
          {ready && accuracy !== null && (
            <div className="mt-3">
              <p className="mb-1 text-xs font-semibold text-royal-ink">Overall accuracy {accuracy}% · {progress.stats.answered} questions answered</p>
              <ProgressBar value={progress.stats.correct} max={progress.stats.answered} label="Overall accuracy" tone="gold" />
            </div>
          )}
          <span className="btn-royal btn-sm mt-4 self-start">Start practising</span>
        </Link>
      </div>

      <section className="card space-y-3" aria-labelledby="focus">
        <h2 id="focus" className="text-xl font-bold">Your focus areas</h2>
        {insights.weak.length ? (
          <>
            <p className="text-sm muted">Topics where you&apos;ve scored under 60%. Ten questions on each:</p>
            <div className="flex flex-wrap gap-2">
              {insights.weak.map((t) => (
                <button key={t.category} className="chip-off" onClick={() => go({ categories: [t.category] })}>
                  {CATEGORIES[t.category] ?? t.category} · {t.percent}%
                </button>
              ))}
            </div>
          </>
        ) : (
          <p className="text-sm muted">Play a few games and your weaker topics will show up here with practice sets.</p>
        )}
      </section>

      <section className="card space-y-3" aria-labelledby="topics">
        <h2 id="topics" className="text-xl font-bold">Study a topic</h2>
        <div className="flex flex-wrap gap-2">
          {Object.entries(CATEGORIES).map(([slug, name]) => (
            <button key={slug} className="chip-off" onClick={() => go({ categories: [slug] })}>{name}</button>
          ))}
        </div>
      </section>

      <section className="card space-y-3" aria-labelledby="books">
        <h2 id="books" className="text-xl font-bold">Study a book</h2>
        <details>
          <summary className="cursor-pointer font-semibold text-royal-ink">Old Testament</summary>
          <div className="mt-3 flex flex-wrap gap-2">
            {BOOKS.filter((b) => b.testament === "OT").map((b) => <button key={b.name} className="chip-off" onClick={() => go({ books: [b.name], difficulties: [] })}>{b.name}</button>)}
          </div>
        </details>
        <details>
          <summary className="cursor-pointer font-semibold text-royal-ink">New Testament</summary>
          <div className="mt-3 flex flex-wrap gap-2">
            {BOOKS.filter((b) => b.testament === "NT").map((b) => <button key={b.name} className="chip-off" onClick={() => go({ books: [b.name], difficulties: [] })}>{b.name}</button>)}
          </div>
        </details>
      </section>
    </div>
  );
}

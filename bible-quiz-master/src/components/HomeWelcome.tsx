"use client";
import { Art } from "./Art";
import Link from "next/link";
import { useState } from "react";
import { dailyScore, liveStreak, nextStep } from "@/lib/next-step";
import { GOALS, levelInfo } from "@/lib/progress";
import { ProgressBar } from "./ProgressBar";
import { useProgress } from "./ProgressProvider";

/** The homepage "Today" card for returning players; an onboarding prompt for new ones. */
export function HomeWelcome() {
  const { progress, ready } = useProgress();
  const [seed] = useState(() => Math.floor(Math.random() * 1e9) + 1);
  if (!ready) return null;
  if (!progress.profile.onboarded && progress.stats.games === 0) {
    return (
      <section className="card flex flex-col items-start justify-between gap-4 border-royal/30 bg-royal-soft sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold">New here? Take 20 seconds to set up</h2>
          <p className="mt-1 text-sm muted">Tell us who&apos;s playing, how well you know the Bible and what you&apos;d like to achieve, and we&apos;ll suggest where to start.</p>
        </div>
        <Link href="/start" className="btn-royal shrink-0">Get started</Link>
      </section>
    );
  }
  const now = new Date();
  const info = levelInfo(progress.xp);
  const daily = dailyScore(progress, now);
  const streak = liveStreak(progress, now);
  const next = nextStep(progress, seed);
  const goal = progress.profile.goal;
  return (
    <section className="card space-y-5" aria-labelledby="today">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="today" className="text-xl font-bold">Today{progress.profile.name ? `, ${progress.profile.name}` : ""}</h2>
        <Link href="/progress" className="text-sm font-semibold text-royal-ink underline">My progress</Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-gold-soft p-4">
          <p className="eyebrow text-gold-ink">Daily Challenge</p>
          {daily === null ? (
            <>
              <p className="mt-1 font-semibold">Not played yet</p>
              <Link href="/daily" className="btn-gold btn-sm mt-3">Play today&apos;s 10</Link>
            </>
          ) : (
            <>
              <p className="mt-1 font-semibold"><span aria-hidden>✓ </span>Done · {daily}%</p>
              <p className="mt-1 text-sm muted">New questions tomorrow.</p>
            </>
          )}
        </div>
        <div className="rounded-2xl bg-ink/5 p-4">
          <p className="eyebrow text-gold-ink">Streak</p>
          <p className="mt-1 text-2xl font-bold"><Art e="🔥" className="mr-1 h-7 w-7 align-text-bottom" />{streak} day{streak === 1 ? "" : "s"}</p>
          <p className="mt-1 text-sm muted">{streak === 0 ? "Play any game today to start one." : `Best: ${Math.max(progress.streak.best, streak)} days`}</p>
        </div>
        <div className="rounded-2xl bg-ink/5 p-4">
          <p className="eyebrow text-royal-ink">Level {info.level} · {info.title}</p>
          <p className="mt-1 font-semibold">{progress.xp} XP</p>
          <div className="mt-2"><ProgressBar value={info.xpIntoLevel} max={info.xpForNext} label={`Progress to level ${info.level + 1}`} /></div>
          <p className="mt-1 text-sm muted">{info.xpForNext - info.xpIntoLevel} XP to level {info.level + 1}</p>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border-2 border-royal/25 bg-royal-soft p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="eyebrow text-royal-ink">Recommended for you{goal ? ` · ${GOALS[goal].label}` : ""}</p>
          <p className="mt-1 text-lg font-bold">{next.label}</p>
          <p className="text-sm muted">{next.reason}</p>
          {!goal && <Link href="/settings#goal" className="mt-1 inline-block text-sm font-semibold text-royal-ink underline">Set your learning goal for better suggestions</Link>}
        </div>
        <Link href={next.href} className="btn-royal shrink-0">Start</Link>
      </div>
    </section>
  );
}

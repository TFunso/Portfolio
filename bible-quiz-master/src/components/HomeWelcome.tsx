"use client";
import Link from "next/link";
import { LEVELS } from "@/lib/adventure";
import { levelInfo } from "@/lib/progress";
import { useProgress } from "./ProgressProvider";

/** "Welcome back" strip for returning players; an onboarding prompt for new ones. */
export function HomeWelcome() {
  const { progress, ready } = useProgress();
  if (!ready) return null;
  if (!progress.profile.onboarded && progress.stats.games === 0) {
    return (
      <section className="card flex flex-col items-start justify-between gap-4 border-royal/30 bg-royal-soft sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold">New here? Take 20 seconds to set up</h2>
          <p className="mt-1 text-sm muted">Tell us who&apos;s playing and how well you know the Bible, and every game starts at the right level.</p>
        </div>
        <Link href="/start" className="btn-royal shrink-0">Get started</Link>
      </section>
    );
  }
  const info = levelInfo(progress.xp);
  const nextLevel = LEVELS.find((l) => !progress.adventure[String(l.id)]?.passedAt);
  const today = new Date();
  const dailyKey = `${today.getUTCFullYear()}${String(today.getUTCMonth() + 1).padStart(2, "0")}${String(today.getUTCDate()).padStart(2, "0")}`;
  const dailyDone = progress.daily[dailyKey] !== undefined;
  return (
    <section className="card" aria-labelledby="welcome">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 id="welcome" className="text-xl font-bold">Welcome back{progress.profile.name ? `, ${progress.profile.name}` : ""}</h2>
          <p className="mt-1 text-sm muted">
            Level {info.level} {info.title} · {progress.xp} XP · 🔥 {progress.streak.current}-day streak · {Object.keys(progress.badges).length} badges
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!dailyDone && <Link href="/daily" className="btn-gold btn-sm">Daily Challenge</Link>}
          {nextLevel && <Link href={`/adventure/${nextLevel.id}`} className="btn-royal btn-sm">Continue Adventure: {nextLevel.title}</Link>}
          <Link href="/progress" className="btn-ghost btn-sm">My progress</Link>
        </div>
      </div>
    </section>
  );
}

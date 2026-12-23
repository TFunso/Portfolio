"use client";
import { PremiumBadge } from "@/components/PremiumBadge";
import Link from "next/link";
import { useProgress } from "@/components/ProgressProvider";
import { LEVELS } from "@/lib/adventure";
import { PASS_PERCENT } from "@/lib/progress";

function Stars({ n }: { n: number }) {
  return (
    <span aria-label={`${n} of 3 stars`} className="tracking-widest">
      {[1, 2, 3].map((i) => (
        <span key={i} aria-hidden className={i <= n ? "text-gold" : "text-ink/20"}>★</span>
      ))}
    </span>
  );
}

export default function AdventureMap() {
  const { progress, me, ready } = useProgress();
  const passed = (id: number) => !!progress.adventure[String(id)]?.passedAt;
  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow text-royal-ink">Bible Adventure</p>
        <h1 className="mt-1 text-3xl font-bold">From Creation to Revelation</h1>
        <p className="mt-2 max-w-2xl muted">
          Each level is 10 questions from that part of the Bible, at your knowledge level. Score {PASS_PERCENT}% to unlock the next level. Retry as often as you like: 90% earns two stars and a perfect round earns three.
        </p>
      </div>

      <ol className="relative space-y-4 before:absolute before:bottom-6 before:left-7 before:top-6 before:w-1 before:rounded-full before:bg-ink/10 sm:before:left-9">
        {LEVELS.map((level, i) => {
          const done = passed(level.id);
          const open = i === 0 || passed(LEVELS[i - 1].id);
          const paywalled = !level.free && ready && !me?.paid;
          const a = progress.adventure[String(level.id)];
          return (
            <li key={level.id} className="relative flex gap-4">
              <span aria-hidden className={`relative z-10 grid h-14 w-14 shrink-0 place-items-center rounded-full border-4 text-2xl sm:h-[72px] sm:w-[72px] sm:text-3xl ${done ? "border-gold bg-gold-soft" : open ? "border-royal bg-royal-soft" : "border-ink/15 bg-surface grayscale"}`}>
                {level.icon}
              </span>
              <div className={`card flex flex-1 flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between ${!open ? "opacity-70" : ""}`}>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide muted">Level {level.id} · {level.subtitle}</p>
                  <h2 className="text-lg font-bold">{level.title} {!level.free && <PremiumBadge />}</h2>
                  <p className="text-sm muted">{level.summary}</p>
                  {a && <p className="mt-1 text-sm"><Stars n={a.stars} /> <span className="muted">Best {a.best}%</span></p>}
                </div>
                <div className="shrink-0">
                  {!open ? (
                    <span className="text-sm muted">🔒 Pass level {level.id - 1} to unlock</span>
                  ) : paywalled ? (
                    <Link href="/pricing" className="btn-gold btn-sm">Unlock with Premium</Link>
                  ) : (
                    <Link href={`/adventure/${level.id}`} className={done ? "btn-ghost btn-sm" : "btn-royal btn-sm"}>
                      {done ? "Play again" : a ? "Try again" : "Start"}
                    </Link>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="text-sm muted">Levels 1 to 3 are free. <PremiumBadge /> unlocks levels 4 to 8.</p>
    </div>
  );
}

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
  const passedCount = LEVELS.filter((l) => passed(l.id)).length;
  const stars = LEVELS.reduce((n, l) => n + (progress.adventure[String(l.id)]?.stars ?? 0), 0);
  const current = LEVELS.find((l) => !passed(l.id));
  return (
    <div className="space-y-8">
      <div>
        <p className="eyebrow text-royal-ink">Bible Adventure</p>
        <h1 className="mt-1 text-3xl font-bold">From Creation to Revelation</h1>
        <p className="mt-2 max-w-2xl muted">
          Each level is 10 questions from that part of the Bible, at your knowledge level. Score {PASS_PERCENT}% to unlock the next level. Retry as often as you like: 90% earns two stars and a perfect round earns three.
        </p>
      </div>

      {ready && (
        <section className="rounded-3xl border-[3px] border-edge bg-brand p-5 text-on-brand shadow-card sm:p-7" aria-labelledby="journey">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="journey" className="text-xl font-bold">Your journey</h2>
            <p className="text-sm text-on-brand/80">
              {passedCount} of {LEVELS.length} levels · <span className="text-gold">★</span> {stars} of {LEVELS.length * 3} stars
            </p>
          </div>
          <ol className="relative mt-6 flex justify-between" aria-label="Levels">
            <span aria-hidden className="absolute left-4 right-4 top-1/2 h-1 -translate-y-1/2 rounded-full bg-on-brand/15 sm:left-6 sm:right-6">
              <span className="block h-full rounded-full bg-gold" style={{ width: `${(Math.min(passedCount, LEVELS.length - 1) / (LEVELS.length - 1)) * 100}%` }} />
            </span>
            {LEVELS.map((l) => {
              const done = passed(l.id);
              const here = current?.id === l.id;
              return (
                <li key={l.id} className="relative">
                  <Link
                    href={`/adventure/${l.id}`}
                    aria-label={`Level ${l.id}: ${l.title}${done ? ", passed" : here ? ", you are here" : ""}`}
                    className={`grid h-9 w-9 place-items-center rounded-full border-[3px] text-sm shadow-[0_4px_0_#2A1C5E] sm:h-12 sm:w-12 sm:text-xl ${done ? "border-gold bg-gold-soft" : here ? "border-on-brand bg-royal ring-4 ring-royal/40" : "border-on-brand/25 bg-brand grayscale"}`}
                  >
                    <span aria-hidden>{l.icon}</span>
                  </Link>
                </li>
              );
            })}
          </ol>
          {current ? (
            <p className="mt-5 text-sm text-on-brand/85">
              Next stop: <strong className="text-on-brand">Level {current.id}, {current.title}</strong> ({current.subtitle})
            </p>
          ) : (
            <p className="mt-5 text-sm font-semibold text-gold">Journey complete: you&apos;ve passed every level. Replay any level for more stars.</p>
          )}
        </section>
      )}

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
              <div className={`card flex flex-1 flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between ${!open ? "opacity-70" : ""} ${ready && current?.id === level.id ? "ring-2 ring-royal" : ""}`}>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide muted">
                    Level {level.id} · {level.subtitle}
                    {ready && current?.id === level.id && <span className="ml-2 rounded-full bg-royal px-2 py-0.5 normal-case tracking-normal text-white">You are here</span>}
                  </p>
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

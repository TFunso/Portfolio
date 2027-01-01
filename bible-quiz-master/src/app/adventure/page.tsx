"use client";
import { Art, StarRow } from "@/components/Art";
import { Lumi } from "@/components/Lumi";
import { PremiumBadge } from "@/components/PremiumBadge";
import Link from "next/link";
import { useProgress } from "@/components/ProgressProvider";
import { LEVELS } from "@/lib/adventure";
import { PASS_PERCENT } from "@/lib/progress";

/** The stretch of path from one stop to the next. Stops alternate sides, so the path winds. */
function Path({ fromLeft, walked }: { fromLeft: boolean; walked: boolean }) {
  const d = fromLeft ? "M0 0C0 46 100 18 100 64" : "M100 0C100 46 0 18 0 64";
  return (
    <div aria-hidden className="mx-10 h-16 sm:mx-12">
      <svg viewBox="0 0 100 64" preserveAspectRatio="none" className="h-full w-full overflow-visible" fill="none" strokeLinecap="round">
        <path d={d} vectorEffect="non-scaling-stroke" strokeWidth="18" className="stroke-edge" />
        <path d={d} vectorEffect="non-scaling-stroke" strokeWidth="12" className={walked ? "stroke-gold" : "stroke-[#E8C48A]"} />
        <path d={d} vectorEffect="non-scaling-stroke" strokeWidth="3" strokeDasharray="2 10" className="stroke-white" />
      </svg>
    </div>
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

      <section className="mx-auto max-w-2xl" aria-labelledby="journey">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-3xl border-[3px] border-edge bg-brand px-5 py-3 text-on-brand shadow-card">
          <h2 id="journey" className="text-xl font-bold">Your journey</h2>
          {ready && (
            <p className="text-sm font-bold">
              {passedCount} of {LEVELS.length} levels · <Art e="⭐" className="h-5 w-5 align-text-bottom" /> {stars} of {LEVELS.length * 3}
            </p>
          )}
        </div>
        <ol>
          {LEVELS.map((level, i) => {
            const done = passed(level.id);
            const open = i === 0 || passed(LEVELS[i - 1].id);
            const here = ready && current?.id === level.id;
            const paywalled = !level.free && ready && !me?.paid;
            const a = progress.adventure[String(level.id)];
            const left = i % 2 === 0;
            return (
              <li key={level.id}>
                <div className={`flex items-center gap-3 ${left ? "" : "flex-row-reverse"}`}>
                  <div className="relative shrink-0">
                    {here && <Lumi className="absolute -top-14 left-1/2 h-14 w-14 -translate-x-1/2 animate-bob" />}
                    <span aria-hidden className={`grid h-20 w-20 place-items-center rounded-full border-4 border-edge shadow-card sm:h-24 sm:w-24 ${done ? "bg-gold" : here ? "bg-royal-soft ring-8 ring-gold/70" : open ? "bg-surface" : "bg-[#C9CBD9]"}`}>
                      <Art e={level.icon} className={`h-12 w-12 sm:h-14 sm:w-14 ${open ? "" : "opacity-50 grayscale"}`} />
                    </span>
                    <span aria-hidden className="absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-full border-2 border-edge bg-surface font-serif text-sm font-extrabold">
                      {done ? <Art e="✅" className="h-6 w-6" /> : open ? level.id : <Art e="🔒" className="h-5 w-5" />}
                    </span>
                  </div>
                  <div className="card min-w-0 flex-1 p-4">
                    <p className="text-xs font-extrabold uppercase tracking-wide muted">
                      Level {level.id} · {level.subtitle}
                    </p>
                    <h3 className="font-serif text-lg font-bold leading-tight">{level.title} {!level.free && <PremiumBadge />}</h3>
                    {here && <p className="mt-1 inline-block rounded-full bg-royal px-2 py-0.5 text-xs font-bold text-white">You are here</p>}
                    <p className="mt-1 text-sm muted">{level.summary}</p>
                    {a && <p className="mt-1 text-sm"><StarRow n={a.stars} /> <span className="muted">Best {a.best}%</span></p>}
                    <div className="mt-3">
                      {!open ? (
                        <p className="text-sm font-bold muted">Pass level {level.id - 1} to unlock</p>
                      ) : paywalled ? (
                        <Link href="/pricing" className="btn-gold btn-sm">Unlock with Premium</Link>
                      ) : (
                        <Link href={`/adventure/${level.id}`} className={done ? "btn-ghost btn-sm" : "btn-royal btn-sm"}>
                          {done ? "Play again" : a ? "Try again" : "Start"}
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
                {i < LEVELS.length - 1 && <Path fromLeft={left} walked={done} />}
              </li>
            );
          })}
        </ol>
        <div className="mt-6 text-center">
          <Art e="🏆" className={`h-24 w-24 ${ready && !current ? "animate-bob" : ""}`} />
          <p className="font-serif text-lg font-extrabold">{ready && !current ? "Journey complete! Replay any level for more stars." : "Finish all 8 levels to win the journey."}</p>
        </div>
      </section>

      <p className="text-sm muted">Levels 1 to 3 are free. <PremiumBadge /> unlocks levels 4 to 8.</p>
    </div>
  );
}

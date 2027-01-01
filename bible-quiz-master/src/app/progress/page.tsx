"use client";
import { Art } from "@/components/Art";
import Link from "next/link";
import { useProgress } from "@/components/ProgressProvider";
import { ProgressBar } from "@/components/ProgressBar";
import { BadgeIcon } from "@/components/Rewards";
import { LEVELS } from "@/lib/adventure";
import { CATEGORIES, DIFFICULTIES } from "@/lib/catalog";
import { BADGES, KNOWLEDGE, levelInfo, topicInsights, weekKey } from "@/lib/progress";
import type { Difficulty } from "@/lib/types";

const MODE_LABEL: Record<string, string> = { quiz: "Quiz", daily: "Daily", adventure: "Adventure", ladder: "Ladder", speed: "Speed", verse: "Verses", family: "Family", smart: "Practice", compete: "Competition", class: "Class" };

export default function ProgressPage() {
  const { progress: p, ready, me, syncState } = useProgress();
  if (!ready) return <p>Loading…</p>;
  const info = levelInfo(p.xp);
  const insights = topicInsights(p, 3);
  const accuracy = p.stats.answered ? Math.round((p.stats.correct / p.stats.answered) * 100) : 0;
  const freeLeft = p.streak.freezeWeek === weekKey(new Date()) ? p.streak.freezes : 1;
  const passedLevels = LEVELS.filter((l) => p.adventure[String(l.id)]?.passedAt);
  const mastered = Object.values(p.verses).filter((v) => v.mastered).length;
  const earned = BADGES.filter((b) => p.badges[b.id]);

  if (p.stats.games === 0) {
    return (
      <div className="mx-auto max-w-xl space-y-4 text-center">
        <p><Art e="⭐" className="h-20 w-20" /></p>
        <h1 className="text-3xl font-bold">Your progress lives here</h1>
        <p className="muted">Play any game to start earning XP, keeping a streak and collecting {BADGES.length} badges.</p>
        <Link href="/play" className="btn-gold">Start playing</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl font-bold">{p.profile.name ? `${p.profile.name}'s progress` : "Your progress"}</h1>
        <p className="text-sm muted">
          {me?.user ? (syncState === "error" ? "Couldn't save to your account. It's safe on this device." : "Saved to your account.") : me?.features.accounts ? <><Link href="/account" className="underline">Create an account</Link> to keep this on every device.</> : "Saved on this device."}
        </p>
      </div>

      <section className="card grid gap-6 md:grid-cols-[auto_1fr] md:items-center">
        <div className="grid h-28 w-28 place-items-center rounded-full bg-gradient-to-br from-gold to-royal p-1">
          <div className="grid h-full w-full place-items-center rounded-full bg-surface text-center">
            <span><span className="block text-xs muted">Level</span><span className="font-serif text-4xl font-bold">{info.level}</span></span>
          </div>
        </div>
        <div className="space-y-2">
          <p className="text-xl font-bold">{info.title}</p>
          <div className="h-3 overflow-hidden rounded-full bg-ink/10" role="progressbar" aria-valuenow={info.percent} aria-valuemin={0} aria-valuemax={100} aria-label="Progress to next level">
            <div className="h-full bg-gradient-to-r from-gold to-royal" style={{ width: `${info.percent}%` }} />
          </div>
          <p className="text-sm muted">{p.xp.toLocaleString()} XP · {info.xpForNext - info.xpIntoLevel} XP to level {info.level + 1}</p>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4" aria-label="Stats">
        {[
          ["🔥", `${p.streak.current} days`, `Streak (best ${p.streak.best})`],
          ["🎮", p.stats.games, "Games played"],
          ["✅", `${accuracy}%`, `${p.stats.correct} of ${p.stats.answered} right`],
          ["🏅", `${earned.length}/${BADGES.length}`, "Badges"],
        ].map(([icon, big, small]) => (
          <div key={String(small)} className="card p-4 text-center">
            <Art e={String(icon)} className="mx-auto h-10 w-10" />
            <span className="block font-serif text-2xl font-bold">{big}</span>
            <span className="text-xs muted">{small}</span>
          </div>
        ))}
      </section>
      <p className="text-sm muted">Free pass this week: {freeLeft ? "available" : "used"}. If you miss a single day, it keeps your streak going. Your best streak is never lost.</p>

      <section className="card space-y-5" aria-labelledby="badges">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="badges" className="text-xl font-bold">Badges</h2>
          <p className="text-sm font-semibold muted">{earned.length} of {BADGES.length} collected</p>
        </div>
        <ProgressBar value={earned.length} max={BADGES.length} label="Badges collected" tone="gold" />
        {earned.length > 0 ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {earned.map((b) => (
              <li key={b.id} className={`flex flex-col items-center rounded-2xl p-4 text-center ${b.tier === "royal" ? "bg-royal-soft" : "bg-gold-soft"}`}>
                <BadgeIcon badge={b} size="lg" />
                <span className="mt-2 block text-sm font-bold">{b.name}</span>
                <span className="block text-xs muted">{b.description}</span>
                <span className="mt-1 block text-xs font-semibold text-gold-ink">Earned {new Date(p.badges[b.id]).toLocaleDateString()}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm muted">Your first badge is one game away.</p>
        )}
        {earned.length < BADGES.length && (
          <div>
            <h3 className="label">Still to earn</h3>
            <ul className="mt-2 grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 lg:grid-cols-3">
              {BADGES.filter((b) => !p.badges[b.id]).map((b) => (
                <li key={b.id} className="flex items-center gap-3 rounded-xl bg-ink/5 p-2">
                  <BadgeIcon badge={b} earned={false} size="sm" />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold">{b.name}</span>
                    <span className="block text-xs muted">{b.description}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="card" aria-labelledby="topics">
          <h2 id="topics" className="text-xl font-bold">Topics</h2>
          {insights.all.length === 0 ? (
            <p className="mt-2 text-sm muted">Answer a few more questions to see your strengths.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {insights.all.map((t) => (
                <li key={t.category}>
                  <div className="flex justify-between text-sm"><span>{CATEGORIES[t.category] ?? t.category}</span><span className="font-semibold">{t.percent}%</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-ink/10" aria-hidden>
                    <div className={`h-full ${t.percent >= 80 ? "bg-ok" : t.percent >= 60 ? "bg-gold" : "bg-bad"}`} style={{ width: `${t.percent}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
          {insights.weak.length > 0 && <Link href="/learn" className="mt-4 inline-block text-sm font-semibold underline">Practise your weaker topics</Link>}
        </section>

        <section className="card space-y-4" aria-labelledby="bests">
          <h2 id="bests" className="text-xl font-bold">Personal bests</h2>
          <ul className="space-y-2 text-sm">
            <li className="flex justify-between"><span>Bible Adventure</span><span className="font-semibold">{passedLevels.length} of {LEVELS.length} levels</span></li>
            <li className="flex justify-between"><span>Jacob&apos;s Ladder</span><span className="font-semibold">{p.ladder.bestRung ? `Rung ${p.ladder.bestRung} · ${p.ladder.bestPoints.toLocaleString()} pts` : "Not yet"}</span></li>
            {["30", "60", "120", "300"].map((d) => p.speed[d] !== undefined && <li key={d} className="flex justify-between"><span>Speed ({Number(d) < 60 ? `${d}s` : `${Number(d) / 60} min`})</span><span className="font-semibold">{p.speed[d]} right</span></li>)}
            <li className="flex justify-between"><span>Verses mastered</span><span className="font-semibold">{mastered}</span></li>
            <li className="flex justify-between"><span>Daily Challenges</span><span className="font-semibold">{Object.keys(p.daily).length}</span></li>
          </ul>
          <div>
            <p className="label">By difficulty</p>
            <ul className="grid grid-cols-3 gap-2 text-center text-sm">
              {(Object.keys(DIFFICULTIES) as Difficulty[]).map((d) => {
                const t = p.difficulty[d];
                return <li key={d} className="rounded-lg bg-ink/5 p-2"><span className="block text-xs muted">{DIFFICULTIES[d]}</span><span className="font-semibold">{t.total ? `${Math.round((t.correct / t.total) * 100)}%` : "–"}</span></li>;
              })}
            </ul>
            <p className="mt-2 text-xs muted">Knowledge level: {KNOWLEDGE[p.profile.knowledge].label}. <Link href="/settings" className="underline">Change</Link></p>
          </div>
        </section>
      </div>

      <section className="card" aria-labelledby="certs">
        <h2 id="certs" className="text-xl font-bold">Certificates</h2>
        {passedLevels.length === 0 && mastered < 10 && p.ladder.bestRung < 15 ? (
          <p className="mt-2 text-sm muted">Pass a Bible Adventure level, master 10 verses, or reach the top of Jacob&apos;s Ladder to earn a printable certificate.</p>
        ) : (
          <ul className="mt-3 flex flex-wrap gap-2">
            {passedLevels.length === LEVELS.length && <li><Link className="btn-royal btn-sm" href="/certificate?kind=journey">Complete Bible Adventure</Link></li>}
            {passedLevels.map((l) => <li key={l.id}><Link className="btn-ghost btn-sm" href={`/certificate?kind=adventure&level=${l.id}`}>{l.title}</Link></li>)}
            {mastered >= 10 && <li><Link className="btn-ghost btn-sm" href={`/certificate?kind=verses&count=${mastered >= 30 ? 30 : 10}`}>{mastered >= 30 ? 30 : 10} verses memorized</Link></li>}
            {p.ladder.bestRung >= 15 && <li><Link className="btn-ghost btn-sm" href="/certificate?kind=ladder">Top of Jacob&apos;s Ladder</Link></li>}
          </ul>
        )}
      </section>

      <section className="card" aria-labelledby="history">
        <h2 id="history" className="text-xl font-bold">Recent games</h2>
        <ul className="mt-3 divide-y divide-ink/10">
          {p.history.slice(0, 15).map((h) => (
            <li key={`${h.at}-${h.title}`} className="flex items-center justify-between gap-3 py-2 text-sm">
              <span className="min-w-0">
                <span className="mr-2 rounded bg-ink/5 px-1.5 py-0.5 text-xs">{MODE_LABEL[h.mode] ?? h.mode}</span>
                <span className="truncate">{h.title}</span>
              </span>
              <span className="shrink-0 text-right">
                {h.total > 0 && <span className="font-semibold">{h.correct}/{h.total}</span>} <span className="text-xs text-royal-ink">+{h.xp} XP</span>
                <span className="block text-xs muted">{new Date(h.at).toLocaleDateString()}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

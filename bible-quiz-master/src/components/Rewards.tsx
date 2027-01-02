"use client";
import { Art } from "./Art";
import Link from "next/link";
import { useEffect, useState } from "react";
import { levelInfo, type Badge, type Gains } from "@/lib/progress";
import { prefersReducedMotion } from "@/lib/settings";
import { play } from "@/lib/sound";
import { Icon } from "./Icon";
import { Lumi } from "./Lumi";
import { SignupCard } from "./SignupCard";

const COLORS = ["#FFD23F", "#FF5F7E", "#3F8CFF", "#8B5CF6", "#52C93F"];

/** A short burst of falling confetti. Renders nothing when reduced motion is on. */
export function Confetti({ fire }: { fire: boolean }) {
  const [pieces, setPieces] = useState<{ left: number; delay: number; color: string; size: number }[]>([]);
  useEffect(() => {
    if (!fire || prefersReducedMotion()) return;
    setPieces(Array.from({ length: 60 }, (_, i) => ({ left: Math.random() * 100, delay: Math.random() * 0.8, color: COLORS[i % COLORS.length], size: 6 + Math.random() * 6 })));
    const t = setTimeout(() => setPieces([]), 3600);
    return () => clearTimeout(t);
  }, [fire]);
  if (!pieces.length) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {pieces.map((p, i) => (
        <span key={i} className="absolute top-0 animate-fall rounded-sm" style={{ left: `${p.left}%`, width: p.size, height: p.size * 0.6, background: p.color, animationDelay: `${p.delay}s` }} />
      ))}
    </div>
  );
}

export function BadgeIcon({ badge, earned = true, size = "md" }: { badge: Badge; earned?: boolean; size?: "sm" | "md" | "lg" }) {
  const dims = size === "lg" ? "h-20 w-20 text-4xl" : size === "sm" ? "h-10 w-10 text-xl" : "h-14 w-14 text-2xl";
  const ring = badge.tier === "royal" ? "from-royal to-[#B79BFF]" : "from-gold to-[#FFE99A]";
  return (
    <span className={`grid shrink-0 place-items-center rounded-full bg-gradient-to-br p-[3px] ${earned ? ring : "from-ink/15 to-ink/15"} ${dims}`} aria-hidden>
      <span className={`grid h-full w-full place-items-center rounded-full bg-surface ${earned ? "" : "opacity-40 grayscale"}`}><Art e={badge.icon} className="h-[72%] w-[72%]" /></span>
    </span>
  );
}

/** What the player earned from a game: XP, level-up, streak, new badges, personal best. */
export function Rewards({ gains, xpTotal }: { gains: Gains; xpTotal: number }) {
  const levelUp = gains.levelAfter > gains.levelBefore;
  const celebrate = levelUp || gains.newBadges.length > 0 || !!gains.personalBest || gains.stars === 3;
  const info = levelInfo(xpTotal);
  useEffect(() => {
    if (celebrate) play("win");
  }, [celebrate]);
  return (
    <>
      <section className="card space-y-4 animate-slide-up" aria-labelledby="rewards">
        <Confetti fire={celebrate} />
        {celebrate && (
          <div aria-hidden className="flex items-end justify-center gap-2">
            <Icon name="star" className="h-14 w-14 animate-star" />
            <Lumi className="h-28 w-28 animate-bob" />
            <Icon name="star" className="h-14 w-14 animate-star [animation-delay:.25s]" />
          </div>
        )}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="rewards" className="flex items-center gap-3 text-xl font-bold">
            <span className="rounded-full bg-gold px-4 py-1.5 font-sans text-2xl font-extrabold text-[#14213D] shadow-sm animate-pop-in">+{gains.xp} XP</span>
            <span className="font-sans text-base font-semibold muted">earned</span>
          </h2>
          <p className="rounded-full bg-ink/5 px-3 py-1 text-sm font-semibold">
            <Art e="🔥" className="mr-1 h-5 w-5 align-text-bottom" />{gains.streak}-day streak{gains.usedFreeze ? " (your weekly free pass covered a missed day)" : ""}
          </p>
        </div>
        {gains.breakdown.length > 0 && (
          <ul className="space-y-1 text-sm">
            {gains.breakdown.map((b) => (
              <li key={b.label} className="flex justify-between">
                <span className="muted">{b.label}</span>
                <span className="font-semibold">+{b.xp}</span>
              </li>
            ))}
          </ul>
        )}
        <div>
          <div className="mb-1 flex justify-between text-xs font-semibold">
            <span className={levelUp ? "rounded-full bg-royal px-2 py-0.5 text-white" : ""}>{levelUp ? `Level up! Level ${info.level}: ${info.title}` : `Level ${info.level}: ${info.title}`}</span>
            <span className="muted">
              {info.xpIntoLevel}/{info.xpForNext} XP
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-ink/10" role="progressbar" aria-valuenow={info.percent} aria-valuemin={0} aria-valuemax={100} aria-label="Progress to next level">
            <div className="h-full rounded-full bg-gradient-to-r from-gold to-royal transition-all duration-700" style={{ width: `${info.percent}%` }} />
          </div>
        </div>
        {gains.personalBest && <p className="rounded-xl bg-royal-soft px-4 py-2 text-sm font-semibold text-royal-ink"><Art e="🏅" className="mr-1 h-5 w-5 align-text-bottom" /> {gains.personalBest}</p>}
        {gains.newBadges.length > 0 && (
          <div>
            <p className="label">New badge{gains.newBadges.length > 1 ? "s" : ""}</p>
            <ul className="grid gap-3 sm:grid-cols-2">
              {gains.newBadges.map((b) => (
                <li key={b.id} className="flex items-center gap-3 rounded-xl bg-ink/5 p-3 animate-pop-in">
                  <BadgeIcon badge={b} />
                  <span>
                    <span className="block font-semibold">{b.name}</span>
                    <span className="text-sm muted">{b.description}</span>
                  </span>
                </li>
              ))}
            </ul>
            <Link href="/progress" className="mt-3 inline-block text-sm font-semibold underline">
              See all your badges
            </Link>
          </div>
        )}
      </section>
      <SignupCard />
    </>
  );
}

/** An encouraging headline for a score. Honest at every level: never praises a low score. */
export function scoreHeadline(percent: number): { title: string; note: string } {
  if (percent === 100) return { title: "Perfect score!", note: "Every answer right. Well done." };
  if (percent >= 80) return { title: "Excellent work!", note: "You know this part of the Bible well." };
  if (percent >= 60) return { title: "Well done!", note: "A solid result. A little more practice will lock it in." };
  if (percent >= 40) return { title: "Good effort", note: "Read the verses under the answers you missed, then try again." };
  return { title: "Keep going", note: "Every answer below shows its verse. Learning starts here." };
}

/** The score as a ring that fills to the percentage, with the count underneath. */
export function ScoreRing({ correct, total }: { correct: number; total: number }) {
  const percent = total ? Math.round((correct / total) * 100) : 0;
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative mx-auto h-36 w-36" role="img" aria-label={`${percent}%: ${correct} of ${total} correct`}>
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden>
        <circle cx="60" cy="60" r={r} fill="none" strokeWidth="10" className="stroke-ink/10" />
        <circle cx="60" cy="60" r={r} fill="none" strokeWidth="10" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - percent / 100)} className={`transition-[stroke-dashoffset] duration-1000 ${percent >= 80 ? "stroke-gold" : "stroke-royal"}`} />
      </svg>
      <span aria-hidden className="absolute inset-0 grid place-items-center">
        <span>
          <span className="block font-serif text-4xl font-bold leading-none">{percent}%</span>
          <span className="mt-1 block text-xs font-semibold muted">{correct} of {total}</span>
        </span>
      </span>
    </div>
  );
}

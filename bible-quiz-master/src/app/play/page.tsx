"use client";
import { Art } from "@/components/Art";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useProgress } from "@/components/ProgressProvider";
import { LEVELS } from "@/lib/adventure";
import { KNOWLEDGE, AUDIENCES } from "@/lib/progress";
import { DEFAULT_SETTINGS, settingsToQuery } from "@/lib/quiz";

function GameCard({ href, icon, title, body, meta, tone = "gold", cta }: { href: string; icon: string; title: string; body: string; meta?: string; tone?: "gold" | "royal"; cta: string }) {
  return (
    <Link href={href} className="card group flex flex-col gap-3 transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-center gap-3">
        <span aria-hidden className={`grid h-14 w-14 place-items-center rounded-2xl border-2 border-edge ${tone === "royal" ? "bg-royal-soft" : "bg-gold-soft"}`}><Art e={icon} className="h-9 w-9" /></span>
        <h2 className="text-xl font-bold">{title}</h2>
      </div>
      <p className="text-sm muted">{body}</p>
      {meta && <p className={`text-xs font-semibold ${tone === "royal" ? "text-royal-ink" : "text-gold-ink"}`}>{meta}</p>}
      <span className={`mt-auto ${tone === "royal" ? "btn-royal" : "btn-primary"} btn-sm self-start`}>{cta}</span>
    </Link>
  );
}

export default function PlayPage() {
  const router = useRouter();
  const { progress, ready } = useProgress();
  const k = progress.profile.knowledge;
  const passed = LEVELS.filter((l) => progress.adventure[String(l.id)]?.passedAt).length;
  const quick = () => router.push(`/quiz?${settingsToQuery({ ...DEFAULT_SETTINGS, difficulties: KNOWLEDGE[k].difficulties, count: 10, seed: Math.floor(Math.random() * 1e9) + 1 })}`);
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Play</h1>
          <p className="mt-1 muted">
            {ready && progress.profile.onboarded ? (
              <>Playing as {AUDIENCES[progress.profile.audience].toLowerCase()} at {KNOWLEDGE[k].label} level. <Link href="/settings" className="underline">Change</Link></>
            ) : (
              <>Games start at the right level once you <Link href="/start" className="font-semibold underline">set up in 20 seconds</Link>.</>
            )}
          </p>
        </div>
        <button onClick={quick} className="btn-gold">Quick Play: 10 questions</button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <GameCard href="/daily" icon="☀️" title="Daily Challenge" body="Ten new questions every day, the same for everyone. Keep your streak going." meta={ready ? `🔥 ${progress.streak.current}-day streak · best ${progress.streak.best}` : undefined} cta="Play today's" />
        <GameCard href="/leaderboard" icon="🥇" title="Weekly Leaderboard" tone="royal" body="One scored quiz a day. Add up your points and see your nickname on this week's board." cta="Join in" />
        <GameCard href="/adventure" icon="🧭" title="Bible Adventure" tone="royal" body="Eight levels from Creation to Revelation. Score 80% to unlock the next, with unlimited retries." meta={ready ? `${passed} of ${LEVELS.length} levels passed` : undefined} cta="Continue the journey" />
        <GameCard href="/ladder" icon="🪜" title="Jacob's Ladder" tone="royal" body="Climb 15 rungs of harder and harder questions. Four lifelines to help you up." meta={ready && progress.ladder.bestRung ? `Best: rung ${progress.ladder.bestRung} · ${progress.ladder.bestPoints.toLocaleString()} points` : undefined} cta="Start climbing" />
        <GameCard href="/speed" icon="⚡" title="Speed Challenge" body="How many can you get right in 30 seconds, a minute, or five minutes?" meta={ready && progress.speed["60"] ? `Best in 60 seconds: ${progress.speed["60"]}` : undefined} cta="Beat the clock" />
        <GameCard href="/family" icon="🏠" title="Family Bible Night" body="Teams take turns on one screen. Pick children's, mixed or adult questions." cta="Set up a game" />
        <GameCard href="/compete" icon="🏆" title="Live Competition" tone="royal" body="Host on a big screen; everyone answers on their own phone. Fastest right answers score most." cta="Host or join" />
      </div>

      <section className="card flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold">Challenge a friend</h2>
          <p className="text-sm muted">Finish any quiz, then tap “Challenge a friend”. They get the same questions and your score to beat.</p>
        </div>
        <button onClick={quick} className="btn-ghost shrink-0">Play a quiz to challenge with</button>
      </section>
    </div>
  );
}

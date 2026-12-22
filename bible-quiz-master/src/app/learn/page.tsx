"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useProgress } from "@/components/ProgressProvider";
import { BOOKS, CATEGORIES } from "@/lib/catalog";
import { KNOWLEDGE, topicInsights } from "@/lib/progress";
import { DEFAULT_SETTINGS, settingsToQuery } from "@/lib/quiz";
import type { QuizSettings } from "@/lib/types";

export default function LearnPage() {
  const router = useRouter();
  const { progress, ready } = useProgress();
  const insights = topicInsights(progress);
  const mastered = Object.values(progress.verses).filter((v) => v.mastered).length;
  const go = (patch: Partial<QuizSettings>) =>
    router.push(`/quiz?${settingsToQuery({ ...DEFAULT_SETTINGS, difficulties: KNOWLEDGE[progress.profile.knowledge].difficulties, count: 10, ...patch, seed: Math.floor(Math.random() * 1e9) + 1 })}`);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Learn</h1>
        <p className="mt-1 muted">Study at your own pace. Every answer shows the verse it comes from.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Link href="/verses" className="card group transition hover:shadow-md">
          <span aria-hidden className="text-3xl">📖</span>
          <h2 className="mt-2 text-xl font-bold group-hover:underline">Verse Master</h2>
          <p className="mt-1 text-sm muted">Memorize Scripture: fill the gap, put the verse in order, match it to its reference.</p>
          {ready && <p className="mt-2 text-xs font-semibold text-royal-ink">{mastered} verses mastered</p>}
        </Link>
        <Link href="/practice" className="card group transition hover:shadow-md">
          <span aria-hidden className="text-3xl">🧠</span>
          <h2 className="mt-2 text-xl font-bold group-hover:underline">Smart Practice</h2>
          <p className="mt-1 text-sm muted">Questions get harder after two right in a row and easier after two wrong, so you&apos;re always at the edge of what you know.</p>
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

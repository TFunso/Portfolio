"use client";
import { PremiumBadge } from "@/components/PremiumBadge";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useProgress } from "@/components/ProgressProvider";
import { useVerses } from "@/components/useVerses";

export default function VersesPage() {
  const { verses, locked, error } = useVerses();
  const { progress } = useProgress();
  const [theme, setTheme] = useState<string>("all");
  const themes = useMemo(() => [...new Set((verses ?? []).map((v) => v.theme))].sort(), [verses]);
  const mastered = (verses ?? []).filter((v) => progress.verses[v.ref]?.mastered).length;
  const next = (verses ?? []).find((v) => !progress.verses[v.ref]?.mastered);
  const shown = (verses ?? []).filter((v) => theme === "all" || v.theme === theme);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-royal-ink">Verse Master</p>
          <h1 className="mt-1 text-3xl font-bold">Hide God&apos;s word in your heart</h1>
          <p className="mt-2 max-w-2xl muted">Learn one verse at a time: read it, fill in missing words, put it in order, then name where it&apos;s found. Get every step right first time to master it.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {next && <Link href={`/verses/learn?ref=${encodeURIComponent(next.ref)}`} className="btn-royal">Learn {next.ref}</Link>}
          <Link href="/verses/quiz" className="btn-ghost">Verse quiz</Link>
        </div>
      </div>

      {error && <p className="text-bad">Could not load the verses. Check your connection.</p>}
      {verses && (
        <>
          <div className="card flex flex-wrap items-center justify-between gap-3 py-4">
            <p><strong>{mastered}</strong> of {verses.length} verses mastered</p>
            <div className="h-2.5 w-full max-w-xs overflow-hidden rounded-full bg-ink/10" aria-hidden>
              <div className="h-full bg-royal" style={{ width: `${(mastered / verses.length) * 100}%` }} />
            </div>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by theme">
            <button className={theme === "all" ? "chip-on" : "chip-off"} aria-pressed={theme === "all"} onClick={() => setTheme("all")}>All</button>
            {themes.map((t) => <button key={t} className={theme === t ? "chip-on" : "chip-off"} aria-pressed={theme === t} onClick={() => setTheme(t)}>{t}</button>)}
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {shown.map((v) => {
              const s = progress.verses[v.ref];
              return (
                <li key={v.ref}>
                  <Link href={`/verses/learn?ref=${encodeURIComponent(v.ref)}`} className="card block h-full p-4 transition hover:shadow-md">
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-bold">{v.ref}</span>
                      <span className="text-xs font-semibold">{s?.mastered ? <span className="text-ok">✓ Mastered</span> : s ? <span className="muted">Practised</span> : <span className="text-royal-ink">{v.theme}</span>}</span>
                    </span>
                    <span className="mt-1 line-clamp-2 block font-serif text-sm italic muted">{v.text}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {locked > 0 && (
            <p className="notice"><PremiumBadge /> {locked} more verses come with Premium. <Link href="/pricing" className="font-semibold underline">See plans</Link></p>
          )}
        </>
      )}
    </div>
  );
}

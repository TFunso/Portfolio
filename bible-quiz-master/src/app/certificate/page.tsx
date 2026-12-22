"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useProgress } from "@/components/ProgressProvider";
import { LEVELS, levelById } from "@/lib/adventure";

function Certificate() {
  const params = useSearchParams();
  const { progress: p, ready, updateProfile } = useProgress();
  const [name, setName] = useState("");
  if (!ready) return <p>Loading…</p>;

  const kind = params.get("kind");
  let title = "";
  let line = "";
  let earnedAt: string | undefined;
  if (kind === "adventure") {
    const level = levelById(Number(params.get("level")));
    earnedAt = level ? p.adventure[String(level.id)]?.passedAt : undefined;
    title = level ? `${level.title} Challenge` : "";
    line = level ? `for completing Level ${level.id} of the Bible Adventure, ${level.title} (${level.subtitle}), with a score of ${p.adventure[String(level.id)]?.best ?? 0}%` : "";
  } else if (kind === "journey") {
    const all = LEVELS.map((l) => p.adventure[String(l.id)]?.passedAt);
    earnedAt = all.every(Boolean) ? all.sort().at(-1) : undefined;
    title = "Bible Adventure: Genesis to Revelation";
    line = "for completing all eight levels of the Bible Adventure, from Creation to the Early Church";
  } else if (kind === "verses") {
    const count = Number(params.get("count")) === 30 ? 30 : 10;
    const mastered = Object.values(p.verses).filter((v) => v.mastered);
    earnedAt = mastered.length >= count ? mastered.map((v) => v.at).sort()[count - 1] : undefined;
    title = `${count} Memory Verses`;
    line = `for memorizing ${count} Bible verses in Verse Master`;
  } else if (kind === "ladder") {
    earnedAt = p.ladder.bestRung >= 15 ? p.badges["ladder-15"] : undefined;
    title = "Top of Jacob's Ladder";
    line = "for climbing all fifteen rungs of Jacob's Ladder";
  }

  if (!title || !earnedAt) {
    return (
      <div className="card mx-auto max-w-lg text-center">
        <h1 className="text-2xl font-bold">This certificate isn&apos;t earned yet</h1>
        <p className="mt-2 muted">Certificates unlock on this device when you complete the challenge.</p>
        <Link href="/progress" className="btn-primary mt-4">See your progress</Link>
      </div>
    );
  }

  const who = p.profile.name.trim();
  if (!who) {
    return (
      <form className="card mx-auto max-w-lg space-y-4" onSubmit={(e) => { e.preventDefault(); if (name.trim()) updateProfile({ name: name.trim() }); }}>
        <h1 className="text-2xl font-bold">Whose name goes on the certificate?</h1>
        <input className="field text-lg" autoFocus maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" />
        <button className="btn-gold w-full" disabled={!name.trim()}>Create certificate</button>
      </form>
    );
  }

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap justify-center gap-3">
        <button className="btn-gold" onClick={() => window.print()}>Print or save as PDF</button>
        <Link href="/progress" className="btn-ghost">Back to progress</Link>
      </div>
      <article className="mx-auto aspect-[1.414/1] w-full max-w-4xl bg-white p-3 text-[#14213D] shadow-lg print:shadow-none" aria-label="Certificate">
        <div className="flex h-full flex-col items-center justify-center rounded border-[6px] border-double border-[#D4A647] px-6 text-center sm:px-16">
          <p className="text-3xl" aria-hidden>✦</p>
          <p className="mt-2 text-xs font-semibold uppercase tracking-[0.3em] text-[#8A6614] sm:text-sm">Certificate of Achievement</p>
          <h1 className="mt-3 font-serif text-2xl font-bold sm:text-4xl">{title}</h1>
          <p className="mt-4 text-sm sm:mt-6 sm:text-base">This certifies that</p>
          <p className="mt-2 border-b-2 border-[#D4A647] px-6 pb-1 font-serif text-3xl italic sm:text-5xl">{who}</p>
          <p className="mt-4 max-w-xl text-sm sm:text-base">{line}.</p>
          <p className="mt-4 font-serif text-sm italic text-[#6046B8] sm:mt-6 sm:text-base">“Thy word have I hid in mine heart.” Psalm 119:11</p>
          <div className="mt-6 flex w-full max-w-md justify-between text-xs sm:mt-10 sm:text-sm">
            <span><span className="block border-t border-[#14213D]/40 pt-1">{new Date(earnedAt).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })}</span>Date</span>
            <span><span className="block border-t border-[#14213D]/40 pt-1 font-serif font-bold">Bible Quiz Master</span>Awarded by</span>
          </div>
          <p className="mt-4 text-[10px] text-[#14213D]/60">This certificate recognizes a personal achievement in the Bible Quiz Master app. It is not an academic or ministry qualification.</p>
        </div>
      </article>
    </div>
  );
}

export default function CertificatePage() {
  return (
    <Suspense fallback={<p>Loading…</p>}>
      <Certificate />
    </Suspense>
  );
}

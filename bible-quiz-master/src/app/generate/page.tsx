"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AGES, BOOKS, CATEGORIES, DIFFICULTIES, TYPES } from "@/lib/catalog";
import { DEFAULT_SETTINGS, QUIZ_LENGTHS, settingsToQuery } from "@/lib/quiz";
import type { QuizSettings } from "@/lib/types";

const TIME_LIMITS = [0, 5, 10, 15, 20, 30, 45, 60];

function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

function Chips<T extends string>({ items, selected, onChange, label }: { items: Record<T, string> | [T, string][]; selected: T[]; onChange: (v: T[]) => void; label: string }) {
  const entries = Array.isArray(items) ? items : (Object.entries(items) as [T, string][]);
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={selected.length === 0 ? "chip-on" : "chip-off"} aria-pressed={selected.length === 0} onClick={() => onChange([])}>
          All
        </button>
        {entries.map(([value, text]) => (
          <button type="button" key={value} className={selected.includes(value) ? "chip-on" : "chip-off"} aria-pressed={selected.includes(value)} onClick={() => onChange(toggle(selected, value))}>
            {text}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export default function GeneratePage() {
  const router = useRouter();
  const [s, setS] = useState<QuizSettings>(DEFAULT_SETTINGS);
  const [plan, setPlan] = useState<"free" | "premium">("free");
  const set = (patch: Partial<QuizSettings>) => setS((prev) => ({ ...prev, ...patch }));

  useEffect(() => {
    fetch("/api/me").then((r) => r.json()).then((e) => setPlan(e.plan)).catch(() => {});
  }, []);

  const maxQ = plan === "premium" ? 100 : 10;
  const books = BOOKS.filter((b) => s.testament === "all" || b.testament === s.testament);
  const go = (path: "/quiz" | "/print") => {
    const seed = Math.floor(Math.random() * 1_000_000_000) + 1;
    router.push(`${path}?${settingsToQuery({ ...s, books: s.books.filter((b) => books.some((x) => x.name === b)), seed })}`);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Quiz generator</h1>
        <p className="mt-2 text-navy/75">Choose what to ask. Questions come only from the checked question bank, never made up on the spot.</p>
        {plan === "free" && (
          <p className="mt-3 rounded-lg bg-gold-50 px-4 py-3 text-sm">
            Free plan: quizzes of up to 10 questions from the free sample. <a href="/unlock" className="font-semibold underline">Unlock the full bank</a> for up to 100 questions.
          </p>
        )}
      </div>

      <div className="card space-y-7">
        <fieldset>
          <legend className="label">Testament</legend>
          <div className="flex flex-wrap gap-2">
            {(["all", "OT", "NT"] as const).map((t) => (
              <button type="button" key={t} className={s.testament === t ? "chip-on" : "chip-off"} aria-pressed={s.testament === t} onClick={() => set({ testament: t })}>
                {t === "all" ? "Whole Bible" : t === "OT" ? "Old Testament" : "New Testament"}
              </button>
            ))}
          </div>
        </fieldset>

        <details className="group">
          <summary className="label cursor-pointer select-none">
            Books {s.books.length ? `(${s.books.length} selected)` : "(all)"} <span className="text-gold group-open:hidden">show</span>
          </summary>
          <Chips label="" items={books.map((b) => [b.name, b.name] as [string, string])} selected={s.books} onChange={(v) => set({ books: v })} />
        </details>

        <Chips label="Topics" items={CATEGORIES} selected={s.categories} onChange={(v) => set({ categories: v })} />
        <Chips label="Difficulty" items={DIFFICULTIES} selected={s.difficulties} onChange={(v) => set({ difficulties: v })} />
        <Chips label="Question types" items={TYPES} selected={s.types} onChange={(v) => set({ types: v })} />

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <label>
            <span className="label">Audience</span>
            <select className="w-full rounded-lg border border-navy/20 bg-white p-2.5" value={s.age} onChange={(e) => set({ age: e.target.value as QuizSettings["age"] })}>
              <option value="all">Everyone</option>
              {Object.entries(AGES).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
            </select>
          </label>
          <label>
            <span className="label">Questions</span>
            <select className="w-full rounded-lg border border-navy/20 bg-white p-2.5" value={Math.min(s.count, maxQ)} onChange={(e) => set({ count: Number(e.target.value) })}>
              {QUIZ_LENGTHS.filter((n) => n <= maxQ).map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <label>
            <span className="label">Time limit</span>
            <select className="w-full rounded-lg border border-navy/20 bg-white p-2.5" value={s.timeLimitMinutes} onChange={(e) => set({ timeLimitMinutes: Number(e.target.value) })}>
              {TIME_LIMITS.map((m) => <option key={m} value={m}>{m ? `${m} minutes` : "No limit"}</option>)}
            </select>
          </label>
          <label>
            <span className="label">Show answers</span>
            <select className="w-full rounded-lg border border-navy/20 bg-white p-2.5" value={s.feedback} onChange={(e) => set({ feedback: e.target.value as QuizSettings["feedback"] })}>
              <option value="immediate">After each question</option>
              <option value="end">At the end</option>
            </select>
          </label>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <button type="button" className="btn-primary" onClick={() => go("/quiz")}>Start quiz</button>
        <button type="button" className="btn-ghost" onClick={() => go("/print")}>Print quiz + answer sheet</button>
      </div>
    </div>
  );
}

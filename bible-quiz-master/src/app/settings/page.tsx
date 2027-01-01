"use client";
import { Art } from "@/components/Art";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useProgress } from "@/components/ProgressProvider";
import { AUDIENCES, GOAL_ORDER, GOALS, KNOWLEDGE, KNOWLEDGE_ORDER, newProgress, normalizeProgress, type Audience } from "@/lib/progress";
import { DEFAULT_DISPLAY, readDisplay, saveDisplay, type DisplaySettings } from "@/lib/settings";
import { play } from "@/lib/sound";

function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([v, text]) => (
          <button key={v} type="button" className={value === v ? "chip-on" : "chip-off"} aria-pressed={value === v} onClick={() => onChange(v)}>
            {text}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export default function SettingsPage() {
  const { progress, updateProfile, replace, me } = useProgress();
  const [d, setD] = useState<DisplaySettings>(DEFAULT_DISPLAY);
  const [confirmReset, setConfirmReset] = useState(false);
  const [importMsg, setImportMsg] = useState("");

  useEffect(() => setD(readDisplay()), []);
  const set = (patch: Partial<DisplaySettings>) => {
    const next = { ...d, ...patch };
    setD(next);
    saveDisplay(next);
    if (patch.sound) play("correct");
  };

  const exportData = () => {
    const blob = new Blob([JSON.stringify(progress, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `bible-quiz-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importData = async (file: File) => {
    try {
      replace(normalizeProgress(JSON.parse(await file.text())));
      setImportMsg("Progress restored.");
    } catch {
      setImportMsg("That file could not be read.");
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-3xl font-bold">Settings</h1>

      <section className="card space-y-6" aria-labelledby="display">
        <h2 id="display" className="text-xl font-bold">Display</h2>
        <Segmented label="Theme" value={d.theme} onChange={(theme) => set({ theme })} options={[["system", "Match device"], ["light", "Light"], ["dark", "Dark"]]} />
        <Segmented label="Text size" value={d.text} onChange={(text) => set({ text })} options={[["normal", "Standard"], ["large", "Large"]]} />
        <Segmented label="Animations" value={d.motion} onChange={(motion) => set({ motion })} options={[["system", "Match device"], ["reduce", "Reduce"], ["full", "Full"]]} />
        <Segmented label="Sound effects" value={d.sound ? "on" : "off"} onChange={(v) => set({ sound: v === "on" })} options={[["off", "Off"], ["on", "On"]]} />
      </section>

      <section className="card space-y-6" aria-labelledby="player">
        <h2 id="player" className="text-xl font-bold">Player</h2>
        <label className="block">
          <span className="label">Name for certificates and competitions</span>
          <input className="field" maxLength={40} value={progress.profile.name} onChange={(e) => updateProfile({ name: e.target.value })} placeholder="Your first name" />
        </label>
        <Segmented<Audience> label="Who's playing" value={progress.profile.audience} onChange={(audience) => updateProfile({ audience, onboarded: true })} options={Object.entries(AUDIENCES) as [Audience, string][]} />
        <fieldset>
          <legend className="label">Bible knowledge</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {KNOWLEDGE_ORDER.map((k) => (
              <button key={k} type="button" aria-pressed={progress.profile.knowledge === k} onClick={() => updateProfile({ knowledge: k, onboarded: true })} className={`rounded-xl border-2 px-4 py-3 text-left ${progress.profile.knowledge === k ? "border-royal bg-royal-soft" : "border-ink/15 bg-surface"}`}>
                <span className="block font-semibold">{KNOWLEDGE[k].label}</span>
                <span className="text-sm muted">{KNOWLEDGE[k].description}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset id="goal" className="scroll-mt-24">
          <legend className="label">Learning goal</legend>
          <p className="mb-2 text-sm muted">Used to suggest what to do next on the home page.</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {GOAL_ORDER.map((g) => (
              <button key={g} type="button" aria-pressed={progress.profile.goal === g} onClick={() => updateProfile({ goal: g, onboarded: true })} className={`rounded-xl border-2 px-4 py-3 text-left ${progress.profile.goal === g ? "border-royal bg-royal-soft" : "border-ink/15 bg-surface"}`}>
                <span className="block font-semibold"><Art e={GOALS[g].icon} className="mr-1 h-6 w-6 align-text-bottom" />{GOALS[g].label}</span>
                <span className="text-sm muted">{GOALS[g].description}</span>
              </button>
            ))}
          </div>
        </fieldset>
      </section>

      <section className="card space-y-4" aria-labelledby="data">
        <h2 id="data" className="text-xl font-bold">Your progress</h2>
        <p className="text-sm muted">
          {me?.user ? `Saved to your account (${me.user.email}) and this device.` : "Saved on this device only."}{" "}
          {me?.features.accounts && !me.user && (
            <Link href="/account" className="font-semibold underline">
              Create a free account
            </Link>
          )}
          {me?.features.accounts && !me.user && " to keep it on every device."}
        </p>
        <div className="flex flex-wrap gap-3">
          <button className="btn-ghost btn-sm" onClick={exportData}>Download a backup</button>
          <label className="btn-ghost btn-sm cursor-pointer">
            Restore from backup
            <input type="file" accept="application/json" className="sr-only" onChange={(e) => e.target.files?.[0] && importData(e.target.files[0])} />
          </label>
          {!confirmReset ? (
            <button className="btn-ghost btn-sm text-bad" onClick={() => setConfirmReset(true)}>Reset progress</button>
          ) : (
            <span className="flex items-center gap-2 text-sm">
              Erase XP, badges and streak on this device?
              <button className="btn-sm btn bg-bad text-white" onClick={() => { replace({ ...newProgress(), profile: progress.profile }); setConfirmReset(false); }}>Yes, reset</button>
              <button className="btn-ghost btn-sm" onClick={() => setConfirmReset(false)}>Cancel</button>
            </span>
          )}
        </div>
        {importMsg && <p role="status" className="text-sm">{importMsg}</p>}
      </section>
    </div>
  );
}

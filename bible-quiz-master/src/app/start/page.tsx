"use client";
import { Art } from "@/components/Art";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useProgress } from "@/components/ProgressProvider";
import { nextStep } from "@/lib/next-step";
import { AUDIENCES, GOAL_ORDER, GOALS, KNOWLEDGE, KNOWLEDGE_ORDER, type Audience, type Goal, type Knowledge } from "@/lib/progress";

const AUDIENCE_ICONS: Record<Audience, string> = { kids: "🧒", teens: "🧑", adults: "🧔", mixed: "👨‍👩‍👧" };

export default function StartPage() {
  const router = useRouter();
  const { progress, updateProfile } = useProgress();
  const [step, setStep] = useState(0);
  const [audience, setAudience] = useState<Audience>(progress.profile.audience);
  const [knowledge, setKnowledge] = useState<Knowledge>(progress.profile.knowledge);
  const [goal, setGoal] = useState<Goal | undefined>(progress.profile.goal);
  const [name, setName] = useState(progress.profile.name);

  const finish = () => {
    const profile = { ...progress.profile, audience, knowledge, goal, name: name.trim(), onboarded: true };
    updateProfile(profile);
    // Start where their goal points; without a goal, the games menu as before.
    router.push(goal ? nextStep({ ...progress, profile }, Math.floor(Math.random() * 1e9) + 1).href : "/play");
  };

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <p className="text-sm muted">Step {step + 1} of 4</p>
      {step === 0 && (
        <section className="space-y-4 animate-slide-up">
          <h1 className="text-3xl font-bold">Who&apos;s playing?</h1>
          <div className="grid grid-cols-2 gap-3">
            {(Object.keys(AUDIENCES) as Audience[]).map((a) => (
              <button key={a} type="button" aria-pressed={audience === a} onClick={() => setAudience(a)} className={`card flex flex-col items-center gap-2 py-6 ${audience === a ? "border-2 border-royal bg-royal-soft" : ""}`}>
                <Art e={AUDIENCE_ICONS[a]} className="h-14 w-14" />
                <span className="font-semibold">{AUDIENCES[a]}</span>
              </button>
            ))}
          </div>
          <button className="btn-primary w-full" onClick={() => setStep(1)}>Next</button>
        </section>
      )}
      {step === 1 && (
        <section className="space-y-4 animate-slide-up">
          <h1 className="text-3xl font-bold">How well do you know the Bible?</h1>
          <p className="muted">This sets where games start. Age doesn&apos;t decide it: a new believer can start as a beginner and a young Bible scholar can start as an expert. You can change it any time.</p>
          <div className="grid gap-2">
            {KNOWLEDGE_ORDER.map((k) => (
              <button key={k} type="button" aria-pressed={knowledge === k} onClick={() => setKnowledge(k)} className={`rounded-xl border-2 px-4 py-3 text-left ${knowledge === k ? "border-royal bg-royal-soft" : "border-ink/15 bg-surface"}`}>
                <span className="block font-semibold">{KNOWLEDGE[k].label}</span>
                <span className="text-sm muted">{KNOWLEDGE[k].description}</span>
              </button>
            ))}
          </div>
          <div className="flex gap-3">
            <button className="btn-ghost" onClick={() => setStep(0)}>Back</button>
            <button className="btn-primary flex-1" onClick={() => setStep(2)}>Next</button>
          </div>
        </section>
      )}
      {step === 2 && (
        <section className="space-y-4 animate-slide-up">
          <h1 className="text-3xl font-bold">What would you like to achieve?</h1>
          <p className="muted">We&apos;ll suggest what to play next based on this. You can change it any time in Settings.</p>
          <div className="grid gap-2">
            {GOAL_ORDER.map((g) => (
              <button key={g} type="button" aria-pressed={goal === g} onClick={() => setGoal(g)} className={`rounded-xl border-2 px-4 py-3 text-left ${goal === g ? "border-royal bg-royal-soft" : "border-ink/15 bg-surface"}`}>
                <span className="block font-semibold"><Art e={GOALS[g].icon} className="mr-1 h-6 w-6 align-text-bottom" />{GOALS[g].label}</span>
                <span className="text-sm muted">{GOALS[g].description}</span>
              </button>
            ))}
          </div>
          <div className="flex gap-3">
            <button className="btn-ghost" onClick={() => setStep(1)}>Back</button>
            <button className="btn-primary flex-1" onClick={() => setStep(3)}>{goal ? "Next" : "Skip"}</button>
          </div>
        </section>
      )}
      {step === 3 && (
        <section className="space-y-4 animate-slide-up">
          <h1 className="text-3xl font-bold">What should we call you?</h1>
          <p className="muted">Optional. Used on your certificates and when you play in a competition. It stays on this device unless you create an account.</p>
          <input className="field text-lg" autoFocus maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="First name or nickname" />
          {audience === "kids" && <p className="notice">For children, a first name or nickname is best. Please don&apos;t enter a full name.</p>}
          <div className="flex gap-3">
            <button className="btn-ghost" onClick={() => setStep(2)}>Back</button>
            <button className="btn-gold flex-1" onClick={finish}>Start playing</button>
          </div>
        </section>
      )}
    </div>
  );
}

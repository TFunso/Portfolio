"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useProgress } from "@/components/ProgressProvider";
import { QUESTION_COUNTS, SECONDS_CHOICES, normalizeCode } from "@/lib/compete/logic";
import { DIFFICULTIES } from "@/lib/catalog";
import type { Difficulty } from "@/lib/types";

export default function CompetePage() {
  const router = useRouter();
  const { me } = useProgress();
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("Bible Quiz Night");
  const [diffs, setDiffs] = useState<Difficulty[]>(["easy", "medium"]);
  const [testament, setTestament] = useState("all");
  const [count, setCount] = useState(10);
  const [seconds, setSeconds] = useState(20);
  const [useTeams, setUseTeams] = useState(false);
  const [teams, setTeams] = useState(["Lions", "Lambs"]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const host = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const r = await fetch("/api/compete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, difficulties: diffs, testament, count, seconds, teams: useTeams ? teams : [] }) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setError(d.error ?? "Could not create the game.");
    localStorage.setItem(`bqm-host-${d.code}`, d.hostToken);
    router.push(`/compete/host/${d.code}`);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Live competition</h1>
        <p className="mt-1 muted">Everyone plays on their own phone while the host shows questions on a big screen. Faster correct answers score more.</p>
      </div>

      <section className="card space-y-3" aria-labelledby="join">
        <h2 id="join" className="text-xl font-bold">Join a game</h2>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const c = normalizeCode(code); if (c.length === 6) router.push(`/compete/play/${c}`); }}>
          <label className="sr-only" htmlFor="code">Game code</label>
          <input id="code" className="field text-center font-mono text-2xl uppercase tracking-[0.3em]" placeholder="CODE" autoComplete="off" autoCapitalize="characters" maxLength={7} value={code} onChange={(e) => setCode(e.target.value)} />
          <button className="btn-gold" disabled={normalizeCode(code).length !== 6}>Join</button>
        </form>
      </section>

      <form className="card space-y-5" onSubmit={host} aria-labelledby="host">
        <h2 id="host" className="text-xl font-bold">Host a game</h2>
        <label className="block"><span className="label">Game title</span><input className="field" maxLength={60} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
        <fieldset>
          <legend className="label">Difficulty</legend>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(DIFFICULTIES) as Difficulty[]).map((d) => (
              <button type="button" key={d} aria-pressed={diffs.includes(d)} className={diffs.includes(d) ? "chip-on" : "chip-off"} onClick={() => setDiffs((x) => (x.includes(d) ? x.filter((y) => y !== d) : [...x, d]))}>{DIFFICULTIES[d]}</button>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-3">
          <label><span className="label">Testament</span><select className="field" value={testament} onChange={(e) => setTestament(e.target.value)}><option value="all">Whole Bible</option><option value="OT">Old Testament</option><option value="NT">New Testament</option></select></label>
          <label><span className="label">Questions</span><select className="field" value={count} onChange={(e) => setCount(Number(e.target.value))}>{QUESTION_COUNTS.map((n) => <option key={n}>{n}</option>)}</select></label>
          <label><span className="label">Seconds per question</span><select className="field" value={seconds} onChange={(e) => setSeconds(Number(e.target.value))}>{SECONDS_CHOICES.map((n) => <option key={n}>{n}</option>)}</select></label>
        </div>
        <fieldset className="space-y-2">
          <label className="flex items-center gap-3"><input type="checkbox" className="h-5 w-5" checked={useTeams} onChange={(e) => setUseTeams(e.target.checked)} /><span>Play in teams</span></label>
          {useTeams && (
            <div className="space-y-2">
              {teams.map((t, i) => (
                <div key={i} className="flex gap-2">
                  <label className="sr-only" htmlFor={`t${i}`}>Team {i + 1}</label>
                  <input id={`t${i}`} className="field" maxLength={24} value={t} onChange={(e) => setTeams((ts) => ts.map((x, j) => (j === i ? e.target.value : x)))} />
                  {teams.length > 2 && <button type="button" className="btn-ghost btn-sm" aria-label={`Remove ${t}`} onClick={() => setTeams((ts) => ts.filter((_, j) => j !== i))}>✕</button>}
                </div>
              ))}
              {teams.length < 6 && <button type="button" className="btn-ghost btn-sm" onClick={() => setTeams((ts) => [...ts, `Team ${ts.length + 1}`])}>+ Add a team</button>}
            </div>
          )}
        </fieldset>
        {me && !me.features.accounts && <p className="notice">Live competitions are coming soon to this site. Meanwhile, try <Link href="/family" className="font-semibold underline">Family Bible Night</Link>: teams take turns on one screen.</p>}
        {me && <p className="text-sm muted">Your plan allows up to <strong>{me.limits.maxPlayers}</strong> players{me.plan !== "church" && <> · <Link href="/pricing" className="underline">more with Church</Link></>}.{!me.paid && " Questions come from the free sample."}</p>}
        {error && <p className="text-bad" role="alert">{error}</p>}
        <button className="btn-royal w-full" disabled={busy || !diffs.length || (me ? !me.features.accounts : false)}>{busy ? "Creating…" : "Create game"}</button>
      </form>
    </div>
  );
}

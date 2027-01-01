"use client";
import { Art } from "@/components/Art";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Board, OPTION_SHAPES, OPTION_STYLES, act, useCompetition, useCountdown } from "@/components/compete";
import { useProgress } from "@/components/ProgressProvider";
import { play } from "@/lib/sound";

export default function PlayerScreen({ params }: { params: { code: string } }) {
  const code = params.code.toUpperCase();
  const key = `bqm-player-${code}`;
  const { progress } = useProgress();
  const [token, setToken] = useState<string | null | undefined>(undefined);
  useEffect(() => setToken(localStorage.getItem(key)), [key]);
  const { snap, error, refresh, fetchedAt } = useCompetition(code, token ?? null, 2000);
  const left = useCountdown(snap?.remainingMs ?? null, fetchedAt);
  const [name, setName] = useState("");
  const [team, setTeam] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [picked, setPicked] = useState<{ index: number; answer: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [heard, setHeard] = useState(-1);

  useEffect(() => { if (!name && progress.profile.name) setName(progress.profile.name); }, [progress.profile.name, name]);
  // Removed by the host, or the game was reset: forget the old token.
  useEffect(() => {
    if (token && snap?.forToken === token && snap.role === "viewer") { localStorage.removeItem(key); setToken(null); setMsg("You were removed from the game. You can join again."); }
  }, [snap, token, key]);
  useEffect(() => {
    if (snap?.state === "reveal" && snap.myAnswer && heard !== snap.index) { setHeard(snap.index); play(snap.myAnswer.correct ? "correct" : "wrong"); }
  }, [snap, heard]);

  const join = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const r = await act(code, { action: "join", name, team });
    setBusy(false);
    if (!r.ok || !r.token) return setMsg(r.error ?? "Could not join.");
    localStorage.setItem(key, r.token);
    setToken(r.token);
  };

  const answer = async (o: string) => {
    if (!snap || !token || picked?.index === snap.index) return;
    setPicked({ index: snap.index, answer: o });
    const r = await act(code, { action: "answer", t: token, index: snap.index, answer: o });
    if (!r.ok && r.status !== 409) setPicked(null);
    if (!r.ok) setMsg(r.error ?? null);
    refresh();
  };

  if (token === undefined) return <p>Loading…</p>;
  if (error?.status === 404) return <div className="card mx-auto max-w-md space-y-3"><p>{error.message}</p><Link href="/compete" className="btn-primary">Try another code</Link></div>;
  if (!snap) return <p>{error?.message ?? "Connecting…"}</p>;

  if (snap.role !== "player" || snap.forToken !== token) {
    if (snap.state === "finished") return <div className="card mx-auto max-w-md">This game has ended. <Link href="/compete" className="underline">Join another</Link></div>;
    return (
      <form className="card mx-auto max-w-md space-y-4" onSubmit={join}>
        <p className="eyebrow text-royal-ink">Joining {snap.code}</p>
        <h1 className="text-2xl font-bold">{snap.title}</h1>
        <label className="block"><span className="label">Your name</span><input className="field text-lg" autoFocus maxLength={24} value={name} onChange={(e) => setName(e.target.value)} placeholder="First name or nickname" /></label>
        {snap.teams.length > 0 && (
          <fieldset><legend className="label">Your team</legend>
            <div className="grid grid-cols-2 gap-2">{snap.teams.map((t) => <button type="button" key={t} aria-pressed={team === t} className={team === t ? "chip-on" : "chip-off"} onClick={() => setTeam(t)}>{t}</button>)}</div>
          </fieldset>
        )}
        {msg && <p className="text-bad" role="alert">{msg}</p>}
        <button className="btn-gold w-full text-lg" disabled={busy || !name.trim() || (snap.teams.length > 0 && !team)}>{busy ? "Joining…" : "Join game"}</button>
      </form>
    );
  }

  const me = snap.me!;
  const lockedIn = snap.myAnswer?.answer ?? (picked?.index === snap.index ? picked.answer : null);
  return (
    <div className="mx-auto max-w-lg space-y-5">
      {error && <p className="notice" role="status">{error.message}</p>}
      <div className="flex items-center justify-between text-sm">
        <span className="font-semibold">{me.name}{me.team && ` · ${me.team}`}</span>
        <span className="font-semibold tabular-nums">{me.score.toLocaleString()} pts</span>
      </div>

      {snap.state === "lobby" && (
        <div className="card space-y-3 text-center" role="status">
          <p><Art e="🙌" className="h-16 w-16" /></p>
          <p className="text-xl font-bold">You&apos;re in!</p>
          <p className="muted">Watch the big screen. The game starts soon.</p>
          <p className="text-sm muted">{snap.playerCount} player{snap.playerCount === 1 ? "" : "s"} here</p>
        </div>
      )}

      {snap.state === "question" && snap.question && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm muted">Question {snap.index + 1} of {snap.total}</span>
            <span className={`grid h-12 w-12 place-items-center rounded-full text-xl font-bold text-white ${left !== null && left <= 5 ? "bg-bad" : "bg-royal"}`}>{left}</span>
          </div>
          <p className="text-xl font-bold">{snap.question.question}</p>
          {lockedIn ? (
            <p className="card text-center text-lg" role="status">Answer locked in: <strong>{lockedIn}</strong><br /><span className="text-sm muted">Waiting for the others…</span></p>
          ) : (
            <div className="grid gap-3">
              {snap.question.options.map((o, i) => (
                <button key={o} onClick={() => answer(o)} disabled={left === 0} className={`flex min-h-16 items-center gap-3 rounded-2xl px-4 py-3 text-left text-lg font-semibold shadow ${OPTION_STYLES[i % 4]}`}>
                  <span aria-hidden>{OPTION_SHAPES[i % 4]}</span>{o}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {snap.state === "reveal" && (
        <div className="space-y-4" role="status">
          <div className={`card text-center ${snap.myAnswer?.correct ? "bg-ok-soft" : "bg-bad-soft"}`}>
            <p><Art e={snap.myAnswer?.correct ? "🎉" : snap.myAnswer ? "😮" : "⏰"} className="h-14 w-14" /></p>
            <p className="text-2xl font-bold">{snap.myAnswer?.correct ? `Correct! +${snap.myAnswer.points}` : snap.myAnswer ? "Not this time" : "Time's up"}</p>
            <p className="mt-1">Answer: <strong>{snap.reveal?.answer}</strong> <span className="text-sm muted">({snap.reveal?.reference})</span></p>
            {me.rank && <p className="mt-2 text-sm">You&apos;re <strong>#{me.rank}</strong> of {snap.playerCount}</p>}
          </div>
          <Board rows={snap.leaderboard} highlight={me.id} teams={snap.teamStandings} />
        </div>
      )}

      {snap.state === "finished" && (
        <div className="space-y-4 text-center">
          <p><Art e={me.rank === 1 ? "🏆" : me.rank && me.rank <= 3 ? "🏅" : "🙏"} className="h-16 w-16" /></p>
          <p className="text-2xl font-bold">You finished #{me.rank} with {me.score.toLocaleString()} points</p>
          <div className="text-left"><Board rows={snap.leaderboard} highlight={me.id} teams={snap.teamStandings} /></div>
          <Link href="/play" className="btn-gold">Keep playing</Link>
        </div>
      )}
      {msg && snap.state !== "lobby" && <p className="text-sm muted">{msg}</p>}
    </div>
  );
}

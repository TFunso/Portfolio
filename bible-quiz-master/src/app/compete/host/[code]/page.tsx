"use client";
import { Art } from "@/components/Art";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Confetti } from "@/components/Rewards";
import { Board, OPTION_SHAPES, OPTION_STYLES, act, useCompetition, useCountdown } from "@/components/compete";

export default function HostScreen({ params }: { params: { code: string } }) {
  const code = params.code.toUpperCase();
  const [token, setToken] = useState<string | null | undefined>(undefined);
  useEffect(() => setToken(localStorage.getItem(`bqm-host-${code}`)), [code]);
  const { snap, error, refresh, fetchedAt } = useCompetition(code, token ?? null, 1500);
  const left = useCountdown(snap?.remainingMs ?? null, fetchedAt);
  const [busy, setBusy] = useState(false);
  const autoRevealed = useRef(-1);

  const send = async (action: string, extra: Record<string, unknown> = {}) => {
    if (!token) return;
    setBusy(true);
    await act(code, { action, t: token, ...extra });
    await refresh();
    setBusy(false);
  };

  // Show the answer once time is up or everyone has answered.
  useEffect(() => {
    if (!snap || snap.state !== "question" || autoRevealed.current === snap.index) return;
    if (left === 0 || (snap.playerCount > 0 && snap.answered >= snap.playerCount)) {
      autoRevealed.current = snap.index;
      send("reveal");
    }
  }); // eslint-disable-line react-hooks/exhaustive-deps

  if (token === undefined) return <p>Loading…</p>;
  if (error?.status === 404) return <div className="card mx-auto max-w-lg">{error.message} <Link className="underline" href="/compete">Start a new game</Link></div>;
  if (!snap) return <p>{error?.message ?? "Loading…"}</p>;
  if (snap.role !== "host") return <div className="card mx-auto max-w-lg">This game was created on another device. Only that screen can run it. <Link className="underline" href={`/compete/play/${code}`}>Join as a player</Link></div>;

  const joinUrl = typeof window !== "undefined" ? `${location.host}/compete` : "/compete";
  return (
    <div className="space-y-6">
      {error && <p className="notice" role="status">{error.message}</p>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">{snap.title}</h1>
        <span className="text-sm muted">{snap.playerCount}/{snap.maxPlayers} players · code <strong className="font-mono">{snap.code}</strong></span>
      </div>

      {snap.state === "lobby" && (
        <section className="card space-y-6 text-center">
          <p className="text-lg">Join at <strong>{joinUrl}</strong> with code</p>
          <p className="font-mono text-6xl font-bold tracking-[0.25em] sm:text-8xl" aria-label={`Code ${snap.code.split("").join(" ")}`}>{snap.code}</p>
          <ul className="flex min-h-12 flex-wrap justify-center gap-2" aria-live="polite" aria-label="Players">
            {snap.names.map((p) => (
              <li key={p.id} className="flex items-center gap-1 rounded-full bg-royal-soft px-3 py-1 font-semibold text-royal-ink animate-pop-in">
                {p.name}{p.team && <span className="text-xs font-normal"> · {p.team}</span>}
                <button className="ml-1 rounded-full px-1 text-xs opacity-60 hover:opacity-100" aria-label={`Remove ${p.name}`} onClick={() => send("kick", { playerId: p.id })}>✕</button>
              </li>
            ))}
            {!snap.names.length && <li className="muted">Waiting for players…</li>}
          </ul>
          <button className="btn-gold px-10 text-xl" disabled={busy || !snap.playerCount} onClick={() => send("start")}>Start ({snap.total} questions)</button>
        </section>
      )}

      {(snap.state === "question" || snap.state === "reveal") && snap.question && (
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <span className="font-semibold">Question {snap.index + 1} of {snap.total}</span>
            {snap.state === "question" ? (
              <span className={`grid h-16 w-16 place-items-center rounded-full text-3xl font-bold ${left !== null && left <= 5 ? "bg-bad text-white" : "bg-royal text-white"}`} aria-live="off">{left}</span>
            ) : <span className="rounded-full bg-ok-soft px-3 py-1 font-semibold">Answer</span>}
          </div>
          <h2 className="card text-center font-serif text-2xl font-bold sm:text-4xl">{snap.question.question}</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {snap.question.options.map((o, i) => {
              const right = snap.reveal?.answer === o;
              return (
                <li key={o} className={`flex items-center justify-between gap-3 rounded-2xl p-4 text-lg font-semibold sm:text-2xl ${OPTION_STYLES[i % 4]} ${snap.reveal && !right ? "opacity-40" : ""}`}>
                  <span><span aria-hidden className="mr-3">{OPTION_SHAPES[i % 4]}</span>{o}</span>
                  {snap.reveal && <span className="tabular-nums">{right && "✓ "}{snap.reveal.counts[o] ?? 0}</span>}
                </li>
              );
            })}
          </ul>
          {snap.state === "question" ? (
            <div className="flex items-center justify-between">
              <span className="text-lg">{snap.answered} of {snap.playerCount} answered</span>
              <button className="btn-ghost" disabled={busy} onClick={() => send("reveal")}>Show answer</button>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              <div className="card space-y-2">
                <p className="font-semibold">{snap.reveal?.reference} (KJV)</p>
                <p className="verse">{snap.reveal?.verseText}</p>
              </div>
              <div className="space-y-3">
                <Board rows={snap.leaderboard} teams={snap.teamStandings} />
                <button className="btn-gold w-full text-lg" disabled={busy} onClick={() => send("next")}>{snap.index + 1 >= snap.total ? "Final results" : "Next question"}</button>
              </div>
            </div>
          )}
        </section>
      )}

      {snap.state === "finished" && (
        <section className="space-y-6 text-center">
          <Confetti fire />
          <h2 className="text-4xl font-bold">Final results</h2>
          <ol className="mx-auto grid max-w-2xl grid-cols-3 items-end gap-3" aria-label="Winners">
            {[1, 0, 2].map((i) => {
              const p = snap.leaderboard[i];
              const h = ["h-40", "h-28", "h-20"][i];
              return (
                <li key={i} className="flex flex-col items-center gap-2">
                  {p && <><Art e={["🥇", "🥈", "🥉"][i]} className="h-10 w-10" /><span className="font-bold">{p.name}</span><span className="text-sm">{p.score.toLocaleString()}</span></>}
                  <span className={`w-full rounded-t-xl ${h} ${p ? ["bg-gold", "bg-royal", "bg-ok"][i] : ""}`} />
                </li>
              );
            })}
          </ol>
          <div className="mx-auto max-w-xl text-left"><Board rows={snap.leaderboard} teams={snap.teamStandings} /></div>
          <Link href="/compete" className="btn-royal">New game</Link>
        </section>
      )}

      {snap.state !== "finished" && snap.state !== "lobby" && (
        <button className="text-sm underline muted" onClick={() => confirm("End the game now?") && send("end")}>End game</button>
      )}
    </div>
  );
}

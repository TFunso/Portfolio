"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export interface Snapshot {
  code: string; title: string; state: "lobby" | "question" | "reveal" | "finished"; index: number; total: number; seconds: number;
  teams: string[]; maxPlayers: number; playerCount: number; remainingMs: number | null; role: "host" | "player" | "viewer";
  me: { id: string; name: string; team: string | null; score: number; rank: number | null } | null;
  question: { id: string; reference: string; type: string; question: string; options: string[] } | null;
  answered: number;
  myAnswer: { answer: string; correct?: boolean; points?: number } | null;
  reveal: { answer: string; reference: string; verseText: string; counts: Record<string, number> } | null;
  names: { id: string; name: string; team: string | null }[];
  leaderboard: { id: string; name: string; team: string | null; score: number; rank: number }[];
  teamStandings: { name: string; members: number; total: number; average: number }[];
  /** The token this snapshot was fetched with (client-side only). */
  forToken: string | null;
}

export const OPTION_STYLES = ["bg-royal text-white", "bg-gold text-[#14213D]", "bg-ok text-white", "bg-bad text-white"];
export const OPTION_SHAPES = ["▲", "◆", "●", "■"];

/** Polls a competition. Returns the latest state, an error, and a refresh function. */
export function useCompetition(code: string, token: string | null, everyMs: number) {
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [error, setError] = useState<{ status: number; message: string } | null>(null);
  const [fetchedAt, setFetchedAt] = useState(0);
  const busy = useRef(false);
  const stopped = useRef(false);
  const refresh = useCallback(async () => {
    if (busy.current || stopped.current) return;
    busy.current = true;
    try {
      const r = await fetch(`/api/compete/${code}${token ? `?t=${encodeURIComponent(token)}` : ""}`, { cache: "no-store" });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        setError({ status: r.status, message: d.error ?? "Connection problem." });
        if (r.status === 404 || r.status === 503) stopped.current = true; // no such game, or not set up: stop asking
      }
      else {
        setError(null);
        setSnap({ ...(d as Snapshot), forToken: token });
        setFetchedAt(Date.now());
      }
    } catch {
      setError({ status: 0, message: "Reconnecting…" });
    } finally {
      busy.current = false;
    }
  }, [code, token]);
  useEffect(() => {
    refresh();
    const t = setInterval(refresh, everyMs);
    const onVisible = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onVisible);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", onVisible); };
  }, [refresh, everyMs]);
  return { snap, error, refresh, fetchedAt };
}

/** Seconds left, counting down smoothly between polls. */
export function useCountdown(remainingMs: number | null, fetchedAt: number): number | null {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (remainingMs == null) return;
    const t = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(t);
  }, [remainingMs]);
  if (remainingMs == null) return null;
  return Math.max(0, Math.ceil((remainingMs - (now - fetchedAt)) / 1000));
}

export async function act(code: string, body: Record<string, unknown>) {
  const r = await fetch(`/api/compete/${code}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, ...d } as { ok: boolean; status: number; error?: string; token?: string };
}

export function Board({ rows, highlight, teams }: { rows: Snapshot["leaderboard"]; highlight?: string; teams?: Snapshot["teamStandings"] }) {
  return (
    <div className="space-y-4">
      {teams && teams.length > 0 && (
        <ol className="grid gap-2 sm:grid-cols-2" aria-label="Teams">
          {teams.map((t, i) => (
            <li key={t.name} className="flex items-center justify-between rounded-xl bg-surface p-3 border border-ink/10">
              <span className="font-semibold">{i + 1}. {t.name} <span className="text-xs muted">({t.members})</span></span>
              <span className="font-bold">{t.average.toLocaleString()} <span className="text-xs font-normal muted">avg</span></span>
            </li>
          ))}
        </ol>
      )}
      <ol className="space-y-1" aria-label="Leaderboard">
        {rows.map((p) => (
          <li key={p.id} className={`flex items-center justify-between rounded-lg px-3 py-2 ${p.id === highlight ? "bg-gold-soft font-bold" : "bg-ink/5"}`}>
            <span><span className="mr-2 inline-block w-6 text-right font-bold">{p.rank}</span>{p.name}{p.team && <span className="ml-2 text-xs muted">{p.team}</span>}</span>
            <span className="font-semibold tabular-nums">{p.score.toLocaleString()}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

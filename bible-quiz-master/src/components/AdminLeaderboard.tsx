"use client";
import { useEffect, useState } from "react";

/** Nicknames showing on the Weekly Leaderboard, each with a Remove button. */
export function AdminLeaderboard() {
  const [players, setPlayers] = useState<{ id: string; name: string }[] | null>(null);
  const [removed, setRemoved] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetch("/api/leaderboard/admin", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setPlayers(d?.players ?? null));
  }, []);

  const toggle = async (id: string) => {
    const hidden = !removed[id];
    const r = await fetch("/api/leaderboard/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, hidden }) });
    if (r.ok) setRemoved({ ...removed, [id]: hidden });
  };

  if (!players) return null;
  return (
    <section className="card space-y-3">
      <h2 className="text-xl font-bold">Leaderboard names ({players.length})</h2>
      {players.length === 0 ? <p className="muted">Nobody has played this week or last.</p> : (
        <ul className="divide-y divide-ink/10">
          {players.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 py-2">
              <span className={removed[p.id] ? "muted line-through" : ""}>{p.name}</span>
              <button className="btn-ghost btn-sm" onClick={() => toggle(p.id)}>{removed[p.id] ? "Put back" : "Remove"}</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

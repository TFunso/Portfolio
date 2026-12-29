import "server-only";
import { randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { adminSupabase } from "../supabase/server";
import { nameKey } from "./logic";

export interface BoardPlayer { id: string; name: string; hidden: boolean }
export interface Play { answered: number; correct: number; score: number; shownAt: string | null }
export interface Standing { id: string; name: string; score: number; days: number; rank: number }
export interface Standings { rows: Standing[]; players: number }

export interface BoardStore {
  byToken(tokenHash: string): Promise<BoardPlayer | null>;
  byUser(userId: string): Promise<BoardPlayer | null>;
  add(name: string, tokenHash: string, userId: string | null): Promise<BoardPlayer | "name_taken">;
  /** Gives a signed-in player's record a new device secret. */
  setToken(id: string, tokenHash: string): Promise<void>;
  remove(id: string): Promise<void>;
  setHidden(id: string, hidden: boolean): Promise<void>;
  play(playerId: string, day: string): Promise<Play | null>;
  /** Creates today's play if needed and marks the open question as shown. A second call keeps the first time. */
  show(playerId: string, day: string, week: string, at: string): Promise<Play>;
  /** Scores question number `index`. False if that question was already answered. */
  answer(playerId: string, day: string, index: number, correct: boolean, points: number): Promise<boolean>;
  standings(week: string, limit: number): Promise<Standings>;
}

const toPlayer = (r: { id: string; name: string; hidden: boolean }): BoardPlayer => ({ id: r.id, name: r.name, hidden: r.hidden });
const COLS = "id, name, hidden";

function supabaseStore(db: SupabaseClient): BoardStore {
  const find = async (column: string, value: string) => {
    const { data, error } = await db.from("leaderboard_players").select(COLS).eq(column, value).maybeSingle();
    if (error) throw error;
    return data ? toPlayer(data) : null;
  };
  const play = async (playerId: string, day: string) => {
    const { data, error } = await db.from("leaderboard_plays").select("answered, correct, score, shown_at").eq("player_id", playerId).eq("day", day).maybeSingle();
    if (error) throw error;
    return data ? { answered: data.answered, correct: data.correct, score: data.score, shownAt: data.shown_at } : null;
  };
  return {
    byToken: (h) => find("token_hash", h),
    byUser: (id) => find("user_id", id),
    async add(name, tokenHash, userId) {
      const { data, error } = await db.from("leaderboard_players").insert({ name, name_key: nameKey(name), token_hash: tokenHash, user_id: userId }).select(COLS).single();
      if (error?.code === "23505") return "name_taken";
      if (error) throw error;
      return toPlayer(data);
    },
    async setToken(id, tokenHash) {
      const { error } = await db.from("leaderboard_players").update({ token_hash: tokenHash }).eq("id", id);
      if (error) throw error;
    },
    async remove(id) {
      const { error } = await db.from("leaderboard_players").delete().eq("id", id);
      if (error) throw error;
    },
    async setHidden(id, hidden) {
      const { error } = await db.from("leaderboard_players").update({ hidden }).eq("id", id);
      if (error) throw error;
    },
    play,
    async show(playerId, day, week, at) {
      const { error: insertError } = await db.from("leaderboard_plays").upsert({ player_id: playerId, day, week }, { onConflict: "player_id,day", ignoreDuplicates: true });
      if (insertError) throw insertError;
      const { error } = await db.from("leaderboard_plays").update({ shown_at: at }).eq("player_id", playerId).eq("day", day).is("shown_at", null);
      if (error) throw error;
      return (await play(playerId, day))!;
    },
    async answer(playerId, day, index, correct, points) {
      const cur = await play(playerId, day);
      if (!cur || cur.answered !== index) return false;
      // The `answered` filter makes this count once, even if two requests arrive together.
      const { data, error } = await db.from("leaderboard_plays")
        .update({ answered: index + 1, correct: cur.correct + (correct ? 1 : 0), score: cur.score + points, shown_at: null })
        .eq("player_id", playerId).eq("day", day).eq("answered", index).select("answered");
      if (error) throw error;
      return (data?.length ?? 0) > 0;
    },
    async standings(week, limit) {
      const { data, error } = await db.rpc("leaderboard_standings", { p_week: week, p_limit: limit });
      if (error) throw error;
      const rows = (data ?? []) as (Standing & { players: number })[];
      return {
        rows: rows.map((r) => ({ id: r.id, name: r.name, score: Number(r.score), days: Number(r.days), rank: Number(r.rank) })),
        players: rows.length ? Number(rows[0].players) : 0,
      };
    },
  };
}

// ------------------------------------------------------------------ in memory (local testing only)

interface MemPlayer extends BoardPlayer { tokenHash: string; userId: string | null }
interface Mem { players: Map<string, MemPlayer>; plays: Map<string, Play & { playerId: string; week: string }> }
const g = globalThis as unknown as { __bqmBoard?: Mem };

function memoryStore(): BoardStore {
  const m: Mem = (g.__bqmBoard ??= { players: new Map(), plays: new Map() });
  const find = (test: (p: MemPlayer) => boolean) => {
    const p = [...m.players.values()].find(test);
    return p ? toPlayer(p) : null;
  };
  return {
    async byToken(h) { return find((p) => p.tokenHash === h); },
    async byUser(id) { return find((p) => p.userId === id); },
    async add(name, tokenHash, userId) {
      if (find((p) => nameKey(p.name) === nameKey(name))) return "name_taken";
      const p = { id: randomBytes(8).toString("hex"), name, hidden: false, tokenHash, userId };
      m.players.set(p.id, p);
      return toPlayer(p);
    },
    async setToken(id, tokenHash) { const p = m.players.get(id); if (p) p.tokenHash = tokenHash; },
    async remove(id) {
      m.players.delete(id);
      for (const [k, v] of m.plays) if (v.playerId === id) m.plays.delete(k);
    },
    async setHidden(id, hidden) { const p = m.players.get(id); if (p) p.hidden = hidden; },
    async play(pid, day) { const p = m.plays.get(`${pid}|${day}`); return p ? { ...p } : null; },
    async show(pid, day, week, at) {
      const key = `${pid}|${day}`;
      const p = m.plays.get(key) ?? { playerId: pid, week, answered: 0, correct: 0, score: 0, shownAt: null };
      p.shownAt ??= at;
      m.plays.set(key, p);
      return { ...p };
    },
    async answer(pid, day, index, correct, points) {
      const p = m.plays.get(`${pid}|${day}`);
      if (!p || p.answered !== index) return false;
      Object.assign(p, { answered: index + 1, correct: p.correct + (correct ? 1 : 0), score: p.score + points, shownAt: null });
      return true;
    },
    async standings(week, limit) {
      const totals = new Map<string, Standing>();
      for (const play of m.plays.values()) {
        const p = m.players.get(play.playerId);
        if (play.week !== week || !p || p.hidden || !play.answered) continue;
        const t = totals.get(p.id) ?? { id: p.id, name: p.name, score: 0, days: 0, rank: 0 };
        t.score += play.score;
        t.days++;
        totals.set(p.id, t);
      }
      const sorted = [...totals.values()].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
      sorted.forEach((t, i) => { t.rank = i && t.score === sorted[i - 1].score ? sorted[i - 1].rank : i + 1; });
      return { rows: sorted.slice(0, limit), players: sorted.length };
    },
  };
}

/** The database store; an in-memory one when BQM_DEV_MEMORY_STORE=1 (local tests only); else null. */
export function boardStore(): BoardStore | null {
  const db = adminSupabase();
  if (db) return supabaseStore(db);
  if (process.env.BQM_DEV_MEMORY_STORE === "1" && process.env.VERCEL !== "1") return memoryStore();
  return null;
}

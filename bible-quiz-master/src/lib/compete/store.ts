import "server-only";
import { createHash, randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { adminSupabase } from "../supabase/server";
import type { CompState } from "./logic";

export interface Competition {
  id: string; code: string; hostTokenHash: string; title: string; questionIds: string[]; seed: number;
  seconds: number; maxPlayers: number; teams: string[]; state: CompState; currentIndex: number;
  questionStartedAt: string | null; version: number; expiresAt: string;
}
export interface Player { id: string; name: string; team: string | null; tokenHash: string; score: number }
export interface Answer { playerId: string; questionIndex: number; answer: string; correct: boolean; points: number; answeredMs: number }
export interface Assignment {
  id: string; code: string; ownerTokenHash: string; title: string; settings: Record<string, unknown>; questionIds: string[];
  seed: number; maxSubmissions: number; createdAt: string; closesAt: string | null; expiresAt: string;
}
export interface Submission { id: string; studentName: string; answers: Record<string, string>; correct: number; total: number; submittedAt: string }

export type NewCompetition = Pick<Competition, "code" | "hostTokenHash" | "title" | "questionIds" | "seed" | "seconds" | "maxPlayers" | "teams">;
export type NewAssignment = Pick<Assignment, "code" | "ownerTokenHash" | "title" | "settings" | "questionIds" | "seed" | "maxSubmissions" | "closesAt">;
type Transition = Pick<Competition, "state" | "currentIndex" | "questionStartedAt">;

export interface Store {
  createCompetition(c: NewCompetition): Promise<Competition | "code_taken">;
  competition(code: string): Promise<Competition | null>;
  /** Moves the game on only if nobody else did first (version check). */
  transition(c: Competition, next: Transition): Promise<boolean>;
  players(competitionId: string): Promise<Player[]>;
  player(competitionId: string, tokenHash: string): Promise<Player | null>;
  addPlayer(c: Competition, name: string, team: string | null, tokenHash: string): Promise<Player | "name_taken" | "full">;
  removePlayer(competitionId: string, playerId: string): Promise<void>;
  answer(competitionId: string, a: Answer): Promise<boolean>;
  answers(competitionId: string, index: number): Promise<Answer[]>;
  createAssignment(a: NewAssignment): Promise<Assignment | "code_taken">;
  assignment(code: string): Promise<Assignment | null>;
  submissions(assignmentId: string): Promise<Submission[]>;
  submit(a: Assignment, s: Omit<Submission, "id" | "submittedAt">): Promise<Submission | "full">;
  cleanup(): Promise<void>;
}

export const newToken = () => randomBytes(24).toString("base64url");
export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

// ------------------------------------------------------------------ Supabase

const toComp = (r: Record<string, any>): Competition => ({ // eslint-disable-line @typescript-eslint/no-explicit-any
  id: r.id, code: r.code, hostTokenHash: r.host_token_hash, title: r.title, questionIds: r.question_ids, seed: Number(r.seed),
  seconds: r.seconds_per_question, maxPlayers: r.max_players, teams: r.teams ?? [], state: r.state, currentIndex: r.current_index,
  questionStartedAt: r.question_started_at, version: r.version, expiresAt: r.expires_at,
});
const toAssign = (r: Record<string, any>): Assignment => ({ // eslint-disable-line @typescript-eslint/no-explicit-any
  id: r.id, code: r.code, ownerTokenHash: r.owner_token_hash, title: r.title, settings: r.settings, questionIds: r.question_ids,
  seed: Number(r.seed), maxSubmissions: r.max_submissions, createdAt: r.created_at, closesAt: r.closes_at, expiresAt: r.expires_at,
});

function supabaseStore(db: SupabaseClient): Store {
  return {
    async createCompetition(c) {
      const { data, error } = await db.from("competitions").insert({
        code: c.code, host_token_hash: c.hostTokenHash, title: c.title, question_ids: c.questionIds, seed: c.seed,
        seconds_per_question: c.seconds, max_players: c.maxPlayers, teams: c.teams,
      }).select().single();
      if (error?.code === "23505") return "code_taken";
      if (error) throw error;
      return toComp(data);
    },
    async competition(code) {
      const { data, error } = await db.from("competitions").select().eq("code", code).gt("expires_at", new Date().toISOString()).maybeSingle();
      if (error) throw error;
      return data ? toComp(data) : null;
    },
    async transition(c, n) {
      const { data, error } = await db.from("competitions")
        .update({ state: n.state, current_index: n.currentIndex, question_started_at: n.questionStartedAt, version: c.version + 1 })
        .eq("id", c.id).eq("version", c.version).select("id");
      if (error) throw error;
      return (data?.length ?? 0) > 0;
    },
    async players(id) {
      const { data, error } = await db.from("competition_players").select("id, name, team, token_hash, score").eq("competition_id", id).order("joined_at");
      if (error) throw error;
      return (data ?? []).map((p) => ({ id: p.id, name: p.name, team: p.team, tokenHash: p.token_hash, score: p.score }));
    },
    async player(id, tokenHash) {
      const { data: p, error } = await db.from("competition_players").select("id, name, team, token_hash, score").eq("competition_id", id).eq("token_hash", tokenHash).maybeSingle();
      if (error) throw error;
      return p ? { id: p.id, name: p.name, team: p.team, tokenHash: p.token_hash, score: p.score } : null;
    },
    async addPlayer(c, name, team, tokenHash) {
      const { count, error: countError } = await db.from("competition_players").select("*", { count: "exact", head: true }).eq("competition_id", c.id);
      if (countError) throw countError;
      if ((count ?? 0) >= c.maxPlayers) return "full";
      const { data, error } = await db.from("competition_players").insert({ competition_id: c.id, name, team, token_hash: tokenHash }).select("id, name, team, token_hash, score").single();
      if (error?.code === "23505") return "name_taken";
      if (error) throw error;
      return { id: data.id, name: data.name, team: data.team, tokenHash: data.token_hash, score: data.score };
    },
    async removePlayer(id, playerId) {
      await db.from("competition_players").delete().eq("competition_id", id).eq("id", playerId);
    },
    async answer(id, a) {
      const { data, error } = await db.rpc("record_competition_answer", {
        p_competition: id, p_player: a.playerId, p_index: a.questionIndex, p_answer: a.answer, p_correct: a.correct, p_points: a.points, p_ms: a.answeredMs,
      });
      if (error) throw error;
      return Boolean(data);
    },
    async answers(id, index) {
      const { data, error } = await db.from("competition_answers").select("player_id, question_index, answer, correct, points, answered_ms").eq("competition_id", id).eq("question_index", index);
      if (error) throw error;
      return (data ?? []).map((r) => ({ playerId: r.player_id, questionIndex: r.question_index, answer: r.answer, correct: r.correct, points: r.points, answeredMs: r.answered_ms }));
    },
    async createAssignment(a) {
      const { data, error } = await db.from("assignments").insert({
        code: a.code, owner_token_hash: a.ownerTokenHash, title: a.title, settings: a.settings, question_ids: a.questionIds, seed: a.seed,
        max_submissions: a.maxSubmissions, closes_at: a.closesAt,
      }).select().single();
      if (error?.code === "23505") return "code_taken";
      if (error) throw error;
      return toAssign(data);
    },
    async assignment(code) {
      const { data, error } = await db.from("assignments").select().eq("code", code).gt("expires_at", new Date().toISOString()).maybeSingle();
      if (error) throw error;
      return data ? toAssign(data) : null;
    },
    async submissions(id) {
      const { data, error } = await db.from("assignment_submissions").select().eq("assignment_id", id).order("submitted_at");
      if (error) throw error;
      return (data ?? []).map((s) => ({ id: s.id, studentName: s.student_name, answers: s.answers, correct: s.correct, total: s.total, submittedAt: s.submitted_at }));
    },
    async submit(a, s) {
      const { count, error: countError } = await db.from("assignment_submissions").select("*", { count: "exact", head: true }).eq("assignment_id", a.id);
      if (countError) throw countError;
      if ((count ?? 0) >= a.maxSubmissions) return "full";
      const { data, error } = await db.from("assignment_submissions").insert({ assignment_id: a.id, student_name: s.studentName, answers: s.answers, correct: s.correct, total: s.total }).select().single();
      if (error) throw error;
      return { id: data.id, studentName: data.student_name, answers: data.answers, correct: data.correct, total: data.total, submittedAt: data.submitted_at };
    },
    async cleanup() {
      const now = new Date().toISOString();
      await db.from("competitions").delete().lt("expires_at", now);
      await db.from("assignments").delete().lt("expires_at", now);
    },
  };
}

// ------------------------------------------------------------------ in memory (local testing only)

interface Mem {
  comps: Map<string, Competition>; players: Map<string, (Player & { joined: number })[]>; answers: Map<string, Answer[]>;
  assigns: Map<string, Assignment>; subs: Map<string, Submission[]>;
}
const g = globalThis as unknown as { __bqmMem?: Mem };

function memoryStore(): Store {
  const m: Mem = (g.__bqmMem ??= { comps: new Map(), players: new Map(), answers: new Map(), assigns: new Map(), subs: new Map() });
  const id = () => randomBytes(8).toString("hex");
  const live = (e: string) => new Date(e) > new Date();
  return {
    async createCompetition(c) {
      if ([...m.comps.values()].some((x) => x.code === c.code)) return "code_taken";
      const comp: Competition = { ...c, id: id(), state: "lobby", currentIndex: -1, questionStartedAt: null, version: 0, expiresAt: new Date(Date.now() + 7 * 86400_000).toISOString() };
      m.comps.set(comp.id, comp);
      m.players.set(comp.id, []);
      m.answers.set(comp.id, []);
      return { ...comp };
    },
    async competition(code) {
      const c = [...m.comps.values()].find((x) => x.code === code && live(x.expiresAt));
      return c ? { ...c } : null;
    },
    async transition(c, n) {
      const cur = m.comps.get(c.id);
      if (!cur || cur.version !== c.version) return false;
      m.comps.set(c.id, { ...cur, ...n, version: cur.version + 1 });
      return true;
    },
    async players(cid) { return (m.players.get(cid) ?? []).map((p) => ({ ...p })); },
    async player(cid, h) { const p = (m.players.get(cid) ?? []).find((x) => x.tokenHash === h); return p ? { ...p } : null; },
    async addPlayer(c, name, team, tokenHash) {
      const list = m.players.get(c.id) ?? [];
      if (list.length >= c.maxPlayers) return "full";
      if (list.some((p) => p.name === name)) return "name_taken";
      const p = { id: id(), name, team, tokenHash, score: 0, joined: Date.now() };
      list.push(p);
      return { ...p };
    },
    async removePlayer(cid, pid) { m.players.set(cid, (m.players.get(cid) ?? []).filter((p) => p.id !== pid)); },
    async answer(cid, a) {
      const list = m.answers.get(cid) ?? [];
      if (list.some((x) => x.playerId === a.playerId && x.questionIndex === a.questionIndex)) return false;
      list.push(a);
      const p = (m.players.get(cid) ?? []).find((x) => x.id === a.playerId);
      if (p) p.score += a.points;
      return true;
    },
    async answers(cid, index) { return (m.answers.get(cid) ?? []).filter((a) => a.questionIndex === index); },
    async createAssignment(a) {
      if ([...m.assigns.values()].some((x) => x.code === a.code)) return "code_taken";
      const as: Assignment = { ...a, id: id(), createdAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 90 * 86400_000).toISOString() };
      m.assigns.set(as.id, as);
      m.subs.set(as.id, []);
      return { ...as };
    },
    async assignment(code) { const a = [...m.assigns.values()].find((x) => x.code === code && live(x.expiresAt)); return a ? { ...a } : null; },
    async submissions(aid) { return [...(m.subs.get(aid) ?? [])]; },
    async submit(a, s) {
      const list = m.subs.get(a.id) ?? [];
      if (list.length >= a.maxSubmissions) return "full";
      const sub = { ...s, id: id(), submittedAt: new Date().toISOString() };
      list.push(sub);
      return sub;
    },
    async cleanup() {},
  };
}

/** The database store; an in-memory one when BQM_DEV_MEMORY_STORE=1 (local tests only); else null. */
export function store(): Store | null {
  const db = adminSupabase();
  if (db) return supabaseStore(db);
  if (process.env.BQM_DEV_MEMORY_STORE === "1" && process.env.VERCEL !== "1") return memoryStore();
  return null;
}

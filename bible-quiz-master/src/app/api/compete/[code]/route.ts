import type { NextRequest } from "next/server";
import { GRACE_MS, buildQuestions, cleanName, leaderboard, normalizeCode, pointsFor, publicQuestion, teamStandings } from "@/lib/compete/logic";
import { hashToken, newToken, store, type Competition, type Player, type Store } from "@/lib/compete/store";
import { clientIp, fail, json, limiter, readJson, sameOrigin } from "@/lib/http";
import { isCorrect } from "@/lib/quiz";
import { bank } from "@/lib/server-bank";

export const dynamic = "force-dynamic";

const byId = new Map(bank.map((q) => [q.id, q]));
// High because a whole church or classroom often shares one Wi-Fi address.
const joinLimited = limiter(500, 10 * 60_000);
const questionsOf = (c: Competition) => buildQuestions(byId, c.questionIds, c.seed);
const elapsedMs = (c: Competition) => (c.questionStartedAt ? Date.now() - new Date(c.questionStartedAt).getTime() : 0);

/** A question whose time is up moves to the reveal, whoever asks first (so a slow host screen can't stall the game). */
async function settle(s: Store, c: Competition): Promise<Competition> {
  if (c.state === "question" && elapsedMs(c) > c.seconds * 1000 + GRACE_MS) {
    await s.transition(c, { state: "reveal", currentIndex: c.currentIndex, questionStartedAt: c.questionStartedAt });
    return (await s.competition(c.code)) ?? c;
  }
  return c;
}

async function load(code: string) {
  const s = store();
  if (!s) return { error: fail("Live competitions aren't set up on this site yet.", 503) } as const;
  const c = await s.competition(normalizeCode(code));
  if (!c) return { error: fail("No game with that code. Check the code on the host's screen.", 404) } as const;
  return { s, c: await settle(s, c) } as const;
}

/** Game state for the host screen, a player, or someone about to join. Polled every ~2 seconds. */
export async function GET(req: NextRequest, { params }: { params: { code: string } }) {
  const r = await load(params.code);
  if ("error" in r) return r.error;
  const { s, c } = r;
  const token = req.nextUrl.searchParams.get("t") ?? "";
  const hash = token ? hashToken(token) : "";
  const isHost = hash === c.hostTokenHash;
  const players = await s.players(c.id);
  const me: Player | undefined = hash && !isHost ? players.find((p) => p.tokenHash === hash) : undefined;
  const role = isHost ? "host" : me ? "player" : "viewer";

  const qs = questionsOf(c);
  const q = c.currentIndex >= 0 ? qs[c.currentIndex] : undefined;
  const open = c.state === "question" || c.state === "reveal";
  const showAnswer = c.state === "reveal" || (c.state === "finished" && !!q);
  const answers = q && (role !== "viewer") ? await s.answers(c.id, c.currentIndex) : [];
  const mine = me ? answers.find((a) => a.playerId === me.id) : undefined;
  const board = leaderboard(players.map(({ id, name, team, score }) => ({ id, name, team, score })));
  const showBoard = c.state === "reveal" || c.state === "finished" || isHost;

  return json({
    code: c.code,
    title: c.title,
    state: c.state,
    index: c.currentIndex,
    total: qs.length,
    seconds: c.seconds,
    teams: c.teams,
    maxPlayers: c.maxPlayers,
    playerCount: players.length,
    remainingMs: c.state === "question" ? Math.max(0, c.seconds * 1000 - elapsedMs(c)) : null,
    role,
    me: me ? { id: me.id, name: me.name, team: me.team, score: me.score, rank: board.find((p) => p.id === me.id)?.rank ?? null } : null,
    question: q && open ? publicQuestion(q) : null,
    answered: answers.length,
    myAnswer: mine ? { answer: mine.answer, ...(showAnswer ? { correct: mine.correct, points: mine.points } : {}) } : null,
    reveal: q && showAnswer ? {
      answer: q.answer, reference: q.reference, verseText: q.verseText,
      counts: Object.fromEntries(q.options.map((o) => [o, answers.filter((a) => a.answer === o).length])),
    } : null,
    names: c.state === "lobby" || isHost ? players.map((p) => ({ id: p.id, name: p.name, team: p.team })) : [],
    leaderboard: showBoard ? board.slice(0, isHost && c.state !== "lobby" ? 10 : 5).map(({ id, name, team, score, rank }) => ({ id, name, team, score, rank })) : [],
    teamStandings: c.teams.length && showBoard ? teamStandings(board, c.teams) : [],
  });
}

/** join · answer · host controls (start, next, reveal, end, kick). */
export async function POST(req: NextRequest, { params }: { params: { code: string } }) {
  if (!sameOrigin(req)) return fail("Bad origin.", 403);
  const body = await readJson<Record<string, unknown>>(req, 4000);
  if (!body) return fail("Invalid request.", 400);
  const r = await load(params.code);
  if ("error" in r) return r.error;
  const { s, c } = r;

  if (body.action === "join") {
    if (joinLimited(clientIp(req))) return fail("Too many attempts. Wait a moment.", 429);
    if (c.state === "finished") return fail("This game has ended.", 410);
    const name = cleanName(body.name);
    if (name.length < 1) return fail("Type a name to join.", 400);
    const team = c.teams.length ? (c.teams.includes(String(body.team)) ? String(body.team) : null) : null;
    if (c.teams.length && !team) return fail("Pick a team.", 400);
    const token = newToken();
    const p = await s.addPlayer(c, name, team, hashToken(token));
    if (p === "full") return fail(`This game is full (${c.maxPlayers} players).`, 409);
    if (p === "name_taken") return fail("Someone already has that name. Try another.", 409);
    return json({ token, player: { id: p.id, name: p.name, team: p.team } });
  }

  const token = typeof body.t === "string" ? body.t : "";
  if (!token) return fail("Missing token.", 401);
  const hash = hashToken(token);

  if (body.action === "answer") {
    const me = await s.player(c.id, hash);
    if (!me) return fail("You're not in this game. Join again.", 401);
    if (c.state !== "question" || body.index !== c.currentIndex) return fail("Too late: that question has closed.", 409);
    const q = questionsOf(c)[c.currentIndex];
    const answer = typeof body.answer === "string" ? body.answer.slice(0, 200) : "";
    if (!q || !q.options.includes(answer)) return fail("Pick one of the options.", 400);
    const ms = elapsedMs(c);
    const correct = isCorrect(q, answer);
    const ok = await s.answer(c.id, { playerId: me.id, questionIndex: c.currentIndex, answer, correct, points: pointsFor(correct, ms, c.seconds), answeredMs: ms });
    return ok ? json({ ok: true }) : fail("You've already answered.", 409);
  }

  if (hash !== c.hostTokenHash) return fail("Only the host can do that.", 403);
  if (c.state === "finished" && body.action !== "kick") return json({ ok: true, moved: false });
  const total = c.questionIds.length;
  const now = new Date().toISOString();
  let moved = true;
  switch (body.action) {
    case "start":
    case "next": {
      const next = c.state === "lobby" ? 0 : c.currentIndex + 1;
      if (body.action === "start" && c.state !== "lobby") return json({ ok: true });
      moved = next >= total
        ? await s.transition(c, { state: "finished", currentIndex: c.currentIndex, questionStartedAt: c.questionStartedAt })
        : await s.transition(c, { state: "question", currentIndex: next, questionStartedAt: now });
      break;
    }
    case "reveal":
      if (c.state === "question") moved = await s.transition(c, { state: "reveal", currentIndex: c.currentIndex, questionStartedAt: c.questionStartedAt });
      break;
    case "end":
      moved = await s.transition(c, { state: "finished", currentIndex: c.currentIndex, questionStartedAt: c.questionStartedAt });
      break;
    case "kick":
      if (typeof body.playerId === "string") await s.removePlayer(c.id, body.playerId);
      break;
    default:
      return fail("Unknown action.", 400);
  }
  return json({ ok: true, moved });
}

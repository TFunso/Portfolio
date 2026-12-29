import { createHash } from "node:crypto";
import type { NextRequest } from "next/server";
import { inFreeSample } from "@/lib/access";
import { GRACE_MS, pointsFor, publicQuestion } from "@/lib/compete/logic";
import { hashToken, newToken } from "@/lib/compete/store";
import { groupSet } from "@/lib/games";
import { clientIp, fail, json, limiter, readJson, sameOrigin } from "@/lib/http";
import { BOARD_SIZE, QUESTIONS_PER_DAY, SECONDS_PER_QUESTION, addDays, boardDay, checkNickname, weekOf } from "@/lib/leaderboard/logic";
import { boardStore, type BoardPlayer, type BoardStore } from "@/lib/leaderboard/store";
import { isCorrect } from "@/lib/quiz";
import { bank, minStatus } from "@/lib/server-bank";
import { currentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

// High because a whole church or classroom often shares one Wi-Fi address.
const joinLimited = limiter(100, 60 * 60_000);
const free = bank.filter(inFreeSample);
const OFF = "The leaderboard isn't set up on this site yet.";

/** Today's questions: the same for everyone. The server secret keeps the set from being worked out early. */
function questionsFor(day: string) {
  const secret = process.env.ACCESS_CODE_SECRET ?? "";
  const seed = createHash("sha256").update(`leaderboard|${day}|${secret}`).digest().readUInt32BE(0);
  return groupSet(free, ["easy", "medium", "hard"], QUESTIONS_PER_DAY, seed, minStatus())
    // groupSet fills from each difficulty in turn; mix them so the day doesn't start with all the easy ones.
    .sort((a, b) => createHash("sha256").update(`${seed}|${a.id}`).digest("hex").localeCompare(createHash("sha256").update(`${seed}|${b.id}`).digest("hex")));
}

/** The player this device (or signed-in account) belongs to. */
async function whoIs(req: NextRequest, s: BoardStore): Promise<BoardPlayer | null> {
  const token = req.headers.get("x-leaderboard-token");
  return token ? s.byToken(hashToken(token)) : null;
}

async function snapshot(s: BoardStore, me: BoardPlayer | null) {
  const day = boardDay(new Date());
  const week = weekOf(day);
  const [all, last] = await Promise.all([s.standings(week, 1000), s.standings(addDays(week, -7), 5)]);
  const total = questionsFor(day).length;
  const play = me ? await s.play(me.id, day) : null;
  const mine = me ? all.rows.find((r) => r.id === me.id) : undefined;
  const pub = (r: { id: string; name: string; score: number; days: number; rank: number }) => ({ name: r.name, score: r.score, days: r.days, rank: r.rank, you: r.id === me?.id });
  return {
    day,
    week,
    weekEnds: addDays(week, 6),
    total,
    seconds: SECONDS_PER_QUESTION,
    players: all.players,
    board: all.rows.slice(0, BOARD_SIZE).map(pub),
    champions: last.rows.filter((r) => r.rank === 1).map(pub),
    me: me ? {
      name: me.name,
      hidden: me.hidden,
      rank: mine?.rank ?? null,
      score: mine?.score ?? 0,
      days: mine?.days ?? 0,
      today: { answered: play?.answered ?? 0, correct: play?.correct ?? 0, score: play?.score ?? 0, done: (play?.answered ?? 0) >= total },
    } : null,
  };
}

export async function GET(req: NextRequest) {
  const s = boardStore();
  if (!s) return fail(OFF, 503);
  try {
    return json(await snapshot(s, await whoIs(req, s)));
  } catch (e) {
    console.error("leaderboard", e);
    return fail(OFF, 503);
  }
}

/** join · restore (signed-in player on a new device) · question · answer · leave. */
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return fail("Bad origin.", 403);
  const s = boardStore();
  if (!s) return fail(OFF, 503);
  const body = await readJson<Record<string, unknown>>(req, 2000);
  if (!body) return fail("Invalid request.", 400);

  try {
    if (body.action === "join") {
      if (joinLimited(clientIp(req))) return fail("Too many new players from here. Try again later.", 429);
      const checked = checkNickname(body.name);
      if ("error" in checked) return fail(checked.error, 400);
      const user = await currentUser().catch(() => null);
      const linked = user ? await s.byUser(user.id) : null;
      const token = newToken();
      const p = await s.add(checked.name, hashToken(token), linked ? null : user?.id ?? null);
      if (p === "name_taken") return fail("Someone already has that nickname. Try another.", 409);
      return json({ token, name: p.name });
    }

    if (body.action === "restore") {
      const user = await currentUser().catch(() => null);
      const p = user ? await s.byUser(user.id) : null;
      if (!p) return json({ token: null });
      const token = newToken();
      await s.setToken(p.id, hashToken(token));
      return json({ token, name: p.name });
    }

    const me = await whoIs(req, s);
    if (!me) return fail("Join with a nickname first.", 401);

    if (body.action === "leave") {
      // A name an admin removed stays on record, so it can't simply be taken again.
      if (!me.hidden) await s.remove(me.id);
      return json({ ok: true });
    }
    if (me.hidden) return fail("This nickname was removed from the leaderboard. Contact us if you think that's a mistake.", 403);

    const day = boardDay(new Date());
    const qs = questionsFor(day);
    const limit = SECONDS_PER_QUESTION * 1000;

    if (body.action === "question") {
      const before = await s.play(me.id, day);
      if ((before?.answered ?? 0) >= qs.length) return fail("You've played today's quiz. Come back tomorrow.", 409);
      const play = await s.show(me.id, day, weekOf(day), new Date().toISOString());
      const elapsed = Date.now() - new Date(play.shownAt!).getTime();
      return json({ day, index: play.answered, total: qs.length, question: publicQuestion(qs[play.answered]), remainingMs: Math.max(0, limit - elapsed) });
    }

    if (body.action === "answer") {
      if (body.day !== day) return fail("A new day's quiz has started.", 409);
      const play = await s.play(me.id, day);
      if (!play?.shownAt || body.index !== play.answered) return fail("That question has already been answered.", 409);
      const q = qs[play.answered];
      const answer = typeof body.answer === "string" ? body.answer.slice(0, 200) : "";
      const ms = Date.now() - new Date(play.shownAt).getTime();
      const correct = ms <= limit + GRACE_MS && q.options.includes(answer) && isCorrect(q, answer);
      const points = pointsFor(correct, ms, SECONDS_PER_QUESTION);
      if (!(await s.answer(me.id, day, play.answered, correct, points))) return fail("That question has already been answered.", 409);
      return json({
        correct,
        points,
        answer: q.answer,
        reference: q.reference,
        verseText: q.verseText,
        score: play.score + points,
        done: play.answered + 1 >= qs.length,
      });
    }

    return fail("Unknown action.", 400);
  } catch (e) {
    console.error("leaderboard", e);
    return fail("Something went wrong. Try again.", 500);
  }
}

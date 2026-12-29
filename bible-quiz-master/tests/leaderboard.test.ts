import { NextRequest } from "next/server";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { addDays, boardDay, checkNickname, weekOf } from "../src/lib/leaderboard/logic";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: () => ({ get: () => undefined, getAll: () => [] }) }));

describe("leaderboard rules", () => {
  it("uses the Pacific day and Monday weeks", () => {
    expect(boardDay(new Date("2027-01-04T07:59:00Z"))).toBe("2027-01-03");
    expect(boardDay(new Date("2027-01-04T08:01:00Z"))).toBe("2027-01-04");
    expect(weekOf("2027-01-03")).toBe("2026-12-28");
    expect(weekOf("2027-01-04")).toBe("2027-01-04");
    expect(addDays("2027-01-04", -7)).toBe("2026-12-28");
  });
  it("accepts ordinary nicknames and refuses unfit ones", () => {
    for (const ok of ["Grace", "David T.", "Cassandra", "Dickson", "Hellen", "Sister Joy 7"]) expect(checkNickname(ok)).toHaveProperty("name");
    for (const bad of ["a", "1234", "sh1t", "f.u.c.k", "Sexy Joe", "call 08012345678", "mysite.com", "admin"]) expect(checkNickname(bad)).toHaveProperty("error");
  });
});

describe("leaderboard game", () => {
  let api: typeof import("../src/app/api/leaderboard/route");
  beforeAll(async () => {
    process.env.BQM_DEV_MEMORY_STORE = "1";
    delete process.env.VERCEL;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    api = await import("../src/app/api/leaderboard/route");
  });

  const post = async (body: object, token?: string) => {
    const r = await api.POST(new NextRequest("http://localhost/api/leaderboard", { method: "POST", body: JSON.stringify(body), headers: token ? { "x-leaderboard-token": token } : {} }));
    return { status: r.status, ...(await r.json()) };
  };
  const get = async (token?: string) => (await api.GET(new NextRequest("http://localhost/api/leaderboard", { headers: token ? { "x-leaderboard-token": token } : {} }))).json();

  it("scores one quiz a day, once per question, without giving answers away", async () => {
    const { token } = await post({ action: "join", name: "Grace" });
    expect((await post({ action: "join", name: "grace" })).status).toBe(409);
    let total = 0;
    for (let i = 0; i < 10; i++) {
      const q = await post({ action: "question" }, token);
      expect(q.index).toBe(i);
      expect(q.question).not.toHaveProperty("answer");
      const a = await post({ action: "answer", day: q.day, index: i, answer: q.question.options[0] }, token);
      expect(a.points > 0).toBe(a.correct);
      expect((await post({ action: "answer", day: q.day, index: i, answer: a.answer }, token)).status).toBe(409);
      total += a.points;
    }
    expect((await post({ action: "question" }, token)).status).toBe(409);
    const s = await get(token);
    expect(s.me.today).toMatchObject({ done: true, score: total });
    expect(s.board).toEqual([expect.objectContaining({ name: "Grace", score: total, days: 1, rank: 1, you: true })]);
    expect(JSON.stringify(s)).not.toContain(token);
  });

  it("gives no points after the time limit", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2027-01-05T20:00:00Z"));
    const { token } = await post({ action: "join", name: "Slow Sam" });
    const q = await post({ action: "question" }, token);
    vi.setSystemTime(new Date("2027-01-05T20:01:00Z"));
    expect((await post({ action: "question" }, token)).remainingMs).toBe(0);
    let right = 0;
    for (const o of q.question.options.slice(0, 1)) right += (await post({ action: "answer", day: q.day, index: 0, answer: o }, token)).points;
    expect(right).toBe(0);
    vi.useRealTimers();
  });

  it("lets a player remove their name", async () => {
    const { token } = await post({ action: "join", name: "Leaving Lee" });
    await post({ action: "leave" }, token);
    expect((await get(token)).me).toBeNull();
    expect((await post({ action: "question" }, token)).status).toBe(401);
  });
});

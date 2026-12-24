import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const calls: unknown[][] = [];
let user: { id: string; email: string } | null = null;
let updated: { id: string }[] = [];
const chain = () => {
  const c = { update: (v: unknown) => (calls.push(["update", v]), c), eq: () => c, is: () => c, gte: () => c, select: () => Promise.resolve({ data: updated }), insert: (v: unknown) => (calls.push(["insert", v]), Promise.resolve({ error: null })) };
  return c;
};
vi.mock("@/lib/supabase/server", () => ({
  adminSupabase: () => ({ from: () => chain(), rpc: (name: string, args: unknown) => (calls.push([name, args]), Promise.resolve({ error: null })) }),
  currentUser: () => Promise.resolve(user),
}));

const post = (path: string, body: object, headers: Record<string, string> = {}) =>
  new NextRequest(`https://q.example${path}`, { method: "POST", headers: { host: "q.example", ...headers }, body: JSON.stringify(body) });

afterEach(() => { calls.length = 0; user = null; updated = []; vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("POST /api/subscribe", () => {
  const configure = () => { vi.stubEnv("BREVO_API_KEY", "test-key"); vi.stubEnv("BREVO_LIST_ID", "3"); vi.stubEnv("BREVO_DOI_TEMPLATE_ID", "7"); };
  const brevo = (status = 201) => {
    const f = vi.fn((_url: string, _init: RequestInit) => Promise.resolve(new Response("{}", { status })));
    vi.stubGlobal("fetch", f);
    return f;
  };

  it("is off until Brevo is set up", async () => {
    const { POST } = await import("@/app/api/subscribe/route");
    expect((await POST(post("/api/subscribe", { email: "a@example.com", consent: true }))).status).toBe(503);
  });

  it("needs consent and a real address, ignores bots, then asks Brevo to confirm by email", async () => {
    configure();
    const f = brevo();
    const { POST } = await import("@/app/api/subscribe/route");
    expect((await POST(post("/api/subscribe", { email: "a@example.com" }))).status).toBe(400);
    expect((await POST(post("/api/subscribe", { email: "nope", consent: true }))).status).toBe(400);
    expect((await POST(post("/api/subscribe", { email: "a@example.com", consent: true, website: "x" }))).status).toBe(200);
    expect((await POST(post("/api/subscribe", { email: "a@example.com", consent: true }, { origin: "https://evil.example" }))).status).toBe(403);
    expect(f).not.toHaveBeenCalled();
    expect((await POST(post("/api/subscribe", { email: "A@Example.com", consent: true }))).status).toBe(200);
    expect(f.mock.calls[0][0]).toBe("https://api.brevo.com/v3/contacts/doubleOptinConfirmation");
    expect(JSON.parse(f.mock.calls[0][1].body as string)).toEqual({ email: "a@example.com", includeListIds: [3], templateId: 7, redirectionUrl: "https://q.example/free-questions?confirmed=1" });
    expect(calls).toEqual([["record_source", { p_event: "subscribe", p_source: "direct", p_content: "" }]]);
  });

  it("does not count a request Brevo refused", async () => {
    configure();
    brevo(400);
    const { POST } = await import("@/app/api/subscribe/route");
    expect((await POST(post("/api/subscribe", { email: "a@example.com", consent: true }))).status).toBe(502);
    expect(calls).toEqual([]);
  });
});

describe("POST /api/inquiry", () => {
  it("saves the inquiry with its source and counts it", async () => {
    const { POST } = await import("@/app/api/inquiry/route");
    expect((await POST(post("/api/inquiry", { name: "A", church: "B", email: "bad" }))).status).toBe(400);
    const res = await POST(post("/api/inquiry", { name: "Ann", church: "Grace", email: "ann@example.org", from: { source: "facebook", content: "p1" } }));
    expect(res.status).toBe(200);
    expect(calls[0]).toEqual(["insert", { name: "Ann", email: "ann@example.org", church: "Grace", city: "", state: "", message: "", source: "facebook", source_content: "p1" }]);
    expect(calls[1]).toEqual(["record_source", { p_event: "inquiry", p_source: "facebook", p_content: "p1" }]);
  });
});

describe("POST /api/me/source", () => {
  it("counts nothing for a signed-out visitor", async () => {
    const { POST } = await import("@/app/api/me/source/route");
    expect(await (await POST(post("/api/me/source", {}))).json()).toEqual({ ok: true, counted: false });
    expect(calls).toEqual([]);
  });
  it("counts a new account once: only when the profile had no source yet", async () => {
    user = { id: "u1", email: "u@example.com" };
    const { POST } = await import("@/app/api/me/source/route");
    updated = [{ id: "u1" }];
    await POST(post("/api/me/source", { from: { source: "tiktok", content: "v" } }));
    updated = [];
    await POST(post("/api/me/source", { from: { source: "tiktok", content: "v" } }));
    expect(calls.filter((c) => c[0] === "record_source")).toEqual([["record_source", { p_event: "signup", p_source: "tiktok", p_content: "v" }]]);
  });
});

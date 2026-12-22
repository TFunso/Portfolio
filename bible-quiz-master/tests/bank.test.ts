import { describe, expect, it } from "vitest";
import { compile, contentHash, loadKjv, loadSource, lookupVerses, parseSourceText, questionId } from "../scripts/lib/bank";
import { normalize } from "../src/lib/text";

const kjv = loadKjv();
const line = (s: string) => parseSourceText(s, "test.txt");

describe("KJV data", () => {
  it("has all 66 books and 31,102 verses", () => {
    expect(kjv).toHaveLength(66);
    expect(kjv.reduce((n, b) => n + b.chapters.reduce((m, c) => m + c.length, 0), 0)).toBe(31102);
  });
  it("looks up single verses and ranges", () => {
    expect(lookupVerses(kjv, "John 11:35")).toBe("Jesus wept.");
    expect(lookupVerses(kjv, "Genesis 1:1-2")).toMatch(/^In the beginning.*face of the waters\.$/);
    expect(lookupVerses(kjv, "Jude 2:1")).toBeNull();
    expect(lookupVerses(kjv, "Genesis 1:99")).toBeNull();
  });
});

describe("the real question bank", () => {
  const result = compile(loadSource(), kjv, {});
  it("has no questions failing the KJV check", () => {
    expect(result.problems).toEqual([]);
  });
  it("has unique ids and every evidence phrase inside its verse text", () => {
    expect(new Set(result.questions.map((q) => q.id)).size).toBe(result.questions.length);
    for (const q of result.questions) for (const e of q.evidence) expect(normalize(q.verseText)).toContain(normalize(e));
  });
  it("puts the correct answer among the options of every choice question", () => {
    for (const q of result.questions.filter((x) => x.options.length)) expect(q.options).toContain(q.answer);
  });
});

describe("the automatic check catches mistakes", () => {
  it("rejects evidence that is not in the verse", () => {
    const r = compile(line("Genesis 6:14 | mc | easy | characters | Wood of the ark? | Cedar | Oak; Pine | Make thee an ark of cedar wood"), kjv, {});
    expect(r.questions).toHaveLength(0);
    expect(r.problems[0].message).toMatch(/evidence phrase not found/);
  });
  it("rejects references that do not exist", () => {
    const r = compile(line("Genesis 51:1 | tf | easy | history | Q? | True | | anything"), kjv, {});
    expect(r.problems[0].message).toMatch(/does not exist/);
  });
  it("rejects unknown categories, bad true/false answers and missing blanks", () => {
    expect(compile(line("John 11:35 | tf | easy | nope | Q | Yes | | Jesus wept"), kjv, {}).problems.map((p) => p.message)).toEqual([
      'unknown category "nope" (add it to src/lib/catalog.ts)',
      'true/false answer must be "True" or "False"',
    ]);
    expect(compile(line("John 11:35 | fib | easy | verses | Jesus did what? | wept | | Jesus wept"), kjv, {}).problems[0].message).toMatch(/____/);
  });
  it("rejects an option that repeats the answer", () => {
    const r = compile(line("John 11:35 | mc | easy | verses | What did Jesus do? | Wept | wept; Laughed | Jesus wept"), kjv, {});
    expect(r.problems[0].message).toMatch(/repeats the correct answer/);
  });
});

describe("human review", () => {
  const src = "John 11:35 | fib | easy | verses | Jesus ____. | wept | | Jesus wept";
  const [p] = line(src);
  const id = questionId(p.reference, p.question);
  it("marks approved questions verified and rejected ones rejected", () => {
    const approved = compile([p], kjv, { [id]: { decision: "approved", reviewer: "T", date: "2026-01-01", contentHash: contentHash(p) } });
    expect(approved.questions[0].status).toBe("verified");
    const rejected = compile([p], kjv, { [id]: { decision: "rejected", reviewer: "T", date: "2026-01-01", contentHash: contentHash(p) } });
    expect(rejected.questions[0].status).toBe("rejected");
  });
  it("sends a question back for review if it was edited after approval", () => {
    const [edited] = line(src.replace("| wept |", "| wept/cried |"));
    const r = compile([edited], kjv, { [id]: { decision: "approved", reviewer: "T", date: "2026-01-01", contentHash: contentHash(p) } });
    expect(r.questions[0].status).toBe("auto_checked");
    expect(r.warnings[0].message).toMatch(/edited after review/);
  });
});

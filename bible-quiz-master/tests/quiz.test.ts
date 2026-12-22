import { describe, expect, it } from "vitest";
import bank from "../src/data/questions.json";
import { DEFAULT_SETTINGS, generateQuiz, isCorrect, score, settingsFromQuery, settingsToQuery } from "../src/lib/quiz";
import type { Question, QuizSettings } from "../src/lib/types";

const questions = bank as Question[];
const s = (patch: Partial<QuizSettings>): QuizSettings => ({ ...DEFAULT_SETTINGS, ...patch });

describe("generateQuiz", () => {
  it("gives the same quiz for the same seed and a different one for another seed", () => {
    const a = generateQuiz(questions, s({ seed: 42, count: 20 }));
    const b = generateQuiz(questions, s({ seed: 42, count: 20 }));
    const c = generateQuiz(questions, s({ seed: 43, count: 20 }));
    expect(a.questions.map((q) => q.id)).toEqual(b.questions.map((q) => q.id));
    expect(a.questions.map((q) => q.id)).not.toEqual(c.questions.map((q) => q.id));
  });
  it("respects every filter", () => {
    const quiz = generateQuiz(questions, s({ testament: "NT", difficulties: ["easy"], types: ["mc"], count: 100 }));
    expect(quiz.questions.length).toBeGreaterThan(0);
    for (const q of quiz.questions) {
      const src = questions.find((x) => x.id === q.id)!;
      expect(src.testament).toBe("NT");
      expect(q.difficulty).toBe("easy");
      expect(q.type).toBe("mc");
    }
  });
  it("never repeats a question and never invents one to fill a shortfall", () => {
    const quiz = generateQuiz(questions, s({ books: ["Ruth"], count: 50 }));
    expect(new Set(quiz.questions.map((q) => q.id)).size).toBe(quiz.questions.length);
    expect(quiz.questions.length).toBe(quiz.available);
    expect(quiz.shortfall).toBe(50 - quiz.available);
  });
  it("only serves verified questions when asked to", () => {
    expect(generateQuiz(questions, s({ count: 100 }), "verified").questions.every((q) => q.status === "verified")).toBe(true);
  });
  it("keeps the answer among the shuffled options", () => {
    for (const q of generateQuiz(questions, s({ count: 100, seed: 7 })).questions) if (q.options.length) expect(q.options).toContain(q.answer);
  });
});

describe("answer checking", () => {
  const fib = { type: "fib" as const, answer: "understanding", acceptedAnswers: ["understanding"] };
  it("ignores case, spaces and punctuation", () => expect(isCorrect(fib, "  Understanding. ")).toBe(true));
  it("forgives a one-letter slip in longer words", () => expect(isCorrect(fib, "understandng")).toBe(true));
  it("does not forgive it in short words", () => expect(isCorrect({ type: "fib", answer: "want", acceptedAnswers: ["want"] }, "wane")).toBe(false));
  it("accepts listed alternatives", () => expect(isCorrect({ type: "who_said", answer: "John the Baptist", acceptedAnswers: ["John the Baptist", "John"] }, "John")).toBe(true));
  it("needs an exact choice for multiple choice", () => expect(isCorrect({ type: "mc", answer: "Seth", acceptedAnswers: ["Seth"] }, "Set")).toBe(false));
  it("scores by category", () => {
    const quiz = generateQuiz(questions, s({ count: 10, seed: 3 }));
    const answers = Object.fromEntries(quiz.questions.slice(0, 4).map((q) => [q.id, q.answer]));
    const r = score(quiz.questions, answers);
    expect(r.correct).toBe(4);
    expect(r.percent).toBe(40);
    expect(Object.values(r.byCategory).reduce((n, c) => n + c.total, 0)).toBe(10);
  });
});

describe("shareable settings", () => {
  it("survive a round trip through the URL", () => {
    const original = s({ books: ["Genesis", "1 Samuel"], testament: "OT", categories: ["kings"], difficulties: ["hard"], types: ["mc", "tf"], age: "adults", count: 25, timeLimitMinutes: 20, feedback: "end", seed: 99 });
    expect(settingsFromQuery(new URLSearchParams(settingsToQuery(original)))).toEqual(original);
  });
  it("clamp nonsense values", () => {
    const r = settingsFromQuery(new URLSearchParams("n=100000&min=-5&t=XX&d=impossible&seed=abc"));
    expect(r.count).toBe(100);
    expect(r.timeLimitMinutes).toBe(0);
    expect(r.testament).toBe("all");
    expect(r.difficulties).toEqual([]);
    expect(r.seed).toBe(1);
  });
});

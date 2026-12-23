import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { AdminCompletions } from "@/components/AdminCompletions";
import { summarizeCompletions } from "@/lib/completions";

describe("AdminCompletions", () => {
  it("asks for the migration when the table is missing", () => {
    expect(renderToStaticMarkup(createElement(AdminCompletions, { c: null }))).toContain("0003_game_completions.sql");
  });

  it("shows totals, games by name and score ranges", () => {
    const c = summarizeCompletions([{ day: "2026-12-23", game: "daily", band: "80-100%", first_game: true, count: 3 }], new Date("2026-12-23T12:00:00Z"));
    const html = renderToStaticMarkup(createElement(AdminCompletions, { c }));
    expect(html).toContain("Finished games");
    expect(html).toContain("Daily Challenge");
    expect(html).toContain("80-100%");
    expect(html).toContain("2026-12-23: 3 finished, 3 first games");
  });
});

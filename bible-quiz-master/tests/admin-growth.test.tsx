import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AdminGrowth } from "@/components/AdminGrowth";
import { summarizePeriod } from "@/lib/report";

describe("AdminGrowth", () => {
  it("says what isn't measured instead of showing zero", () => {
    const period = summarizePeriod({ completions: null, usage: null, sources: null, signups: null, purchases: null, inquiries: null }, "2027-01-07", 30);
    const html = renderToStaticMarkup(<AdminGrowth period={period} subscribers={null} inquiries={null} onHandled={() => {}} />);
    expect(html).toContain("Not measured");
    expect(html).toContain("0006_growth.sql");
  });
});

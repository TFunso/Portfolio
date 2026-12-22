import { NextRequest, NextResponse } from "next/server";
import { isPaid } from "@/lib/access";
import { levelById } from "@/lib/adventure";
import { adventureSet, groupSet, ladderSet, smartSet, speedSet } from "@/lib/games";
import { KNOWLEDGE, type Knowledge } from "@/lib/progress";
import { bank, bankFor, currentEntitlement, memoryVerses, minStatus } from "@/lib/server-bank";
import type { Difficulty } from "@/lib/types";

export const dynamic = "force-dynamic";

const DIFFS: Difficulty[] = ["easy", "medium", "hard"];

/**
 * Questions for the game modes. Plan rules are applied here, never in the browser:
 * free players get Adventure levels 1-3, the free question sample for other games, and the
 * starter memory verses.
 */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const mode = q.get("mode");
  const seed = Math.max(1, Math.floor(Number(q.get("seed")) || 1));
  const entitlement = await currentEntitlement();
  const paid = isPaid(entitlement);
  const status = minStatus();
  const base = { plan: entitlement.plan };

  if (mode === "adventure") {
    const level = levelById(Number(q.get("level")));
    if (!level) return NextResponse.json({ error: "Unknown level" }, { status: 404 });
    if (!level.free && !paid) return NextResponse.json({ ...base, locked: true });
    const k = (q.get("k") ?? "developing") as Knowledge;
    // Free Adventure levels use every question in those books, not just the free sample.
    return NextResponse.json({ ...base, questions: adventureSet(bank, level, k in KNOWLEDGE ? k : "developing", seed, status) });
  }
  if (mode === "ladder") return NextResponse.json({ ...base, ladder: ladderSet(bankFor(entitlement), seed, status) });
  if (mode === "speed") return NextResponse.json({ ...base, questions: speedSet(bankFor(entitlement), seed, status) });
  if (mode === "smart") return NextResponse.json({ ...base, pools: smartSet(bankFor(entitlement), seed, status) });
  if (mode === "family") {
    const d = (q.get("d") ?? "easy,medium").split(",").filter((x): x is Difficulty => DIFFS.includes(x as Difficulty));
    const count = Math.min(60, Math.max(5, Number(q.get("n")) || 20));
    return NextResponse.json({ ...base, questions: groupSet(bankFor(entitlement), d.length ? d : ["easy", "medium"], count, seed, status) });
  }
  if (mode === "verses") {
    return NextResponse.json({ ...base, verses: memoryVerses.filter((v) => paid || v.free), locked: paid ? 0 : memoryVerses.filter((v) => !v.free).length });
  }
  return NextResponse.json({ error: "Unknown mode" }, { status: 400 });
}

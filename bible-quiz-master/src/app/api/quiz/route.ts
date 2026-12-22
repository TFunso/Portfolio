import { NextRequest, NextResponse } from "next/server";
import { generateQuiz, settingsFromQuery } from "@/lib/quiz";
import { bankFor, currentEntitlement, limitsFor, minStatus } from "@/lib/server-bank";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const entitlement = await currentEntitlement();
  const limits = limitsFor(entitlement);
  const settings = settingsFromQuery(req.nextUrl.searchParams);
  const capped = settings.count > limits.maxQuestions;
  if (capped) settings.count = limits.maxQuestions;
  const quiz = generateQuiz(bankFor(entitlement), settings, minStatus());
  return NextResponse.json({ quiz, plan: entitlement.plan, capped, maxQuestions: limits.maxQuestions });
}

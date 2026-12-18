import { NextResponse } from "next/server";
import { currentEntitlement } from "@/lib/server-bank";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(currentEntitlement());
}

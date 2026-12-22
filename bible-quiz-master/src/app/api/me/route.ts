import { NextResponse } from "next/server";
import { isPaid } from "@/lib/access";
import { currentEntitlement, limitsFor } from "@/lib/server-bank";
import { supabaseEnabled } from "@/lib/supabase/config";
import { adminEnabled, currentUser, roleOf } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await currentUser().catch(() => null);
  const [entitlement, role] = await Promise.all([currentEntitlement(user), roleOf(user).catch(() => "player" as const)]);
  return NextResponse.json({
    ...entitlement,
    paid: isPaid(entitlement),
    limits: limitsFor(entitlement),
    user: user ? { email: user.email, role } : null,
    features: {
      accounts: supabaseEnabled() && adminEnabled(),
      payments: Boolean(process.env.STRIPE_SECRET_KEY),
    },
  });
}

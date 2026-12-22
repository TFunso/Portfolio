import { NextResponse } from "next/server";
import { isPaid } from "@/lib/access";
import { currentEntitlement, limitsFor } from "@/lib/server-bank";
import { supabaseEnabled } from "@/lib/supabase/config";
import { PRODUCTS, isProduct, paymentsEnabled } from "@/lib/stripe";
import { adminEnabled, adminSupabase, currentUser, roleOf, type SessionUser } from "@/lib/supabase/server";

async function ownsEbook(user: SessionUser | null): Promise<boolean> {
  const db = adminSupabase();
  if (!user || !db || !process.env.EBOOK_FILE) return false;
  const { data } = await db.from("purchases").select("product").eq("user_id", user.id).is("refunded_at", null);
  return (data ?? []).some((p) => isProduct(p.product) && PRODUCTS[p.product].ebook);
}

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await currentUser().catch(() => null);
  const [entitlement, role, ebook] = await Promise.all([currentEntitlement(user), roleOf(user).catch(() => "player" as const), ownsEbook(user).catch(() => false)]);
  return NextResponse.json({
    ...entitlement,
    paid: isPaid(entitlement),
    limits: limitsFor(entitlement),
    user: user ? { email: user.email, role, ebook } : null,
    features: {
      accounts: supabaseEnabled() && adminEnabled(),
      payments: paymentsEnabled() && adminEnabled(),
    },
  });
}

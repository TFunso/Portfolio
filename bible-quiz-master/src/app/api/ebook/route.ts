import { NextResponse } from "next/server";
import { fail } from "@/lib/http";
import { PRODUCTS, isProduct } from "@/lib/stripe";
import { adminSupabase, currentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * Ebook download for buyers of a product that includes it. The PDF sits in a private
 * Supabase Storage bucket; this hands out a link that works for 5 minutes.
 */
export async function GET() {
  const db = adminSupabase();
  const bucket = process.env.EBOOK_BUCKET ?? "ebooks";
  const file = process.env.EBOOK_FILE;
  if (!db || !file) return fail("Ebook downloads aren't set up yet.", 503);
  const user = await currentUser();
  if (!user) return fail("Sign in to download your ebook.", 401);
  const { data: bought } = await db.from("purchases").select("product").eq("user_id", user.id).is("refunded_at", null);
  if (!(bought ?? []).some((p) => isProduct(p.product) && PRODUCTS[p.product].ebook)) return fail("Your account has no ebook purchase.", 403);
  const { data, error } = await db.storage.from(bucket).createSignedUrl(file, 300, { download: true });
  if (error || !data) return fail("Could not prepare the download. Please try again.", 500);
  return NextResponse.redirect(data.signedUrl);
}

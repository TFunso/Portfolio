import type { NextRequest } from "next/server";
import { fail, json, readJson, sameOrigin } from "@/lib/http";
import { PRODUCTS, ebookReady, isProduct, managedPayments, priceId, stripe } from "@/lib/stripe";
import { currentUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * Starts a Stripe Checkout payment. Requires an account, so the purchase is attached to a
 * person who can sign in on any device. Card details are entered on Stripe's page, never here.
 * Access is granted only by the signed webhook, never by the browser returning from Stripe.
 */
export async function POST(req: NextRequest) {
  const s = stripe();
  if (!s) return fail("Payments aren't set up yet.", 503);
  if (!sameOrigin(req)) return fail("Bad origin.", 403);
  const user = await currentUser().catch(() => null);
  if (!user) return fail("Sign in first so your purchase is saved to your account.", 401);
  const body = await readJson<{ product?: unknown }>(req, 1000);
  if (!isProduct(body?.product)) return fail("Unknown product.", 400);
  const product = body.product;
  const price = priceId(product);
  if (!price) return fail("This option isn't available yet.", 503);
  if (product === "bundle" && !ebookReady()) return fail("The ebook isn't available yet.", 503);

  const origin = req.nextUrl.origin;
  try {
    const session = await s.checkout.sessions.create({
      mode: "payment",
      line_items: [{ price, quantity: 1 }],
      client_reference_id: user.id,
      customer_email: user.email || undefined,
      metadata: { product, plan: PRODUCTS[product].plan, user_id: user.id },
      success_url: `${origin}/account?paid=1`,
      cancel_url: `${origin}/pricing?cancelled=1`,
      allow_promotion_codes: true,
      ...(managedPayments() ? { managed_payments: { enabled: true } } : {}),
    });
    if (!session.url) return fail("Could not start checkout.", 502);
    return json({ url: session.url });
  } catch {
    return fail("Could not start checkout. Please try again.", 502);
  }
}

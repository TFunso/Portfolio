import type Stripe from "stripe";
import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_DAYS } from "@/lib/access";
import { PRODUCTS, isProduct, priceId, stripe } from "@/lib/stripe";
import { adminSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * Stripe calls this after a payment. The signature check proves the message came from Stripe;
 * only then is access granted. Safe to receive the same event twice (purchases are keyed by
 * the checkout session id).
 */
export async function POST(req: NextRequest) {
  const s = stripe();
  const db = adminSupabase();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!s || !db || !secret) return NextResponse.json({ error: "not configured" }, { status: 503 });

  const raw = await req.text();
  let event: Stripe.Event;
  try {
    event = s.webhooks.constructEvent(raw, req.headers.get("stripe-signature") ?? "", secret);
  } catch {
    return NextResponse.json({ error: "bad signature" }, { status: 400 });
  }

  if (event.type !== "checkout.session.completed" && event.type !== "checkout.session.async_payment_succeeded") {
    // Includes checkout.session.async_payment_failed: nothing was granted, so nothing to undo.
    return NextResponse.json({ received: true });
  }
  // Read the session fresh from Stripe rather than trusting the event's copy, so a late or
  // repeated event can't act on stale data. A failure here returns 500 so Stripe retries.
  const eventSession = event.data.object as Stripe.Checkout.Session;
  let session: Stripe.Checkout.Session;
  try {
    session = await s.checkout.sessions.retrieve(eventSession.id);
  } catch {
    return NextResponse.json({ error: "could not load session" }, { status: 500 });
  }
  if (session.payment_status !== "paid") return NextResponse.json({ received: true, pending: true });

  const product = session.metadata?.product;
  if (!isProduct(product)) return NextResponse.json({ received: true, ignored: "unknown product" });
  // Double-check what was actually bought matches the product's configured price.
  const items = await s.checkout.sessions.listLineItems(session.id, { limit: 5 }).catch(() => null);
  if (!items) return NextResponse.json({ error: "could not load line items" }, { status: 500 });
  if (!items.data.some((li) => li.price?.id === priceId(product))) {
    return NextResponse.json({ received: true, ignored: "price mismatch" });
  }
  const userId = session.client_reference_id || session.metadata?.user_id || null;
  const { error } = await db.rpc("record_purchase", {
    p_session: session.id,
    p_user: userId,
    p_email: session.customer_details?.email ?? session.customer_email ?? null,
    p_product: product,
    p_plan: PRODUCTS[product].plan,
    p_days: ACCESS_DAYS,
    p_amount: session.amount_total ?? null,
    p_currency: session.currency ?? null,
  });
  // A 500 makes Stripe retry later, so a database hiccup doesn't lose a purchase.
  if (error) return NextResponse.json({ error: "could not record" }, { status: 500 });
  return NextResponse.json({ received: true });
}

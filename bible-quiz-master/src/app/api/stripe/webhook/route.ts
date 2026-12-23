import type Stripe from "stripe";
import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_DAYS } from "@/lib/access";
import { cleanSource } from "@/lib/sources";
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

  if (event.type === "charge.refunded" || event.type === "charge.dispute.closed") {
    return takeBack(s, db, event);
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
  // Which post brought the buyer. Setting it again on a repeated event changes nothing, and a
  // failure (for example before migration 0005) must not hold up the purchase.
  const from = cleanSource(session.metadata?.source, session.metadata?.source_content);
  if (from) await db.from("purchases").update({ source: from.source, source_content: from.content }).eq("stripe_session_id", session.id);
  return NextResponse.json({ received: true });
}

/**
 * A full refund, or a dispute the buyer won, takes the purchase's year back. Partial refunds keep
 * access (a goodwill discount). Like the grant, everything is read fresh from Stripe first.
 */
async function takeBack(s: Stripe, db: NonNullable<ReturnType<typeof adminSupabase>>, event: Stripe.Event) {
  let chargeId: string;
  let reason: string;
  try {
    if (event.type === "charge.dispute.closed") {
      const dispute = await s.disputes.retrieve((event.data.object as Stripe.Dispute).id);
      if (dispute.status !== "lost") return NextResponse.json({ received: true, kept: dispute.status });
      chargeId = typeof dispute.charge === "string" ? dispute.charge : dispute.charge.id;
      reason = "dispute lost";
    } else {
      chargeId = (event.data.object as Stripe.Charge).id;
      reason = "refunded";
    }
    const charge = await s.charges.retrieve(chargeId);
    if (reason === "refunded" && !charge.refunded) return NextResponse.json({ received: true, kept: "partial refund" });
    const pi = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
    if (!pi) return NextResponse.json({ received: true, ignored: "no payment" });
    const sessions = await s.checkout.sessions.list({ payment_intent: pi, limit: 1 });
    const session = sessions.data[0];
    if (!session) return NextResponse.json({ received: true, ignored: "not a checkout" });
    const { data, error } = await db.rpc("revoke_purchase", { p_session: session.id, p_days: ACCESS_DAYS, p_reason: reason });
    if (error) return NextResponse.json({ error: "could not revoke" }, { status: 500 });
    return NextResponse.json({ received: true, result: data });
  } catch {
    // Stripe retries on 500, so a brief outage doesn't leave access in place.
    return NextResponse.json({ error: "could not load from Stripe" }, { status: 500 });
  }
}

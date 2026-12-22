import "server-only";
import Stripe from "stripe";
import type { Plan } from "./access";

/**
 * What can be bought. Each maps to a one-time Price you create in the Stripe dashboard
 * (see docs/SETUP.md); prices and currency come from Stripe, never from this code.
 */
export const PRODUCTS = {
  premium: { env: "STRIPE_PRICE_PREMIUM", plan: "premium", name: "Premium", ebook: false },
  bundle: { env: "STRIPE_PRICE_BUNDLE", plan: "premium", name: "Ebook + Premium", ebook: true },
  church: { env: "STRIPE_PRICE_CHURCH", plan: "church", name: "Church", ebook: true },
} as const satisfies Record<string, { env: string; plan: Exclude<Plan, "free">; name: string; ebook: boolean }>;
export type ProductId = keyof typeof PRODUCTS;
export const isProduct = (v: unknown): v is ProductId => typeof v === "string" && v in PRODUCTS;
export const priceId = (p: ProductId) => process.env[PRODUCTS[p].env] ?? "";

export const paymentsEnabled = () => Boolean(process.env.STRIPE_SECRET_KEY);

/** The ebook is sold only once its PDF is uploaded and EBOOK_FILE names it (docs/SETUP.md). */
export const ebookReady = () => Boolean(process.env.EBOOK_FILE);

/**
 * Managed Payments: Stripe is the merchant of record and handles sales tax/VAT, fraud,
 * disputes and buyer support. Turn on only after Stripe approves the account for it
 * (Dashboard → Settings → Managed Payments) and every product has an eligible tax category;
 * otherwise Stripe refuses the checkout.
 */
export const managedPayments = () => process.env.STRIPE_MANAGED_PAYMENTS === "true";

let client: Stripe | null = null;
export function stripe(): Stripe | null {
  if (!paymentsEnabled()) return null;
  // STRIPE_API_URL is only for local testing against stripe-mock.
  const mock = process.env.STRIPE_API_URL ? new URL(process.env.STRIPE_API_URL) : null;
  client ??= new Stripe(process.env.STRIPE_SECRET_KEY!, mock ? { host: mock.hostname, port: Number(mock.port), protocol: mock.protocol.replace(":", "") as "http" | "https" } : {});
  return client;
}

export interface PriceInfo { product: ProductId; amount: number; currency: string; display: string }

/** Live prices from Stripe, for the pricing page. Missing or broken prices are left out. */
export async function livePrices(): Promise<Partial<Record<ProductId, PriceInfo>>> {
  const s = stripe();
  if (!s) return {};
  const out: Partial<Record<ProductId, PriceInfo>> = {};
  await Promise.all(
    (Object.keys(PRODUCTS) as ProductId[]).map(async (p) => {
      const id = priceId(p);
      if (!id) return;
      try {
        const price = await s.prices.retrieve(id);
        if (!price.active || price.unit_amount == null) return;
        const display = new Intl.NumberFormat("en-US", { style: "currency", currency: price.currency.toUpperCase() }).format(price.unit_amount / 100);
        out[p] = { product: p, amount: price.unit_amount, currency: price.currency, display };
      } catch {
        /* wrong price id: hide the button rather than break the page */
      }
    }),
  );
  return out;
}

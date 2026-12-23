/** The one marker used wherever something needs a paid plan, so it looks the same everywhere. */
export function PremiumBadge({ plan = "Premium" }: { plan?: "Premium" | "Church" }) {
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-gold-soft px-2 py-0.5 align-middle text-xs font-bold text-gold-ink ring-1 ring-gold/40">
      <span aria-hidden>★</span>
      {plan}
    </span>
  );
}

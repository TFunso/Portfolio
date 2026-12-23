/** A labelled progress bar. `value` and `max` are counts; the bar fills in proportion. */
export function ProgressBar({ value, max, label, tone = "royal" }: { value: number; max: number; label: string; tone?: "royal" | "gold" }) {
  const percent = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="h-2.5 overflow-hidden rounded-full bg-ink/10" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} aria-label={label}>
      <div className={`h-full rounded-full ${tone === "gold" ? "bg-gold" : "bg-royal"}`} style={{ width: `${percent}%` }} />
    </div>
  );
}

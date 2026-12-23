import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

/** Same 10 questions for everyone on a given (UTC) day. */
export default function DailyPage({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const d = new Date();
  const seed = d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
  const q = new URLSearchParams({ n: "10", seed: String(seed), daily: "1" });
  // Keep the tags from social posts, so the quiz page can tell which post was opened.
  for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_content"]) {
    const value = searchParams[key];
    if (typeof value === "string") q.set(key, value.slice(0, 60));
  }
  redirect(`/quiz?${q}`);
}

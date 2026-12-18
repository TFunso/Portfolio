import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

/** Same 10 questions for everyone on a given (UTC) day. */
export default function DailyPage() {
  const d = new Date();
  const seed = d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
  redirect(`/quiz?n=10&seed=${seed}&daily=1`);
}

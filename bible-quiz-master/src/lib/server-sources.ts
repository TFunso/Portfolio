import "server-only";
import { cleanSource, type SourceEvent } from "./sources";
import type { adminSupabase } from "./supabase/server";

/**
 * Adds one to each event's counter for this post; players who didn't arrive by a tagged link count
 * as "direct", so the rows add up to site totals. Fails quietly before migrations 0005 and 0006.
 */
export async function recordSource(db: NonNullable<ReturnType<typeof adminSupabase>>, raw: unknown, ...events: SourceEvent[]) {
  const o = raw as { source?: unknown; content?: unknown } | null | undefined;
  const s = cleanSource(o?.source, o?.content) ?? { source: "direct", content: "" };
  await Promise.all(events.map((event) => db.rpc("record_source", { p_event: event, p_source: s.source, p_content: s.content })));
}

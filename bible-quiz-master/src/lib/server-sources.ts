import "server-only";
import { cleanSource, type SourceEvent } from "./sources";
import type { adminSupabase } from "./supabase/server";

/** Adds one to each event's counter for this post. Does nothing without a valid source (or before migration 0005). */
export async function recordSource(db: NonNullable<ReturnType<typeof adminSupabase>>, raw: unknown, ...events: SourceEvent[]) {
  const o = raw as { source?: unknown; content?: unknown } | null | undefined;
  const s = cleanSource(o?.source, o?.content);
  if (!s) return;
  await Promise.all(events.map((event) => db.rpc("record_source", { p_event: event, p_source: s.source, p_content: s.content })));
}

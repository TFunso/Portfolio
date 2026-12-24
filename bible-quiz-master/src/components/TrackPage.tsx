"use client";
import { useEffect } from "react";
import { trackOnce, type PageEvent } from "@/lib/analytics";

/** Counts that this page was opened. Renders nothing. */
export function TrackPage({ event }: { event: PageEvent }) {
  useEffect(() => trackOnce(event), [event]);
  return null;
}

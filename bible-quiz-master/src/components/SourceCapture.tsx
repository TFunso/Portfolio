"use client";
import { useEffect } from "react";
import { trackVisit } from "@/lib/analytics";

/** Notes which tagged link this page was opened from. Renders nothing. */
export function SourceCapture() {
  useEffect(() => { trackVisit(window.location.search); }, []);
  return null;
}

"use client";
import { useEffect, useState } from "react";
import type { MemoryVerse } from "@/lib/verses";

export function useVerses() {
  const [verses, setVerses] = useState<MemoryVerse[] | null>(null);
  const [locked, setLocked] = useState(0);
  const [error, setError] = useState(false);
  useEffect(() => {
    fetch("/api/play?mode=verses")
      .then((r) => r.json())
      .then((d) => {
        setVerses(d.verses);
        setLocked(d.locked);
      })
      .catch(() => setError(true));
  }, []);
  return { verses, locked, error };
}

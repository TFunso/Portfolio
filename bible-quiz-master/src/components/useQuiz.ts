"use client";
import { useEffect, useState } from "react";
import type { Quiz } from "@/lib/types";

export interface QuizResponse {
  quiz: Quiz;
  plan: "free" | "premium";
  capped: boolean;
  maxQuestions: number;
}

export function useQuiz(query: string) {
  const [data, setData] = useState<QuizResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    setData(null);
    setError(null);
    fetch(`/api/quiz?${query}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((d) => live && setData(d))
      .catch(() => live && setError("Could not load the quiz. Check your connection and try again."));
    return () => {
      live = false;
    };
  }, [query]);
  return { data, error };
}

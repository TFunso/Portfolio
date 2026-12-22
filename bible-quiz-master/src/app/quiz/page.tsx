import { Suspense } from "react";
import { QuizRunner } from "./QuizRunner";

export const metadata = { title: "Quiz" };

export default function QuizPage() {
  return (
    <Suspense fallback={<p>Loading quiz…</p>}>
      <QuizRunner />
    </Suspense>
  );
}

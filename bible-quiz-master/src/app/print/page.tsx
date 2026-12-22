import { Suspense } from "react";
import { PrintableQuiz } from "./PrintableQuiz";

export const metadata = { title: "Print quiz" };

export default function PrintPage() {
  return (
    <Suspense fallback={<p>Loading quiz…</p>}>
      <PrintableQuiz />
    </Suspense>
  );
}

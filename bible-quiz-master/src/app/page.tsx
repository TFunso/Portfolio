import Link from "next/link";
import { bankStats } from "@/lib/server-bank";

const products = [
  {
    title: "The Ultimate Bible Quiz Collection",
    kind: "Ebook (PDF)",
    body: "Questions and answers from Genesis to Revelation, grouped by book, with a separate answer key and a Scripture reference for every answer.",
  },
  {
    title: "Bible Quiz App",
    kind: "Phone, tablet, laptop",
    body: "Take timed or untimed quizzes, get instant feedback, read the verse behind each answer, and review what you missed.",
  },
  {
    title: "Quiz Generator",
    kind: "For teachers and churches",
    body: "Pick books, topics, difficulty and length. Get a quiz in seconds, then print it with a separate answer sheet or share a link.",
  },
];

export default function Home() {
  const stats = bankStats();
  return (
    <div className="space-y-14">
      <section className="rounded-3xl bg-navy px-6 py-14 text-center text-cream sm:px-12">
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-gold-light">Genesis to Revelation</p>
        <h1 className="mx-auto max-w-2xl text-4xl font-bold leading-tight sm:text-5xl">Learn the Bible. Test your knowledge.</h1>
        <p className="mx-auto mt-4 max-w-xl text-cream/80">
          Every question is tied to a verse you can read and checked against the King James text, then reviewed by a person.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/daily" className="btn-gold">Take today&apos;s quiz</Link>
          <Link href="/generate" className="btn border border-cream/30 text-cream hover:bg-white/10">Build your own quiz</Link>
        </div>
        <p className="mt-8 text-sm text-cream/60">
          {stats.total} questions across {stats.books} books of the Bible
        </p>
      </section>

      <section aria-labelledby="products">
        <h2 id="products" className="mb-6 text-2xl font-bold">One question bank, three ways to use it</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {products.map((p) => (
            <div key={p.title} className="card">
              <p className="text-xs font-semibold uppercase tracking-wide text-gold">{p.kind}</p>
              <h3 className="mt-1 text-lg font-bold">{p.title}</h3>
              <p className="mt-2 text-navy/75">{p.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="card grid gap-6 md:grid-cols-2" aria-labelledby="trust">
        <div>
          <h2 id="trust" className="text-2xl font-bold">How every question is checked</h2>
          <p className="mt-3 text-navy/75">A wrong answer in a Bible quiz breaks trust. So no question reaches you on a guess.</p>
        </div>
        <ol className="space-y-3 text-navy/85">
          <li><strong>1. Tied to Scripture.</strong> Each question cites the verse that answers it.</li>
          <li><strong>2. Checked automatically.</strong> The reference must exist and the cited wording must appear in the KJV text.</li>
          <li><strong>3. Reviewed by a person.</strong> A named reviewer confirms the question has one clear, defensible answer.</li>
        </ol>
      </section>

      <section className="text-center">
        <h2 className="text-2xl font-bold">Bought the ebook?</h2>
        <p className="mt-2 text-navy/75">Your access code is on the last page. Enter it to unlock the full question bank.</p>
        <Link href="/unlock" className="btn-primary mt-5">Enter access code</Link>
      </section>
    </div>
  );
}

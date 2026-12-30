import Link from "next/link";
import { HomeWelcome } from "@/components/HomeWelcome";
import { Icon, type IconName } from "@/components/Icon";
import { InstallCard } from "@/components/InstallApp";
import { bankStats } from "@/lib/server-bank";

const choices: { href: string; icon: IconName; title: string; body: string; cta: string; tone: "royal" | "gold" | "brand" }[] = [
  { href: "/play", icon: "play", title: "Play a Bible Quiz", body: "Daily Challenge, Speed Challenge and Jacob's Ladder. Earn XP, streaks and badges.", cta: "Play now", tone: "royal" },
  { href: "/adventure", icon: "compass", title: "Bible Adventure", body: "Eight levels from Creation to Revelation. Score 80% to unlock the next.", cta: "Start the journey", tone: "gold" },
  { href: "/generate", icon: "create", title: "Generate a Quiz", body: "Pick books, topics and difficulty. Play it, share it, or print it with an answer sheet.", cta: "Build a quiz", tone: "brand" },
  { href: "/verses", icon: "book", title: "Memory Verses", body: "Fill the gap, put the verse in order, name the reference.", cta: "Practise verses", tone: "royal" },
  { href: "/compete", icon: "trophy", title: "Live Competition", body: "For church or family: one screen hosts, everyone plays on a phone.", cta: "Host or join", tone: "gold" },
];

const TONE = {
  royal: { tile: "bg-royal text-white", glow: "bg-royal/15", cta: "text-royal-ink", hover: "hover:border-royal/50" },
  gold: { tile: "bg-gold text-[#14213D]", glow: "bg-gold/20", cta: "text-gold-ink", hover: "hover:border-gold/60" },
  brand: { tile: "bg-brand text-on-brand ring-1 ring-on-brand/15", glow: "bg-ink/10", cta: "text-ink", hover: "hover:border-ink/40" },
};


export default function Home() {
  const stats = bankStats();
  return (
    <div className="space-y-14">
      <section className="relative overflow-hidden rounded-3xl bg-brand px-6 py-14 text-center text-on-brand sm:px-12">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-royal/40 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-gold/20 blur-3xl" />
        <p className="eyebrow relative text-gold">Genesis to Revelation</p>
        <h1 className="relative mx-auto mt-3 max-w-2xl text-4xl font-bold leading-tight sm:text-5xl">Learn the Bible. Play. Compete.</h1>
        <p className="relative mx-auto mt-4 max-w-xl text-on-brand/80">
          Bible quizzes and games for children, teens and adults, from beginners to competition players. Every question is tied to a verse you can read.
        </p>
        <div className="relative mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/play" className="btn-gold text-lg">Start Playing Free</Link>
          <Link href="/daily" className="btn border border-on-brand/30 text-on-brand hover:bg-white/10">Today&apos;s Daily Challenge</Link>
        </div>
        <p className="relative mt-8 text-sm text-on-brand/60">
          {stats.total} questions across {stats.books} books · {stats.verses} memory verses
        </p>
      </section>

      <HomeWelcome />

      <InstallCard />

      <section aria-labelledby="choices">
        <h2 id="choices" className="mb-6 text-2xl font-bold">What would you like to do?</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {choices.map((c, i) => {
            const t = TONE[c.tone];
            return (
              <Link
                key={c.href}
                href={c.href}
                className={`card group relative flex flex-col overflow-hidden border-2 border-transparent transition duration-200 hover:-translate-y-1 hover:shadow-lg focus-visible:-translate-y-1 ${t.hover} ${i < 2 ? "lg:col-span-3" : "lg:col-span-2"} ${i === 4 ? "sm:col-span-2" : ""}`}
              >
                <span aria-hidden className={`pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full blur-2xl ${t.glow}`} />
                <span className={`relative grid h-14 w-14 place-items-center rounded-2xl shadow-sm ${t.tile}`}>
                  <Icon name={c.icon} className="h-7 w-7" />
                </span>
                <span className="relative mt-4 block text-xl font-bold">{c.title}</span>
                <span className="relative mt-1 block grow text-sm muted">{c.body}</span>
                <span className={`relative mt-4 inline-flex items-center gap-1.5 text-sm font-semibold ${t.cta}`}>
                  {c.cta}
                  <Icon name="arrow" className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="card grid gap-6 md:grid-cols-2" aria-labelledby="trust">
        <div>
          <h2 id="trust" className="text-2xl font-bold">How every question is checked</h2>
          <p className="mt-3 muted">A wrong answer in a Bible quiz breaks trust. So no question reaches you on a guess.</p>
        </div>
        <ol className="space-y-3 text-ink/85">
          <li><strong>1. Tied to Scripture.</strong> Each question cites the verse that answers it, shown after you answer.</li>
          <li><strong>2. Checked automatically.</strong> The reference must exist and the exact wording the answer rests on must appear in the KJV text.</li>
          <li><strong>3. Reviewed by a person.</strong> A reviewer confirms each question has one clear, fair answer. Spot a problem? Report it from any question.</li>
        </ol>
      </section>

      <section className="grid gap-4 md:grid-cols-2" aria-labelledby="churches">
        <div className="card">
          <p className="eyebrow text-royal-ink">For churches and teachers</p>
          <h2 id="churches" className="mt-2 text-2xl font-bold">Run Bible quiz night in minutes</h2>
          <ul className="mt-3 space-y-2 text-sm text-ink/85">
            <li>• Host a live competition on a projector; players join on their phones with a code</li>
            <li>• Set a class quiz, share the link, and see every student&apos;s score</li>
            <li>• Print quizzes with separate answer sheets</li>
          </ul>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/compete" className="btn-royal">Host a competition</Link>
            <Link href="/class" className="btn-ghost">Set a class quiz</Link>
          </div>
        </div>
        <div className="card">
          <p className="eyebrow text-gold-ink">The ebook</p>
          <h2 className="mt-2 text-2xl font-bold">The Ultimate Bible Quiz Collection</h2>
          <p className="mt-3 text-sm text-ink/85">Questions from Genesis to Revelation grouped by book, with a separate answer key. Your access code inside unlocks the full app.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/pricing" className="btn-gold">See plans</Link>
            <Link href="/unlock" className="btn-ghost">I have a code</Link>
          </div>
        </div>
      </section>
    </div>
  );
}

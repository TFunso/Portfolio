import Link from "next/link";
import { HomeWelcome } from "@/components/HomeWelcome";
import { Icon, type IconName } from "@/components/Icon";
import { InstallCard } from "@/components/InstallApp";
import { Lumi } from "@/components/Lumi";
import { SignupCard } from "@/components/SignupCard";
import { bankStats } from "@/lib/server-bank";

const choices: { href: string; icon: IconName; title: string; body: string; cta: string; tone: "royal" | "gold" | "brand" }[] = [
  { href: "/play", icon: "play", title: "Play a Bible Quiz", body: "Daily Challenge, Speed Challenge and Jacob's Ladder. Earn XP, streaks and badges.", cta: "Play now", tone: "royal" },
  { href: "/adventure", icon: "compass", title: "Bible Adventure", body: "Eight levels from Creation to Revelation. Score 80% to unlock the next.", cta: "Start the journey", tone: "gold" },
  { href: "/generate", icon: "create", title: "Generate a Quiz", body: "Pick books, topics and difficulty. Play it, share it, or print it with an answer sheet.", cta: "Build a quiz", tone: "brand" },
  { href: "/verses", icon: "book", title: "Memory Verses", body: "Fill the gap, put the verse in order, name the reference.", cta: "Practise verses", tone: "royal" },
  { href: "/compete", icon: "trophy", title: "Live Competition", body: "For church or family: one screen hosts, everyone plays on a phone.", cta: "Host or join", tone: "gold" },
];

// Fixed deep colours so the white lettering stays readable in both themes.
const TILE = { royal: "bg-[#7648E2]", gold: "bg-[#C2620A]", brand: "bg-[#0E857A]" };
const OUTLINE = "[text-shadow:0_2px_0_#2A1C5E,2px_0_0_#2A1C5E,-2px_0_0_#2A1C5E,0_-2px_0_#2A1C5E,0_5px_0_#2A1C5E]";

export default function Home() {
  const stats = bankStats();
  return (
    <div className="space-y-14">
      <section className="relative overflow-hidden rounded-[2rem] border-[3px] border-edge bg-gradient-to-b from-[#2B9BEF] to-[#A5E1FF] px-5 pb-6 pt-10 text-center shadow-card dark:from-[#16104A] dark:to-[#3A2C84] sm:px-12">
        <span aria-hidden className="pointer-events-none absolute right-5 top-4 h-12 w-12 rounded-full bg-[#FFD23F] shadow-[0_0_40px_12px_rgba(255,210,63,.55)] dark:bg-[#F6F1FF] dark:shadow-[0_0_30px_8px_rgba(246,241,255,.35)]" />
        <svg aria-hidden viewBox="0 0 430 120" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-40 w-full">
          <path d="M0 62Q80 4 180 56T430 30V120H0z" className="fill-[#9BE265] dark:fill-[#2C6B57]" />
          <path d="M0 92Q140 40 270 88T430 74V120H0z" className="fill-[#6FC84C] dark:fill-[#1F5246]" />
        </svg>
        <p className="relative mx-auto inline-block rounded-full bg-[#2A1C5E] px-4 py-1 font-serif text-xs font-extrabold uppercase tracking-[0.18em] text-[#FFE36B]">Genesis to Revelation</p>
        <h1 className={`relative mx-auto mt-3 max-w-2xl text-4xl font-extrabold leading-tight text-white sm:text-6xl ${OUTLINE}`}>
          Learn the Bible. <span className="text-[#FFD23F]">Play. Compete.</span>
        </h1>
        <div className="relative mx-auto mt-5 flex max-w-xl flex-col items-center gap-3 text-center min-[380px]:flex-row min-[380px]:items-end min-[380px]:text-left">
          <Lumi className="h-24 w-24 shrink-0 animate-bob min-[380px]:h-28 min-[380px]:w-28 sm:h-36 sm:w-36" />
          <p className="rounded-2xl border-[3px] border-edge bg-surface px-4 py-3 text-sm font-bold text-ink shadow-card sm:text-base">
            Bible quizzes and games for children, teens and adults, from beginners to competition players. Every question is tied to a verse you can read.
          </p>
        </div>
        <div className="relative mx-auto mt-6 flex max-w-xl flex-col justify-center gap-4 sm:flex-row">
          <Link href="/play" className="btn-gold py-4 text-xl font-extrabold min-[380px]:text-2xl">▶ Start Playing Free</Link>
          <Link href="/daily" className="btn bg-[#7648E2] py-4 text-lg text-white hover:brightness-110">Today&apos;s Daily Challenge</Link>
        </div>
        <p className="relative mx-auto mt-6 inline-block rounded-full border-2 border-edge bg-surface px-4 py-1 text-sm font-bold text-ink">
          {stats.total} questions across {stats.books} books · {stats.verses} memory verses
        </p>
      </section>

      <HomeWelcome />

      <SignupCard />

      <InstallCard />

      <section aria-labelledby="choices">
        <h2 id="choices" className="mb-6 text-2xl font-bold">What would you like to do?</h2>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
          {choices.map((c, i) => (
            <Link
              key={c.href}
              href={c.href}
              className={`group flex flex-col items-center rounded-3xl border-[3px] border-edge p-4 text-center text-white shadow-btn transition hover:-translate-y-1 hover:brightness-110 active:translate-y-1 active:shadow-btn-down ${TILE[c.tone]} ${i < 2 ? "lg:col-span-3" : "lg:col-span-2"} ${i === 4 ? "col-span-2" : ""}`}
            >
              <Icon name={c.icon} className="h-16 w-16 transition-transform group-hover:scale-110" />
              <span className="mt-2 block font-serif text-xl font-extrabold leading-tight">{c.title}</span>
              <span className="mt-1 block grow text-xs font-bold sm:text-sm">{c.body}</span>
              <span className="mt-3 inline-block rounded-full border-2 border-[#2A1C5E] bg-white px-3 py-1 font-serif text-sm font-extrabold text-[#2A1C5E]">{c.cta}</span>
            </Link>
          ))}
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

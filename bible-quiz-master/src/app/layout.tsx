import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { ServiceWorker } from "@/components/ServiceWorker";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Bible Quiz Master", template: "%s | Bible Quiz Master" },
  description: "Learn the Bible. Test your knowledge. Every question checked against Scripture, from Genesis to Revelation.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
};

export const viewport: Viewport = { themeColor: "#14213D", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">
          Skip to content
        </a>
        <header className="no-print border-b border-navy/10 bg-navy text-cream">
          <nav className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3" aria-label="Main">
            <Link href="/" className="flex items-center gap-2 font-serif text-lg font-bold">
              <span aria-hidden className="grid h-8 w-8 place-items-center rounded-md bg-gold text-white">✦</span>
              Bible Quiz Master
            </Link>
            <div className="flex items-center gap-1 text-sm sm:gap-2">
              <Link href="/generate" className="rounded px-3 py-2 hover:bg-white/10">Generate</Link>
              <Link href="/daily" className="rounded px-3 py-2 hover:bg-white/10">Daily quiz</Link>
              <Link href="/unlock" className="rounded bg-gold px-3 py-2 font-semibold text-white hover:brightness-110">Unlock</Link>
            </div>
          </nav>
        </header>
        <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
        <footer className="no-print border-t border-navy/10 py-6 text-center text-sm text-navy/60">
          Scripture quotations are from the King James Version (public domain in the United States).
        </footer>
        <ServiceWorker />
      </body>
    </html>
  );
}

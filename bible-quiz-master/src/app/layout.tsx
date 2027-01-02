import type { Metadata, Viewport } from "next";
import Link from "next/link";
import Script from "next/script";
import { Baloo_2, Nunito } from "next/font/google";
import { BottomTabs, Header } from "@/components/Nav";
import { ProgressProvider } from "@/components/ProgressProvider";
import { SignupEnabled } from "@/components/SignupCard";
import { ServiceWorker } from "@/components/ServiceWorker";
import { SourceCapture } from "@/components/SourceCapture";
import { emailEnabled } from "@/lib/email";
import { PREPAINT_SCRIPT } from "@/lib/settings";
import "./globals.css";

// Self-hosted at build time, so pages never call Google from the visitor's browser.
const display = Baloo_2({ subsets: ["latin"], variable: "--font-display" });
const body = Nunito({ subsets: ["latin"], variable: "--font-body" });

// The picture WhatsApp, Facebook and others show when a link to the app is shared.
const shareImage = { url: "/share-banner.jpg", width: 1200, height: 630, alt: "Bible Quiz Master: free to play, for all ages" };

export const metadata: Metadata = {
  metadataBase: new URL("https://quiz.theabidingyear.com"),
  openGraph: { type: "website", siteName: "Bible Quiz Master", images: [shareImage] },
  twitter: { card: "summary_large_image", images: [shareImage] },
  title: { default: "Bible Quiz Master", template: "%s | Bible Quiz Master" },
  description: "Learn, play and compete with Bible quizzes from Genesis to Revelation. Every question is tied to a verse and checked against the King James text.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Bible Quiz" },
};

export const viewport: Viewport = { themeColor: "#235CC4", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREPAINT_SCRIPT }} />
        {/* The browser can offer the install before the page is interactive, so keep the offer. */}
        <script dangerouslySetInnerHTML={{ __html: "addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__bqmInstall=e})" }} />
      </head>
      <body className="flex min-h-screen flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-surface focus:px-3 focus:py-2">
          Skip to content
        </a>
        <SignupEnabled enabled={emailEnabled()}>
        <ProgressProvider>
          <Header />
          <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 pb-24 pt-6 md:pb-10">
            {children}
          </main>
          <footer className="no-print mb-16 border-t-[3px] border-edge bg-surface py-6 text-center text-sm text-ink/70 md:mb-0">
            <p>Scripture quotations are from the King James Version (public domain in the United States).</p>
            <p className="mt-2 space-x-4">
              <Link href="/install" className="underline">Get the app</Link>
              <Link href="/pricing" className="underline">Plans</Link>
              <Link href="/privacy" className="underline">Privacy</Link>
              <Link href="/terms" className="underline">Terms</Link>
              <Link href="/unlock" className="underline">Enter a code</Link>
              <Link href="/churches" className="underline">For churches</Link>
              {emailEnabled() && <Link href="/free-questions" className="underline">Free PDF</Link>}
              <a href="https://theabidingyear.com/?utm_source=quiz&utm_content=footer" className="underline">Planners</a>
            </p>
          </footer>
          <BottomTabs />
        </ProgressProvider>
        </SignupEnabled>
        <ServiceWorker />
        <SourceCapture />
        {/* Vercel Web Analytics: cookieless page-view counts. Only served on Vercel deployments. */}
        {process.env.VERCEL && (
          <>
            <Script id="va-init" strategy="afterInteractive">{"window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};"}</Script>
            <Script src="/_vercel/insights/script.js" strategy="afterInteractive" />
          </>
        )}
      </body>
    </html>
  );
}

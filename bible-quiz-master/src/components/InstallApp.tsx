"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
declare global {
  interface Window {
    __bqmInstall?: InstallPrompt | null;
  }
}

type Device = "ios" | "android" | "computer";

function useInstall() {
  const [state, setState] = useState<{ ready: boolean; installed: boolean; device: Device; inApp: boolean; prompt: InstallPrompt | null }>({
    ready: false,
    installed: false,
    device: "computer",
    inApp: false,
    prompt: null,
  });
  useEffect(() => {
    const ua = navigator.userAgent;
    const ios = /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
    setState({
      ready: true,
      installed: window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true,
      device: ios ? "ios" : /Android/.test(ua) ? "android" : "computer",
      // Links opened inside social apps can't add anything to the home screen.
      inApp: /FBAN|FBAV|Instagram|TikTok|musical_ly|BytedanceWebview|Line\//.test(ua),
      prompt: window.__bqmInstall ?? null,
    });
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setState((s) => ({ ...s, prompt: e as InstallPrompt }));
    };
    const onInstalled = () => setState((s) => ({ ...s, installed: true, prompt: null }));
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function install() {
    const p = state.prompt;
    if (!p) return;
    window.__bqmInstall = null;
    setState((s) => ({ ...s, prompt: null }));
    await p.prompt();
  }
  return { ...state, install };
}

/** Small card for the home page. Hidden once the app is installed. */
export function InstallCard() {
  const { ready, installed, prompt, install } = useInstall();
  if (!ready || installed) return null;
  return (
    <section className="card flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between" aria-labelledby="install">
      <div>
        <h2 id="install" className="text-xl font-bold">Get the app</h2>
        <p className="mt-1 text-sm muted">Put Bible Quiz Master on your home screen. Free, with no app store needed.</p>
      </div>
      {prompt ? (
        <button type="button" onClick={install} className="btn-gold shrink-0">Install the app</button>
      ) : (
        <Link href="/install" className="btn-gold shrink-0">Show me how</Link>
      )}
    </section>
  );
}

const STEPS: Record<Device, { title: string; steps: string[] }> = {
  ios: {
    title: "iPhone or iPad",
    steps: ["Open this page in Safari.", "Tap the Share button (a square with an arrow pointing up). On some iPhones, tap ··· first.", "Scroll down and tap Add to Home Screen.", "Tap Add."],
  },
  android: {
    title: "Android phone or tablet",
    steps: ["Open this page in Chrome.", "Tap the three dots at the top right.", "Tap Add to Home screen or Install app.", "Tap Install."],
  },
  computer: {
    title: "Computer",
    steps: ["Open this page in Chrome or Edge.", "Click the install icon at the right end of the address bar.", "Click Install."],
  },
};

export function InstallGuide() {
  const { ready, installed, device, inApp, prompt, install } = useInstall();
  if (!ready) return null;
  if (installed) return <p className="card font-semibold">You’re using the app already. Nothing else to do.</p>;
  const order: Device[] = [device, ...(["ios", "android", "computer"] as const).filter((d) => d !== device)];
  return (
    <div className="space-y-4">
      {inApp && (
        <p className="card border-2 border-gold font-semibold">
          You’re inside a social media app. Tap its menu and choose “Open in browser” first.
        </p>
      )}
      {prompt && (
        <button type="button" onClick={install} className="btn-gold w-full text-lg">Install the app</button>
      )}
      {order.map((d, i) => (
        <section key={d} className="card">
          <h2 className="text-xl font-bold">
            {STEPS[d].title}
            {i === 0 && <span className="ml-2 align-middle text-xs font-semibold text-gold-ink">Your device</span>}
          </h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5">
            {STEPS[d].steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

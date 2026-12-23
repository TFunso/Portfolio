"use client";
import { readDisplay } from "./settings";

/** Short tones made with Web Audio, so there are no sound files to license or download. On by default; can be turned off in Settings. */
let ctx: AudioContext | null = null;

function tone(freq: number, start: number, duration: number, type: OscillatorType = "sine", gain = 0.08) {
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(gain, ctx.currentTime + start);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + duration);
  o.connect(g).connect(ctx.destination);
  o.start(ctx.currentTime + start);
  o.stop(ctx.currentTime + start + duration);
}

export type Sound = "correct" | "wrong" | "win" | "tick";

export function play(sound: Sound) {
  if (typeof window === "undefined" || !readDisplay().sound) return;
  try {
    ctx ??= new AudioContext();
    if (sound === "correct") {
      tone(660, 0, 0.12);
      tone(880, 0.1, 0.18);
    } else if (sound === "wrong") {
      tone(220, 0, 0.25, "triangle");
    } else if (sound === "win") {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.25));
    } else {
      tone(1000, 0, 0.04, "square", 0.03);
    }
  } catch {
    /* audio blocked: stay silent */
  }
}

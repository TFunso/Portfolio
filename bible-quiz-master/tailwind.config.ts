import type { Config } from "tailwindcss";

/** Colors are CSS variables (see globals.css) so light, dark and print themes swap in one place. */
const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: v("canvas"),
        surface: v("surface"),
        ink: v("ink"),
        brand: v("brand"),
        "on-brand": v("on-brand"),
        primary: v("primary"),
        "on-primary": v("on-primary"),
        gold: { DEFAULT: v("gold"), ink: v("gold-ink"), soft: v("gold-soft") },
        royal: { DEFAULT: v("royal"), ink: v("royal-ink"), soft: v("royal-soft") },
        ok: { DEFAULT: v("ok"), soft: v("ok-soft") },
        bad: { DEFAULT: v("bad"), soft: v("bad-soft") },
      },
      fontFamily: {
        serif: ["Georgia", "Cambria", "'Times New Roman'", "serif"],
      },
      keyframes: {
        "pop-in": { "0%": { transform: "scale(.85)", opacity: "0" }, "100%": { transform: "scale(1)", opacity: "1" } },
        "slide-up": { "0%": { transform: "translateY(12px)", opacity: "0" }, "100%": { transform: "translateY(0)", opacity: "1" } },
        shake: { "0%,100%": { transform: "translateX(0)" }, "25%": { transform: "translateX(-6px)" }, "75%": { transform: "translateX(6px)" } },
        fall: { "0%": { transform: "translateY(-10vh) rotate(0deg)", opacity: "1" }, "100%": { transform: "translateY(105vh) rotate(720deg)", opacity: "0.9" } },
      },
      animation: {
        "pop-in": "pop-in .25s ease-out both",
        "slide-up": "slide-up .3s ease-out both",
        shake: "shake .3s ease-in-out",
        fall: "fall 2.6s linear forwards",
      },
    },
  },
  plugins: [],
} satisfies Config;

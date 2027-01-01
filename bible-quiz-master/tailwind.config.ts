import type { Config } from "tailwindcss";

/** Colors are CSS variables (see globals.css) so light, dark and print themes swap in one place. */
const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: v("canvas"),
        surface: v("surface"),
        ink: v("ink"),
        edge: v("edge"),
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
        serif: ["var(--font-title)", "Georgia", "serif"],
        sans: ["var(--font-body)", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 6px 0 rgb(var(--edge))",
        btn: "inset 0 3px 0 rgb(255 255 255 / .35), inset 0 -4px 0 rgb(0 0 0 / .14), 0 5px 0 rgb(var(--edge))",
        "btn-down": "inset 0 2px 0 rgb(255 255 255 / .3), 0 1px 0 rgb(var(--edge))",
      },
      keyframes: {
        bob: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-8px)" } },
        star: { "0%": { transform: "scale(0) rotate(-90deg)" }, "100%": { transform: "scale(1) rotate(0deg)" } },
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
        bob: "bob 2.4s ease-in-out infinite",
        star: "star .5s ease-out backwards",
      },
    },
  },
  plugins: [],
} satisfies Config;

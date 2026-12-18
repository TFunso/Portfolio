import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: "#14213D", 700: "#1F2F52", 50: "#EEF1F7" },
        gold: { DEFAULT: "#B8901F", light: "#E9D48A", 50: "#FBF4DC" },
        cream: "#FBF7EE",
      },
      fontFamily: {
        serif: ["Georgia", "Cambria", "'Times New Roman'", "serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;

import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    borderRadius: { none: "0", DEFAULT: "0", full: "9999px" },
    extend: {
      colors: {
        ink: "#0A0A0A",
        paper: "#FFFFFF",
        navy: "#0F2040",
        cream: "#F7F3EA",
        gold: "#C9A227",
        smoke: "#6B6B6B",
        line: "#E5E5E5",
      },
      fontFamily: {
        display: ["Anton", "Impact", "Arial Narrow", "sans-serif"],
        sans: ['"Archivo Variable"', "Archivo", "system-ui", "sans-serif"],
      },
      fontSize: {
        mega: ["clamp(3.25rem, 13vw, 11rem)", { lineHeight: "0.88", letterSpacing: "-0.01em" }],
        huge: ["clamp(2.5rem, 8.5vw, 6.5rem)", { lineHeight: "0.9" }],
        big: ["clamp(2rem, 5.5vw, 4rem)", { lineHeight: "0.92" }],
      },
      keyframes: {
        marquee: { "0%": { transform: "translateX(0)" }, "100%": { transform: "translateX(-50%)" } },
      },
      animation: { marquee: "marquee 20s linear infinite" },
    },
  },
  plugins: [],
} satisfies Config;

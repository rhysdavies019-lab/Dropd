import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        base: "#0B0D18", // page background
        surface: "#131627", // cards / sections
        raised: "#1A1E33", // raised panels, inputs
        line: "#262A44", // borders
        fg: "#F3F5FA", // main text
        muted: "#9AA0B8",
        dim: "#5B6080",
        gold: { DEFAULT: "#FFC23D", deep: "#C9A227", soft: "#FFE29A" }, // Velq gold — the one loud accent
        hot: "#FF3D6E", // "ends soon" urgency
        live: "#2EE59D", // live / in stock
        navy: "#2546B8", // Velq navy, brightened for dark UI
        // legacy names kept so nothing breaks
        ink: "#0B0D18",
        paper: "#131627",
        cream: "#1A1E33",
        smoke: "#9AA0B8",
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans Variable"', "system-ui", "sans-serif"],
        sans: ['"Inter Variable"', "system-ui", "sans-serif"],
      },
      fontSize: {
        mega: ["clamp(2.6rem, 9.5vw, 6rem)", { lineHeight: "1", letterSpacing: "-0.035em" }],
        huge: ["clamp(2.1rem, 7vw, 4.5rem)", { lineHeight: "1.02", letterSpacing: "-0.03em" }],
        big: ["clamp(1.7rem, 4.6vw, 3rem)", { lineHeight: "1.05", letterSpacing: "-0.03em" }],
      },
      borderRadius: { "4xl": "2rem" },
      boxShadow: {
        glow: "0 0 0 1px rgba(255,194,61,.35), 0 10px 40px -10px rgba(255,194,61,.45)",
        card: "0 1px 0 rgba(255,255,255,.04) inset, 0 20px 40px -24px rgba(0,0,0,.8)",
      },
      keyframes: {
        marquee: { "0%": { transform: "translateX(0)" }, "100%": { transform: "translateX(-50%)" } },
        pulseDot: { "0%,100%": { opacity: "1", transform: "scale(1)" }, "50%": { opacity: ".4", transform: "scale(.8)" } },
        shine: { "0%": { transform: "translateX(-120%) skewX(-20deg)" }, "60%,100%": { transform: "translateX(220%) skewX(-20deg)" } },
      },
      animation: { marquee: "marquee 28s linear infinite", pulseDot: "pulseDot 1.4s ease-in-out infinite", shine: "shine 3.2s ease-in-out infinite" },
    },
  },
  plugins: [],
} satisfies Config;

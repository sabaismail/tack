import type { Config } from "tailwindcss";

// Direction: a self-healing cutting mat (the canvas) under cool vellum chrome,
// with marigold "tack" accents. Peer cursor colours live in src/lib/constants.ts.
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        mat: { DEFAULT: "#2B5748", deep: "#1F4236", line: "#7FB09C" },
        vellum: { DEFAULT: "#F4F6F4", 2: "#E6ECE8", line: "#C9D4CD" },
        ink: { DEFAULT: "#14201B", soft: "#46564F", faint: "#7A8A83" },
        tack: { DEFAULT: "#F2B01E", hover: "#E2A00C" },
        signal: "#C9402A",
      },
      fontFamily: {
        sans: ['"Familjen Grotesk Variable"', "ui-sans-serif", "system-ui", "sans-serif"],
        hand: ['"Patrick Hand"', '"Comic Sans MS"', "cursive"],
      },
      boxShadow: {
        panel: "0 1px 0 rgba(20,32,27,.06), 0 8px 24px -8px rgba(20,32,27,.35)",
      },
      keyframes: {
        slideDown: {
          from: { transform: "translateY(-100%)", opacity: "0" },
          to: { transform: "translateY(0)", opacity: "1" },
        },
        toastIn: {
          from: { transform: "translateX(16px)", opacity: "0" },
          to: { transform: "translateX(0)", opacity: "1" },
        },
        pop: {
          from: { transform: "scale(.5)", opacity: "0" },
          to: { transform: "scale(1)", opacity: "1" },
        },
      },
      animation: {
        "slide-down": "slideDown .22s ease-out both",
        "toast-in": "toastIn .2s ease-out both",
        pop: "pop .18s cubic-bezier(.2,.9,.3,1.4) both",
      },
    },
  },
  plugins: [],
};

export default config;

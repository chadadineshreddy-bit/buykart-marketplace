import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: "#06070B",
        charcoal: "#0C0E14",
        graphite: "#131620",
        slateGlass: "rgba(19, 22, 32, 0.72)",
        electric: "#3B82F6",
        violetAccent: "#8B5CF6",
        cyanAccent: "#06B6D4",
        warmGold: "#F59E0B",
      },
      fontFamily: {
        sans: ["var(--font-jakarta)", "var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-jakarta)", "system-ui", "sans-serif"],
        editorial: ["var(--font-playfair)", "Georgia", "serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        glass: "0 16px 48px -12px rgba(0, 0, 0, 0.55), inset 0 1px 0 0 rgba(255, 255, 255, 0.08)",
        "glow-blue": "0 0 32px -4px rgba(59, 130, 246, 0.45)",
        "glow-violet": "0 0 32px -4px rgba(139, 92, 246, 0.45)",
        "glow-cyan": "0 0 28px -4px rgba(6, 182, 212, 0.4)",
        "glow-gold": "0 0 28px -4px rgba(245, 158, 11, 0.35)",
      },
      animation: {
        shimmer: "shimmer 1.8s infinite linear",
        "pulse-slow": "pulse 5s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        float: "float 6s ease-in-out infinite",
      },
      keyframes: {
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-6px)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;

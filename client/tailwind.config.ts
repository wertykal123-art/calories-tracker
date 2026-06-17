import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Dark, calm base with an energetic lime accent (health/protein).
        bg: "#0f1115",
        surface: "#171a21",
        "surface-2": "#1f232c",
        border: "#2a2f3a",
        muted: "#8b93a7",
        text: "#e8ebf2",
        accent: "#c2f04a", // lime — protein/health hero
        "accent-dim": "#9ec43a",
        kcal: "#ffb454", // amber — calories
        protein: "#c2f04a", // lime
        carbs: "#6ea8fe", // blue
        fat: "#f78da7", // pink
        good: "#4ade80",
        warn: "#fbbf24",
      },
      borderRadius: {
        xl: "1rem",
        "2xl": "1.25rem",
      },
      fontFamily: {
        sans: [
          "Inter",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
      boxShadow: {
        card: "0 1px 3px rgba(0,0,0,0.3), 0 1px 2px rgba(0,0,0,0.2)",
      },
    },
  },
  plugins: [],
} satisfies Config;

import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#2D5019", // darker forest green
          dark: "#1F3812", // hover states, darker accents
          light: "#4A6B3A", // lighter accents
          lighter: "#E8EDE6", // backgrounds, subtle highlights
        },
        background: {
          tint: "#F5F8F4", // page background sections
          DEFAULT: "#FFFFFF",
        },
        surface: {
          DEFAULT: "#E8EDE6", // muted green-gray for headers/footers
          light: "#F0F4ED", // lighter surface variant
        },
        gray: {
          100: "#F7F7F7",
          200: "#EEEEEE",
          400: "#9E9E9E",
          600: "#666666",
          800: "#333333",
        },
      },
      fontFamily: {
        sans: ["'DM Sans'", "-apple-system", "BlinkMacSystemFont", "'Segoe UI'", "sans-serif"],
      },
      boxShadow: {
        card: "0 2px 8px rgba(45, 80, 25, 0.08)",
        "card-hover": "0 12px 32px rgba(45, 80, 25, 0.18)",
      },
    },
  },
  plugins: [],
};
export default config;

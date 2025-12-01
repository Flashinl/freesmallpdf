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
          DEFAULT: "#5B7F52", // main olive green
          dark: "#4A6943", // hover states, darker accents
          light: "#7A9E71", // lighter accents
          lighter: "#E8F0E6", // backgrounds, subtle highlights
        },
        background: {
          tint: "#F5F8F4", // page background sections
          DEFAULT: "#FFFFFF",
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
        card: "0 2px 8px rgba(91, 127, 82, 0.08)",
        "card-hover": "0 12px 32px rgba(91, 127, 82, 0.18)",
      },
    },
  },
  plugins: [],
};
export default config;

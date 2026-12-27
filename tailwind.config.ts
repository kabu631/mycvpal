import type { Config } from "tailwindcss";
import defaultTheme from "tailwindcss/defaultTheme";

/**
 * myCVpal design tokens.
 *
 * `brand` is the logo's bright blue, `ink` the logo's navy. The legacy
 * `indigo` and `violet` palettes used across older components are remapped
 * onto these, so every screen picks up the brand without per-file rewrites.
 * New code should use `brand-*` and `ink-*`.
 */
const brand = {
  50: "#EEF6FE",
  100: "#D9EBFC",
  200: "#B5D7F9",
  300: "#84BCF4",
  400: "#4C9BEC",
  500: "#1F7FE3",
  600: "#0A6FD1",
  700: "#0A58A8",
  800: "#0E4987",
  900: "#113E6F",
  950: "#0B2747",
};

const ink = {
  50: "#F3F6FA",
  100: "#E3E9F2",
  200: "#C6D2E4",
  300: "#9EB0CE",
  400: "#6F86B0",
  500: "#4D6593",
  600: "#3A4F7A",
  700: "#2C3D63",
  800: "#1A2C50",
  900: "#0D2853",
  950: "#081A38",
};

const config: Config = {
  darkMode: 'class',
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        brand,
        ink,
        indigo: brand,
        violet: ink,
        purple: ink,
        paper: "#FBFAF7",
      },
      fontFamily: {
        sans: ["var(--font-sans)", ...defaultTheme.fontFamily.sans],
        display: ["var(--font-display)", "Georgia", ...defaultTheme.fontFamily.serif],
        mono: ["var(--font-geist-mono)", ...defaultTheme.fontFamily.mono],
      },
      boxShadow: {
        page: "0 1px 2px rgba(13,40,83,.06), 0 12px 32px -12px rgba(13,40,83,.22)",
      },
    },
  },
  plugins: [],
};
export default config;

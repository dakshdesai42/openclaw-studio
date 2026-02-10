import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        surface: "#0f172a",
        ink: "#e2e8f0",
        accent: "#22c55e",
        accentSoft: "#86efac"
      }
    }
  },
  plugins: []
};

export default config;

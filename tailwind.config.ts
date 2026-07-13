import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        base: "#fdfbf7",
        ink: "#3a352f",
        accent: "#e0a96d",
        accentDeep: "#c98a4b",
        sub: "#8a8178",
        good: "#4a9d7f",
        warn: "#c98a4b",
        bad: "#c96b6b",
      },
      fontFamily: {
        serif: ['"Hiragino Mincho ProN"', '"Yu Mincho"', "serif"],
      },
    },
  },
  plugins: [],
};

export default config;

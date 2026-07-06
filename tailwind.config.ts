import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#181D25",
          soft: "#333D4C",
          muted: "#6B7280",
        },
        surface: {
          DEFAULT: "#FFFFFF",
          subtle: "#F5F6F7",
          placeholder: "#E8EAED",
        },
        line: "#E0E3E7",
      },
      fontFamily: {
        display: ['"Oswald"', "sans-serif"],
        sans: ['"Inter"', "system-ui", "sans-serif"],
      },
      letterSpacing: {
        button: "0.15em",
      },
    },
  },
  plugins: [],
} satisfies Config;

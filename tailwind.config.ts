import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#f0f9f4",
          100: "#dcefe2",
          500: "#2f7a4f",
          600: "#256340",
          700: "#1c4d31",
          900: "#0f2a1b",
        },
      },
    },
  },
  plugins: [],
};

export default config;

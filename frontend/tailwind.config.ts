import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        canvas: "#F7F5F0",
        ink: "#1C1917",
        brand: {
          50: "#FDF2F2",
          100: "#FCE4E4",
          500: "#D63A3A",
          600: "#C12B2B",
          700: "#9E1F1F"
        },
        gold: {
          50: "#FEF9EC",
          100: "#FCEFC7",
          500: "#D99B16",
          600: "#B87E0A",
          700: "#8F6008"
        }
      }
    }
  },
  plugins: []
};

export default config;

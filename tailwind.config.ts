import type { Config } from "tailwindcss";
import typography from "@tailwindcss/typography";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./content/**/*.{md,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: "#0A192F",
        cyan: "#00AEEF",
        mist: "#E6F1FF",
        steel: "#8EA7C2",
        panel: "#10243F",
        ink: "#07111F",
        success: "#2EE59D",
        amber: "#F5B942",
        violet: "#A78BFA"
      },
      fontFamily: {
        sans: ["var(--font-main)", "Montserrat", "Poppins", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Orbitron", "Montserrat", "sans-serif"]
      },
      boxShadow: {
        glow: "0 0 40px rgba(0, 174, 239, 0.16)"
      }
    },
  },
  plugins: [typography],
};

export default config;

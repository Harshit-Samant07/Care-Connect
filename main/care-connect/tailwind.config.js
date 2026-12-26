/** @type {import('tailwindcss').Config} */
import forms from '@tailwindcss/forms';

export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#13231d",
        muted: "#53645c",
        line: "#d3dcd7",
        paper: "#f3f6f4",
        mint: "#e0eee7",
        green: { DEFAULT: "#0b4f3c", dark: "#073a2c" },
        amber: { DEFAULT: "#8a4b00", tint: "#fdeccb" },
        red: { DEFAULT: "#a8261c", tint: "#fbe9e7" },
      },
      fontFamily: { sans: ['"Public Sans"', "system-ui", "sans-serif"] },
    },
  },
  plugins: [forms],
}

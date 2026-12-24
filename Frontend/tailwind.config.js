/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        sans: ["'Plus Jakarta Sans'", "system-ui", "-apple-system", "sans-serif"],
        display: ["'Fraunces'", "Georgia", "serif"],
      },
      colors: {
        paper: "#FAF8F5",
        parchment: "#F1ECE3",
        espresso: "#141210",
        umber: "#1D1A17",
        "umber-soft": "#26221E",
        ink: "#1C1917",
        line: "#E5DFD4",
        "line-dark": "#2F2A24",
        clay: {
          50: "#FBF4F1",
          100: "#F4E4DC",
          200: "#E8C7B6",
          400: "#D97757",
          500: "#B44A2D",
          600: "#973C22",
          700: "#7A2F1A",
        },
        sage: {
          50: "#EFF5F1",
          100: "#DAE7DF",
          400: "#73AF91",
          500: "#2D5A45",
          600: "#234736",
        },
      },
      boxShadow: {
        soft: "0 2px 12px -4px rgba(28, 25, 23, 0.06), 0 1px 3px rgba(28, 25, 23, 0.04)",
        lift: "0 16px 32px -12px rgba(28, 25, 23, 0.14), 0 4px 10px -4px rgba(28, 25, 23, 0.06)",
        "dark-lift": "0 18px 36px -14px rgba(0, 0, 0, 0.55)",
      },
    },
  },
  plugins: [require("daisyui"), require("tailwind-scrollbar")],
  daisyui: {
    themes: ["light", "dark"],
    darkTheme: "dark",
  },
};

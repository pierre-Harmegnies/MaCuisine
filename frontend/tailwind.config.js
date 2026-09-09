/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', "system-ui", "sans-serif"],
      },
      colors: {
        cuisine: {
          50: "#fef7ee",
          100: "#fdedd3",
          200: "#fad7a5",
          300: "#f6bb6d",
          400: "#f19633",
          500: "#ee7b12",
          600: "#df6108",
          700: "#b94909",
          800: "#933a0e",
          900: "#77310f",
        },
      },
    },
  },
  plugins: [require("@tailwindcss/typography")],
};

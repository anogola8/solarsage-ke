/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef4ff",
          100: "#dbe6ff",
          500: "#2b5de0",
          600: "#1f49b8",
          700: "#163a94",
          900: "#0b1f4d"
        }
      }
    }
  },
  plugins: []
}

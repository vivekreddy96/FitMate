/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        darkBg: '#090d16',
        darkCard: 'rgba(17, 24, 39, 0.7)',
        neonCyan: '#06b6d4',
        neonGreen: '#10b981',
        neonOrange: '#f97316',
      },
      backdropBlur: {
        xs: '2px',
      }
    },
  },
  plugins: [],
}

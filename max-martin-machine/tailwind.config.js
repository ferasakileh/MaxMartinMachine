/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{vue,js}'],
  theme: {
    extend: {
      colors: {
        mmmBg: '#0f172a',
        mmmAccent: '#38bdf8',
      },
      boxShadow: {
        glow: '0 0 30px rgba(56, 189, 248, 0.25)',
      },
    },
  },
  plugins: [],
}
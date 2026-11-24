/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        forest: '#1B4332',
        paper: '#F4F4F0',
        charcoal: '#111827',
        earth: '#D97706',
      },
    },
  },
  plugins: [],
}

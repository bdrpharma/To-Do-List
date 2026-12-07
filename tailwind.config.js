/** @type {import('tailwindcss').Config} */
const shade = (n) => `rgb(var(--brand-${n}) / <alpha-value>)`

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: shade(50), 100: shade(100), 200: shade(200), 300: shade(300), 400: shade(400),
          500: shade(500), 600: shade(600), 700: shade(700), 800: shade(800), 900: shade(900),
        },
        ink: { 950: '#0a0c12', 900: '#10131c', 850: '#151926', 800: '#1b2030' },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(16,24,40,.04), 0 4px 16px -4px rgba(16,24,40,.06)',
        lift: '0 2px 4px rgba(16,24,40,.04), 0 16px 32px -8px rgba(16,24,40,.12)',
        glow: '0 8px 24px -6px rgb(var(--brand-500) / .45)',
      },
      keyframes: {
        shimmer: { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
      },
      animation: { shimmer: 'shimmer 2.5s linear infinite' },
    },
  },
  plugins: [],
}

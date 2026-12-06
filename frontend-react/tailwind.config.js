/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#F0F9F4',
          100: '#DBF1E5',
          200: '#BAE3CD',
          300: '#8DCFB0',
          400: '#5AB58E',
          500: '#349970',
          600: '#237B57',
          700: '#1B6246',
          800: '#164E38',
          900: '#0F3A2A',
          950: '#072017',
        },
        sage: {
          50: '#F4F7F5',
          100: '#E6ECE8',
          200: '#D0DDD4',
          300: '#B0C4B7',
          400: '#8AA595',
          500: '#6B8977',
          600: '#536D5E',
          700: '#42564B',
          800: '#36463D',
          900: '#2E3A33',
        },
        gold: {
          400: '#FBBF24',
          500: '#F59E0B',
          600: '#D97706',
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'subtle': '0 2px 10px rgba(0, 0, 0, 0.04)',
        'premium': '0 10px 30px -10px rgba(15, 58, 42, 0.12)',
        'elevated': '0 20px 40px -15px rgba(15, 58, 42, 0.15)',
      }
    },
  },
  plugins: [],
}


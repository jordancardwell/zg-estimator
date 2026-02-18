/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#e6f4ff',
          100: '#cce8ff',
          200: '#99d1ff',
          300: '#4db8ff',
          400: '#1DB4FF',
          500: '#0098f0',
          600: '#0081E2',
          700: '#0068b8',
          800: '#005091',
        },
      },
    },
  },
  plugins: [],
};

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        tele: {
          primary: '#1e5128',
          accent: '#4e9f3d',
          lime: '#8bc34a',
          gold: '#ffd700',
        },
      },
    },
  },
  plugins: [],
};

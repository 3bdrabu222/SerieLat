/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      container: {
        center: true,
        padding: '2rem',
        screens: { '2xl': '1400px' },
      },
      screens: { xs: '475px' },
      fontFamily: {
        sans: ['"IBM Plex Sans Arabic"', 'system-ui', 'sans-serif'],
        // Lalezar is drawn from hand-lettered film posters and covers Arabic + Latin.
        display: ['Lalezar', '"IBM Plex Sans Arabic"', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Warm neutrals: a projection room, not a blue dashboard.
        gray: {
          50: '#f8f5f2',
          100: '#efeae5',
          200: '#ddd5ce',
          300: '#c5bbb3',
          400: '#a1958d',
          500: '#7b7069',
          600: '#574e48',
          700: '#3a332f',
          800: '#211c1a',
          900: '#120f0e',
          950: '#0a0807',
        },
        red: {
          50: '#fff2f0',
          100: '#ffe1dc',
          200: '#ffc8bf',
          300: '#ffa294',
          400: '#ff6f5b',
          500: '#f4452f',
          600: '#d62f1c',
          700: '#b32414',
          800: '#932114',
          900: '#5a1710',
          950: '#330a06',
        },
      },
    },
  },
  plugins: [],
};

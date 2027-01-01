/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Urbanist"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      colors: {
        kinetic: {
          viewport: 'var(--bg-viewport)',
          canvas: 'var(--bg-canvas)',
          ivory: 'var(--k-ivory-100)',
          silver: 'var(--k-silver-300)',
          muted: 'var(--k-silver-400)',
          subtle: 'var(--k-silver-600)',
          emerald: 'var(--signal-active)',
          amber: 'var(--signal-warning)',
          rose: 'var(--signal-missed)',
        },
      },
      borderRadius: {
        tile: 'var(--tile-radius)',
        'tile-lg': 'var(--tile-radius-lg)',
      },
    },
  },
  plugins: [],
};

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./client/**/*.{html,js}'],
  theme: {
    extend: {
      colors: {
        tv: {
          bg: '#09090b',
          surface: '#141416',
          card: '#1c1c1f',
          border: '#2a2a2e',
          muted: '#8e8e93',
          text: '#f5f5f7',
          yellow: '#ffcc00',
          yellowDark: '#e6b800',
          purple: '#7c5cfc',
          green: '#34c759',
          red: '#ff453a',
        },
      },
      fontFamily: {
        display: ['-apple-system', 'BlinkMacSystemFont', '"SF Pro Display"', 'system-ui', 'sans-serif'],
        body: ['-apple-system', 'BlinkMacSystemFont', '"SF Pro Text"', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        poster: '6px',
      },
    },
  },
  plugins: [],
};

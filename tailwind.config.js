/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/react-app/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        walmart: {
          blue: '#0071CE',
          blueHover: '#005ea8',
          yellow: '#FFC220',
        },
        aurrera: {
          green: '#00833F',
          greenHover: '#006a33',
        },
        ios: {
          blue: '#007AFF',
          green: '#34C759',
          red: '#FF3B30',
          orange: '#FF9500',
          gray: '#8E8E93',
          bg: '#F2F2F7',
          card: '#FFFFFF',
          darkBg: '#1C1C1E',
          darkCard: '#2C2C2E',
          darkCard2: '#3A3A3C',
        }
      },
      borderRadius: {
        '4xl': '2rem',
      },
      backdropBlur: {
        xs: '2px',
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', 'SF Pro Display', 'Segoe UI', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

// tailwind.config.js - Projectning root folderiga

module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx}',
    './components/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: '#7c3aed',
        secondary: '#ec4899',
        dark: '#1a1a2e',
      },
    },
  },
  plugins: [],
};
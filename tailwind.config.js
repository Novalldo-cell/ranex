/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './hooks/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-sora)', 'Sora', 'system-ui', 'sans-serif'],
      },
      colors: {
        navy: {
          DEFAULT: '#0B1F3A',
          mid:     '#162F50',
          light:   '#1E3F6A',
        },
        brand: {
          blue:       '#2C7BE5',
          'blue-light': '#5B9FED',
          'blue-pale':  '#D6E8FF',
          accent:     '#00CFFF',
        },
      },
      borderColor: {
        DEFAULT: 'rgba(44,123,229,0.18)',
      },
    },
  },
  plugins: [],
}

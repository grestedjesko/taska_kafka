/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/app/**/*.{js,jsx,ts,tsx}',
    './src/components/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      borderRadius: {
        btn: '18px',
      },
      colors: {
        primary: '#4871ff',
        'page-bg': '#f3f3f3',
        'header-bg': '#f3f4f8',
        'card-border': '#E5E5E5',
        'text-main': '#1A1A1A',
        'text-muted': '#6B6B6B',
        'placeholder': '#A0A0A0',
      },
      fontFamily: {
        inter: ['var(--font-inter)', 'sans-serif'],
        sans: ['var(--font-dm-sans)', 'var(--font-inter)', 'sans-serif'],
      },
    },
  },
  plugins: [],
}

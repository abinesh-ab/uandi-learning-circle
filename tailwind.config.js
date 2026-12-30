/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          blue: '#2563EB',
          darkblue: '#1E40AF',
          yellow: '#D97706',
          gold: '#F59E0B',
          red: '#E11D48',
          slate: '#0F172A',
          lightbg: '#F8FAFC',
        },
        dream: {
          navy: '#213D62',
          green: '#6FBE4B',
          paper: '#F8F5ED',
          cream: '#FFFDF7',
          lavender: '#DCD5EF',
          yellow: '#F5E6A8',
          pink: '#EBCFD4',
          charcoal: '#30343B',
        },
      },
      fontFamily: {
        heading: ['Outfit', 'sans-serif'],
        body: ['Inter', 'sans-serif'],
        dreamDisplay: ['Fraunces', 'Playfair Display', 'Georgia', 'serif'],
        dreamHand: ['Caveat', 'Patrick Hand', 'cursive'],
        dreamNote: ['Patrick Hand', 'Caveat', 'cursive'],
      },
    },
  },
  plugins: [],
}

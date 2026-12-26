import forms from '@tailwindcss/forms'

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0e1633',
        muted: '#525c78',
        line: '#dde3ee',
        mist: '#f4f6fb',
        tint: '#e8eeff',
        brand: { DEFAULT: '#1746d1', dark: '#0f339f' },
        coral: { DEFAULT: '#ff6b4a', dark: '#b0341a', tint: '#ffede8' },
        leaf: { DEFAULT: '#0b6545', tint: '#dff4e9' },
        amber: { DEFAULT: '#8a4b00', tint: '#fdeccb' },
        red: { DEFAULT: '#b3221b', tint: '#fdeae8' },
      },
      fontFamily: { sans: ['"Onest Variable"', 'system-ui', 'sans-serif'] },
      // Height of the sticky header, and of the phone menu at the bottom.
      spacing: { header: '64px', tabbar: '64px' },
    },
  },
  plugins: [forms],
}

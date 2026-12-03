/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Inter Tight"', 'sans-serif'],
        sans: ['"Inter"', 'sans-serif'],
      },
      colors: {
        swiss: {
          canvas: '#FFFFFF',
          surface: '#F4F5F6',
          rule: '#CCCCCC',
          ink: '#000000',
          body: '#262626',
          muted: '#646464',
          navy: '#003453',
          slate: '#5A7D95',
          alert: '#C84B31',
          pass: '#2E7D5B',
          warm: '#E6A15C',
        },
      },
      borderRadius: {
        none: '0px',
        xs: '2px',
      },
    },
  },
  plugins: [],
};

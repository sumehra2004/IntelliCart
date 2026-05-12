/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        slate: {
          50: '#fbf8f3',
          100: '#f4eee5',
          200: '#e8d9c8',
          300: '#d8bea4',
          400: '#c49b78',
          500: '#ad7b55',
          600: '#93613f',
          700: '#744a32',
          800: '#533728',
          900: '#33251f',
          950: '#201713',
        },
        slateDeep: '#33251f',
        indigoElectric: '#93613f',
        ink: '#2f2925',
        porcelain: '#f6f1ea',
        linen: '#fffdf9',
        forest: '#6f5b4a',
        copper: '#c08457',
      },
      boxShadow: {
        premium: '0 18px 45px rgba(92, 62, 40, 0.12)',
        soft: '0 12px 32px rgba(92, 62, 40, 0.09)',
      },
      borderRadius: {
        xl2: '1.25rem',
      },
    },
  },
  plugins: [],
}

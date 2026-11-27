/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        page: '#E9EBDA',
        card: '#FFFFFF',
        surface: '#F6F6F4',
        line: '#ECECE6',
        ink: '#111111',
        mute: '#8A8A8A',
        lime: { DEFAULT: '#D9EC5B', deep: '#B9D12E', soft: '#EEF6B0' },
        blush: { DEFAULT: '#F8CDF8', soft: '#FCE8FC' },
        sky: { DEFAULT: '#6DB6D3', soft: '#D8EDF5' },
        coral: { DEFAULT: '#F4512C', soft: '#FDE0D8' },
        sun: { DEFAULT: '#F8C531', soft: '#FDF1C8' },
      },
      borderRadius: { card: '28px', tile: '20px', pill: '9999px' },
      boxShadow: {
        card: '0 1px 0 rgba(0,0,0,.02), 0 8px 24px rgba(17,17,17,.04)',
        pop: '0 12px 32px rgba(17,17,17,.12)',
      },
      fontFamily: { sans: ['"Plus Jakarta Sans Variable"', 'system-ui', 'sans-serif'] },
      backgroundImage: {
        'grad-cta': 'linear-gradient(90deg, #D9EC5B 0%, #F5D0E6 100%)',
        'grad-lime-pink': 'linear-gradient(135deg, #D9EC5B 0%, #F8CDF8 100%)',
      },
    },
  },
  plugins: [],
};
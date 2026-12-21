/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0a0a0b',
        card: '#141518',
        card2: '#1a1b1f',
        line: '#26282c',
        muted: '#8b8e94',
        soft: '#c9cacf',
        ink: '#0a0a0b',
        paper: '#f4f4f5',
        edge: '#e2e3e6',
        ok: '#1f7a3d',
        gold: '#f5b82e',
        danger: '#e5484d',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        cond: ['"Roboto Condensed"', 'Inter', 'sans-serif'],
      },
      maxWidth: { site: '1240px' },
      keyframes: {
        fadeUp: { from: { opacity: 0, transform: 'translateY(10px)' }, to: { opacity: 1, transform: 'none' } },
        fadeIn: { from: { opacity: 0 }, to: { opacity: 1 } },
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
        wheel: { '0%': { opacity: 1, transform: 'translate(-50%,0)' }, '100%': { opacity: 0, transform: 'translate(-50%,8px)' } },
      },
      animation: {
        fadeUp: 'fadeUp .45s ease both',
        fadeIn: 'fadeIn .2s ease both',
        float: 'float 7s ease-in-out infinite',
        wheel: 'wheel 1.6s infinite',
      },
    },
  },
  plugins: [],
};

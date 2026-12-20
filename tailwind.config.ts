import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    container: { center: true, padding: '1.75rem', screens: { '2xl': '1440px' } },
    extend: {
      colors: {
        canvas: 'var(--background)',
        surface: 'var(--surface)',
        ink: 'var(--foreground)',
        border: 'var(--border)',
        muted: 'var(--muted)',
        primary: { DEFAULT: 'var(--primary)', hover: 'var(--primary-hover)', soft: 'var(--primary-soft)' },
        secondary: { DEFAULT: 'var(--secondary)', soft: 'var(--secondary-soft)' },
        positive: { DEFAULT: 'var(--success)', soft: 'var(--success-soft)' },
        warning: { DEFAULT: 'var(--warning)', soft: 'var(--warning-soft)' },
        danger: { DEFAULT: 'var(--danger)', soft: 'var(--danger-soft)' },
        navy: {
          DEFAULT: 'var(--foreground)',
          50: '#F4F7FB',
          100: '#E7EDF6',
          400: '#6B7A90',
          600: '#2C4059',
          700: '#22344B',
          800: '#192A43',
          900: '#122033',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'Inter', 'system-ui', 'sans-serif'],
        heading: ['var(--font-inter)', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      borderRadius: { md: '10px', lg: '12px', xl: '14px', '2xl': '16px' },
      boxShadow: {
        card: '0 1px 2px rgba(25, 42, 67, 0.04)',
        'card-hover': '0 6px 20px rgba(25, 42, 67, 0.08)',
        pop: '0 16px 44px rgba(25, 42, 67, 0.16)',
      },
      keyframes: {
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        'fade-up': { '0%': { opacity: '0', transform: 'translateY(6px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
      },
      animation: {
        shimmer: 'shimmer 1.6s infinite',
        'fade-up': 'fade-up 260ms ease-out both',
      },
      transitionDuration: { 180: '180ms', 220: '220ms' },
    },
  },
  plugins: [require('tailwindcss-animate')],
};
export default config;

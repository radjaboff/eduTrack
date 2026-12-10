/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    screens: {
      sm: '640px',
      md: '768px',
      lg: '1024px',
      xl: '1280px',
    },
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        primary: {
          50: 'var(--color-primary-50)',
          100: 'var(--color-primary-100)',
          600: 'var(--color-primary-600)',
          700: 'var(--color-primary-700)',
        },
        cyan: 'var(--color-accent-cyan)',
        bg: 'var(--color-bg)',
        sidebar: 'var(--color-sidebar)',
        surface: 'var(--color-surface)',
        'surface-2': 'var(--color-surface-elevated)',
        border: 'var(--color-border)',
        'border-hover': 'var(--color-border-hover)',
        text: 'var(--color-text)',
        muted: 'var(--color-muted)',
        success: {
          DEFAULT: 'var(--color-success)',
          bg: 'var(--color-success-bg)',
        },
        warning: {
          DEFAULT: 'var(--color-warning)',
          bg: 'var(--color-warning-bg)',
        },
        danger: {
          DEFAULT: 'var(--color-danger)',
          bg: 'var(--color-danger-bg)',
        },
        info: {
          DEFAULT: 'var(--color-info)',
          bg: 'var(--color-info-bg)',
        },
      },
      borderRadius: {
        card: '12px',
        control: '8px',
      },
      boxShadow: {
        card: '0 1px 0 0 rgba(148, 163, 184, 0.08) inset, 0 10px 28px -12px rgba(4, 9, 24, 0.7)',
        modal: '0 24px 60px rgba(4, 9, 24, 0.85)',
        glow: '0 0 24px rgba(59, 130, 246, 0.32)',
      },
    },
  },
  plugins: [],
};

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  important: true,
  theme: {
    extend: {
      screens: {
        'fl-sm': '600px',
        'fl-md': '960px',
        'fl-lg': '1280px',
        'fl-xl': '1920px',
      },
      borderRadius: {
        'ot-xs': 'var(--ot-radius-xs)',
        'ot-sm': 'var(--ot-radius-sm)',
        'ot-lg': 'var(--ot-radius-lg)',
        'ot-pill': 'var(--ot-radius-pill)',
      },
      colors: {
        'ot-surface': 'var(--ot-color-surface)',
        'ot-text': 'var(--ot-color-text)',
        'ot-muted': 'var(--ot-color-text-muted)',
        'ot-border': 'var(--ot-color-border)',
        'ot-divider': 'var(--ot-color-divider)',
        'ot-primary': 'var(--ot-color-primary)',
        'ot-on-primary': 'var(--ot-color-on-primary)',
        'ot-link': 'var(--ot-color-link)',
        'ot-focus': 'var(--ot-color-focus)',
        'ot-error': 'var(--ot-color-error)',
        'ot-hover': 'var(--ot-color-hover)',
        'formatif-blue': '#3939ff',
        'formatif-blue-lighter': '#e7e7ff',
      },
    },
  },
  plugins: [],
};

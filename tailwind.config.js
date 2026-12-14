/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './views/**/*.html',
    './public/js/**/*.js'
  ],
  theme: {
    extend: {
      colors: {
        sp: {
          canvas: 'var(--sp-canvas)',
          float: 'var(--sp-float)',
          well: 'var(--sp-well)',
          glass: 'var(--sp-glass)',
          'glass-2': 'var(--sp-glass-2)',
          'glass-3': 'var(--sp-glass-3)',
          line: 'var(--sp-line)',
          'line-2': 'var(--sp-line-2)',
          field: 'var(--sp-field-line)',
          text: 'var(--sp-text)',
          muted: 'var(--sp-muted)',
          faint: 'var(--sp-faint)',
          primary: 'var(--sp-primary)',
          'primary-ink': 'var(--sp-primary-ink)',
          'primary-soft': 'var(--sp-primary-soft)',
          cta: 'var(--sp-cta)',
          'on-cta': 'var(--sp-on-cta)',
          ink: 'var(--sp-ink)',
          'on-ink': 'var(--sp-on-ink)',
          up: 'var(--sp-up)',
          'up-soft': 'var(--sp-up-soft)',
          warn: 'var(--sp-warn)',
          'warn-soft': 'var(--sp-warn-soft)',
          down: 'var(--sp-down)',
          'down-soft': 'var(--sp-down-soft)',
          sea: 'var(--sp-sea)',
          'sea-soft': 'var(--sp-sea-soft)',
          shell: 'var(--sp-shell)',
          'on-shell': 'var(--sp-on-shell)',
          'on-shell-muted': 'var(--sp-on-shell-muted)'
        },
        brand: {
          50: '#EFF5FF',
          100: '#DBE8FE',
          200: '#BFD7FE',
          300: '#93BBFD',
          400: '#6095FA',
          500: '#2E72F6',
          600: '#155EEF',
          700: '#1048C7',
          800: '#123996',
          900: '#0F296B',
          950: '#08173E'
        },
        accent: {
          50: '#FFF4ED',
          100: '#FFE6D5',
          200: '#FECEAA',
          300: '#FDAB74',
          400: '#FB803C',
          500: '#F96416',
          600: '#EA4C0B',
          700: '#C23B0B',
          800: '#9A300F',
          900: '#7C2910'
        }
      },
      fontFamily: {
        display: [
          '"Barlow Condensed"',
          '"Barlow"',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'sans-serif'
        ],
        sans: [
          '"Barlow"',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif'
        ]
      },
      borderRadius: {
        pane: '22px',
        sheet: '28px',
        field: '14px',
        menu: '20px'
      },
      boxShadow: {
        pane: 'var(--sp-shadow)',
        lift: 'var(--sp-shadow-lift)',
        pop: 'var(--sp-shadow-pop)'
      }
    }
  },
  plugins: []
};

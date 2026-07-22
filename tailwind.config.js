/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        // Deep violet — shifted so brand-500 = #7c3aed throughout the app
        brand: {
          50:  '#f5f3ff',
          100: '#ede9fe',
          200: '#ddd6fe',
          300: '#c4b5fd',
          400: '#a78bfa',
          500: '#7c3aed',
          600: '#6d28d9',
          700: '#5b21b6',
          800: '#4c1d95',
          900: '#3b1278',
        },
        // Warm neutral system
        ink: {
          50:  '#eceae4',   // page background — warm gray
          75:  '#f0eee8',   // slightly lighter
          100: '#f5f4ef',   // card / panel surface
          150: '#eae8e1',   // subtle dividers
          200: '#dddbd2',   // borders
          300: '#c4c1b4',   // muted borders / placeholders
          400: '#9a9789',   // muted text
          500: '#6e6b5e',   // secondary text
          600: '#4a4840',   // body text
          700: '#302e28',   // strong text
          800: '#1d1c18',   // headings
          900: '#111110',   // primary text
        },
        // Semantic state colors — used flat, never as background wash
        success: '#059669',
        warning: '#d97706',
        danger:  '#ef4444',
        info:    '#2563eb',
      },
      fontFamily: {
        sans: ['"Space Grotesk"', '"Manrope"', '"Segoe UI"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'Menlo', 'monospace'],
      },
      boxShadow: {
        // Studio card system — soft, layered, never harsh. Solid surfaces, no glass.
        card:   '0 1px 2px rgba(17,17,16,0.03), 0 3px 10px rgba(17,17,16,0.04)',
        soft:   '0 2px 8px rgba(17,17,16,0.04), 0 12px 32px rgba(17,17,16,0.05)',
        float:  '0 4px 16px rgba(17,17,16,0.05), 0 20px 52px rgba(17,17,16,0.07)',
        hover:  '0 6px 24px rgba(17,17,16,0.08), 0 24px 56px rgba(17,17,16,0.09)',
        inset:  'inset 0 1px 3px rgba(17,17,16,0.06)',
      },
      borderRadius: {
        '2xl':  '16px',
        '3xl':  '24px',
        '4xl':  '32px',
        '5xl':  '40px',
      },
      letterSpacing: {
        label: '0.08em',
        wide:  '0.12em',
        wider: '0.18em',
      },
      keyframes: {
        'shop-hint': {
          '0%, 60%, 100%': { transform: 'scale(1)' },
          '66%': { transform: 'scale(0.88)' },
          '74%': { transform: 'scale(1.06)' },
          '82%': { transform: 'scale(1)' },
        },
        'shop-ring': {
          '0%, 58%': { opacity: '0', transform: 'scale(1)' },
          '68%': { opacity: '0.55', transform: 'scale(1)' },
          '100%': { opacity: '0', transform: 'scale(1.7)' },
        },
      },
      animation: {
        'shop-hint': 'shop-hint 3.6s ease-in-out infinite',
        'shop-ring': 'shop-ring 3.6s ease-out infinite',
      },
    }
  },
  plugins: []
};

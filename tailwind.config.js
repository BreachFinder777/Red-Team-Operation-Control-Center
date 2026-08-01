/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Space Grotesk"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        // ── Sleek dark theme ──
        htb: {
          green:  '#7dd33b',
          dark:   '#161d29',
          node:   '#11161f',
          bg:     '#0a0e14',
          panel:  '#161d29',
          border: '#1f2937',
          text:   '#8b98a9',
        },
        cyber: {
          cyan:    '#7dd33b',
          red:     '#f47070',
          emerald: '#7dd33b',
          amber:   '#f0a65a',
          purple:  '#a78bfa',
          blue:    '#5da7ff',
        },
        dark: {
          900: '#0a0e14',
          800: '#11161f',
          700: '#161d29',
          600: '#1a2230',
          500: '#1f2937',
        },
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in': 'fadeIn 0.2s ease-out',
        'slide-in': 'slideIn 0.25s ease-out',
        'scan': 'scan 2s linear infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideIn: {
          '0%': { opacity: '0', transform: 'translateX(-8px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        scan: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100vh)' },
        },
      },
      boxShadow: {
        'panel':       '0 4px 24px rgba(0,0,0,0.4)',
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
};

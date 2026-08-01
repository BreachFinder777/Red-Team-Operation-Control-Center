/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        // Design tokens — see src/theme.ts
        ink: '#101214',
        panel: '#16181b',
        raised: '#1d2126',
        edge: '#2b2f34',
        paper: '#e6e4df',
        mute: '#8b8a85',
        faint: '#55524d',
        signal: '#e6b800',
        sev: {
          critical: '#e04a3a',
          high: '#e0832d',
          medium: '#c9a227',
          low: '#4d8f6a',
          info: '#7d7d79',
        },
      },
    },
  },
  plugins: [],
};

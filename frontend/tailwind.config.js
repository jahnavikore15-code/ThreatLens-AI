/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cyber: {
          bg: '#040914',
          surface: '#081121',
          panel: '#0c182c',
          border: '#172b47',
          cyan: '#22d3ee',
          blue: '#3b82f6',
          purple: '#a855f7',
          red: '#f43f5e',
          amber: '#f59e0b',
          emerald: '#10b981',
        },
      },
      fontFamily: {
        sans: ['"Space Grotesk"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        'neon-cyan': '0 0 24px rgba(34, 211, 238, 0.22)',
        'neon-purple': '0 0 24px rgba(168, 85, 247, 0.22)',
        'neon-red': '0 0 24px rgba(244, 63, 94, 0.24)',
      },
    },
  },
  plugins: [],
};

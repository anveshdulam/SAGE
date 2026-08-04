/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: 'hsl(var(--bg))',
        surface: 'hsl(var(--surface))',
        primary: {
          DEFAULT: 'hsl(var(--arcane))',
          hover: 'hsl(var(--arcane) / 0.8)',
        },
        text: {
          primary: 'hsl(var(--text-primary))',
          muted: 'hsl(var(--text-muted))',
        },
        arcane: 'hsl(var(--arcane))',
        citation: 'hsl(var(--citation))',
        ember: 'hsl(var(--ember))',
        hp: {
          full: 'hsl(var(--hp-full))',
          mid: 'hsl(var(--hp-mid))',
          low: 'hsl(var(--hp-low))',
        },
        border: 'var(--border)'
      },
      fontFamily: {
        display: ['Space Grotesk', 'sans-serif'],
        sans: ['Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      boxShadow: {
        'hairline': 'inset 0 1px 0 0 hsl(0 0% 100% / 0.04)',
      },
      animation: {
        'shake': 'shake 220ms ease-in-out',
        'sheen': 'sheen 4.5s infinite linear',
      },
      keyframes: {
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%, 60%': { transform: 'translateX(-4px)' },
          '40%, 80%': { transform: 'translateX(4px)' },
        },
        sheen: {
          '0%': { transform: 'translateX(-120%)' },
          '100%': { transform: 'translateX(120%)' },
        }
      }
    },
  },
  plugins: [],
}

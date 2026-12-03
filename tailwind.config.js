/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#050507',
          900: '#0A0A0D',
          850: '#0E0E12',
          800: '#13131A',
          750: '#1A1A22',
          700: '#22222C',
        },
        /* Semantic colours resolve through CSS variables so a theme can
           retune them. The literals that worked on a near-black ground fail
           contrast badly on white — a risk colour nobody can read is worse
           than no colour at all. Stored as "R G B" triplets so Tailwind's
           opacity modifiers (bg-mint-500/[0.09]) keep working. */
        mint: {
          300: 'rgb(var(--c-mint-300) / <alpha-value>)',
          400: 'rgb(var(--c-mint-400) / <alpha-value>)',
          500: 'rgb(var(--c-mint-500) / <alpha-value>)',
          600: 'rgb(var(--c-mint-600) / <alpha-value>)',
        },
        caution: {
          400: 'rgb(var(--c-caution-400) / <alpha-value>)',
          500: 'rgb(var(--c-caution-500) / <alpha-value>)',
        },
        danger: {
          400: 'rgb(var(--c-danger-400) / <alpha-value>)',
          500: 'rgb(var(--c-danger-500) / <alpha-value>)',
        },
        critical: {
          400: 'rgb(var(--c-critical-400) / <alpha-value>)',
          500: 'rgb(var(--c-critical-500) / <alpha-value>)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        lift: '0 1px 0 0 rgba(255,255,255,0.06) inset, 0 20px 60px -24px rgba(0,0,0,0.9)',
        glow: '0 0 0 1px rgba(95,227,182,0.25), 0 18px 60px -20px rgba(45,203,151,0.35)',
      },
      keyframes: {
        'sweep': { '0%': { transform: 'translateY(-110%)' }, '100%': { transform: 'translateY(210%)' } },
        'pulse-ring': { '0%': { transform: 'scale(0.8)', opacity: '0.55' }, '100%': { transform: 'scale(1.9)', opacity: '0' } },
        'float-slow': { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
        'shimmer': { '100%': { transform: 'translateX(100%)' } },
      },
      animation: {
        sweep: 'sweep 2.4s cubic-bezier(.4,0,.2,1) infinite',
        'pulse-ring': 'pulse-ring 2.8s cubic-bezier(.2,.6,.3,1) infinite',
        'float-slow': 'float-slow 7s ease-in-out infinite',
        shimmer: 'shimmer 1.6s infinite',
      },
    },
  },
  plugins: [],
}

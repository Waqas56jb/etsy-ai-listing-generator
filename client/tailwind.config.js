/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  // the original stylesheet defines its own .container (max-width:1180px) —
  // Tailwind's built-in container plugin is disabled so it can own that name.
  corePlugins: { container: false },
  theme: {
    extend: {
      /* ---- design tokens (1:1 with the original :root variables) ---- */
      colors: {
        ink: '#111827',
        'ink-2': '#1F2937',
        paper: '#FBF7F0',
        card: '#FFFFFF',
        line: '#E8E0D3',
        muted: '#6B7280',
        magenta: '#E23E7D',
        cyan: '#12B5CB',
        amber: '#FFB703',
        ok: '#16A34A',
        danger: '#DC2626',
        /* dark-surface greys used inside the ink sections */
        'slate-line': '#2B3648',
        'slate-text': '#C7CDD8',
        'slate-hover': '#243044',
        'slate-dim': '#9CA3AF',
        teal: '#0B7E8E',
      },
      fontFamily: {
        display: ['Fraunces', 'serif'],
        body: ['"Albert Sans"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      borderRadius: {
        card: '14px', // --radius
      },
      boxShadow: {
        card: '0 10px 30px rgba(17,24,39,.08)', // --shadow
      },

      /* ---- the original max-width media queries, preserved exactly ---- */
      screens: {
        'max-600': { max: '600px' },
        'max-860': { max: '860px' },
        'max-880': { max: '880px' },
        'max-900': { max: '900px' },
        'max-920': { max: '920px' },
        'max-940': { max: '940px' },
        'max-960': { max: '960px' },
        'max-1000': { max: '1000px' },
        'max-1020': { max: '1020px' },
      },

      /* ---- keyframes from the original stylesheet ---- */
      keyframes: {
        blink: { '50%': { opacity: '0' } },
        stamp: { to: { opacity: '1', transform: 'scale(1)' } },
        scroll: { to: { transform: 'translateX(-50%)' } },
        spin: { to: { transform: 'rotate(360deg)' } },
      },
      animation: {
        blink: 'blink 1s infinite',
        stamp: 'stamp .3s forwards',
        scroll: 'scroll 28s linear infinite',
        spin: 'spin .7s linear infinite',
      },
    },
  },
  plugins: [],
}

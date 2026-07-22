/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  // the console defines its own .container-less layout; Tailwind's container
  // plugin is unused here but disabled to stay identical to the client app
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
        /* dark-surface greys used inside the ink sidebar */
        'slate-line': '#2B3648',
        'slate-text': '#C7CDD8',
        'slate-hover': '#243044',
        'slate-dim': '#9CA3AF',
        teal: '#0B7E8E',
        gold: '#946A00',
        /* the workflow editor surface */
        'editor-bg': '#0F1623',
        'editor-fg': '#D7E3F4',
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
      /* the original max-width media query, preserved exactly */
      screens: {
        'max-1000': { max: '1000px' },
      },
      keyframes: {
        spin: { to: { transform: 'rotate(360deg)' } },
      },
      animation: {
        spin: 'spin .7s linear infinite',
      },
    },
  },
  plugins: [],
}

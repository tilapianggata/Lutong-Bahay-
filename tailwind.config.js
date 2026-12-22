export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: { bg: 'var(--bg)', card: 'var(--card)', ink: 'var(--ink)', mut: 'var(--mut)', ac: 'var(--ac)', acink: 'var(--acink)', line: 'var(--line)', tint: 'var(--tint)' },
      fontFamily: { display: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'], sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'] },
    },
  },
}

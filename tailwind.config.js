export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: { bg: 'var(--bg)', card: 'var(--card)', ink: 'var(--ink)', mut: 'var(--mut)', ac: 'var(--ac)', acink: 'var(--acink)', line: 'var(--line)' },
      fontFamily: { display: ['"Baloo 2"', 'system-ui', 'sans-serif'], sans: ['Nunito', 'system-ui', 'sans-serif'] },
    },
  },
}

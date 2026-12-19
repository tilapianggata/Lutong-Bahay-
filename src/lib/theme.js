export const getTheme = () => { try { return localStorage.getItem('theme') } catch { return null } }
export function applyTheme(t) {
  const dark = t ? t === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches
  document.documentElement.classList.toggle('dark', dark)
}
export function toggleTheme() {
  const t = document.documentElement.classList.contains('dark') ? 'light' : 'dark'
  try { localStorage.setItem('theme', t) } catch { /* private mode: theme just won't persist */ }
  applyTheme(t)
}

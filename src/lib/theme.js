// Stored value: 'light' | 'dark' | nothing (= follow the phone).
export const getTheme = () => { try { return localStorage.getItem('theme') } catch { return null } }
export function applyTheme(t) {
  const dark = t === 'dark' || (t !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark', dark)
}
export function setThemeMode(mode) { // 'light' | 'dark' | 'system'
  try { mode === 'system' ? localStorage.removeItem('theme') : localStorage.setItem('theme', mode) } catch { /* private mode: will not persist */ }
  applyTheme(mode === 'system' ? null : mode)
}
export function toggleTheme() { setThemeMode(document.documentElement.classList.contains('dark') ? 'light' : 'dark') }

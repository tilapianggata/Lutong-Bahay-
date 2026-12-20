// Serving calculator. Main ingredients scale 1:1, seasonings and cooking liquids scale less than 1:1.
const SOFT = ['seasoning', 'spice']
export const mainOf = (r) => r.ings.find((i) => i.is_main) || r.ings[0]
export const servingsFor = (r, f) => Math.max(1, Math.round(r.base_servings * f))

export function factorFor(ing, f) {
  const soft = SOFT.includes(ing.category) || (ing.category === 'other' && ing.is_staple) // toyo, asin, mantika, tubig...
  return soft ? Math.max(0.3, 1 + (f - 1) * 0.75) : f
}
export const scaleIngredients = (r, f) => r.ings.map((i) => ({ ...i, qty: Number(i.quantity) * factorFor(i, f) }))

const FR = { 0.25: '¼', 0.5: '½', 0.75: '¾' }
function frac(n) {
  const w = Math.floor(n), r = +(n - w).toFixed(2)
  if (r === 0) return String(w)
  return FR[r] ? (w ? `${w} ${FR[r]}` : FR[r]) : String(+n.toFixed(2))
}
export function fmtQty(q, unit) {
  if (['cup', 'tbsp', 'tsp'].includes(unit)) return frac(Math.max(0.25, Math.round(q * 4) / 4))
  if (['pcs', 'cloves', 'bundle'].includes(unit)) return String(Math.max(1, Math.round(q)))
  if (unit === 'g') return String(q >= 100 ? Math.round(q / 5) * 5 : Math.round(q))
  if (unit === 'kg' || unit === 'l') return String(+q.toFixed(2))
  return String(+q.toFixed(1))
}

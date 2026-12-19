// Recommendation rules. SAFETY COMES FIRST: check() filters, then rank() sorts what is left.
const LEVEL = { beginner: 0, intermediate: 1, advanced: 2, professional: 3 }
const AVOID = { vegan: ['meat', 'seafood', 'egg', 'dairy'], vegetarian: ['meat', 'seafood'], pescatarian: ['meat'] }

export function prepare(r) {
  const ings = r.recipe_ingredients.map((ri) => ({ ...ri.ingredients, quantity: ri.quantity, unit: ri.unit, is_main: ri.is_main, optional: ri.optional }))
  return {
    ...r,
    ings,
    steps: [...(r.recipe_instructions || [])].sort((a, b) => a.step_no - b.step_no),
    // Allergens are computed from the real ingredient rows (optional ones included), never typed by hand.
    allergens: [...new Set(ings.flatMap((i) => i.allergens))],
    allChecked: ings.length > 0 && ings.every((i) => i.allergen_checked),
  }
}

// prefs = { allergies: ['eggs'], other: ['mango'], diet: 'vegan' }
export function check(r, prefs) {
  const reasons = []
  const avoid = AVOID[prefs.diet] || []
  const restricted = prefs.allergies.length > 0 || prefs.other.length > 0 || avoid.length > 0
  if (restricted && !r.allChecked) reasons.push('Its allergen information is incomplete, so we cannot confirm it is safe')
  prefs.allergies.forEach((a) => r.allergens.includes(a) && reasons.push(`Contains ${a.replace('_', ' ')}`))
  prefs.other.forEach((o) => {
    const t = o.toLowerCase().trim()
    if (t && r.ings.some((i) => i.name.toLowerCase().includes(t))) reasons.push(`Contains ${o}`)
  })
  if (r.ings.some((i) => !i.optional && i.contains.some((c) => avoid.includes(c)))) reasons.push(`Not ${prefs.diet}`)
  return { ok: reasons.length === 0, reasons }
}

export function rank(recipes, have, assumeStaples, experience) {
  const lvl = LEVEL[experience] ?? 0
  return recipes
    .map((r) => {
      const need = r.ings.filter((i) => !i.optional && !(assumeStaples && i.is_staple))
      const matched = need.filter((i) => have.has(i.id))
      const missing = need.filter((i) => !have.has(i.id))
      const harder = Math.max(0, (LEVEL[r.difficulty] ?? 0) - lvl)
      const pct = need.length ? matched.length / need.length : 0
      const names = matched.slice(0, 3).map((i) => i.name).join(', ')
      const reason = `You have ${matched.length} of ${need.length} key ingredients (${names}). ` +
        (missing.length ? `Kulang pa: ${missing.map((i) => i.name).join(', ')}. ` : 'Kumpleto ka na! ') +
        (harder ? 'A bit harder than your level, but doable.' : '')
      return { r, matched, missing, pct, score: pct - harder * 0.1, reason }
    })
    .filter((x) => x.matched.length > 0)
    .sort((a, b) => b.score - a.score)
}

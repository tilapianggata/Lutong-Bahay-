import { mainOf } from './scale'
// Quick filters built from data already in each recipe, so they keep working as you add more recipes.
export const FILTERS = [
  { id: 'breakfast', label: 'Almusal', test: (r) => r.meal_types.includes('breakfast') },
  { id: 'quick', label: 'Mabilis', test: (r) => r.prep_minutes + r.cook_minutes <= 30 },
  { id: 'beginner', label: 'Beginner', test: (r) => r.difficulty === 'beginner' },
  { id: 'meat', label: 'Karne', test: (r) => mainOf(r)?.category === 'meat' },
  { id: 'veggie', label: 'Gulay', test: (r) => mainOf(r)?.category === 'vegetable' },
]

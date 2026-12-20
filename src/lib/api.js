import { supabase } from './supabase'
import { prepare } from './recommend'

let cache = null // public recipe catalog only, safe to keep in memory
export async function loadRecipes() {
  if (cache) return cache
  const { data, error } = await supabase
    .from('recipes')
    .select('*, recipe_ingredients(quantity, unit, is_main, optional, ingredients(*)), recipe_instructions(step_no, body)')
    .order('name')
  if (error) throw error
  cache = data.map(prepare)
  return cache
}

export async function loadIngredients() {
  const { data, error } = await supabase.from('ingredients').select('id, name, category, is_staple').order('name')
  if (error) throw error
  return data
}

export async function savePreferences(v) {
  const { error } = await supabase.rpc('save_preferences', {
    p_allergies: v.allergies, p_diet: v.diet, p_diet_note: v.dietNote || '',
    p_experience: v.experience, p_equipment: v.equipment, p_budget: v.budget,
  })
  if (error) throw error
}

// ---- Phase 2: favorites, cooking history, ratings, meal plans (all protected by Row Level Security) ----
const ok = ({ error }) => { if (error) throw error }

export async function getFavoriteIds() {
  const { data, error } = await supabase.from('favorites').select('recipe_id')
  if (error) throw error
  return new Set(data.map((x) => x.recipe_id))
}
export async function setFavorite(uid, rid, on) {
  ok(on
    ? await supabase.from('favorites').upsert({ user_id: uid, recipe_id: rid })
    : await supabase.from('favorites').delete().eq('user_id', uid).eq('recipe_id', rid))
}
export async function getMyRatings() {
  const { data, error } = await supabase.from('recipe_ratings').select('recipe_id, rating')
  if (error) throw error
  return Object.fromEntries(data.map((x) => [x.recipe_id, x.rating]))
}
export async function logCooked(uid, rid, servings, rating) {
  ok(await supabase.from('cooking_history').insert({ user_id: uid, recipe_id: rid, servings }))
  if (rating) ok(await supabase.from('recipe_ratings').upsert({ user_id: uid, recipe_id: rid, rating }))
}
export async function getHistory() {
  const { data, error } = await supabase.from('cooking_history').select('id, recipe_id, cooked_at, servings').order('cooked_at', { ascending: false }).limit(100)
  if (error) throw error
  return data
}
export async function getPlan(weekStart) {
  const { data, error } = await supabase.from('meal_plans').select('id, meal_plan_items(id, recipe_id, day_of_week, meal_type)').eq('week_start', weekStart).maybeSingle()
  if (error) throw error
  return data
}
export async function ensurePlan(uid, weekStart) {
  const { data, error } = await supabase.from('meal_plans').upsert({ user_id: uid, week_start: weekStart }, { onConflict: 'user_id,week_start' }).select('id').single()
  if (error) throw error
  return data.id
}
export async function setSlots(planId, rows) {
  ok(await supabase.from('meal_plan_items').upsert(
    rows.map((x) => ({ meal_plan_id: planId, day_of_week: x.day, meal_type: x.meal, recipe_id: x.recipe_id })),
    { onConflict: 'meal_plan_id,day_of_week,meal_type' }))
}
export const clearSlot = async (itemId) => ok(await supabase.from('meal_plan_items').delete().eq('id', itemId))
export const clearWeek = async (planId) => ok(await supabase.from('meal_plan_items').delete().eq('meal_plan_id', planId))

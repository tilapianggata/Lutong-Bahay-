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

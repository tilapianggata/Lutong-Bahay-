import { Link } from 'react-router-dom'
import Icon from './Icon'

// Compact row: the photo lives on the recipe page, so long lists stay short.
export default function RecipeCard({ r, badge, note }) {
  return (
    <Link to={`/recipes/${r.slug}`} className="card flex items-center gap-3 p-4 transition active:scale-[.99]">
      <div className="min-w-0 flex-1">
        <h3 className="truncate text-base">{r.name}</h3>
        <p className="text-xs capitalize text-mut">{r.prep_minutes + r.cook_minutes} min, {r.difficulty}, {r.calories} kcal</p>
        {note && <p className="mt-1 text-xs text-mut">{note}</p>}
      </div>
      {badge && <span className="shrink-0 rounded-full bg-ac px-3 py-1 text-xs font-bold text-acink">{badge}</span>}
      <Icon name="chevron" className="h-5 w-5 shrink-0 text-mut" />
    </Link>
  )
}

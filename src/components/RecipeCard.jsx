import { Link } from 'react-router-dom'

export default function RecipeCard({ r, badge, note }) {
  return (
    <Link to={`/recipes/${r.slug}`} className="card block overflow-hidden transition hover:-translate-y-0.5">
      {r.image_url
        ? <img src={r.image_url} alt={r.name} loading="lazy" className="h-40 w-full object-cover" />
        : <div className="grid h-40 place-items-center text-5xl" style={{ background: 'linear-gradient(135deg, var(--ac), var(--bg))' }} aria-hidden="true">🍲</div>}
      <div className="space-y-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-xl">{r.name}</h3>
          {badge && <span className="shrink-0 rounded-full bg-ac px-3 py-1 text-xs font-extrabold text-acink">{badge}</span>}
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="tag">{r.prep_minutes + r.cook_minutes} min</span>
          <span className="tag capitalize">{r.difficulty}</span>
          <span className="tag">{r.calories} kcal</span>
          <span className="tag">serves {r.base_servings}</span>
        </div>
        {note && <p className="text-sm text-mut">{note}</p>}
      </div>
    </Link>
  )
}

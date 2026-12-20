export default function ComingSoon({ title, phase }) {
  return (
    <div className="card space-y-2 p-8 text-center">
      <div className="text-5xl" aria-hidden="true">🚧</div>
      <h1 className="text-3xl">{title}</h1>
      <p className="text-mut">Under construction pa. Coming in {phase}.</p>
    </div>
  )
}

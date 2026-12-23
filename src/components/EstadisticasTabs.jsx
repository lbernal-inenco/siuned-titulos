// Pestañas para pasar entre las estadísticas por usuario y por escuela
const PESTANAS = [
  { key: 'usuarios', label: 'Por usuario', href: '#/estadisticas' },
  { key: 'escuelas', label: 'Por escuela', href: '#/estadisticas-escuelas' },
]

export default function EstadisticasTabs({ activa }) {
  return (
    <nav className="tabs" aria-label="Estadísticas">
      {PESTANAS.map((p) => (
        <a key={p.key} href={p.href} className={`tab ${activa === p.key ? 'active' : ''}`} aria-current={activa === p.key ? 'page' : undefined}>
          {p.label}
        </a>
      ))}
    </nav>
  )
}

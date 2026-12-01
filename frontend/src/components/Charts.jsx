// Pure SVG data visualizations (zero external chart dependencies, crisp at every DPI).

export function SkillRadarChart({ categories = [], size = 270 }) {
  if (!categories.length) return null

  const items = categories.slice(0, 7)
  const count = items.length
  const cx = size / 2
  const cy = size / 2
  const radius = size * 0.34
  const levels = [1, 2, 3]

  const angleFor = (i) => ((Math.PI * 2) / Math.max(count, 3)) * i - Math.PI / 2

  const pointAt = (i, ratio) => {
    const a = angleFor(i)
    return [cx + Math.cos(a) * radius * ratio, cy + Math.sin(a) * radius * ratio]
  }

  // Need at least 3 axes for a polygon; pad visually if user has 1-2 categories
  const axes = count >= 3
    ? items
    : [...items, ...Array.from({ length: 3 - count }, (_, idx) => ({ category: idx === 0 ? 'Growth' : 'Depth', avg_level: 0.4 }))]

  const polyPoints = axes
    .map((c, i) => pointAt(i, Math.min(Math.max(c.avg_level / 3, 0.12), 1)).join(','))
    .join(' ')

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="mx-auto w-full max-w-[280px]" role="img" aria-label="Skill proficiency radar chart">
      <defs>
        <linearGradient id="radarFill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.25" />
        </linearGradient>
      </defs>

      {/* concentric web rings */}
      {levels.map((lvl) => {
        const ring = axes.map((_, i) => pointAt(i, lvl / 3).join(',')).join(' ')
        return (
          <polygon
            key={lvl}
            points={ring}
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="1"
          />
        )
      })}

      {/* axis lines */}
      {axes.map((_, i) => {
        const [x, y] = pointAt(i, 1)
        return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
      })}

      {/* data polygon */}
      <polygon points={polyPoints} fill="url(#radarFill)" stroke="#a78bfa" strokeWidth="2" strokeLinejoin="round" />

      {/* data points + labels */}
      {axes.map((c, i) => {
        const ratio = Math.min(Math.max(c.avg_level / 3, 0.12), 1)
        const [px, py] = pointAt(i, ratio)
        const [lx, ly] = pointAt(i, 1.24)
        const anchor = Math.abs(lx - cx) < 10 ? 'middle' : lx > cx ? 'start' : 'end'
        const label = c.category.length > 13 ? c.category.slice(0, 12) + '…' : c.category
        return (
          <g key={c.category + i}>
            <circle cx={px} cy={py} r="4" fill="#38bdf8" stroke="#0f0f1a" strokeWidth="1.5" />
            <text
              x={lx}
              y={ly + 3}
              textAnchor={anchor}
              fill="#9495b3"
              fontSize="10"
              fontWeight="600"
            >
              {label}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

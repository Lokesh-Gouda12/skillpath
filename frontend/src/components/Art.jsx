// Hand-drawn SVG illustrations for the landing page.
// They are code, not image files, so nothing can fail to load and they stay sharp on every screen.

const FONT = 'Inter, ui-sans-serif, system-ui, sans-serif'

function Chip({ x, y, label, w, tone = '#34d399' }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={w} height="40" rx="20" fill="#14142a" stroke="#34345c" />
      <circle cx="20" cy="20" r="9" fill={tone} fillOpacity="0.2" />
      <path d="M16 20.5l3 3 5-6" stroke={tone} strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <text x="38" y="25.5" fill="#e5e7eb" fontSize="15" fontWeight="600" fontFamily={FONT}>{label}</text>
    </g>
  )
}

/* ---------- big hero background ---------- */
export function HeroArt() {
  return (
    <svg viewBox="0 0 1440 800" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id="hero-g" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#7c3aed" />
          <stop offset="1" stopColor="#3b82f6" />
        </linearGradient>
        <radialGradient id="hero-glow1" cx="0.15" cy="0.2" r="0.5">
          <stop offset="0" stopColor="#7c3aed" stopOpacity="0.45" /><stop offset="1" stopColor="#7c3aed" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="hero-glow2" cx="0.85" cy="0.35" r="0.5">
          <stop offset="0" stopColor="#3b82f6" stopOpacity="0.4" /><stop offset="1" stopColor="#3b82f6" stopOpacity="0" />
        </radialGradient>
        <pattern id="hero-dots" width="36" height="36" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.6" fill="#ffffff" fillOpacity="0.12" />
        </pattern>
        <filter id="hero-blur"><feGaussianBlur stdDeviation="9" /></filter>
      </defs>

      <rect width="1440" height="800" fill="url(#hero-glow1)" />
      <rect width="1440" height="800" fill="url(#hero-glow2)" />
      <rect width="1440" height="800" fill="url(#hero-dots)" />

      {/* the glowing career path */}
      <path d="M-20 720 C120 780 240 600 380 620 S600 700 760 600 S1000 360 1180 330 S1340 200 1460 160"
            stroke="url(#hero-g)" strokeWidth="14" fill="none" strokeLinecap="round" filter="url(#hero-blur)" opacity="0.7" />
      <path d="M-20 720 C120 780 240 600 380 620 S600 700 760 600 S1000 360 1180 330 S1340 200 1460 160"
            stroke="url(#hero-g)" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeDasharray="2 12" />

      {/* milestones on the path */}
      {[[380, 620], [760, 600], [1180, 330]].map(([cx, cy]) => (
        <g key={cx}>
          <circle cx={cx} cy={cy} r="22" fill="#7c3aed" fillOpacity="0.25" />
          <circle cx={cx} cy={cy} r="11" fill="url(#hero-g)" />
          <circle cx={cx} cy={cy} r="4" fill="#fff" />
        </g>
      ))}

      {/* skill chips */}
      <Chip x={70} y={150} label="SQL" w={118} />
      <Chip x={150} y={290} label="Python" w={140} />
      <Chip x={40} y={440} label="Git" w={106} />
      <Chip x={1090} y={470} label="React" w={130} />
      <Chip x={1200} y={590} label="Docker" w={146} tone="#60a5fa" />
      <Chip x={900} y={690} label="AWS" w={118} tone="#60a5fa" />
      <Chip x={250} y={700} label="Statistics" w={162} tone="#a78bfa" />

      {/* readiness ring */}
      <g transform="translate(1180 70)">
        <rect width="190" height="104" rx="18" fill="#14142a" stroke="#34345c" />
        <circle cx="52" cy="52" r="30" stroke="#ffffff" strokeOpacity="0.1" strokeWidth="9" fill="none" />
        <circle cx="52" cy="52" r="30" stroke="url(#hero-g)" strokeWidth="9" fill="none" strokeLinecap="round"
                strokeDasharray="188" strokeDashoffset="42" transform="rotate(-90 52 52)" />
        <text x="52" y="58" textAnchor="middle" fill="#fff" fontSize="17" fontWeight="800" fontFamily={FONT}>78%</text>
        <text x="100" y="46" fill="#9a9ab8" fontSize="12" fontFamily={FONT}>Career</text>
        <text x="100" y="64" fill="#fff" fontSize="14" fontWeight="700" fontFamily={FONT}>Readiness</text>
      </g>

      {/* verified badge */}
      <g transform="translate(60 590)">
        <path d="M46 4l36 12v26c0 22-15 38-36 46C25 80 10 64 10 42V16z" fill="#14142a" stroke="#34345c" strokeWidth="2" />
        <path d="M30 44l12 12 22-26" stroke="#34d399" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  )
}

/* ---------- step 1: resume scan ---------- */
export function ResumeArt() {
  return (
    <svg viewBox="0 0 400 260" className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id="res-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7c3aed" /><stop offset="1" stopColor="#3b82f6" /></linearGradient>
        <linearGradient id="res-scan" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8b5cf6" stopOpacity="0" /><stop offset="1" stopColor="#60a5fa" stopOpacity="0.55" />
        </linearGradient>
      </defs>
      <rect width="400" height="260" fill="#0f0f1c" />
      <circle cx="320" cy="40" r="80" fill="#7c3aed" fillOpacity="0.12" />
      <g transform="translate(70 22)">
        <rect width="170" height="216" rx="14" fill="#181830" stroke="#34345c" />
        <circle cx="30" cy="32" r="14" fill="url(#res-g)" />
        <rect x="54" y="22" width="80" height="9" rx="4.5" fill="#e5e7eb" />
        <rect x="54" y="38" width="52" height="7" rx="3.5" fill="#6b6b8e" />
        {[72, 90, 108, 150, 168, 186].map((y, i) => (
          <rect key={y} x="18" y={y} width={i % 2 ? 110 : 134} height="7" rx="3.5" fill="#2e2e50" />
        ))}
        <rect x="18" y="124" width="52" height="14" rx="7" fill="#7c3aed" fillOpacity="0.4" />
        <rect x="76" y="124" width="40" height="14" rx="7" fill="#3b82f6" fillOpacity="0.4" />
        <rect x="0" y="86" width="170" height="44" fill="url(#res-scan)" />
        <rect x="0" y="128" width="170" height="2.5" fill="#60a5fa" />
      </g>
      <Chip x={236} y={64} label="Python" w={128} />
      <Chip x={252} y={116} label="SQL" w={110} />
      <Chip x={228} y={168} label="Excel" w={124} tone="#60a5fa" />
    </svg>
  )
}

/* ---------- step 2: skill test ---------- */
export function TestArt() {
  return (
    <svg viewBox="0 0 400 260" className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id="test-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7c3aed" /><stop offset="1" stopColor="#3b82f6" /></linearGradient>
      </defs>
      <rect width="400" height="260" fill="#0f0f1c" />
      <circle cx="80" cy="220" r="90" fill="#3b82f6" fillOpacity="0.12" />
      <g transform="translate(50 26)">
        <rect width="300" height="208" rx="16" fill="#181830" stroke="#34345c" />
        <rect x="20" y="20" width="260" height="7" rx="3.5" fill="#2e2e50" />
        <rect x="20" y="20" width="156" height="7" rx="3.5" fill="url(#test-g)" />
        <rect x="20" y="44" width="200" height="11" rx="5.5" fill="#e5e7eb" />
        <rect x="20" y="62" width="140" height="11" rx="5.5" fill="#e5e7eb" fillOpacity="0.7" />
        <rect x="20" y="92" width="260" height="30" rx="10" fill="#0f0f1c" stroke="#34345c" />
        <rect x="20" y="130" width="260" height="30" rx="10" fill="#7c3aed" fillOpacity="0.25" stroke="#8b5cf6" strokeWidth="1.5" />
        <rect x="20" y="168" width="260" height="30" rx="10" fill="#0f0f1c" stroke="#34345c" />
        {[107, 145, 183].map((y, i) => (
          <circle key={y} cx="40" cy={y} r="8" fill={i === 1 ? 'url(#test-g)' : 'none'} stroke={i === 1 ? 'none' : '#4a4a72'} strokeWidth="1.5" />
        ))}
        <path d="M36 145l3 3 6-7" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {[107, 145, 183].map((y, i) => (
          <rect key={y} x="58" y={y - 4} width={[120, 150, 100][i]} height="8" rx="4" fill={i === 1 ? '#e5e7eb' : '#4a4a72'} />
        ))}
      </g>
      <g transform="translate(290 14)">
        <circle cx="40" cy="40" r="38" fill="#14142a" stroke="#34345c" />
        <circle cx="40" cy="40" r="28" stroke="#ffffff" strokeOpacity="0.1" strokeWidth="8" fill="none" />
        <circle cx="40" cy="40" r="28" stroke="#34d399" strokeWidth="8" fill="none" strokeLinecap="round"
                strokeDasharray="176" strokeDashoffset="18" transform="rotate(-90 40 40)" />
        <text x="40" y="46" textAnchor="middle" fill="#fff" fontSize="17" fontWeight="800" fontFamily={FONT}>92%</text>
      </g>
    </svg>
  )
}

/* ---------- step 3: roadmap ---------- */
export function RoadmapArt() {
  const steps = [
    { y: 44, label: 'Python', state: 'done' },
    { y: 94, label: 'SQL', state: 'done' },
    { y: 144, label: 'Pandas', state: 'now' },
    { y: 194, label: 'Power BI', state: 'todo' },
  ]
  return (
    <svg viewBox="0 0 400 260" className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id="road-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7c3aed" /><stop offset="1" stopColor="#3b82f6" /></linearGradient>
      </defs>
      <rect width="400" height="260" fill="#0f0f1c" />
      <circle cx="330" cy="210" r="90" fill="#7c3aed" fillOpacity="0.14" />
      <rect x="78" y="56" width="3" height="140" rx="1.5" fill="#34345c" />
      <rect x="78" y="56" width="3" height="90" rx="1.5" fill="url(#road-g)" />
      {steps.map((s) => (
        <g key={s.label} transform={`translate(0 ${s.y})`}>
          {s.state === 'now' && <circle cx="80" cy="12" r="20" fill="#7c3aed" fillOpacity="0.3" />}
          <circle cx="80" cy="12" r="13" fill={s.state === 'todo' ? '#181830' : s.state === 'done' ? '#34d399' : 'url(#road-g)'}
                  stroke={s.state === 'todo' ? '#4a4a72' : 'none'} strokeWidth="2" fillOpacity={s.state === 'done' ? 0.25 : 1} />
          {s.state === 'done' && <path d="M74 12.5l4.5 4.5 8-9" stroke="#34d399" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
          <rect x="110" y="-4" width="230" height="32" rx="10" fill="#181830" stroke={s.state === 'now' ? '#8b5cf6' : '#34345c'} />
          <text x="126" y="17" fill={s.state === 'todo' ? '#8b8bab' : '#fff'} fontSize="14" fontWeight="600" fontFamily={FONT}>{s.label}</text>
          <rect x="262" y="8" width="64" height="7" rx="3.5" fill="#2e2e50" />
          <rect x="262" y="8" width={s.state === 'done' ? 64 : s.state === 'now' ? 34 : 0} height="7" rx="3.5" fill="url(#road-g)" />
        </g>
      ))}
    </svg>
  )
}
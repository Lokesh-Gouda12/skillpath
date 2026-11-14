import { BadgeCheck } from 'lucide-react'
import { Badge } from './ui'

export const LEVELS = { 1: 'Beginner', 2: 'Intermediate', 3: 'Advanced' }

// three small dots showing skill level
export function LevelDots({ level }) {
  return (
    <span className="inline-flex items-center gap-1" title={LEVELS[level]}>
      {[1, 2, 3].map((i) => (
        <span key={i} className={`h-2 w-2 rounded-full ${i <= level ? 'gradient-bg' : 'bg-white/15'}`} />
      ))}
    </span>
  )
}

export function SourceBadge({ source, verified }) {
  if (verified) return <Badge tone="green"><BadgeCheck className="mr-1 h-3 w-3" /> Verified</Badge>
  if (source === 'resume') return <Badge tone="blue">From resume</Badge>
  return <Badge tone="gray">Self-added</Badge>
}
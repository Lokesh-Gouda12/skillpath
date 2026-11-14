import {
  BadgeCheck, ClipboardCheck, ExternalLink, GraduationCap, Map, Target, Trophy,
} from 'lucide-react'
import { Badge, ProgressBar } from './ui'

const BADGES = [
  { name: 'First Assessment', icon: ClipboardCheck, how: 'Complete any skill test' },
  { name: '5 Verified Skills', icon: BadgeCheck, how: 'Verify 5 skills with tests' },
  { name: 'Advanced Expert', icon: Trophy, how: 'Reach Advanced in any skill' },
  { name: 'Roadmap Achiever', icon: Map, how: 'Complete 5 roadmap steps' },
]

const LEVEL_TONE = { Beginner: 'blue', Intermediate: 'violet', Advanced: 'green' }
const link = (u) => (u.startsWith('http') ? u : `https://${u}`)

// Used by both the private Passport page and the public share page
export default function PassportCard({ data }) {
  const earned = new Set(data.badges)
  const byCategory = data.verified_skills.reduce((acc, s) => {
    (acc[s.category] ||= []).push(s)
    return acc
  }, {})

  return (
    <div className="space-y-6">
      {/* identity header */}
      <div className="gradient-bg relative overflow-hidden rounded-3xl p-7 shadow-2xl shadow-violet-500/20 sm:p-9">
        <div className="absolute -right-10 -top-10 h-52 w-52 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-3xl font-extrabold text-white backdrop-blur">
              {data.name?.[0]?.toUpperCase()}
            </div>
            <div>
              <div className="text-xs font-semibold uppercase tracking-widest text-white/70">Skill Passport</div>
              <h1 className="text-2xl font-extrabold text-white sm:text-3xl">{data.name}</h1>
              {(data.college || data.branch) && (
                <div className="mt-1 flex items-center gap-2 text-sm text-white/85">
                  <GraduationCap className="h-4 w-4" />
                  {[data.branch, data.college, data.grad_year].filter(Boolean).join(' · ')}
                </div>
              )}
              <div className="mt-3 flex flex-wrap gap-3 text-sm">
                {data.github_url && (
                  <a href={link(data.github_url)} target="_blank" rel="noreferrer"
                     className="inline-flex items-center gap-1 text-white/90 underline-offset-2 hover:underline">
                    GitHub <ExternalLink className="h-3 w-3" />
                  </a>
                )}
                {data.linkedin_url && (
                  <a href={link(data.linkedin_url)} target="_blank" rel="noreferrer"
                     className="inline-flex items-center gap-1 text-white/90 underline-offset-2 hover:underline">
                    LinkedIn <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          </div>
          {data.target_role && (
            <div className="rounded-2xl bg-black/20 px-5 py-4 text-right backdrop-blur">
              <div className="flex items-center justify-end gap-1.5 text-xs text-white/70"><Target className="h-3.5 w-3.5" /> Aiming for</div>
              <div className="font-bold text-white">{data.target_role}</div>
              {data.readiness_score !== null && data.readiness_score !== undefined && (
                <div className="mt-1 text-sm text-white/85">{data.readiness_score}% ready</div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ['Verified skills', data.verified_skills.length],
          ['Tests taken', data.assessments_taken],
          ['Roadmap steps done', data.roadmap_steps_completed],
        ].map(([label, value]) => (
          <div key={label} className="card p-5 text-center">
            <div className="gradient-text text-4xl font-extrabold">{value}</div>
            <div className="mt-1 text-sm text-muted">{label}</div>
          </div>
        ))}
      </div>

      {/* badges */}
      <div className="card p-6">
        <h2 className="mb-4 text-lg font-semibold text-white">Badges</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BADGES.map(({ name, icon: Icon, how }) => {
            const has = earned.has(name)
            return (
              <div key={name} className={`rounded-xl border p-4 text-center transition ${
                has ? 'border-violet-500/50 bg-violet-500/10' : 'border-line opacity-45'}`}>
                <div className={`mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full ${has ? 'gradient-bg' : 'bg-white/10'}`}>
                  <Icon className="h-6 w-6 text-white" />
                </div>
                <div className="text-sm font-semibold text-white">{name}</div>
                <div className="mt-1 text-xs text-muted">{has ? 'Earned' : how}</div>
              </div>
            )
          })}
        </div>
      </div>

      {/* verified skills */}
      <div className="card p-6">
        <h2 className="mb-1 text-lg font-semibold text-white">Verified skills</h2>
        <p className="mb-5 text-xs text-muted">Each skill below was proven by passing a test, not just claimed.</p>
        {data.verified_skills.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">No verified skills yet.</p>
        ) : (
          Object.entries(byCategory).map(([cat, list]) => (
            <div key={cat} className="mb-5 last:mb-0">
              <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">{cat}</div>
              <div className="grid gap-3 sm:grid-cols-2">
                {list.map((s) => (
                  <div key={s.skill} className="rounded-xl border border-line bg-panel2 p-4">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="flex items-center gap-2 font-semibold text-white">
                        <BadgeCheck className="h-4 w-4 text-emerald-400" /> {s.skill}
                      </span>
                      <Badge tone={LEVEL_TONE[s.level] || 'gray'}>{s.level}</Badge>
                    </div>
                    <ProgressBar value={s.score_percent ?? 0} />
                    <div className="mt-2 flex justify-between text-xs text-muted">
                      <span>Test score {s.score_percent}%</span>
                      <span>{new Date(s.verified_on).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
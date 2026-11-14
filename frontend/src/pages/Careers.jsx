import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BarChart3, Compass, FileText, Loader2, Target, TrendingUp, Wallet } from 'lucide-react'
import { api } from '../api'
import { Badge, ErrorBox, PageHeader, ProgressBar, Spinner } from '../components/ui'

function Chips({ items, tone, max = 6 }) {
  if (!items.length) return <span className="text-xs text-muted">None</span>
  const shown = items.slice(0, max)
  return (
    <div className="flex flex-wrap gap-1.5">
      {shown.map((s) => <Badge key={s} tone={tone}>{s}</Badge>)}
      {items.length > max && <Badge tone="gray">+{items.length - max} more</Badge>}
    </div>
  )
}

export default function Careers() {
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [targetTitle, setTargetTitle] = useState(null)
  const [error, setError] = useState('')
  const [building, setBuilding] = useState(null)

  useEffect(() => {
    Promise.all([api.get('/careers/recommendations?limit=20'), api.get('/profile')])
      .then(([rec, prof]) => { setData(rec); setTargetTitle(prof.target_role) })
      .catch((e) => setError(e.message))
  }, [])

  const chooseGoal = async (roleId) => {
    setError(''); setBuilding(roleId)
    try {
      await api.post(`/roadmap/${roleId}/generate`)
      navigate('/roadmap')
    } catch (e) { setError(e.message); setBuilding(null) }
  }

  if (!data) return error ? <ErrorBox message={error} /> : <Spinner label="Matching careers to your skills..." />

  const roles = data.recommendations

  return (
    <div className="fade-up">
      <PageHeader title="Career Match"
        subtitle="Roles ranked by how well your current skills fit. Pick one to see your gap and build a roadmap." />
      <div className="mb-6"><ErrorBox message={error} /></div>

      {!data.has_skills && (
        <div className="glass mb-8 flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <div className="font-semibold text-white">You have no skills on your profile yet</div>
            <div className="text-sm text-muted">Add skills so we can match you accurately. Right now every score is 0%.</div>
          </div>
          <div className="flex gap-3">
            <Link to="/resume" className="btn-primary"><FileText className="h-4 w-4" /> Scan resume</Link>
            <Link to="/profile" className="btn-ghost">Add manually</Link>
          </div>
        </div>
      )}

      <div className="space-y-5">
        {roles.map((r, i) => {
          const isTarget = targetTitle === r.title
          return (
            <div key={r.role_id}
                 className={`card p-6 transition ${isTarget ? 'border-violet-500/60 shadow-lg shadow-violet-500/10' : 'hover:border-violet-500/40'}`}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-bold text-white">{r.title}</h2>
                    {i === 0 && data.has_skills && <Badge tone="violet">Best match</Badge>}
                    {isTarget && <Badge tone="green"><Target className="mr-1 h-3 w-3" /> Your goal</Badge>}
                  </div>
                  <p className="mt-1 text-sm text-slate-400">{r.description}</p>
                  <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted">
                    <span className="flex items-center gap-1.5"><TrendingUp className="h-3.5 w-3.5 text-blue-400" /> Demand {r.demand_score}/100</span>
                    {r.avg_salary_lpa && <span className="flex items-center gap-1.5"><Wallet className="h-3.5 w-3.5 text-emerald-400" /> about {r.avg_salary_lpa} LPA average</span>}
                  </div>
                </div>
                <div className="w-full text-right sm:w-44">
                  <div className="gradient-text text-4xl font-extrabold">{r.match_percent}%</div>
                  <div className="mb-2 text-xs text-muted">skill match</div>
                  <ProgressBar value={r.match_percent} />
                </div>
              </div>

              <p className="mt-4 rounded-lg bg-white/5 p-3 text-sm text-slate-300">
                <span className="font-semibold text-violet-300">Why this score: </span>{r.why}
              </p>

              <div className="mt-4 grid gap-4 md:grid-cols-3">
                <div>
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">You have</div>
                  <Chips items={r.matched_skills} tone="green" />
                </div>
                <div>
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-amber-300">Getting there</div>
                  <Chips items={r.partial_skills} tone="amber" />
                </div>
                <div>
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-red-300">Missing</div>
                  <Chips items={r.missing_skills} tone="red" />
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <Link to={`/careers/${r.role_id}`} className="btn-ghost"><BarChart3 className="h-4 w-4" /> Skill gap and what-if</Link>
                <button className="btn-primary" onClick={() => chooseGoal(r.role_id)} disabled={building === r.role_id}>
                  {building === r.role_id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Compass className="h-4 w-4" />}
                  {isTarget ? 'Rebuild my roadmap' : 'Make this my goal'}
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
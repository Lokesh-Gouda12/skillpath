import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeftRight, BarChart3, Check, Compass, FileText, Loader2, Search, Target, TrendingUp, Wallet,
} from 'lucide-react'
import { api } from '../api'
import { useToast } from '../components/Toast'
import { Badge, ErrorBox, Modal, PageHeader, ProgressBar, Spinner } from '../components/ui'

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
  const toast = useToast()
  const [data, setData] = useState(null)
  const [targetTitle, setTargetTitle] = useState(null)
  const [error, setError] = useState('')
  const [building, setBuilding] = useState(null)
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState('match') // match | demand | salary
  const [compareIds, setCompareIds] = useState([])
  const [compareOpen, setCompareOpen] = useState(false)

  useEffect(() => {
    Promise.all([api.get('/careers/recommendations?limit=20'), api.get('/profile')])
      .then(([rec, prof]) => { setData(rec); setTargetTitle(prof.target_role) })
      .catch((e) => setError(e.message))
  }, [])

  const chooseGoal = async (roleId, title) => {
    setError(''); setBuilding(roleId)
    try {
      await api.post(`/roadmap/${roleId}/generate`)
      toast?.success(`Target role set to ${title}. Roadmap ready!`)
      navigate('/roadmap')
    } catch (e) { setError(e.message); setBuilding(null) }
  }

  const toggleCompare = (roleId) => {
    setCompareIds((prev) => {
      if (prev.includes(roleId)) return prev.filter((id) => id !== roleId)
      if (prev.length >= 2) return [prev[1], roleId]
      return [...prev, roleId]
    })
  }

  const roles = useMemo(() => {
    if (!data) return []
    const q = search.trim().toLowerCase()
    const list = data.recommendations.filter((r) =>
      !q || r.title.toLowerCase().includes(q) || r.description.toLowerCase().includes(q)
    )
    return [...list].sort((a, b) => {
      if (sortBy === 'demand') return b.demand_score - a.demand_score
      if (sortBy === 'salary') return (b.avg_salary_lpa || 0) - (a.avg_salary_lpa || 0)
      return b.match_percent - a.match_percent || b.demand_score - a.demand_score
    })
  }, [data, search, sortBy])

  const compared = useMemo(() => {
    if (!data) return []
    return compareIds.map((id) => data.recommendations.find((r) => r.role_id === id)).filter(Boolean)
  }, [data, compareIds])

  if (!data) return error ? <ErrorBox message={error} /> : <Spinner label="Matching careers to your skills..." />

  return (
    <div className="fade-up">
      <PageHeader
        title="Career Match"
        subtitle="Roles ranked by how well your verified and current skills fit. Compare tracks or build a personalized roadmap."
        action={
          compareIds.length === 2 ? (
            <button onClick={() => setCompareOpen(true)} className="btn-primary">
              <ArrowLeftRight className="h-4 w-4" /> Compare 2 Roles
            </button>
          ) : compareIds.length === 1 ? (
            <Badge tone="violet">Pick 1 more role to compare</Badge>
          ) : null
        }
      />
      <div className="mb-6"><ErrorBox message={error} /></div>

      {!data.has_skills && (
        <div className="glass mb-8 flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <div className="font-semibold text-white">You have no skills on your profile yet</div>
            <div className="text-sm text-muted">Scan your resume or add skills manually so we can score your career matches accurately.</div>
          </div>
          <div className="flex gap-3">
            <Link to="/resume" className="btn-primary"><FileText className="h-4 w-4" /> Scan resume</Link>
            <Link to="/profile" className="btn-ghost">Add manually</Link>
          </div>
        </div>
      )}

      {/* search + sort toolbar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-64 flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            className="input !pl-10"
            placeholder="Search 12+ career tracks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted">Sort by:</span>
          {[['match', 'Best Match'], ['demand', 'Demand'], ['salary', 'Salary']].map(([k, lbl]) => (
            <button
              key={k}
              onClick={() => setSortBy(k)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                sortBy === k ? 'gradient-bg text-white' : 'border border-line bg-panel text-muted hover:text-white'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-5">
        {roles.map((r, i) => {
          const isTarget = targetTitle === r.title
          const isCompared = compareIds.includes(r.role_id)
          return (
            <div
              key={r.role_id}
              className={`card p-6 transition ${
                isTarget ? 'border-violet-500/60 shadow-lg shadow-violet-500/10' : 'hover:border-violet-500/40'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-bold text-white">{r.title}</h2>
                    {i === 0 && sortBy === 'match' && data.has_skills && <Badge tone="violet">Best match</Badge>}
                    {isTarget && <Badge tone="green"><Target className="mr-1 h-3 w-3" /> Your goal</Badge>}
                  </div>
                  <p className="mt-1 text-sm text-slate-400">{r.description}</p>
                  <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted">
                    <span className="flex items-center gap-1.5"><TrendingUp className="h-3.5 w-3.5 text-cyan-400" /> Demand {r.demand_score}/100</span>
                    {r.avg_salary_lpa && <span className="flex items-center gap-1.5"><Wallet className="h-3.5 w-3.5 text-emerald-400" /> ~{r.avg_salary_lpa} LPA avg</span>}
                  </div>
                </div>
                <div className="w-full text-right sm:w-44">
                  <div className="gradient-text font-display text-4xl font-extrabold">{r.match_percent}%</div>
                  <div className="mb-2 text-xs text-muted">skill match</div>
                  <ProgressBar value={r.match_percent} />
                </div>
              </div>

              <p className="mt-4 rounded-xl border border-white/5 bg-white/[0.03] p-3 text-sm text-slate-300">
                <span className="font-semibold text-violet-300">Why this score: </span>{r.why}
              </p>

              <div className="mt-4 grid gap-4 md:grid-cols-3">
                <div>
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">You meet</div>
                  <Chips items={r.matched_skills} tone="green" />
                </div>
                <div>
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-amber-300">In progress</div>
                  <Chips items={r.partial_skills} tone="amber" />
                </div>
                <div>
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-red-300">Missing</div>
                  <Chips items={r.missing_skills} tone="red" />
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                <div className="flex flex-wrap gap-2.5">
                  <Link to={`/careers/${r.role_id}`} className="btn-ghost !py-2 text-xs">
                    <BarChart3 className="h-3.5 w-3.5" /> Skill gap &amp; what-if
                  </Link>
                  <button
                    onClick={() => toggleCompare(r.role_id)}
                    className={`btn-ghost !py-2 text-xs ${isCompared ? '!border-cyan-400/60 !bg-cyan-500/15 !text-cyan-200' : ''}`}
                  >
                    {isCompared ? <Check className="h-3.5 w-3.5" /> : <ArrowLeftRight className="h-3.5 w-3.5" />}
                    {isCompared ? 'Selected to compare' : 'Compare'}
                  </button>
                </div>

                <button
                  className="btn-primary !py-2 text-xs"
                  onClick={() => chooseGoal(r.role_id, r.title)}
                  disabled={building === r.role_id}
                >
                  {building === r.role_id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Compass className="h-3.5 w-3.5" />}
                  {isTarget ? 'Rebuild my roadmap' : 'Make this my goal'}
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {/* Role comparison modal */}
      <Modal
        open={compareOpen && compared.length === 2}
        onClose={() => setCompareOpen(false)}
        title="Side-by-Side Role Comparison"
        subtitle="Compare fit score, market demand, compensation, and remaining skill gaps."
      >
        {compared.length === 2 && (
          <div className="grid gap-4 sm:grid-cols-2">
            {compared.map((r) => (
              <div key={r.role_id} className="rounded-xl border border-line bg-panel2 p-5">
                <div className="text-lg font-bold text-white">{r.title}</div>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="gradient-text font-display text-3xl font-extrabold">{r.match_percent}%</span>
                  <span className="text-xs text-muted">current fit</span>
                </div>
                <ProgressBar value={r.match_percent} className="mt-2" />
                <div className="mt-4 space-y-2 border-t border-line pt-3 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted">Market Demand</span>
                    <span className="font-semibold text-white">{r.demand_score}/100</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Avg Salary</span>
                    <span className="font-semibold text-emerald-300">{r.avg_salary_lpa ? `${r.avg_salary_lpa} LPA` : '—'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted">Skills Met / Missing</span>
                    <span className="font-semibold text-white">{r.matched_skills.length} met · {r.missing_skills.length} missing</span>
                  </div>
                </div>
                <div className="mt-4">
                  <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">Key Gaps</div>
                  <Chips items={r.missing_skills} tone="red" max={8} />
                </div>
                <button
                  onClick={() => { setCompareOpen(false); chooseGoal(r.role_id, r.title) }}
                  className="btn-primary mt-5 w-full !py-2 text-xs"
                >
                  Choose {r.title}
                </button>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  )
}

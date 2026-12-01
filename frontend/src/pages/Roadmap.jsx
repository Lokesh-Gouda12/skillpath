import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpRight, BookOpen, CheckCircle2, Clock, Compass, GraduationCap,
  Hammer, Loader2, MessageSquareCode, Newspaper, PlayCircle, RefreshCw, Sparkles,
} from 'lucide-react'
import { api } from '../api'
import { useToast } from '../components/Toast'
import { Badge, EmptyState, ErrorBox, PageHeader, ProgressBar, ProgressRing, Spinner } from '../components/ui'

const TYPE_ICON = { course: GraduationCap, video: PlayCircle, article: Newspaper, docs: BookOpen, project: Hammer }
const STATUS = [
  ['todo', 'To do'],
  ['in_progress', 'In progress'],
  ['done', 'Done'],
]

function Resource({ r }) {
  const Icon = TYPE_ICON[r.type] || BookOpen
  return (
    <a
      href={r.url}
      target="_blank"
      rel="noreferrer"
      className="group flex items-center justify-between gap-3 rounded-xl border border-line bg-panel2 px-3.5 py-2.5 transition hover:border-violet-500/50"
    >
      <span className="flex min-w-0 items-center gap-3">
        <Icon className="h-4 w-4 shrink-0 text-violet-400" />
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium text-slate-200 group-hover:text-white">{r.title}</span>
          <span className="text-xs text-muted">{r.type} · ~{r.duration_hours}h{r.is_free ? ' · Free' : ''}</span>
        </span>
      </span>
      <ArrowUpRight className="h-4 w-4 shrink-0 text-muted group-hover:text-violet-300" />
    </a>
  )
}

export default function Roadmap() {
  const toast = useToast()
  const [data, setData] = useState(null)
  const [noGoal, setNoGoal] = useState(false)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all')
  const [updating, setUpdating] = useState(null)
  const [rebuilding, setRebuilding] = useState(false)

  useEffect(() => {
    api.get('/roadmap')
      .then(setData)
      .catch((e) => (e.message.toLowerCase().includes('no target role') ? setNoGoal(true) : setError(e.message)))
  }, [])

  const setStatus = async (itemId, status) => {
    setError(''); setUpdating(itemId)
    try {
      setData(await api.patch(`/roadmap/items/${itemId}`, { status }))
      if (status === 'done') toast?.success('Milestone marked complete!')
    } catch (e) { setError(e.message) } finally { setUpdating(null) }
  }

  const rebuild = async () => {
    setError(''); setRebuilding(true)
    try {
      setData(await api.post(`/roadmap/${data.role.id}/generate`))
      toast?.success('Roadmap synchronized with your latest skills')
    } catch (e) { setError(e.message) } finally { setRebuilding(false) }
  }

  if (noGoal) {
    return (
      <div className="fade-up">
        <PageHeader title="My Roadmap" subtitle="Your prerequisite-ordered path to your target career." />
        <EmptyState
          icon={Compass}
          title="Choose a career goal first"
          text="Pick a target role and SkillPath will generate your step-by-step learning path with curated resources."
          action={<Link to="/careers" className="btn-primary">Explore careers</Link>}
        />
      </div>
    )
  }
  if (!data) return error ? <ErrorBox message={error} /> : <Spinner label="Loading your roadmap..." />

  const items = data.items.filter((i) =>
    filter === 'all' ? true : filter === 'done' ? i.status === 'done' : i.status !== 'done'
  )

  return (
    <div className="fade-up">
      <PageHeader
        title="My Roadmap"
        subtitle={`Prerequisite-ordered learning path for ${data.role.title}.`}
        action={
          <>
            <Link to="/prep" className="btn-ghost"><MessageSquareCode className="h-4 w-4 text-cyan-400" /> Interview prep</Link>
            <button className="btn-ghost" onClick={rebuild} disabled={rebuilding}>
              {rebuilding ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Refresh plan
            </button>
          </>
        }
      />
      <div className="mb-6"><ErrorBox message={error} /></div>

      <div className="card mb-6 flex flex-wrap items-center gap-8 p-6">
        <ProgressRing value={data.match_percent} size={132} label="ready" />
        <div className="min-w-60 flex-1">
          <div className="mb-2 flex justify-between text-sm">
            <span className="text-slate-300">{data.completed_items} of {data.total_items} milestones complete</span>
            <span className="font-bold text-white">{data.completion_percent}%</span>
          </div>
          <ProgressBar value={data.completion_percent} />
          <div className="mt-4 flex flex-wrap gap-5 text-sm text-slate-300">
            <span className="flex items-center gap-2"><Clock className="h-4 w-4 text-cyan-400" /> ~{data.remaining_hours}h remaining</span>
            <Link to={`/careers/${data.role.id}`} className="font-semibold text-violet-400 hover:text-violet-300">View skill gap</Link>
          </div>
        </div>
      </div>

      {data.total_items === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="All requirements met!"
          text="You already meet every required skill level for this role. Head to Interview Prep or share your Skill Passport."
          action={<Link to="/prep" className="btn-primary">Open Interview &amp; Projects</Link>}
        />
      ) : (
        <>
          <div className="mb-5 flex gap-2">
            {[['all', 'All steps'], ['todo', 'Still to do'], ['done', 'Completed']].map(([k, l]) => (
              <button
                key={k}
                onClick={() => setFilter(k)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  filter === k ? 'gradient-bg text-white' : 'border border-line bg-panel text-muted hover:text-white'
                }`}
              >
                {l}
              </button>
            ))}
          </div>

          {items.length === 0 && <p className="py-10 text-center text-sm text-muted">No milestones in this filter.</p>}

          <ol>
            {items.map((it, idx) => {
              const done = it.status === 'done'
              return (
                <li key={it.id} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                      done ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40' : 'gradient-bg text-white'
                    }`}>
                      {done ? <CheckCircle2 className="h-5 w-5" /> : it.position}
                    </div>
                    {idx < items.length - 1 && <div className="my-1 w-px flex-1 bg-line" />}
                  </div>

                  <div className={`card mb-4 flex-1 p-5 transition ${done ? 'opacity-70' : ''}`}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-bold text-white">{it.skill}</h3>
                          {it.reason === 'prerequisite' && <Badge tone="amber">Foundation first</Badge>}
                        </div>
                        <div className="mt-1 text-xs text-muted">
                          {it.category} · {it.current_label} → <span className="font-medium text-violet-300">{it.target_label}</span>
                          {!done && <> · ~{it.estimated_hours}h</>}
                        </div>
                      </div>
                      <div className="flex rounded-xl border border-line bg-panel2 p-1">
                        {STATUS.map(([k, l]) => (
                          <button
                            key={k}
                            onClick={() => it.status !== k && setStatus(it.id, k)}
                            disabled={updating === it.id}
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                              it.status === k
                                ? k === 'done' ? 'bg-emerald-500/25 text-emerald-200' : 'gradient-bg text-white'
                                : 'text-muted hover:text-white'
                            }`}
                          >
                            {l}
                          </button>
                        ))}
                      </div>
                    </div>

                    {!done && (
                      <div className="mt-4">
                        {it.resources.length > 0 ? (
                          <>
                            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">Curated Resources</div>
                            <div className="grid gap-2 md:grid-cols-2">
                              {it.resources.map((r) => <Resource key={r.id} r={r} />)}
                            </div>
                          </>
                        ) : (
                          <p className="text-sm text-muted">Practice with official docs and capstone projects, then verify with a Skill Test.</p>
                        )}
                        <div className="mt-4 text-xs text-muted">
                          Finished studying?{' '}
                          <Link to="/assessments" className="font-semibold text-violet-400 hover:text-violet-300">Verify this skill with a test</Link>.
                        </div>
                      </div>
                    )}
                  </div>
                </li>
              )
            })}
          </ol>
        </>
      )}
    </div>
  )
}

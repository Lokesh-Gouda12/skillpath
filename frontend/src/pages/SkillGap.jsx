import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Compass, FlaskConical, Loader2, Star } from 'lucide-react'
import { api } from '../api'
import { Badge, ErrorBox, ProgressBar, ProgressRing, Spinner } from '../components/ui'

const STATUS = {
  met: ['Met', 'green'],
  partial: ['In progress', 'amber'],
  missing: ['Missing', 'red'],
}

// 3 segments: filled = your level, outlined marker = required level
function LevelCompare({ current, required }) {
  return (
    <div className="flex gap-1.5">
      {[1, 2, 3].map((i) => (
        <div key={i}
             className={`h-2.5 w-10 rounded-full ${i <= current ? 'gradient-bg' : 'bg-white/10'} ${
               i <= required && i > current ? 'ring-1 ring-inset ring-amber-400/70' : ''}`}
             title={i === required ? 'Required level' : ''} />
      ))}
    </div>
  )
}

function Stars({ n }) {
  return (
    <span className="inline-flex" title={`Importance ${n}/5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={`h-3 w-3 ${i <= n ? 'fill-amber-400 text-amber-400' : 'text-white/15'}`} />
      ))}
    </span>
  )
}

export default function SkillGap() {
  const { roleId } = useParams()
  const navigate = useNavigate()
  const [gap, setGap] = useState(null)
  const [role, setRole] = useState(null)
  const [error, setError] = useState('')
  const [picked, setPicked] = useState([])
  const [sim, setSim] = useState(null)
  const [building, setBuilding] = useState(false)

  useEffect(() => {
    Promise.all([api.get(`/careers/${roleId}/gap`), api.get(`/careers/${roleId}`)])
      .then(([g, r]) => { setGap(g); setRole(r) })
      .catch((e) => setError(e.message))
  }, [roleId])

  // what-if simulator: ask the backend whenever the selection changes
  useEffect(() => {
    if (!gap || !picked.length) return
    let cancelled = false
    const skills = gap.items.filter((i) => picked.includes(i.skill_id))
      .map((i) => ({ skill_id: i.skill_id, level: i.required_level }))
    api.post(`/careers/${roleId}/what-if`, { skills })
      .then((r) => { if (!cancelled) setSim(r) })
      .catch((e) => { if (!cancelled) setError(e.message) })
    return () => { cancelled = true }
  }, [picked, gap, roleId])

  const activeSim = picked.length ? sim : null

  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))

  const buildRoadmap = async () => {
    setBuilding(true); setError('')
    try { await api.post(`/roadmap/${roleId}/generate`); navigate('/roadmap') }
    catch (e) { setError(e.message); setBuilding(false) }
  }

  if (!gap || !role) return error ? <ErrorBox message={error} /> : <Spinner label="Analysing your skill gap..." />

  const unmet = gap.items.filter((i) => i.status !== 'met')
  const learnFirst = new Set(unmet.slice(0, 3).map((i) => i.skill_id))

  return (
    <div className="fade-up">
      <Link to="/careers" className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted hover:text-white">
        <ArrowLeft className="h-4 w-4" /> Back to career match
      </Link>

      {/* header */}
      <div className="card mb-6 flex flex-wrap items-center justify-between gap-6 p-6">
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold text-white sm:text-3xl">{gap.role.title}</h1>
          <p className="mt-1 max-w-xl text-sm text-slate-400">{role.description}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Badge tone="green">{gap.summary.met} skills met</Badge>
            <Badge tone="amber">{gap.summary.partial} in progress</Badge>
            <Badge tone="red">{gap.summary.missing} missing</Badge>
          </div>
          <button className="btn-primary mt-5" onClick={buildRoadmap} disabled={building}>
            {building ? <Loader2 className="h-4 w-4 animate-spin" /> : <Compass className="h-4 w-4" />}
            Build my roadmap for this role
          </button>
        </div>
        <ProgressRing value={gap.match_percent} size={150} label="match" />
      </div>

      <div className="mb-6"><ErrorBox message={error} /></div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* gap table */}
        <div className="card p-6 lg:col-span-2">
          <h2 className="mb-1 text-lg font-semibold text-white">Skill-by-skill breakdown</h2>
          <p className="mb-5 text-xs text-muted">
            Filled dots are your level. An amber outline shows what is still needed. Sorted by what to learn first.
          </p>
          <div className="divide-y divide-line">
            {gap.items.map((it) => {
              const [label, tone] = STATUS[it.status]
              return (
                <div key={it.skill_id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-white">{it.skill}</span>
                      {learnFirst.has(it.skill_id) && <Badge tone="violet">Learn first</Badge>}
                    </div>
                    <div className="mt-1 flex items-center gap-3 text-xs text-muted">
                      <span>{it.category}</span><Stars n={it.importance} />
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right text-xs">
                      <div className="text-slate-300">You: {it.current_label}</div>
                      <div className="text-muted">Need: {it.required_label}</div>
                    </div>
                    <LevelCompare current={it.current_level} required={it.required_level} />
                    <Badge tone={tone}>{label}</Badge>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* what-if */}
        <div className="card h-fit p-6 lg:sticky lg:top-6">
          <h2 className="mb-1 flex items-center gap-2 text-lg font-semibold text-white">
            <FlaskConical className="h-5 w-5 text-violet-400" /> What-if simulator
          </h2>
          <p className="mb-4 text-xs text-muted">Tick the skills you plan to learn and see how your match would change.</p>

          {unmet.length === 0 ? (
            <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 p-4 text-sm text-emerald-300">
              <CheckCircle2 className="h-5 w-5" /> You meet every requirement for this role!
            </div>
          ) : (
            <>
              <div className="mb-3 flex justify-between text-xs">
                <button className="text-violet-400 hover:text-violet-300" onClick={() => setPicked(unmet.map((i) => i.skill_id))}>Select all</button>
                <button className="text-muted hover:text-white" onClick={() => setPicked([])}>Clear</button>
              </div>
              <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                {unmet.map((i) => (
                  <label key={i.skill_id}
                         className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition ${
                           picked.includes(i.skill_id) ? 'border-violet-500/60 bg-violet-500/10' : 'border-line hover:border-violet-500/30'}`}>
                    <input type="checkbox" className="h-4 w-4 accent-violet-500"
                           checked={picked.includes(i.skill_id)} onChange={() => toggle(i.skill_id)} />
                    <span className="flex-1 text-slate-200">{i.skill}</span>
                    <span className="text-xs text-muted">to {i.required_label}</span>
                  </label>
                ))}
              </div>

              <div className="mt-5 rounded-xl border border-line bg-panel2 p-4">
                {activeSim ? (
                  <>
                    <div className="flex items-end justify-between">
                      <div>
                        <div className="text-xs text-muted">Now</div>
                        <div className="text-2xl font-bold text-slate-300">{activeSim.before_percent}%</div>
                      </div>
                      <div className="text-muted">to</div>
                      <div className="text-right">
                        <div className="text-xs text-muted">After learning</div>
                        <div className="gradient-text text-3xl font-extrabold">{activeSim.after_percent}%</div>
                      </div>
                    </div>
                    <ProgressBar value={activeSim.after_percent} className="mt-3" />
                    <div className="mt-3 text-center text-sm font-semibold text-emerald-300">
                      +{activeSim.improvement} points closer to {activeSim.role}
                    </div>
                  </>
                ) : (
                  <div className="text-center text-sm text-muted">Pick at least one skill to see the effect.</div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
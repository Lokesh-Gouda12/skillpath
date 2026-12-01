import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Check, ChevronDown, Clock, Copy, FileText, Hammer, MessageSquareCode, Sparkles, Target,
} from 'lucide-react'
import { api } from '../api'
import { useToast } from '../components/Toast'
import { Badge, ErrorBox, PageHeader, Spinner } from '../components/ui'

export default function InterviewPrep() {
  const toast = useToast()
  const [roles, setRoles] = useState([])
  const [selectedRoleId, setSelectedRoleId] = useState('')
  const [prep, setPrep] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [revealed, setRevealed] = useState({})
  const [practiced, setPracticed] = useState({})
  const [copiedIdx, setCopiedIdx] = useState(null)

  useEffect(() => {
    Promise.all([api.get('/careers/roles'), api.get('/profile')])
      .then(([allRoles, prof]) => {
        setRoles(allRoles)
        const targetId = prof.profile?.target_role_id || allRoles[0]?.id || ''
        setSelectedRoleId(String(targetId))
      })
      .catch((e) => { setError(e.message); setLoading(false) })
  }, [])

  useEffect(() => {
    if (!selectedRoleId) return
    let cancelled = false
    api.get(`/careers/${selectedRoleId}/prep`)
      .then((d) => { if (!cancelled) { setPrep(d); setRevealed({}); setError('') } })
      .catch((e) => { if (!cancelled) setError(e.message) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [selectedRoleId])

  const copyBullet = async (text, idx) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedIdx(idx)
      toast?.success('Resume bullet copied to clipboard')
      setTimeout(() => setCopiedIdx(null), 1800)
    } catch {
      toast?.error('Could not copy automatically')
    }
  }

  return (
    <div className="fade-up">
      <PageHeader
        title="Interview & Project Prep"
        subtitle="Role-tailored technical questions, portfolio capstone briefs, and ATS-ready resume bullets."
        badge={<Badge tone="cyan"><Sparkles className="mr-1 h-3 w-3" /> Career Readiness Studio</Badge>}
        action={
          roles.length > 0 && (
            <select
              className="input !w-auto min-w-56"
              value={selectedRoleId}
              onChange={(e) => { setLoading(true); setSelectedRoleId(e.target.value) }}
              aria-label="Choose role to prepare for"
            >
              {roles.map((r) => (
                <option key={r.id} value={r.id}>{r.title}</option>
              ))}
            </select>
          )
        }
      />

      <div className="mb-6"><ErrorBox message={error} /></div>
      {loading && <Spinner label="Preparing interview & project toolkit..." />}

      {!loading && prep && (
        <div className="space-y-8">
          {/* Focus summary */}
          <div className="card p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-violet-300">
                  <Target className="h-3.5 w-3.5" /> Preparing for {prep.role.title}
                </div>
                <p className="mt-1.5 max-w-2xl text-sm text-slate-300">{prep.role.description}</p>
              </div>
              <Link to={`/careers/${prep.role.id}`} className="btn-ghost !py-2 text-xs">
                Inspect full skill gap
              </Link>
            </div>

            <div className="mt-5 grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
              <div>
                <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">Your Verified/Strong Areas</div>
                <div className="flex flex-wrap gap-1.5">
                  {prep.strong_skills.length
                    ? prep.strong_skills.map((s) => <Badge key={s} tone="green">{s}</Badge>)
                    : <span className="text-xs text-muted">Complete skill tests to highlight strengths here.</span>}
                </div>
              </div>
              <div>
                <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-amber-300">Priority Interview Focus</div>
                <div className="flex flex-wrap gap-1.5">
                  {prep.focus_skills.length
                    ? prep.focus_skills.map((s) => <Badge key={s} tone="amber">{s}</Badge>)
                    : <Badge tone="green">All core role skills met!</Badge>}
                </div>
              </div>
            </div>
          </div>

          {/* Interview Q&A */}
          <div>
            <h2 className="mb-4 flex items-center gap-2 text-xl font-bold text-white">
              <MessageSquareCode className="h-5 w-5 text-violet-400" /> Mock Interview Questions
            </h2>
            <div className="space-y-3">
              {prep.interview_questions.map((q, idx) => {
                const isOpen = !!revealed[idx]
                const isDone = !!practiced[idx]
                return (
                  <div key={idx} className={`card p-5 transition ${isDone ? 'border-emerald-500/40' : ''}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge tone={q.type === 'Behavioral' ? 'blue' : 'violet'}>{q.type}</Badge>
                        <Badge tone={q.difficulty === 'Hard' ? 'red' : 'amber'}>{q.difficulty}</Badge>
                      </div>
                      <button
                        onClick={() => setPracticed((p) => ({ ...p, [idx]: !p[idx] }))}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                          isDone ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/5 text-muted hover:text-white'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" /> {isDone ? 'Practiced' : 'Mark practiced'}
                      </button>
                    </div>

                    <p className="mt-3 text-base font-semibold leading-snug text-white">{q.question}</p>

                    <button
                      onClick={() => setRevealed((r) => ({ ...r, [idx]: !r[idx] }))}
                      className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:text-cyan-300"
                    >
                      <ChevronDown className={`h-3.5 w-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                      {isOpen ? 'Hide strong answer checklist' : 'Reveal what interviewers look for'}
                    </button>

                    {isOpen && (
                      <div className="mt-3 rounded-xl border border-cyan-500/25 bg-cyan-950/20 p-4 text-sm leading-relaxed text-slate-200">
                        <span className="font-semibold text-cyan-300">Key talking points: </span>
                        {q.key_points}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Capstone Projects */}
          <div>
            <h2 className="mb-4 flex items-center gap-2 text-xl font-bold text-white">
              <Hammer className="h-5 w-5 text-cyan-400" /> Portfolio Capstone Briefs
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              {prep.projects.map((p) => (
                <div key={p.title} className="card-interactive flex flex-col justify-between p-6">
                  <div>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <Badge tone="violet">{p.level}</Badge>
                      <span className="flex items-center gap-1 text-xs text-muted"><Clock className="h-3.5 w-3.5" /> ~{p.hours}h build</span>
                    </div>
                    <h3 className="text-lg font-bold text-white">{p.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-300">{p.brief}</p>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-1.5 border-t border-line pt-4">
                    {p.skills.map((s) => <Badge key={s} tone="gray">{s}</Badge>)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ATS Resume Bullets */}
          <div className="card p-6">
            <h2 className="mb-1 flex items-center gap-2 text-lg font-bold text-white">
              <FileText className="h-5 w-5 text-emerald-400" /> ATS-Optimized Resume Bullet Templates
            </h2>
            <p className="mb-4 text-xs text-muted">Adapt the metrics to match your real project outcomes.</p>
            <div className="space-y-3">
              {prep.resume_bullets.map((b, i) => (
                <div key={i} className="flex items-start justify-between gap-3 rounded-xl border border-line bg-panel2 p-4">
                  <p className="text-sm leading-relaxed text-slate-200">{b}</p>
                  <button
                    onClick={() => copyBullet(b, i)}
                    className="btn-ghost shrink-0 !px-3 !py-1.5 text-xs"
                  >
                    {copiedIdx === i ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedIdx === i ? 'Copied' : 'Copy'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

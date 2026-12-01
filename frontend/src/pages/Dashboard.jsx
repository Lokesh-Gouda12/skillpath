import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, BadgeCheck, ClipboardCheck, Clock, Compass, FileText, Flame,
  Layers, MessageSquareCode, Target, TrendingUp,
} from 'lucide-react'
import { api } from '../api'
import { useAuth } from '../context/AuthContext'
import { Badge, EmptyState, ErrorBox, PageHeader, ProgressBar, ProgressRing, Spinner } from '../components/ui'
import { SkillRadarChart } from '../components/Charts'

function Stat({ icon: Icon, label, value, hint, tone = 'violet' }) {
  const toneCls = {
    violet: 'from-violet-500/20 to-indigo-500/10 text-violet-300',
    green: 'from-emerald-500/20 to-teal-500/10 text-emerald-300',
    amber: 'from-amber-500/20 to-orange-500/10 text-amber-300',
    cyan: 'from-cyan-500/20 to-blue-500/10 text-cyan-300',
  }[tone]
  return (
    <div className="card-interactive p-5">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-medium text-muted">{label}</span>
        <div className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${toneCls} border border-white/10`}>
          <Icon className="h-[18px] w-[18px]" />
        </div>
      </div>
      <div className="font-display text-3xl font-extrabold text-white">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted">{hint}</div>}
    </div>
  )
}

const greeting = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

export default function Dashboard() {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/progress/dashboard').then(setData).catch((e) => setError(e.message))
  }, [])

  if (error) return <ErrorBox message={error} />
  if (!data) return <Spinner label="Loading your dashboard..." />

  const firstName = user.full_name.split(' ')[0]
  const noSkills = data.skills_total === 0
  const noRole = !data.target_role

  return (
    <div className="fade-up">
      <PageHeader
        title={`${greeting()}, ${firstName}`}
        subtitle="Your live career telemetry, verified competencies, and next learning milestone."
        action={
          <>
            <Link to="/resume" className="btn-ghost !py-2 text-xs"><FileText className="h-3.5 w-3.5" /> Scan resume</Link>
            <Link to="/assessments" className="btn-primary !py-2 text-xs"><ClipboardCheck className="h-3.5 w-3.5" /> Verify a skill</Link>
          </>
        }
      />

      {/* onboarding checklist if needed */}
      {(noSkills || noRole) && (
        <div className="glass mb-8 p-6">
          <h2 className="mb-1 text-lg font-bold text-white">Complete your setup</h2>
          <p className="mb-5 text-sm text-muted">Two quick steps unlock your readiness score, skill radar, and roadmap.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Link to="/resume" className={`card-interactive p-4 ${!noSkills ? 'opacity-65' : ''}`}>
              <FileText className="mb-2 h-5 w-5 text-violet-400" />
              <div className="font-semibold text-white">1. Import or add your skills</div>
              <div className="mt-0.5 text-sm text-muted">Upload a resume or paste text to detect skills automatically.</div>
            </Link>
            <Link to="/careers" className={`card-interactive p-4 ${!noRole ? 'opacity-65' : ''}`}>
              <Compass className="mb-2 h-5 w-5 text-cyan-400" />
              <div className="font-semibold text-white">2. Choose a target career</div>
              <div className="mt-0.5 text-sm text-muted">Compare your best-fit roles and generate your learning path.</div>
            </Link>
          </div>
        </div>
      )}

      {/* top row: readiness + KPI grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card flex flex-col items-center justify-center p-7 text-center">
          <div className="mb-4 text-xs font-semibold uppercase tracking-wider text-muted">Career Readiness</div>
          <ProgressRing value={data.readiness_score ?? 0} size={168} label="ready" />
          <div className="mt-5 text-sm text-slate-300">
            {data.target_role
              ? <>Target: <span className="font-bold text-white">{data.target_role}</span></>
              : 'No target role selected yet'}
          </div>
          <div className="mt-3 flex flex-wrap justify-center gap-3 text-xs">
            <Link to="/careers" className="font-semibold text-violet-400 hover:text-violet-300">
              {data.target_role ? 'Analyze skill gap' : 'Pick a target role'} <ArrowRight className="inline h-3.5 w-3.5" />
            </Link>
            {data.target_role && (
              <Link to="/prep" className="font-semibold text-cyan-400 hover:text-cyan-300">
                Interview prep <ArrowRight className="inline h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
          <Stat icon={Layers} label="Skills tracked" value={data.skills_total} hint={`Average level ${data.average_level} / 3`} tone="violet" />
          <Stat icon={BadgeCheck} label="Verified skills" value={data.skills_verified} hint="Proven by weighted tests" tone="green" />
          <Stat icon={Flame} label="Active streak" value={`${data.streak_days}d`} hint="Keep daily momentum" tone="amber" />
          <Stat icon={Clock} label="Roadmap hours left" value={data.roadmap ? `${data.roadmap.remaining_hours}h` : '—'} hint="Estimated to reach target" tone="cyan" />
        </div>
      </div>

      {/* middle row: roadmap + radar */}
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="card p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <Target className="h-5 w-5 text-violet-400" /> Roadmap progress
            </h2>
            <Link to="/roadmap" className="text-sm font-semibold text-violet-400 hover:text-violet-300">Open roadmap</Link>
          </div>

          {data.roadmap ? (
            <>
              <div className="mb-2 flex justify-between text-sm text-slate-300">
                <span>{data.roadmap.completed_items} of {data.roadmap.total_items} milestones complete</span>
                <span className="font-bold text-white">{data.roadmap.completion_percent}%</span>
              </div>
              <ProgressBar value={data.roadmap.completion_percent} />

              {data.next_step ? (
                <div className="mt-6 rounded-2xl border border-violet-500/25 bg-panel2 p-5">
                  <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-violet-300">Recommended next step</div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-lg font-bold text-white">{data.next_step.skill}</span>
                      <Badge tone="blue">{data.next_step.current_label} → {data.next_step.target_label}</Badge>
                    </div>
                    <span className="text-xs text-muted">~{data.next_step.estimated_hours}h</span>
                  </div>
                  {data.next_step.resources?.[0] && (
                    <a
                      href={data.next_step.resources[0].url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-cyan-400 hover:text-cyan-300"
                    >
                      Start resource: {data.next_step.resources[0].title} <ArrowRight className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              ) : (
                <div className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
                  Every roadmap milestone is complete! Head to <Link to="/prep" className="font-semibold underline">Interview &amp; Projects</Link> to lock in offers.
                </div>
              )}

              {/* quick actions strip */}
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <Link to="/prep" className="flex items-center gap-3 rounded-xl border border-line bg-panel2/80 p-3.5 transition hover:border-cyan-500/40">
                  <MessageSquareCode className="h-5 w-5 text-cyan-400" />
                  <div>
                    <div className="text-sm font-semibold text-white">Practice interview Q&amp;A</div>
                    <div className="text-xs text-muted">Role-specific questions &amp; capstones</div>
                  </div>
                </Link>
                <Link to="/passport" className="flex items-center gap-3 rounded-xl border border-line bg-panel2/80 p-3.5 transition hover:border-emerald-500/40">
                  <BadgeCheck className="h-5 w-5 text-emerald-400" />
                  <div>
                    <div className="text-sm font-semibold text-white">Share Skill Passport</div>
                    <div className="text-xs text-muted">Export PDF or copy public link</div>
                  </div>
                </Link>
              </div>
            </>
          ) : (
            <EmptyState
              icon={Target}
              title="No roadmap generated yet"
              text="Select a target role in Career Match and SkillPath will build your prerequisite-ordered study plan."
              action={<Link to="/careers" className="btn-primary">Explore career matches</Link>}
            />
          )}
        </div>

        {/* radar + category breakdown */}
        <div className="card p-6">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-white">
            <TrendingUp className="h-5 w-5 text-cyan-400" /> Skill Radar
          </h2>
          {data.category_breakdown.length ? (
            <>
              <SkillRadarChart categories={data.category_breakdown} />
              <div className="mt-4 space-y-3">
                {data.category_breakdown.map((c) => (
                  <div key={c.category}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="font-medium text-slate-200">{c.category}</span>
                      <span className="text-muted">{c.skills} skill{c.skills > 1 ? 's' : ''} · {c.avg_level}/3</span>
                    </div>
                    <ProgressBar value={(c.avg_level / 3) * 100} />
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="py-10 text-center text-sm text-muted">Add or scan skills to visualize your Skill Radar across domains.</p>
          )}
        </div>
      </div>

      {/* recent assessments */}
      <div className="card mt-6 p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Recent skill assessments</h2>
          <Link to="/assessments" className="text-sm font-semibold text-violet-400 hover:text-violet-300">Take a test</Link>
        </div>
        {data.recent_attempts.length ? (
          <div className="divide-y divide-line">
            {data.recent_attempts.map((a, i) => (
              <div key={i} className="flex items-center justify-between py-3">
                <div>
                  <div className="font-semibold text-white">{a.skill}</div>
                  <div className="text-xs text-muted">{new Date(a.submitted_at).toLocaleDateString()}</div>
                </div>
                <div className="flex items-center gap-3">
                  <Badge tone={a.level === 'None' ? 'red' : 'green'}>
                    {a.level === 'None' ? 'Not verified' : a.level}
                  </Badge>
                  <span className="w-14 text-right font-mono text-sm font-bold text-white">{a.score_percent}%</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted">No assessments completed yet. Pass a quiz to earn verified Skill Passport badges.</p>
        )}
      </div>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, BadgeCheck, Clock, Compass, Flame, FileText, Layers, Target, TrendingUp,
} from 'lucide-react'
import { api } from '../api'
import { useAuth } from '../context/AuthContext'
import { EmptyState, ErrorBox, PageHeader, ProgressBar, ProgressRing, Spinner, Badge } from '../components/ui'

function Stat({ icon: Icon, label, value, hint }) {
  return (
    <div className="card p-5">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-sm text-muted">{label}</span>
        <div className="gradient-bg flex h-9 w-9 items-center justify-center rounded-lg">
          <Icon className="h-[18px] w-[18px] text-white" />
        </div>
      </div>
      <div className="text-3xl font-bold text-white">{value}</div>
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
      <PageHeader title={`${greeting()}, ${firstName}`}
                  subtitle="Here is where you stand on your career journey." />

      {/* getting-started prompts */}
      {(noSkills || noRole) && (
        <div className="glass mb-8 p-6">
          <h2 className="mb-1 text-lg font-semibold text-white">Let us get you started</h2>
          <p className="mb-5 text-sm text-muted">Two quick steps unlock your personal readiness score and roadmap.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Link to="/resume" className={`card p-4 transition hover:border-violet-500/60 ${!noSkills ? 'opacity-60' : ''}`}>
              <FileText className="mb-2 h-5 w-5 text-violet-400" />
              <div className="font-semibold text-white">1. Add your skills</div>
              <div className="text-sm text-muted">Upload your resume and we detect skills for you.</div>
            </Link>
            <Link to="/careers" className={`card p-4 transition hover:border-violet-500/60 ${!noRole ? 'opacity-60' : ''}`}>
              <Compass className="mb-2 h-5 w-5 text-blue-400" />
              <div className="font-semibold text-white">2. Choose a target career</div>
              <div className="text-sm text-muted">See your best-fit roles and pick one to aim for.</div>
            </Link>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* readiness */}
        <div className="card flex flex-col items-center justify-center p-8 text-center">
          <div className="mb-4 text-sm text-muted">Career readiness</div>
          <ProgressRing value={data.readiness_score ?? 0} size={170} label="ready" />
          <div className="mt-5 text-sm text-slate-300">
            {data.target_role
              ? <>Target: <span className="font-semibold text-white">{data.target_role}</span></>
              : 'No target role chosen yet'}
          </div>
          {data.target_role && (
            <Link to="/careers" className="mt-3 text-sm font-medium text-violet-400 hover:text-violet-300">
              View skill gap <ArrowRight className="inline h-3.5 w-3.5" />
            </Link>
          )}
        </div>

        {/* stats */}
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
          <Stat icon={Layers} label="Skills tracked" value={data.skills_total} hint={`Avg level ${data.average_level} / 3`} />
          <Stat icon={BadgeCheck} label="Verified skills" value={data.skills_verified} hint="Proven by tests" />
          <Stat icon={Flame} label="Day streak" value={data.streak_days} hint="Keep showing up" />
          <Stat icon={Clock} label="Hours left"
                value={data.roadmap ? data.roadmap.remaining_hours : '-'} hint="To finish your roadmap" />
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* roadmap progress + next step */}
        <div className="card p-6 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-white">
              <Target className="h-5 w-5 text-violet-400" /> Roadmap progress
            </h2>
            <Link to="/roadmap" className="text-sm font-medium text-violet-400 hover:text-violet-300">Open roadmap</Link>
          </div>
          {data.roadmap ? (
            <>
              <div className="mb-2 flex justify-between text-sm text-slate-300">
                <span>{data.roadmap.completed_items} of {data.roadmap.total_items} steps done</span>
                <span className="font-semibold text-white">{data.roadmap.completion_percent}%</span>
              </div>
              <ProgressBar value={data.roadmap.completion_percent} />
              {data.next_step ? (
                <div className="mt-6 rounded-xl border border-line bg-panel2 p-4">
                  <div className="mb-1 text-xs uppercase tracking-wider text-muted">Your next step</div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-lg font-semibold text-white">{data.next_step.skill}</span>
                    <Badge tone="blue">{data.next_step.current_label} to {data.next_step.target_label}</Badge>
                  </div>
                  {data.next_step.resources?.[0] && (
                    <a href={data.next_step.resources[0].url} target="_blank" rel="noreferrer"
                       className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-violet-400 hover:text-violet-300">
                      Start with: {data.next_step.resources[0].title} <ArrowRight className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              ) : (
                <p className="mt-6 text-sm text-emerald-300">Every roadmap step is complete. Amazing work!</p>
              )}
            </>
          ) : (
            <EmptyState icon={Target} title="No roadmap yet"
              text="Choose a target career and we will build your step-by-step learning path."
              action={<Link to="/careers" className="btn-primary">Find my career</Link>} />
          )}
        </div>

        {/* categories */}
        <div className="card p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-white">
            <TrendingUp className="h-5 w-5 text-blue-400" /> Skills by area
          </h2>
          {data.category_breakdown.length ? (
            <div className="space-y-4">
              {data.category_breakdown.map((c) => (
                <div key={c.category}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="text-slate-300">{c.category}</span>
                    <span className="text-muted">{c.skills} skill{c.skills > 1 ? 's' : ''}</span>
                  </div>
                  <ProgressBar value={(c.avg_level / 3) * 100} />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted">Add skills to see your strengths by area.</p>
          )}
        </div>
      </div>

      {/* recent quizzes */}
      <div className="card mt-6 p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">Recent skill tests</h2>
          <Link to="/assessments" className="text-sm font-medium text-violet-400 hover:text-violet-300">Take a test</Link>
        </div>
        {data.recent_attempts.length ? (
          <div className="divide-y divide-line">
            {data.recent_attempts.map((a, i) => (
              <div key={i} className="flex items-center justify-between py-3">
                <div>
                  <div className="font-medium text-white">{a.skill}</div>
                  <div className="text-xs text-muted">{new Date(a.submitted_at).toLocaleDateString()}</div>
                </div>
                <div className="flex items-center gap-3">
                  <Badge tone={a.level === 'None' ? 'red' : 'green'}>{a.level === 'None' ? 'Not verified' : a.level}</Badge>
                  <span className="w-14 text-right font-semibold text-white">{a.score_percent}%</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted">No tests yet. Take one to verify a skill and earn a badge.</p>
        )}
      </div>
    </div>
  )
}
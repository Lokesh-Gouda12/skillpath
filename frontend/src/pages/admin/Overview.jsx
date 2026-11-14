import { ClipboardCheck, FileText, Flag, GraduationCap, Layers, TrendingUp, UserPlus, Users } from 'lucide-react'
import { api } from '../../api'
import { ErrorBox, Spinner } from '../../components/ui'
import { useLoad } from '../../components/admin'

function Stat({ icon: Icon, label, value, onClick, alert }) {
  return (
    <div onClick={onClick} className={`card p-5 ${onClick ? 'cursor-pointer transition hover:border-violet-500/50' : ''} ${alert ? 'border-amber-500/50' : ''}`}>
      <div className="mb-3 flex items-center justify-between">
        <span className="text-sm text-muted">{label}</span>
        <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${alert ? 'bg-amber-500/25' : 'gradient-bg'}`}>
          <Icon className="h-[18px] w-[18px] text-white" />
        </div>
      </div>
      <div className="text-3xl font-bold text-white">{value}</div>
    </div>
  )
}

export default function Overview({ goTo }) {
  const { data: s, error } = useLoad(() => api.get('/admin/stats'))
  if (error) return <ErrorBox message={error} />
  if (!s) return <Spinner label="Loading platform stats..." />

  const days = s.activity_last_14_days
  const max = Math.max(1, ...days.map((d) => d.events))

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={Users} label="Total students" value={s.users.total_students} />
        <Stat icon={UserPlus} label="New this week" value={s.users.new_last_7_days} />
        <Stat icon={TrendingUp} label="Active this week" value={s.users.active_last_7_days} />
        <Stat icon={Flag} label="Flags to review" value={s.moderation.pending_flags}
              alert={s.moderation.pending_flags > 0} onClick={() => goTo('flags')} />
        <Stat icon={ClipboardCheck} label="Tests completed" value={s.usage.quizzes_completed} />
        <Stat icon={GraduationCap} label="Average test score" value={`${s.usage.average_quiz_score}%`} />
        <Stat icon={FileText} label="Resumes scanned" value={s.usage.resumes_uploaded} />
        <Stat icon={Layers} label="Skills / Roles" value={`${s.content.skills} / ${s.content.roles}`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card p-6 lg:col-span-2">
          <h2 className="mb-1 text-lg font-semibold text-white">Platform activity</h2>
          <p className="mb-5 text-xs text-muted">Actions taken by users over the last 14 days.</p>
          {days.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">No activity yet.</p>
          ) : (
            <div className="flex h-44 items-end gap-2">
              {days.map((d) => (
                <div key={d.date} className="group flex flex-1 flex-col items-center gap-2" title={`${d.date}: ${d.events} events`}>
                  <div className="text-[10px] text-transparent group-hover:text-slate-300">{d.events}</div>
                  <div className="gradient-bg w-full rounded-t-md transition-all" style={{ height: `${(d.events / max) * 100}%`, minHeight: 4 }} />
                  <div className="text-[10px] text-muted">{d.date.slice(8)}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card p-6">
          <h2 className="mb-4 text-lg font-semibold text-white">Content library</h2>
          {[['Skills', s.content.skills], ['Career roles', s.content.roles], ['Quiz questions', s.content.questions], ['Learning resources', s.content.resources]].map(([l, v]) => (
            <div key={l} className="flex justify-between border-b border-line py-3 text-sm last:border-0">
              <span className="text-slate-300">{l}</span><span className="font-semibold text-white">{v}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="card p-6">
          <h2 className="mb-4 text-lg font-semibold text-white">Most popular career goals</h2>
          {s.top_target_roles.length === 0 ? <p className="text-sm text-muted">No students have picked a goal yet.</p> :
            s.top_target_roles.map((r) => (
              <div key={r.role} className="flex justify-between border-b border-line py-3 text-sm last:border-0">
                <span className="text-slate-300">{r.role}</span><span className="font-semibold text-white">{r.students} students</span>
              </div>
            ))}
        </div>
        <div className="card p-6">
          <h2 className="mb-4 text-lg font-semibold text-white">Most taken tests</h2>
          {s.most_taken_quizzes.length === 0 ? <p className="text-sm text-muted">No tests have been taken yet.</p> :
            s.most_taken_quizzes.map((q) => (
              <div key={q.skill} className="flex justify-between border-b border-line py-3 text-sm last:border-0">
                <span className="text-slate-300">{q.skill}</span>
                <span className="text-muted">{q.attempts} attempts · avg <span className="font-semibold text-white">{q.avg_score}%</span></span>
              </div>
            ))}
        </div>
      </div>
    </div>
  )
}
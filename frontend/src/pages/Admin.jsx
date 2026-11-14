import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BarChart3, BookOpen, Briefcase, Flag, HelpCircle, Layers, Users as UsersIcon } from 'lucide-react'
import { api } from '../api'
import { PageHeader } from '../components/ui'
import Overview from './admin/Overview'
import Roles from './admin/Roles'
import Skills from './admin/Skills'
import Questions from './admin/Questions'
import Resources from './admin/Resources'
import Flags from './admin/Flags'
import Users from './admin/Users'

const TABS = [
  ['overview', 'Overview', BarChart3],
  ['roles', 'Career roles', Briefcase],
  ['skills', 'Skills', Layers],
  ['questions', 'Questions', HelpCircle],
  ['resources', 'Resources', BookOpen],
  ['flags', 'Flagged content', Flag],
  ['users', 'Users', UsersIcon],
]

export default function Admin() {
  const [params, setParams] = useSearchParams()
  const tab = TABS.some((t) => t[0] === params.get('tab')) ? params.get('tab') : 'overview'
  const [pending, setPending] = useState(0)

  const refreshPending = () =>
    api.get('/admin/stats').then((s) => setPending(s.moderation.pending_flags)).catch(() => {})
  useEffect(() => { refreshPending() }, [])

  const goTo = (t) => setParams({ tab: t })

  return (
    <div className="fade-up">
      <PageHeader title="Admin Panel" subtitle="Manage careers, skills, tests, learning content and keep the platform healthy." />

      <div className="mb-8 flex gap-1 overflow-x-auto border-b border-line pb-px">
        {TABS.map(([key, label, Icon]) => (
          <button key={key} onClick={() => goTo(key)}
            className={`relative flex shrink-0 items-center gap-2 rounded-t-lg px-4 py-3 text-sm font-medium transition ${
              tab === key ? 'text-white' : 'text-muted hover:text-white'}`}>
            <Icon className="h-4 w-4" /> {label}
            {key === 'flags' && pending > 0 && (
              <span className="rounded-full bg-amber-500 px-1.5 text-[10px] font-bold text-black">{pending}</span>
            )}
            {tab === key && <span className="gradient-bg absolute inset-x-2 -bottom-px h-0.5 rounded-full" />}
          </button>
        ))}
      </div>

      {tab === 'overview' && <Overview goTo={goTo} />}
      {tab === 'roles' && <Roles />}
      {tab === 'skills' && <Skills />}
      {tab === 'questions' && <Questions />}
      {tab === 'resources' && <Resources />}
      {tab === 'flags' && <Flags onChanged={refreshPending} />}
      {tab === 'users' && <Users />}
    </div>
  )
}
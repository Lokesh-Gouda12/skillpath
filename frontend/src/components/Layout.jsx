import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  BadgeCheck, ClipboardCheck, Command, Compass, FileText, Globe,
  LayoutDashboard, LogOut, Map, Menu, MessageSquareCode, Search,
  ShieldCheck, User, X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { Logo } from './ui'

const NAV_GROUPS = [
  {
    title: 'Core',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/profile', label: 'My Profile', icon: User },
      { to: '/resume', label: 'Resume Scanner', icon: FileText },
    ],
  },
  {
    title: 'Career & Growth',
    items: [
      { to: '/assessments', label: 'Skill Tests', icon: ClipboardCheck },
      { to: '/careers', label: 'Career Match', icon: Compass },
      { to: '/roadmap', label: 'My Roadmap', icon: Map },
      { to: '/prep', label: 'Interview & Projects', icon: MessageSquareCode },
    ],
  },
  {
    title: 'Credentials',
    items: [
      { to: '/passport', label: 'Skill Passport', icon: BadgeCheck },
      { to: '/explore', label: 'Public Explorer', icon: Globe },
    ],
  },
]

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [cmdOpen, setCmdOpen] = useState(false)
  const [cmdQuery, setCmdQuery] = useState('')

  const allItems = [
    ...NAV_GROUPS.flatMap((g) => g.items),
    ...(user?.role === 'admin' ? [{ to: '/admin', label: 'Admin Panel', icon: ShieldCheck }] : []),
  ]

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCmdOpen((v) => !v)
        setCmdQuery('')
      } else if (e.key === 'Escape') {
        setCmdOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const filteredCmd = allItems.filter((i) =>
    i.label.toLowerCase().includes(cmdQuery.trim().toLowerCase())
  )

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 py-5">
        <Link to="/" onClick={() => setOpen(false)}><Logo showTag /></Link>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-2">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <div className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-widest text-muted/80">
              {group.title}
            </div>
            <div className="space-y-1">
              {group.items.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                >
                  <Icon className="h-[17px] w-[17px]" />
                  {label}
                </NavLink>
              ))}
            </div>
          </div>
        ))}

        {user?.role === 'admin' && (
          <div>
            <div className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-widest text-muted/80">
              Governance
            </div>
            <NavLink
              to="/admin"
              onClick={() => setOpen(false)}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <ShieldCheck className="h-[17px] w-[17px]" />
              Admin Panel
            </NavLink>
          </div>
        )}
      </nav>

      <div className="m-3 rounded-2xl border border-line bg-panel2 p-3">
        <div className="flex items-center gap-3">
          <div className="gradient-bg flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white">
            {user?.full_name?.[0]?.toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-white">{user?.full_name}</div>
            <div className="truncate text-xs text-muted">{user?.email}</div>
          </div>
        </div>
        <button
          onClick={() => { logout(); navigate('/') }}
          className="btn-ghost mt-3 w-full !py-2 text-xs"
        >
          <LogOut className="h-3.5 w-3.5" /> Log out
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-ink">
      {/* desktop sidebar */}
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-line bg-panel lg:block">
        {sidebar}
      </aside>

      {/* top bar (desktop + mobile) */}
      <header className="no-print sticky top-0 z-20 flex items-center justify-between border-b border-line bg-ink/85 px-4 py-3 backdrop-blur-xl lg:pl-72 lg:pr-8">
        <div className="flex items-center gap-3 lg:hidden">
          <Logo />
        </div>

        <button
          onClick={() => { setCmdOpen(true); setCmdQuery('') }}
          className="hidden items-center gap-3 rounded-xl border border-line bg-panel px-3.5 py-2 text-xs text-muted transition hover:border-violet-500/40 hover:text-white sm:flex"
        >
          <Search className="h-3.5 w-3.5" />
          <span>Quick jump to page...</span>
          <kbd className="inline-flex items-center gap-0.5 rounded border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
            <Command className="h-2.5 w-2.5" /> K
          </kbd>
        </button>

        <div className="flex items-center gap-2.5">
          <Link to="/passport" className="hidden rounded-xl border border-violet-500/30 bg-violet-500/10 px-3 py-1.5 text-xs font-semibold text-violet-200 transition hover:bg-violet-500/20 sm:inline-flex sm:items-center sm:gap-1.5">
            <BadgeCheck className="h-3.5 w-3.5 text-emerald-400" /> Skill Passport
          </Link>
          <button
            onClick={() => setOpen(true)}
            className="btn-ghost !p-2 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 border-r border-line bg-panel">
            <button onClick={() => setOpen(false)} className="absolute right-3 top-4 text-muted" aria-label="Close menu">
              <X className="h-5 w-5" />
            </button>
            {sidebar}
          </div>
        </div>
      )}

      {/* Ctrl+K quick navigation palette */}
      {cmdOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-24">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setCmdOpen(false)} />
          <div className="card relative z-10 w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="flex items-center gap-3 border-b border-line px-4 py-3">
              <Search className="h-4 w-4 text-violet-400" />
              <input
                autoFocus
                className="w-full bg-transparent text-sm text-white outline-none placeholder:text-muted"
                placeholder="Jump to Dashboard, Resume, Skill Tests, Interview Prep..."
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
              />
              <button onClick={() => setCmdOpen(false)} className="text-xs text-muted hover:text-white">ESC</button>
            </div>
            <div className="max-h-72 divide-y divide-line/60 overflow-y-auto p-2">
              {filteredCmd.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted">No matching pages.</div>
              ) : (
                filteredCmd.map(({ to, label, icon: Icon }) => (
                  <button
                    key={to}
                    onClick={() => { navigate(to); setCmdOpen(false) }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-slate-200 transition hover:bg-violet-500/15 hover:text-white"
                  >
                    <Icon className="h-4 w-4 text-violet-400" />
                    <span className="font-medium">{label}</span>
                    <span className="ml-auto font-mono text-[11px] text-muted">{to}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <main className="lg:pl-64">
        <div className="mx-auto max-w-6xl px-4 py-7 sm:px-8">
          <Outlet />
        </div>
      </main>
    </div>
  )
}

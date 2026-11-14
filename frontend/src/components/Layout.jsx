import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  BadgeCheck, ClipboardCheck, Compass, FileText, LayoutDashboard, LogOut, Map,
  Menu, ShieldCheck, User, X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { Logo } from './ui'

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/profile', label: 'My Profile', icon: User },
  { to: '/resume', label: 'Resume Scanner', icon: FileText },
  { to: '/assessments', label: 'Skill Tests', icon: ClipboardCheck },
  { to: '/careers', label: 'Career Match', icon: Compass },
  { to: '/roadmap', label: 'My Roadmap', icon: Map },
  { to: '/passport', label: 'Skill Passport', icon: BadgeCheck },
]

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  const items = user?.role === 'admin'
    ? [...NAV, { to: '/admin', label: 'Admin Panel', icon: ShieldCheck }]
    : NAV

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="px-5 py-6"><Logo /></div>
      <nav className="flex-1 space-y-1 px-3">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} onClick={() => setOpen(false)}
                   className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <Icon className="h-[18px] w-[18px]" />
            {label}
          </NavLink>
        ))}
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
        <button onClick={() => { logout(); navigate('/') }}
                className="btn-ghost mt-3 w-full !py-2 text-sm">
          <LogOut className="h-4 w-4" /> Log out
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen">
      {/* desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-line bg-panel lg:block">
        {sidebar}
      </aside>

      {/* mobile top bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-panel/90 px-4 py-3 backdrop-blur lg:hidden">
        <Logo />
        <button onClick={() => setOpen(true)} className="btn-ghost !p-2" aria-label="Open menu">
          <Menu className="h-5 w-5" />
        </button>
      </header>

      {/* mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 border-r border-line bg-panel">
            <button onClick={() => setOpen(false)} className="absolute right-3 top-4 text-muted" aria-label="Close menu">
              <X className="h-5 w-5" />
            </button>
            {sidebar}
          </div>
        </div>
      )}

      <main className="lg:pl-64">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
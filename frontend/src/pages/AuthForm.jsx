import { Link } from 'react-router-dom'
import { Logo } from '../components/ui'
import { CheckCircle2 } from 'lucide-react'

// Shared two-column shell used by Login and Register
export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden border-r border-line lg:block">
        <div className="absolute -left-24 top-10 h-96 w-96 rounded-full bg-violet-600/30 blur-[110px]" />
        <div className="absolute -right-10 bottom-0 h-96 w-96 rounded-full bg-blue-500/25 blur-[110px]" />
        <div className="relative flex h-full flex-col justify-between p-12">
          <Link to="/"><Logo /></Link>
          <div>
            <h2 className="text-4xl font-extrabold leading-tight text-white">
              Know your skills.<br /><span className="gradient-text">Close the gap.</span>
            </h2>
            <ul className="mt-8 space-y-4 text-slate-300">
              {['Auto-detect skills from your resume', 'Verify them with quick tests', 'Get a roadmap built just for you'].map((t) => (
                <li key={t} className="flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-violet-400" /> {t}
                </li>
              ))}
            </ul>
          </div>
          <p className="text-sm text-muted">Skills first. Degrees second.</p>
        </div>
      </div>

      <div className="flex items-center justify-center px-5 py-12">
        <div className="fade-up w-full max-w-md">
          <Link to="/" className="mb-8 block lg:hidden"><Logo /></Link>
          <h1 className="text-3xl font-bold text-white">{title}</h1>
          <p className="mt-1 mb-8 text-sm text-muted">{subtitle}</p>
          {children}
          <div className="mt-6 text-center text-sm text-muted">{footer}</div>
        </div>
      </div>
    </div>
  )
}
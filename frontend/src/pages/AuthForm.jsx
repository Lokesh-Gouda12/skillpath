import { Link } from 'react-router-dom'
import { Logo } from '../components/ui'
import { CheckCircle2, Sparkles } from 'lucide-react'

const YEAR = new Date().getFullYear()

// Shared two-column shell used by Login and Register
export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen bg-ink lg:grid-cols-2">
      <div className="relative hidden overflow-hidden border-r border-line lg:block">
        <div className="bg-grid absolute inset-0 opacity-45" />
        <div className="absolute -left-24 top-10 h-96 w-96 rounded-full bg-violet-600/25 blur-[120px]" />
        <div className="absolute -right-10 bottom-0 h-96 w-96 rounded-full bg-cyan-500/20 blur-[120px]" />
        <div className="relative flex h-full flex-col justify-between p-12">
          <Link to="/"><Logo showTag /></Link>
          <div>
            <div className="glass mb-5 inline-flex items-center gap-2 px-3 py-1 text-xs font-medium text-violet-200">
              <Sparkles className="h-3.5 w-3.5 text-cyan-400" /> SkillPath Career Engine
            </div>
            <h2 className="font-display text-4xl font-extrabold leading-tight text-white">
              Know your skills.<br /><span className="gradient-text">Close the gap.</span>
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-300">
              Join students and professionals turning scattered skills into verified career credentials.
            </p>
            <ul className="mt-8 space-y-4 text-sm text-slate-200">
              {[
                'Auto-detect skills from PDF, DOCX, or pasted resumes',
                'Verify proficiency with weighted skill assessments',
                'Unlock prerequisite-ordered roadmaps & interview prep',
                'Share a public Skill Passport trusted by recruiters',
              ].map((t) => (
                <li key={t} className="flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" /> {t}
                </li>
              ))}
            </ul>
          </div>
          <p className="text-xs text-muted">Skills first. Degrees second. © {YEAR} SkillPath</p>
        </div>
      </div>

      <div className="flex items-center justify-center px-5 py-12">
        <div className="fade-up w-full max-w-md">
          <Link to="/" className="mb-8 block lg:hidden"><Logo showTag /></Link>
          <h1 className="font-display text-3xl font-extrabold text-white">{title}</h1>
          <p className="mt-1.5 mb-8 text-sm text-muted">{subtitle}</p>
          {children}
          <div className="mt-6 text-center text-sm text-muted">{footer}</div>
        </div>
      </div>
    </div>
  )
}

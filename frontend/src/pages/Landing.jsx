import { Link } from 'react-router-dom'
import {
  ArrowRight, BadgeCheck, BarChart3, Check, ClipboardCheck, Compass, FileText, Map,
  ShieldCheck, Sparkles, Target,
} from 'lucide-react'
import { Logo } from '../components/ui'
import { HeroArt, ResumeArt, RoadmapArt, TestArt } from '../components/Art'
import { useAuth } from '../context/AuthContext'

const FEATURES = [
  { icon: FileText, title: 'Resume Intelligence', text: 'Upload your resume and we detect your skills automatically in seconds.' },
  { icon: ClipboardCheck, title: 'Verified Skill Tests', text: 'Prove what you know with quizzes. No more empty claims on a resume.' },
  { icon: Compass, title: 'Career Matching', text: 'See which careers fit you best, with a clear explanation of why.' },
  { icon: BarChart3, title: 'Skill-Gap Analysis', text: 'Know exactly what stands between you and your target role.' },
  { icon: Map, title: 'Personalized Roadmap', text: 'A step-by-step learning path with free resources, in the right order.' },
  { icon: BadgeCheck, title: 'Skill Passport', text: 'A shareable, verified profile that recruiters can trust.' },
]

const STEPS = [
  { n: '01', title: 'Show your skills', text: 'Upload a resume and we pick out your skills, or add them by hand.', Art: ResumeArt },
  { n: '02', title: 'Verify and compare', text: 'Take quick tests to prove each skill, then see your gap for any role.', Art: TestArt },
  { n: '03', title: 'Follow your path', text: 'Learn in the right order with free resources and track your progress.', Art: RoadmapArt },
]

export default function Landing() {
  const { user } = useAuth()
  const cta = user ? { to: '/dashboard', text: 'Go to dashboard' } : { to: '/register', text: 'Get started free' }

  return (
    <div className="relative overflow-hidden">
      {/* ================= HERO with background artwork ================= */}
      <section className="relative isolate overflow-hidden">
        <HeroArt />

        {/* OPTIONAL real photo: put a file named hero.jpg in the "public" folder and it shows here.
            If the file does not exist, nothing breaks. */}
        <div className="absolute inset-0 bg-cover bg-center opacity-15"
             style={{ backgroundImage: "url('/hero.jpg')" }} />

        {/* dark overlay: strongest behind the text so it is always easy to read */}
        <div className="absolute inset-0"
             style={{ background: 'radial-gradient(ellipse 50% 62% at 50% 48%, rgba(10,10,18,0.92) 0%, rgba(10,10,18,0.8) 40%, rgba(10,10,18,0.35) 72%, rgba(10,10,18,0) 100%)' }} />
        {/* soft fade into the next section */}
        <div className="absolute inset-x-0 bottom-0 h-44"
             style={{ background: 'linear-gradient(to bottom, rgba(10,10,18,0), #0a0a12)' }} />

        <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
          <Logo />
          <div className="flex items-center gap-3">
            {user ? (
              <Link to="/dashboard" className="btn-primary !py-2">Dashboard</Link>
            ) : (
              <>
                <Link to="/login" className="btn-ghost !py-2">Log in</Link>
                <Link to="/register" className="btn-primary !py-2">Sign up</Link>
              </>
            )}
          </div>
        </header>

        <div className="relative z-10 mx-auto max-w-4xl px-5 pb-32 pt-16 text-center sm:pt-24 sm:pb-40">
          <div className="fade-up glass mx-auto mb-6 inline-flex items-center gap-2 px-4 py-1.5 text-xs font-medium text-violet-200">
            <Sparkles className="h-3.5 w-3.5" /> Skills first. Degrees second.
          </div>
          <h1 className="fade-up text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-6xl"
              style={{ textShadow: '0 2px 24px rgba(0,0,0,0.6)' }}>
            Turn your skills into a <span className="gradient-text">career plan</span>
          </h1>
          <p className="fade-up mx-auto mt-6 max-w-2xl text-base text-slate-200 sm:text-lg"
             style={{ textShadow: '0 1px 12px rgba(0,0,0,0.7)' }}>
            SkillPath finds the skills you have, shows the skills you need, and builds a personal
            roadmap to your dream role, then gives you a verified passport to prove it.
          </p>
          <div className="fade-up mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link to={cta.to} className="btn-primary !px-7 !py-3.5 text-base">
              {cta.text} <ArrowRight className="h-4 w-4" />
            </Link>
            <a href="#how" className="btn-ghost !px-7 !py-3.5 text-base">See how it works</a>
          </div>
          <div className="fade-up mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-slate-300">
            {['Free to start', 'Verified skills', 'Personal roadmap'].map((t) => (
              <span key={t} className="flex items-center gap-1.5"><Check className="h-4 w-4 text-emerald-400" /> {t}</span>
            ))}
          </div>
        </div>
      </section>

      {/* ================= HOW IT WORKS (illustrated) ================= */}
      <section id="how" className="mx-auto max-w-6xl px-5 py-16">
        <div className="mb-12 text-center">
          <h2 className="text-3xl font-bold text-white sm:text-4xl">How it <span className="gradient-text">works</span></h2>
          <p className="mt-3 text-slate-400">Three simple steps from where you are to where you want to be.</p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {STEPS.map(({ n, title, text, Art }) => (
            <div key={n} className="card group overflow-hidden transition hover:-translate-y-1 hover:border-violet-500/50">
              <div className="aspect-[400/260] w-full overflow-hidden border-b border-line"><Art /></div>
              <div className="p-6">
                <div className="gradient-text text-sm font-extrabold tracking-widest">STEP {n}</div>
                <h3 className="mt-1 text-xl font-semibold text-white">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ================= FEATURES ================= */}
      <section id="features" className="mx-auto max-w-6xl px-5 py-16">
        <div className="mb-12 text-center">
          <h2 className="text-3xl font-bold text-white sm:text-4xl">Everything you need, <span className="gradient-text">in one place</span></h2>
          <p className="mt-3 text-slate-400">From the first skill to the final job offer.</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="card group p-6 transition hover:-translate-y-1 hover:border-violet-500/50">
              <div className="gradient-bg mb-4 flex h-11 w-11 items-center justify-center rounded-xl shadow-lg shadow-violet-500/20">
                <Icon className="h-5 w-5 text-white" />
              </div>
              <h3 className="text-lg font-semibold text-white">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ================= FINAL CTA ================= */}
      <section className="mx-auto max-w-4xl px-5 pb-24 pt-10">
        <div className="gradient-bg rounded-3xl p-10 text-center shadow-2xl shadow-violet-500/20">
          <Target className="mx-auto mb-3 h-9 w-9 text-white/90" />
          <h2 className="text-3xl font-bold text-white">Ready to find your path?</h2>
          <p className="mx-auto mt-2 max-w-md text-white/80">Free to join. Your first skill report takes under two minutes.</p>
          <Link to={cta.to} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-7 py-3 font-semibold text-violet-700 transition hover:scale-105">
            {cta.text} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <footer className="border-t border-line py-8 text-center text-sm text-muted">
        <div className="mb-2 flex items-center justify-center gap-2"><ShieldCheck className="h-4 w-4" /> Verified skills. Honest results.</div>
        © {new Date().getFullYear()} SkillPath
      </footer>
    </div>
  )
}
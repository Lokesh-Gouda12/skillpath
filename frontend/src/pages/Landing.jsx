import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight, BadgeCheck, BarChart3, Check, ChevronDown, ClipboardCheck,
  Compass, FileText, Globe, Layers, Loader2, Map, MessageSquareCode,
  ShieldCheck, Sparkles, Target, TrendingUp, Users, Wallet, Zap,
} from 'lucide-react'
import { api } from '../api'
import { Badge, Logo, ProgressBar } from '../components/ui'
import { HeroArt, ResumeArt, RoadmapArt, TestArt } from '../components/Art'
import { useAuth } from '../context/AuthContext'

const FEATURES = [
  { icon: FileText, title: 'Resume Intelligence', text: 'Upload PDF, DOCX, or paste plain text. Our boundary-aware extractor detects 40+ industry skills in seconds.' },
  { icon: ClipboardCheck, title: 'Weighted Skill Assessments', text: 'Difficulty-weighted quizzes verify what you truly know. Advanced level requires solving hard problems.' },
  { icon: Compass, title: 'Explainable Career Matching', text: 'Ranked fit scores across 13+ industry tracks with transparent breakdowns of why each role matches.' },
  { icon: BarChart3, title: 'Gap Analysis & What-If Lab', text: 'Simulate learning new skills before investing weeks of effort and watch your readiness score climb live.' },
  { icon: Map, title: 'Prerequisite-Aware Roadmaps', text: 'Topological learning plans that schedule foundations before advanced frameworks, with curated free resources.' },
  { icon: MessageSquareCode, title: 'Interview & Capstone Prep', text: 'Role-tailored technical interview questions, STAR behavioral prompts, capstone briefs, and ATS resume bullets.' },
  { icon: BadgeCheck, title: 'Verifiable Skill Passport', text: 'Share a tamper-resistant, recruiter-ready public URL or print a clean PDF credential backed by test scores.' },
  { icon: Layers, title: 'Public Career Explorer', text: 'Anyone can test their current skills against real industry benchmarks before even creating an account.' },
  { icon: ShieldCheck, title: 'Admin & Moderation Suite', text: 'Full platform governance to manage roles, skills, question banks, learning links, and community flags.' },
]

const STEPS = [
  { n: '01', title: 'Map your baseline', text: 'Scan your resume or pick your skills in our interactive explorer to generate an instant baseline.', Art: ResumeArt },
  { n: '02', title: 'Verify with real tests', text: 'Prove proficiency with weighted assessments. Verified skills earn badges and lock in your Skill Passport.', Art: TestArt },
  { n: '03', title: 'Execute your roadmap', text: 'Follow a prerequisite-ordered learning plan, build portfolio capstones, and prep for interviews.', Art: RoadmapArt },
]

const FAQS = [
  {
    q: 'How is SkillPath different from regular job boards or course sites?',
    a: 'Job boards only match keywords; course sites push generic playlists. SkillPath measures your verified proficiency against weighted industry role requirements, sequences prerequisites first, and gives recruiters proof they can trust.',
  },
  {
    q: 'Can anyone try SkillPath without signing up first?',
    a: 'Yes! Open the Public Career Explorer to select skills you know and see live match scores across all career tracks, or click "Try Live Demo" on the login screen to test a full pre-populated student workspace.',
  },
  {
    q: 'How are skill levels (Beginner, Intermediate, Advanced) verified?',
    a: 'Each assessment samples easy, medium, and hard questions. Scores of 40%+ earn Beginner, 65%+ earn Intermediate, and 85%+ with at least one Hard question solved correctly earn Advanced verification.',
  },
  {
    q: 'What appears on my public Skill Passport?',
    a: 'Only assessment-verified skills, earned achievement badges, target role readiness, and optional portfolio links (GitHub/LinkedIn). Your email and private profile details are never exposed.',
  },
]

const FALLBACK_ROLES = [
  {
    id: 1, title: 'Data Analyst', demand_score: 86, avg_salary_lpa: 7.0,
    description: 'Turn raw data into insights, KPIs, and interactive dashboards that drive business decisions.',
    skills: [
      { skill: 'SQL', required_label: 'Advanced' }, { skill: 'Python', required_label: 'Intermediate' },
      { skill: 'Pandas', required_label: 'Intermediate' }, { skill: 'Statistics', required_label: 'Intermediate' },
      { skill: 'Power BI', required_label: 'Intermediate' },
    ],
  },
  {
    id: 2, title: 'Full Stack Developer', demand_score: 91, avg_salary_lpa: 9.5,
    description: 'Own web products end to end—from responsive frontend UI to backend APIs and data models.',
    skills: [
      { skill: 'JavaScript', required_label: 'Advanced' }, { skill: 'React', required_label: 'Intermediate' },
      { skill: 'Node.js', required_label: 'Intermediate' }, { skill: 'TypeScript', required_label: 'Intermediate' },
      { skill: 'REST APIs', required_label: 'Intermediate' },
    ],
  },
  {
    id: 3, title: 'Machine Learning Engineer', demand_score: 93, avg_salary_lpa: 12.0,
    description: 'Design, train, evaluate, and deploy production machine learning and LLM-powered systems.',
    skills: [
      { skill: 'Python', required_label: 'Advanced' }, { skill: 'Machine Learning', required_label: 'Advanced' },
      { skill: 'Statistics', required_label: 'Advanced' }, { skill: 'Deep Learning', required_label: 'Intermediate' },
      { skill: 'Generative AI & LLMs', required_label: 'Intermediate' },
    ],
  },
  {
    id: 4, title: 'Cybersecurity Analyst', demand_score: 88, avg_salary_lpa: 9.5,
    description: 'Protect applications, networks, and cloud workloads through threat detection and security audits.',
    skills: [
      { skill: 'Cybersecurity', required_label: 'Advanced' }, { skill: 'Network Security', required_label: 'Advanced' },
      { skill: 'Linux', required_label: 'Advanced' }, { skill: 'Python', required_label: 'Intermediate' },
    ],
  },
]

const YEAR = new Date().getFullYear()

export default function Landing() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const [catalog, setCatalog] = useState(null)
  const [activeRoleIdx, setActiveRoleIdx] = useState(0)
  const [openFaq, setOpenFaq] = useState(0)
  const [demoBusy, setDemoBusy] = useState(false)

  useEffect(() => {
    api.get('/careers/public/catalog').then(setCatalog).catch(() => {})
  }, [])

  const tryDemo = async () => {
    setDemoBusy(true)
    try {
      await login('demo@skillpath.com', 'Demo@12345')
      navigate('/dashboard')
    } catch {
      navigate('/login')
    } finally {
      setDemoBusy(false)
    }
  }

  const cta = user ? { to: '/dashboard', text: 'Open workspace' } : { to: '/register', text: 'Get started free' }
  const roles = catalog?.roles?.slice(0, 6) || FALLBACK_ROLES
  const activeRole = roles[activeRoleIdx] || roles[0]
  const stats = catalog?.stats || { roles: 13, skills: 42, questions: 85, resources: 46 }

  return (
    <div className="relative min-h-screen overflow-hidden bg-ink">
      {/* ================= STICKY NAVBAR ================= */}
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-ink/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
          <Link to="/" className="no-underline"><Logo showTag /></Link>
          <nav className="hidden items-center gap-7 text-sm font-medium text-muted md:flex">
            <Link to="/explore" className="transition hover:text-white">Career Explorer</Link>
            <a href="#tracks" className="transition hover:text-white">Tracks</a>
            <a href="#how" className="transition hover:text-white">How it works</a>
            <a href="#features" className="transition hover:text-white">Features</a>
            <a href="#faq" className="transition hover:text-white">FAQ</a>
          </nav>
          <div className="flex items-center gap-2.5">
            {user ? (
              <Link to="/dashboard" className="btn-primary !py-2">Workspace <ArrowRight className="h-4 w-4" /></Link>
            ) : (
              <>
                <Link to="/login" className="btn-ghost !py-2">Log in</Link>
                <Link to="/register" className="btn-primary !py-2">Sign up free</Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ================= HERO ================= */}
      <section className="relative isolate overflow-hidden border-b border-white/[0.06]">
        <HeroArt />
        <div className="bg-grid absolute inset-0 opacity-40" />
        <div
          className="absolute inset-0"
          style={{ background: 'radial-gradient(ellipse 75% 65% at 50% 35%, rgba(7,7,14,0.72) 0%, rgba(7,7,14,0.92) 70%, #07070e 100%)' }}
        />

        <div className="relative z-10 mx-auto max-w-6xl px-5 pb-20 pt-14 sm:pb-28 sm:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            {/* left copy */}
            <div className="text-center lg:col-span-7 lg:text-left">
              <div className="fade-up glass mx-auto mb-6 inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold text-violet-200 lg:mx-0">
                <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
                Industry-Grade Skill Intelligence Platform
              </div>
              <h1 className="fade-up text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
                Prove your skills. <br />
                <span className="gradient-text">Engineer your career.</span>
              </h1>
              <p className="fade-up mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg lg:mx-0">
                Stop guessing what recruiters want. SkillPath extracts your baseline from your resume, verifies
                competency through weighted assessments, simulates career fit across {stats.roles}+ industry tracks,
                and generates a prerequisite-ordered roadmap with a shareable Skill Passport.
              </p>

              <div className="fade-up mt-8 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
                <Link to={cta.to} className="btn-primary !px-6 !py-3.5 text-base">
                  {cta.text} <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/explore" className="btn-ghost !px-6 !py-3.5 text-base">
                  <Compass className="h-4 w-4 text-cyan-400" /> Explore careers free
                </Link>
                {!user && (
                  <button onClick={tryDemo} disabled={demoBusy}
                          className="inline-flex items-center gap-2 rounded-xl border border-violet-500/35 bg-violet-500/10 px-5 py-3.5 text-sm font-semibold text-violet-200 transition hover:bg-violet-500/20">
                    {demoBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4 text-amber-300" />}
                    Try Live Demo
                  </button>
                )}
              </div>

              <div className="fade-up mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-slate-300 lg:justify-start">
                {['No credit card required', 'Public Career Simulator', 'Verified Recruiter Passport'].map((t) => (
                  <span key={t} className="flex items-center gap-1.5">
                    <Check className="h-4 w-4 text-emerald-400" /> {t}
                  </span>
                ))}
              </div>
            </div>

            {/* right interactive product preview */}
            <div className="fade-up lg:col-span-5">
              <div className="glass relative overflow-hidden rounded-2xl p-5 shadow-2xl shadow-violet-950/40">
                <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-red-400/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                    <span className="ml-2 font-mono text-[11px] text-muted">skillpath.app/dashboard</span>
                  </div>
                  <Badge tone="green"><BadgeCheck className="mr-1 h-3 w-3" /> Verified</Badge>
                </div>

                <div className="rounded-xl border border-white/10 bg-panel p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Target Career</div>
                      <div className="font-display text-lg font-bold text-white">Data Analyst</div>
                    </div>
                    <div className="text-right">
                      <div className="gradient-text font-display text-3xl font-extrabold">78%</div>
                      <div className="text-[11px] text-muted">Role Ready</div>
                    </div>
                  </div>
                  <ProgressBar value={78} className="mt-3" />
                </div>

                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-white/10 bg-panel p-3.5">
                    <div className="text-[11px] text-muted">Verified Skills</div>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="font-display text-2xl font-bold text-white">4</span>
                      <span className="text-xs text-emerald-400">SQL · Python</span>
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-panel p-3.5">
                    <div className="text-[11px] text-muted">Next Milestone</div>
                    <div className="mt-1 font-semibold text-violet-300">Power BI</div>
                    <div className="text-[11px] text-muted">~10h curated path</div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-xs">
                  <span className="font-medium text-emerald-200">Public Skill Passport active</span>
                  <span className="font-mono text-emerald-300">/p/verified</span>
                </div>
              </div>
            </div>
          </div>

          {/* live catalog stats strip */}
          <div className="mt-16 grid grid-cols-2 gap-4 rounded-2xl border border-white/10 bg-panel/80 p-5 backdrop-blur sm:grid-cols-4">
            {[
              [stats.roles, 'Industry Career Tracks'],
              [stats.skills, 'Verified Skill Taxonomy'],
              [stats.questions, 'Assessment Questions'],
              [stats.resources, 'Curated Free Resources'],
            ].map(([val, lbl]) => (
              <div key={lbl} className="text-center">
                <div className="gradient-text font-display text-2xl font-extrabold sm:text-3xl">{val}+</div>
                <div className="mt-1 text-xs font-medium text-muted">{lbl}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= INTERACTIVE CAREER TRACKS ================= */}
      <section id="tracks" className="mx-auto max-w-6xl px-5 py-20">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Badge tone="cyan" className="mb-3">Live Industry Taxonomy</Badge>
            <h2 className="text-3xl font-extrabold text-white sm:text-4xl">
              Explore high-demand <span className="gradient-text">career tracks</span>
            </h2>
            <p className="mt-2 max-w-xl text-sm text-muted">
              Inspect exact skill levels, market demand scores, and salary benchmarks across software, data, cloud, security, and product.
            </p>
          </div>
          <Link to="/explore" className="btn-ghost">
            Open interactive simulator <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-5">
            {roles.map((r, i) => (
              <button
                key={r.id || r.title}
                onClick={() => setActiveRoleIdx(i)}
                className={`flex w-full items-center justify-between rounded-xl border px-4 py-3.5 text-left transition ${
                  i === activeRoleIdx
                    ? 'border-violet-500/60 bg-violet-500/15 text-white shadow-lg shadow-violet-950/30'
                    : 'border-line bg-panel text-slate-300 hover:border-violet-500/30 hover:text-white'
                }`}
              >
                <div>
                  <div className="font-semibold">{r.title}</div>
                  <div className="mt-0.5 text-xs text-muted">
                    Demand {r.demand_score}/100 {r.avg_salary_lpa ? `· ~${r.avg_salary_lpa} LPA` : ''}
                  </div>
                </div>
                <ArrowRight className={`h-4 w-4 transition ${i === activeRoleIdx ? 'text-violet-300' : 'text-muted opacity-50'}`} />
              </button>
            ))}
          </div>

          {activeRole && (
            <div className="card flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-2xl font-extrabold text-white">{activeRole.title}</h3>
                  <div className="flex gap-2">
                    <Badge tone="blue"><TrendingUp className="mr-1 h-3 w-3" /> Demand {activeRole.demand_score}/100</Badge>
                    {activeRole.avg_salary_lpa && (
                      <Badge tone="green"><Wallet className="mr-1 h-3 w-3" /> {activeRole.avg_salary_lpa} LPA avg</Badge>
                    )}
                  </div>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">{activeRole.description}</p>

                <div className="mt-6">
                  <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">
                    Core Skills & Target Proficiency
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {(activeRole.skills || []).slice(0, 8).map((sk) => (
                      <div key={sk.skill} className="flex items-center justify-between rounded-xl border border-line bg-panel2 px-3.5 py-2.5 text-sm">
                        <span className="font-medium text-white">{sk.skill}</span>
                        <Badge tone={sk.required_label === 'Advanced' ? 'violet' : 'gray'}>
                          {sk.required_label}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
                <span className="text-xs text-muted">Want to see how close you are right now?</span>
                <Link to="/explore" className="btn-primary !py-2.5">
                  Check my fit <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ================= HOW IT WORKS ================= */}
      <section id="how" className="border-y border-white/[0.06] bg-panel/40 py-20">
        <div className="mx-auto max-w-6xl px-5">
          <div className="mb-12 text-center">
            <Badge tone="violet" className="mb-3">3-Step Workflow</Badge>
            <h2 className="text-3xl font-extrabold text-white sm:text-4xl">
              From raw skills to <span className="gradient-text">recruiter-ready proof</span>
            </h2>
            <p className="mt-3 text-slate-400">Built for students, self-taught builders, and career switchers.</p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {STEPS.map(({ n, title, text, Art }) => (
              <div key={n} className="card-interactive overflow-hidden">
                <div className="aspect-[400/260] w-full overflow-hidden border-b border-line"><Art /></div>
                <div className="p-6">
                  <div className="gradient-text font-mono text-xs font-bold tracking-widest">STEP {n}</div>
                  <h3 className="mt-1.5 text-xl font-bold text-white">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= WHY SKILLPATH (BEFORE / AFTER) ================= */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="card border-red-500/20 p-7">
            <Badge tone="red" className="mb-4">The Old Way</Badge>
            <h3 className="text-xl font-bold text-white">Unverified Resumes & Guesswork</h3>
            <ul className="mt-5 space-y-3 text-sm text-slate-400">
              {[
                'Listing 20 buzzwords with zero proof of actual proficiency',
                'Watching random tutorials without knowing prerequisites',
                'Applying blindly without seeing which skills carry the highest weight',
                'Recruiters discarding resumes in 6 seconds due to lack of trust',
              ].map((t) => (
                <li key={t} className="flex items-start gap-2.5">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-red-400" /> {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="card border-emerald-500/30 bg-emerald-950/10 p-7">
            <Badge tone="green" className="mb-4">The SkillPath Model</Badge>
            <h3 className="text-xl font-bold text-white">Evidence-Backed Career Engineering</h3>
            <ul className="mt-5 space-y-3 text-sm text-slate-200">
              {[
                'Difficulty-weighted skill assessments that separate Beginner from Advanced',
                'Prerequisite-ordered roadmaps tailored to your exact skill gap',
                'Interactive What-If Simulator & Side-by-Side Role Comparison',
                'Public verifiable Skill Passport with credential scores & interview prep',
              ].map((t) => (
                <li key={t} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" /> {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ================= FEATURES GRID ================= */}
      <section id="features" className="mx-auto max-w-6xl px-5 pb-20">
        <div className="mb-12 text-center">
          <h2 className="text-3xl font-extrabold text-white sm:text-4xl">
            Everything built into <span className="gradient-text">one workspace</span>
          </h2>
          <p className="mt-3 text-slate-400">Engineered end-to-end for measurable career progression.</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="card-interactive p-6">
              <div className="gradient-bg mb-4 flex h-11 w-11 items-center justify-center rounded-xl shadow-lg shadow-violet-500/20">
                <Icon className="h-5 w-5 text-white" />
              </div>
              <h3 className="text-lg font-bold text-white">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ================= FAQ ================= */}
      <section id="faq" className="mx-auto max-w-3xl px-5 pb-20">
        <div className="mb-10 text-center">
          <h2 className="text-3xl font-extrabold text-white">Frequently asked questions</h2>
        </div>
        <div className="space-y-3">
          {FAQS.map((item, i) => {
            const isOpen = openFaq === i
            return (
              <div key={item.q} className="card overflow-hidden">
                <button
                  onClick={() => setOpenFaq(isOpen ? -1 : i)}
                  className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left font-semibold text-white"
                >
                  <span>{item.q}</span>
                  <ChevronDown className={`h-4 w-4 shrink-0 text-muted transition-transform ${isOpen ? 'rotate-180 text-violet-400' : ''}`} />
                </button>
                {isOpen && (
                  <div className="border-t border-line px-6 py-4 text-sm leading-relaxed text-slate-300">
                    {item.a}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </section>

      {/* ================= FINAL CTA ================= */}
      <section className="mx-auto max-w-5xl px-5 pb-24">
        <div className="gradient-bg relative overflow-hidden rounded-3xl p-10 text-center shadow-2xl shadow-violet-500/25 sm:p-14">
          <div className="bg-grid absolute inset-0 opacity-20" />
          <div className="relative">
            <Target className="mx-auto mb-3 h-10 w-10 text-white" />
            <h2 className="text-3xl font-extrabold text-white sm:text-4xl">Ready to benchmark your career?</h2>
            <p className="mx-auto mt-3 max-w-lg text-sm text-white/85 sm:text-base">
              Join free in 30 seconds, scan your resume, or explore all {stats.roles}+ industry tracks immediately.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link to={cta.to} className="inline-flex items-center gap-2 rounded-xl bg-white px-7 py-3.5 font-bold text-violet-700 shadow-xl transition hover:scale-[1.02]">
                {cta.text} <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/explore" className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-black/20 px-6 py-3.5 font-semibold text-white backdrop-blur transition hover:bg-black/30">
                Try Career Simulator
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ================= FOOTER ================= */}
      <footer className="border-t border-line bg-panel/50 py-12 text-sm text-muted">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Logo />
            <p className="mt-3 text-xs leading-relaxed text-muted">
              Skill-first career engineering platform helping learners prove proficiency and close gaps faster.
            </p>
          </div>
          <div>
            <div className="mb-3 font-semibold text-white">Platform</div>
            <ul className="space-y-2 text-xs">
              <li><Link to="/explore" className="hover:text-white">Career Explorer</Link></li>
              <li><Link to="/register" className="hover:text-white">Resume Scanner</Link></li>
              <li><Link to="/register" className="hover:text-white">Skill Assessments</Link></li>
              <li><Link to="/register" className="hover:text-white">Skill Passport</Link></li>
            </ul>
          </div>
          <div>
            <div className="mb-3 font-semibold text-white">Resources</div>
            <ul className="space-y-2 text-xs">
              <li><a href="#tracks" className="hover:text-white">Industry Tracks</a></li>
              <li><a href="#how" className="hover:text-white">How It Works</a></li>
              <li><a href="#features" className="hover:text-white">Capabilities</a></li>
              <li><a href="#faq" className="hover:text-white">FAQ</a></li>
            </ul>
          </div>
          <div>
            <div className="mb-3 font-semibold text-white">Trust & Verification</div>
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <Globe className="h-4 w-4 text-violet-400" /> Publicly verifiable passports
            </div>
            <div className="mt-2 flex items-center gap-2 text-xs text-slate-300">
              <Users className="h-4 w-4 text-cyan-400" /> Built for students & hiring teams
            </div>
          </div>
        </div>
        <div className="mx-auto mt-10 max-w-6xl border-t border-line px-5 pt-6 text-center text-xs text-muted">
          © {YEAR} SkillPath. Verified skills. Honest results.
        </div>
      </footer>
    </div>
  )
}

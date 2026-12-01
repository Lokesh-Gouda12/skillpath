import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight, Check, Compass, Plus, Search, Sparkles, TrendingUp, Wallet, X,
} from 'lucide-react'
import { api } from '../api'
import { useAuth } from '../context/AuthContext'
import { Badge, ErrorBox, Logo, ProgressBar, Spinner } from '../components/ui'

const LEVELS = { 1: 'Beginner', 2: 'Intermediate', 3: 'Advanced' }

const PRESETS = [
  { label: 'Python + SQL Starter', items: [['Python', 2], ['SQL', 2], ['Excel', 2], ['Git', 1]] },
  { label: 'Frontend React Builder', items: [['HTML', 3], ['CSS', 3], ['JavaScript', 2], ['React', 2], ['Git', 2]] },
  { label: 'Cloud & DevOps Track', items: [['Linux', 2], ['Docker', 2], ['Git', 2], ['AWS', 1], ['CI/CD', 1]] },
]

export default function Explore() {
  const { user } = useAuth()
  const [catalog, setCatalog] = useState(null)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState({}) // { skillId: level }
  const [simResults, setSimResults] = useState(null)
  const [skillQuery, setSkillQuery] = useState('')
  const [roleQuery, setRoleQuery] = useState('')

  useEffect(() => {
    api.get('/careers/public/catalog')
      .then(setCatalog)
      .catch((e) => setError(e.message))
  }, [])

  const hasSelected = Object.keys(selected).length > 0

  // Run public simulation whenever selected skills change
  useEffect(() => {
    if (!catalog || !hasSelected) return
    const payload = Object.entries(selected).map(([id, lvl]) => ({ skill_id: Number(id), level: lvl }))
    let cancelled = false
    api.post('/careers/public/simulate', { skills: payload })
      .then((res) => { if (!cancelled) setSimResults(res.recommendations) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [selected, catalog, hasSelected])

  const filteredSkills = useMemo(() => {
    if (!catalog) return []
    const q = skillQuery.trim().toLowerCase()
    return catalog.skills.filter((s) =>
      !q || s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q)
    )
  }, [catalog, skillQuery])

  const toggleSkill = (id) => {
    setSelected((prev) => {
      const next = { ...prev }
      if (next[id]) delete next[id]
      else next[id] = 2
      return next
    })
  }

  const applyPreset = (preset) => {
    if (!catalog) return
    const byName = Object.fromEntries(catalog.skills.map((s) => [s.name, s.id]))
    const next = {}
    for (const [name, lvl] of preset.items) {
      if (byName[name]) next[byName[name]] = lvl
    }
    setSelected(next)
  }

  const displayedRoles = useMemo(() => {
    if (!catalog) return []
    const q = roleQuery.trim().toLowerCase()
    if (hasSelected && simResults) {
      return simResults.filter((r) => !q || r.title.toLowerCase().includes(q) || r.description.toLowerCase().includes(q))
    }
    return catalog.roles
      .filter((r) => !q || r.title.toLowerCase().includes(q) || r.description.toLowerCase().includes(q))
      .map((r) => ({
        role_id: r.id,
        title: r.title,
        description: r.description,
        demand_score: r.demand_score,
        avg_salary_lpa: r.avg_salary_lpa,
        match_percent: null,
        matched_skills: [],
        partial_skills: [],
        missing_skills: r.skills.map((s) => s.skill),
        rawSkills: r.skills,
      }))
  }, [catalog, simResults, roleQuery, hasSelected])

  return (
    <div className="min-h-screen bg-ink">
      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-ink/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
          <Link to="/"><Logo showTag /></Link>
          <div className="flex items-center gap-2.5">
            {user ? (
              <Link to="/dashboard" className="btn-primary !py-2">Workspace <ArrowRight className="h-4 w-4" /></Link>
            ) : (
              <>
                <Link to="/login" className="btn-ghost !py-2">Log in</Link>
                <Link to="/register" className="btn-primary !py-2">Save & build roadmap</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-10">
        <div className="mb-8">
          <Badge tone="cyan" className="mb-3"><Sparkles className="mr-1 h-3 w-3" /> Public Career Simulator</Badge>
          <h1 className="text-3xl font-extrabold text-white sm:text-4xl">
            Explore careers &amp; test your <span className="gradient-text">skill fit</span>
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            Select skills you already know below—or pick a starter preset—to instantly calculate your match score across every industry track. No account required.
          </p>
        </div>

        <ErrorBox message={error} />
        {!catalog && !error && <Spinner label="Loading industry catalog..." />}

        {catalog && (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* left: interactive skill selector */}
            <div className="lg:col-span-5">
              <div className="card p-5 lg:sticky lg:top-20">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="font-bold text-white">Your Skills ({Object.keys(selected).length})</h2>
                  {Object.keys(selected).length > 0 && (
                    <button onClick={() => setSelected({})} className="text-xs text-muted hover:text-white">
                      Clear all
                    </button>
                  )}
                </div>

                {/* presets */}
                <div className="mb-4 flex flex-wrap gap-1.5">
                  {PRESETS.map((p) => (
                    <button
                      key={p.label}
                      onClick={() => applyPreset(p)}
                      className="rounded-lg border border-violet-500/30 bg-violet-500/10 px-2.5 py-1 text-xs font-medium text-violet-200 transition hover:bg-violet-500/20"
                    >
                      + {p.label}
                    </button>
                  ))}
                </div>

                <div className="relative mb-3">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    className="input !pl-9 !py-2 text-sm"
                    placeholder="Filter 40+ skills (Python, AWS, Figma...)"
                    value={skillQuery}
                    onChange={(e) => setSkillQuery(e.target.value)}
                  />
                </div>

                <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
                  {filteredSkills.map((s) => {
                    const lvl = selected[s.id]
                    const active = !!lvl
                    return (
                      <div
                        key={s.id}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-sm transition ${
                          active ? 'border-violet-500/60 bg-violet-500/10' : 'border-line bg-panel2/60 hover:border-white/20'
                        }`}
                      >
                        <button
                          onClick={() => toggleSkill(s.id)}
                          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                        >
                          <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                            active ? 'gradient-bg border-transparent text-white' : 'border-line text-muted'
                          }`}>
                            {active ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate font-medium text-white">{s.name}</span>
                            <span className="block text-[11px] text-muted">{s.category}</span>
                          </span>
                        </button>

                        {active && (
                          <div className="flex items-center gap-1">
                            <select
                              value={lvl}
                              onChange={(e) => setSelected({ ...selected, [s.id]: Number(e.target.value) })}
                              className="rounded-lg border border-line bg-ink px-2 py-1 text-xs text-slate-200"
                            >
                              {Object.entries(LEVELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                            </select>
                            <button onClick={() => toggleSkill(s.id)} className="p-1 text-muted hover:text-white" aria-label="Remove">
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* right: live ranked role results */}
            <div className="space-y-4 lg:col-span-7">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  className="input !pl-10"
                  placeholder="Search career roles..."
                  value={roleQuery}
                  onChange={(e) => setRoleQuery(e.target.value)}
                />
              </div>

              {displayedRoles.map((r, i) => (
                <div key={r.role_id} className="card-interactive p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-xl font-bold text-white">{r.title}</h3>
                        {hasSelected && simResults && i === 0 && <Badge tone="violet">Top Match</Badge>}
                      </div>
                      <p className="mt-1 text-sm text-slate-400">{r.description}</p>
                      <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted">
                        <span className="flex items-center gap-1"><TrendingUp className="h-3.5 w-3.5 text-cyan-400" /> Demand {r.demand_score}/100</span>
                        {r.avg_salary_lpa && <span className="flex items-center gap-1"><Wallet className="h-3.5 w-3.5 text-emerald-400" /> ~{r.avg_salary_lpa} LPA avg</span>}
                      </div>
                    </div>

                    {r.match_percent !== null && (
                      <div className="w-full text-right sm:w-36">
                        <div className="gradient-text font-display text-3xl font-extrabold">{r.match_percent}%</div>
                        <div className="mb-1.5 text-[11px] text-muted">simulated match</div>
                        <ProgressBar value={r.match_percent} />
                      </div>
                    )}
                  </div>

                  {r.match_percent !== null ? (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {r.matched_skills.map((s) => <Badge key={s} tone="green">{s}</Badge>)}
                      {r.partial_skills.map((s) => <Badge key={s} tone="amber">{s} (partial)</Badge>)}
                      {r.missing_skills.slice(0, 5).map((s) => <Badge key={s} tone="gray">{s}</Badge>)}
                      {r.missing_skills.length > 5 && <Badge tone="gray">+{r.missing_skills.length - 5} more</Badge>}
                    </div>
                  ) : (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {(r.rawSkills || []).map((s) => (
                        <Badge key={s.skill} tone="gray">{s.skill} · {s.required_label}</Badge>
                      ))}
                    </div>
                  )}

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                    <span className="text-xs text-muted">
                      {user ? 'Open full gap analysis & roadmap in workspace' : 'Create a free account to verify skills & generate your roadmap'}
                    </span>
                    <Link to={user ? `/careers/${r.role_id}` : '/register'} className="btn-primary !py-2 text-xs">
                      <Compass className="h-3.5 w-3.5" /> {user ? 'Analyze gap' : 'Start this track'}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

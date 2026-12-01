import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Compass, Loader2, Plus, Save, Search, Trash2 } from 'lucide-react'
import { api } from '../api'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../components/Toast'
import { Badge, EmptyState, ErrorBox, PageHeader, ProgressRing, Spinner } from '../components/ui'
import { LEVELS, LevelDots, SourceBadge } from '../components/skills'

const EDUCATION = ['High School', 'Diploma', 'B.E / B.Tech', 'B.Sc / BCA / BBA', 'M.Tech / MCA / M.Sc', 'MBA', 'Other']
const EMPTY = { education: '', college: '', branch: '', grad_year: '', github_url: '', linkedin_url: '', bio: '' }

export default function Profile() {
  const { user } = useAuth()
  const toast = useToast()
  const [view, setView] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [catalog, setCatalog] = useState([])
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [newSkill, setNewSkill] = useState({ skill_id: '', level: 2 })
  const [adding, setAdding] = useState(false)
  const [skillFilter, setSkillFilter] = useState('')

  const fillForm = (p) =>
    setForm(Object.fromEntries(Object.keys(EMPTY).map((k) => [k, p[k] ?? ''])))

  useEffect(() => {
    Promise.all([api.get('/profile'), api.get('/careers/skills')])
      .then(([v, c]) => { setView(v); fillForm(v.profile); setCatalog(c) })
      .catch((e) => setError(e.message))
  }, [])

  const refresh = () => api.get('/profile').then(setView)
  const set = (k) => (e) => { setForm({ ...form, [k]: e.target.value }); setSaved(false) }

  const save = async (e) => {
    e.preventDefault()
    setError(''); setSaving(true); setSaved(false)
    const clean = (v) => (v.trim() === '' ? null : v.trim())
    try {
      const v = await api.put('/profile', {
        education: clean(form.education), college: clean(form.college), branch: clean(form.branch),
        grad_year: form.grad_year === '' ? null : Number(form.grad_year),
        github_url: clean(form.github_url), linkedin_url: clean(form.linkedin_url), bio: clean(form.bio),
      })
      setView(v); setSaved(true)
      toast?.success('Profile updated')
    } catch (err) { setError(err.message) } finally { setSaving(false) }
  }

  const changeLevel = async (skill_id, level) => {
    setError('')
    try {
      await api.post('/profile/skills', { skill_id, level: Number(level) })
      await refresh()
      toast?.success('Skill level updated')
    } catch (err) { setError(err.message) }
  }

  const removeSkill = async (skill_id) => {
    setError('')
    try {
      await api.del(`/profile/skills/${skill_id}`)
      await refresh()
      toast?.info('Skill removed from profile')
    } catch (err) { setError(err.message) }
  }

  const addSkill = async () => {
    if (!newSkill.skill_id) return
    setError(''); setAdding(true)
    try {
      await api.post('/profile/skills', { skill_id: Number(newSkill.skill_id), level: Number(newSkill.level) })
      setNewSkill({ skill_id: '', level: 2 })
      await refresh()
      toast?.success('Skill added to profile')
    } catch (err) { setError(err.message) } finally { setAdding(false) }
  }

  const available = useMemo(() => {
    if (!view) return {}
    const have = new Set(view.skills.map((s) => s.skill_id))
    return catalog.filter((s) => !have.has(s.id)).reduce((acc, s) => {
      (acc[s.category] ||= []).push(s)
      return acc
    }, {})
  }, [catalog, view])

  const filteredUserSkills = useMemo(() => {
    if (!view) return []
    const q = skillFilter.trim().toLowerCase()
    return view.skills.filter((s) => !q || s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q))
  }, [view, skillFilter])

  if (!view) return error ? <ErrorBox message={error} /> : <Spinner label="Loading your profile..." />

  return (
    <div className="fade-up">
      <PageHeader title="My Profile" subtitle="Keep your background and skill inventory accurate for sharper career matching." />
      <div className="mb-6"><ErrorBox message={error} /></div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <form onSubmit={save} className="card p-6">
            <h2 className="mb-5 text-lg font-bold text-white">About you</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Full name</label>
                <input className="input opacity-60" value={user.full_name} disabled />
              </div>
              <div>
                <label className="label">Email</label>
                <input className="input opacity-60" value={user.email} disabled />
              </div>
              <div>
                <label className="label">Education level</label>
                <input className="input" list="edu" placeholder="e.g. B.E / B.Tech" value={form.education} onChange={set('education')} />
                <datalist id="edu">{EDUCATION.map((e) => <option key={e} value={e} />)}</datalist>
              </div>
              <div>
                <label className="label">Branch / field of study</label>
                <input className="input" placeholder="e.g. Computer Science" value={form.branch} onChange={set('branch')} />
              </div>
              <div>
                <label className="label">College / university</label>
                <input className="input" placeholder="Your institution" value={form.college} onChange={set('college')} />
              </div>
              <div>
                <label className="label">Graduation year</label>
                <input className="input" type="number" min="1990" max="2100" placeholder="e.g. 2027" value={form.grad_year} onChange={set('grad_year')} />
              </div>
              <div>
                <label className="label">GitHub link</label>
                <input className="input" placeholder="https://github.com/you" value={form.github_url} onChange={set('github_url')} />
              </div>
              <div>
                <label className="label">LinkedIn link</label>
                <input className="input" placeholder="https://linkedin.com/in/you" value={form.linkedin_url} onChange={set('linkedin_url')} />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Professional bio</label>
                <textarea className="input min-h-24" maxLength={1000} placeholder="Summarize your goals, projects, and interests"
                          value={form.bio} onChange={set('bio')} />
              </div>
            </div>
            <div className="mt-5 flex items-center gap-4">
              <button className="btn-primary" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save changes
              </button>
              {saved && <span className="flex items-center gap-1.5 text-sm text-emerald-300"><CheckCircle2 className="h-4 w-4" /> Saved</span>}
            </div>
          </form>

          <div className="card p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-white">My skills <span className="text-muted">({view.skills.length})</span></h2>
              <Link to="/resume" className="text-sm font-semibold text-violet-400 hover:text-violet-300">Import from resume</Link>
            </div>

            <div className="mb-5 flex flex-wrap gap-3 rounded-xl border border-line bg-panel2 p-3">
              <select className="input min-w-48 flex-1" value={newSkill.skill_id}
                      onChange={(e) => setNewSkill({ ...newSkill, skill_id: e.target.value })}>
                <option value="">Choose a skill to add...</option>
                {Object.entries(available).map(([cat, list]) => (
                  <optgroup key={cat} label={cat}>
                    {list.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </optgroup>
                ))}
              </select>
              <select className="input w-auto" value={newSkill.level}
                      onChange={(e) => setNewSkill({ ...newSkill, level: e.target.value })}>
                {Object.entries(LEVELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
              <button className="btn-primary" onClick={addSkill} disabled={!newSkill.skill_id || adding}>
                {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Add
              </button>
            </div>

            {view.skills.length > 4 && (
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input className="input !pl-9 !py-2 text-sm" placeholder="Filter your skills..."
                       value={skillFilter} onChange={(e) => setSkillFilter(e.target.value)} />
              </div>
            )}

            {view.skills.length === 0 ? (
              <EmptyState icon={Plus} title="No skills added yet"
                text="Add skills above, or upload your resume and let SkillPath extract them for you."
                action={<Link to="/resume" className="btn-primary">Scan my resume</Link>} />
            ) : (
              <div className="divide-y divide-line">
                {filteredUserSkills.map((s) => (
                  <div key={s.skill_id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <div className="font-semibold text-white">{s.name}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className="text-xs text-muted">{s.category}</span>
                        <SourceBadge source={s.source} verified={s.verified} />
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <LevelDots level={s.level} />
                      {s.verified ? (
                        <Badge tone="green">{s.level_label}</Badge>
                      ) : (
                        <select className="input !w-auto !py-1.5 text-sm" value={s.level}
                                onChange={(e) => changeLevel(s.skill_id, e.target.value)}>
                          {Object.entries(LEVELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                        </select>
                      )}
                      <button onClick={() => removeSkill(s.skill_id)} title="Remove skill"
                              className="rounded-lg p-2 text-muted transition hover:bg-red-500/10 hover:text-red-300">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <p className="mt-4 text-xs text-muted">
              Assessment-verified skills are locked to prevent tampering. Retake the quiz anytime to raise your level.
            </p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card flex flex-col items-center p-6 text-center">
            <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">Profile Completion</div>
            <ProgressRing value={view.completion_percent} size={140} />
            <p className="mt-4 text-xs text-muted">
              {view.completion_percent < 100 ? 'Complete your details and links to reach 100%.' : 'Your profile is 100% complete!'}
            </p>
          </div>
          <div className="card p-6">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Target Career</div>
            {view.target_role ? (
              <>
                <div className="text-lg font-bold text-white">{view.target_role}</div>
                <div className="mt-4 flex flex-col gap-2">
                  <Link to="/roadmap" className="btn-primary w-full text-xs">View my roadmap</Link>
                  <Link to="/prep" className="btn-ghost w-full text-xs">Interview &amp; capstone prep</Link>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm text-slate-300">No career goal selected yet.</p>
                <Link to="/careers" className="btn-primary mt-4 w-full"><Compass className="h-4 w-4" /> Explore careers</Link>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

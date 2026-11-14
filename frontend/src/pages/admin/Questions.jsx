import { useState } from 'react'
import { CheckCircle2, Loader2, Pencil, Plus, Power, Trash2, Upload } from 'lucide-react'
import { api } from '../../api'
import { Badge, ErrorBox, Spinner } from '../../components/ui'
import { Field, Modal, Switch, Toolbar, useLoad } from '../../components/admin'

const DIFF = { 1: ['Easy', 'green'], 2: ['Medium', 'amber'], 3: ['Hard', 'red'] }

function QuestionForm({ q, skills, defaultSkill, onClose, onSaved }) {
  const isNew = !q.id
  const [form, setForm] = useState({
    skill_id: q.skill_id || defaultSkill || skills[0]?.id || '',
    text: q.text || '',
    options: q.options || ['', ''],
    correct_index: q.correct_index ?? 0,
    difficulty: q.difficulty || 1,
    explanation: q.explanation || '',
    is_active: q.is_active ?? true,
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const setOpt = (i, v) => setForm({ ...form, options: form.options.map((o, idx) => (idx === i ? v : o)) })
  const addOpt = () => form.options.length < 6 && setForm({ ...form, options: [...form.options, ''] })
  const delOpt = (i) => {
    if (form.options.length <= 2) return
    const correct = form.correct_index === i ? 0 : form.correct_index > i ? form.correct_index - 1 : form.correct_index
    setForm({ ...form, options: form.options.filter((_, idx) => idx !== i), correct_index: correct })
  }

  const save = async (e) => {
    e.preventDefault()
    setError('')
    if (form.options.some((o) => !o.trim())) return setError('Fill in every answer option, or remove the empty ones.')
    setBusy(true)
    const body = { ...form, skill_id: Number(form.skill_id), difficulty: Number(form.difficulty),
      options: form.options.map((o) => o.trim()), text: form.text.trim() }
    try {
      if (isNew) await api.post('/admin/questions', body)
      else await api.put(`/admin/questions/${q.id}`, body)
      onSaved()
    } catch (err) { setError(err.message); setBusy(false) }
  }

  return (
    <Modal wide title={isNew ? 'Add a question' : 'Edit question'} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <ErrorBox message={error} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Skill">
            <select className="input" value={form.skill_id} onChange={(e) => setForm({ ...form, skill_id: e.target.value })}>
              {skills.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="Difficulty">
            <select className="input" value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value })}>
              <option value={1}>Easy</option><option value={2}>Medium</option><option value={3}>Hard</option>
            </select>
          </Field>
        </div>
        <Field label="Question">
          <textarea className="input min-h-20" required minLength={5} value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} />
        </Field>
        <div>
          <label className="label">Answer options (select the correct one)</label>
          <div className="space-y-2">
            {form.options.map((o, i) => (
              <div key={i} className="flex items-center gap-2">
                <input type="radio" name="correct" className="h-4 w-4 accent-emerald-500" checked={form.correct_index === i}
                       onChange={() => setForm({ ...form, correct_index: i })} title="Mark as correct" />
                <input className="input !py-2" placeholder={`Option ${String.fromCharCode(65 + i)}`} value={o} onChange={(e) => setOpt(i, e.target.value)} />
                <button type="button" onClick={() => delOpt(i)} disabled={form.options.length <= 2}
                        className="rounded-lg p-2 text-muted hover:bg-red-500/10 hover:text-red-300 disabled:opacity-30"><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
          {form.options.length < 6 && (
            <button type="button" className="mt-2 text-sm font-medium text-violet-400 hover:text-violet-300" onClick={addOpt}>+ Add option</button>
          )}
        </div>
        <Field label="Explanation" hint="Shown to students after they submit the test.">
          <textarea className="input min-h-16" value={form.explanation} onChange={(e) => setForm({ ...form, explanation: e.target.value })} />
        </Field>
        <Switch checked={form.is_active} onChange={(v) => setForm({ ...form, is_active: v })} label="Active (used in tests)" />
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} Save question</button>
        </div>
      </form>
    </Modal>
  )
}

const EXAMPLE = `[
  {
    "skill_id": 1,
    "text": "What does len([1, 2, 3]) return?",
    "options": ["2", "3", "4"],
    "correct_index": 1,
    "difficulty": 1,
    "explanation": "The list has three items."
  }
]`

function BulkForm({ skills, onClose, onSaved }) {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(null)

  const upload = async () => {
    setError('')
    let parsed
    try { parsed = JSON.parse(text) } catch { return setError('That is not valid JSON. Check commas, quotes and brackets.') }
    if (!Array.isArray(parsed)) return setError('The JSON must be a list [ ... ] of questions.')
    setBusy(true)
    try { const r = await api.post('/admin/questions/bulk', parsed); setDone(r.created) }
    catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  return (
    <Modal wide title="Bulk upload questions" onClose={done ? onSaved : onClose}>
      {done !== null ? (
        <div className="py-6 text-center">
          <CheckCircle2 className="mx-auto mb-3 h-10 w-10 text-emerald-400" />
          <div className="text-lg font-semibold text-white">{done} questions added</div>
          <button className="btn-primary mt-5" onClick={onSaved}>Done</button>
        </div>
      ) : (
        <div className="space-y-4">
          <ErrorBox message={error} />
          <p className="text-sm text-muted">Paste a JSON list. <code className="text-violet-300">correct_index</code> starts at 0 (0 = first option). Difficulty is 1 to 3.</p>
          <div className="rounded-xl border border-line bg-panel2 p-3">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">Skill IDs</div>
            <div className="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto">
              {skills.map((s) => <Badge key={s.id} tone="gray">{s.name} = {s.id}</Badge>)}
            </div>
          </div>
          <textarea className="input min-h-56 font-mono text-xs" placeholder={EXAMPLE} value={text} onChange={(e) => setText(e.target.value)} />
          <div className="flex justify-between">
            <button className="text-sm text-violet-400 hover:text-violet-300" onClick={() => setText(EXAMPLE)}>Insert example</button>
            <div className="flex gap-3">
              <button className="btn-ghost" onClick={onClose}>Cancel</button>
              <button className="btn-primary" onClick={upload} disabled={busy || !text.trim()}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Upload
              </button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  )
}

export default function Questions() {
  const [skillFilter, setSkillFilter] = useState('')
  const [activeFilter, setActiveFilter] = useState('')
  const { data: skills } = useLoad(() => api.get('/admin/skills'))
  const { data: qs, error, reload } = useLoad(() => {
    const p = new URLSearchParams()
    if (skillFilter) p.set('skill_id', skillFilter)
    if (activeFilter) p.set('active', activeFilter)
    return api.get(`/admin/questions?${p}`)
  }, [skillFilter, activeFilter])
  const [editing, setEditing] = useState(null)
  const [bulk, setBulk] = useState(false)
  const [err, setErr] = useState('')

  const toggleActive = async (q) => {
    setErr('')
    try {
      if (q.is_active) await api.del(`/admin/questions/${q.id}`)
      else await api.put(`/admin/questions/${q.id}`, { is_active: true })
      reload()
    } catch (e) { setErr(e.message) }
  }

  if (error) return <ErrorBox message={error} />
  if (!qs || !skills) return <Spinner />

  return (
    <div>
      <Toolbar action={
        <div className="flex gap-2">
          <button className="btn-ghost" onClick={() => setBulk(true)}><Upload className="h-4 w-4" /> Bulk upload</button>
          <button className="btn-primary" onClick={() => setEditing({})}><Plus className="h-4 w-4" /> Add question</button>
        </div>}>
        <select className="input !w-auto" value={skillFilter} onChange={(e) => setSkillFilter(e.target.value)}>
          <option value="">All skills</option>
          {skills.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select className="input !w-auto" value={activeFilter} onChange={(e) => setActiveFilter(e.target.value)}>
          <option value="">Active and inactive</option><option value="true">Active only</option><option value="false">Inactive only</option>
        </select>
        <span className="text-sm text-muted">{qs.length} questions</span>
      </Toolbar>
      <div className="mb-4"><ErrorBox message={err} /></div>

      <div className="space-y-3">
        {qs.map((q) => (
          <div key={q.id} className={`card p-5 ${q.is_active ? '' : 'opacity-50'}`}>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Badge tone="violet">{q.skill}</Badge>
              <Badge tone={DIFF[q.difficulty][1]}>{DIFF[q.difficulty][0]}</Badge>
              <span className="text-xs text-muted">ID {q.id}</span>
              {!q.is_active && <Badge tone="red">Inactive</Badge>}
            </div>
            <div className="font-medium text-white">{q.text}</div>
            <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
              {q.options.map((o, i) => (
                <li key={i} className={`rounded-lg px-3 py-1.5 text-sm ${i === q.correct_index ? 'bg-emerald-500/15 text-emerald-200' : 'bg-white/5 text-slate-400'}`}>
                  {String.fromCharCode(65 + i)}. {o}
                </li>
              ))}
            </ul>
            {q.explanation && <p className="mt-3 text-xs text-muted">Why: {q.explanation}</p>}
            <div className="mt-4 flex gap-2">
              <button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => setEditing(q)}><Pencil className="h-3.5 w-3.5" /> Edit</button>
              <button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => toggleActive(q)}><Power className="h-3.5 w-3.5" /> {q.is_active ? 'Deactivate' : 'Activate'}</button>
            </div>
          </div>
        ))}
        {qs.length === 0 && <p className="card p-8 text-center text-sm text-muted">No questions found.</p>}
      </div>

      {editing && <QuestionForm q={editing} skills={skills} defaultSkill={skillFilter} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload() }} />}
      {bulk && <BulkForm skills={skills} onClose={() => setBulk(false)} onSaved={() => { setBulk(false); reload() }} />}
    </div>
  )
}
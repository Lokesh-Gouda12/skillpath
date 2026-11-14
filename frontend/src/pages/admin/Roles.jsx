import { useState } from 'react'
import { Loader2, Pencil, Plus, Power, Trash2 } from 'lucide-react'
import { api } from '../../api'
import { Badge, ErrorBox, Spinner } from '../../components/ui'
import { Field, Modal, Switch, Toolbar, useLoad } from '../../components/admin'

const LEVELS = { 1: 'Beginner', 2: 'Intermediate', 3: 'Advanced' }

function RoleForm({ role, skills, onClose, onSaved }) {
  const isNew = !role.id
  const [form, setForm] = useState({
    title: role.title || '',
    description: role.description || '',
    demand_score: role.demand_score ?? 50,
    avg_salary_lpa: role.avg_salary_lpa ?? '',
    is_active: role.is_active ?? true,
  })
  const [reqs, setReqs] = useState((role.skills || []).map((s) => ({
    skill_id: s.skill_id, required_level: s.required_level, importance: s.importance,
  })))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const used = new Set(reqs.map((r) => r.skill_id))
  const setReq = (i, patch) => setReqs(reqs.map((r, idx) => (idx === i ? { ...r, ...patch } : r)))
  const addReq = () => {
    const next = skills.find((s) => s.is_active && !used.has(s.id))
    if (next) setReqs([...reqs, { skill_id: next.id, required_level: 2, importance: 3 }])
  }

  const save = async (e) => {
    e.preventDefault()
    setError('')
    if (reqs.length === 0) return setError('Add at least one required skill.')
    setBusy(true)
    const body = {
      title: form.title.trim(), description: form.description.trim(),
      demand_score: Number(form.demand_score),
      avg_salary_lpa: form.avg_salary_lpa === '' ? null : Number(form.avg_salary_lpa),
      is_active: form.is_active,
      skills: reqs.map((r) => ({ skill_id: Number(r.skill_id), required_level: Number(r.required_level), importance: Number(r.importance) })),
    }
    try {
      if (isNew) await api.post('/admin/roles', body)
      else await api.put(`/admin/roles/${role.id}`, body)
      onSaved()
    } catch (err) { setError(err.message); setBusy(false) }
  }

  return (
    <Modal wide title={isNew ? 'Add a career role' : `Edit ${role.title}`} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <ErrorBox message={error} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Role title" className="sm:col-span-2">
            <input className="input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </Field>
          <Field label="Description" className="sm:col-span-2">
            <textarea className="input min-h-20" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
          <Field label="Market demand (0-100)">
            <input className="input" type="number" min="0" max="100" required value={form.demand_score} onChange={(e) => setForm({ ...form, demand_score: e.target.value })} />
          </Field>
          <Field label="Average salary (LPA)" hint="Optional">
            <input className="input" type="number" step="0.1" min="0" value={form.avg_salary_lpa} onChange={(e) => setForm({ ...form, avg_salary_lpa: e.target.value })} />
          </Field>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="label !mb-0">Required skills ({reqs.length})</label>
            <button type="button" className="btn-ghost !px-3 !py-1.5 text-xs" onClick={addReq}><Plus className="h-3.5 w-3.5" /> Add skill</button>
          </div>
          <p className="mb-3 text-xs text-muted">Level is the proficiency needed. Importance (1-5) decides how much the skill counts toward the match score.</p>
          <div className="space-y-2">
            {reqs.map((r, i) => (
              <div key={i} className="grid grid-cols-12 items-center gap-2 rounded-xl border border-line bg-panel2 p-2">
                <select className="input col-span-12 !py-2 text-sm sm:col-span-5" value={r.skill_id} onChange={(e) => setReq(i, { skill_id: Number(e.target.value) })}>
                  {skills.filter((s) => s.id === r.skill_id || (s.is_active && !used.has(s.id))).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                <select className="input col-span-5 !py-2 text-sm sm:col-span-3" value={r.required_level} onChange={(e) => setReq(i, { required_level: Number(e.target.value) })}>
                  {Object.entries(LEVELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
                <select className="input col-span-5 !py-2 text-sm sm:col-span-3" value={r.importance} onChange={(e) => setReq(i, { importance: Number(e.target.value) })}>
                  {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>Importance {n}</option>)}
                </select>
                <button type="button" className="col-span-2 rounded-lg p-2 text-muted hover:bg-red-500/10 hover:text-red-300 sm:col-span-1" onClick={() => setReqs(reqs.filter((_, idx) => idx !== i))}>
                  <Trash2 className="mx-auto h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <Switch checked={form.is_active} onChange={(v) => setForm({ ...form, is_active: v })} label="Active (visible to students)" />
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} Save role</button>
        </div>
      </form>
    </Modal>
  )
}

export default function Roles() {
  const { data: roles, error, reload } = useLoad(() => api.get('/admin/roles'))
  const { data: skills } = useLoad(() => api.get('/admin/skills'))
  const [editing, setEditing] = useState(null)
  const [err, setErr] = useState('')

  const toggleActive = async (r) => {
    setErr('')
    try {
      if (r.is_active) await api.del(`/admin/roles/${r.id}`)
      else await api.put(`/admin/roles/${r.id}`, { is_active: true })
      reload()
    } catch (e) { setErr(e.message) }
  }

  if (error) return <ErrorBox message={error} />
  if (!roles || !skills) return <Spinner />

  return (
    <div>
      <Toolbar action={<button className="btn-primary" onClick={() => setEditing({})}><Plus className="h-4 w-4" /> Add role</button>}>
        <span className="text-sm text-muted">{roles.length} career roles</span>
      </Toolbar>
      <div className="mb-4"><ErrorBox message={err} /></div>

      <div className="space-y-4">
        {roles.map((r) => (
          <div key={r.id} className={`card p-5 ${r.is_active ? '' : 'opacity-50'}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-semibold text-white">{r.title}</h3>
                  <Badge tone="blue">Demand {r.demand_score}</Badge>
                  {r.avg_salary_lpa && <Badge tone="green">{r.avg_salary_lpa} LPA</Badge>}
                  {!r.is_active && <Badge tone="red">Inactive</Badge>}
                </div>
                <p className="mt-1 text-sm text-muted">{r.description}</p>
              </div>
              <div className="flex gap-2">
                <button className="btn-ghost !px-3 !py-2" onClick={() => setEditing(r)}><Pencil className="h-4 w-4" /> Edit</button>
                <button className="btn-ghost !px-3 !py-2" onClick={() => toggleActive(r)}><Power className="h-4 w-4" /> {r.is_active ? 'Deactivate' : 'Activate'}</button>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {r.skills.map((s) => (
                <Badge key={s.skill_id} tone="gray">{s.skill} · {s.required_label} · {s.importance}/5</Badge>
              ))}
            </div>
          </div>
        ))}
      </div>

      {editing && <RoleForm role={editing} skills={skills} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload() }} />}
    </div>
  )
}
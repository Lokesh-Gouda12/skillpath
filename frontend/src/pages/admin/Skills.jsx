import { useMemo, useState } from 'react'
import { Loader2, Pencil, Plus, Power, Search } from 'lucide-react'
import { api } from '../../api'
import { Badge, ErrorBox, Spinner } from '../../components/ui'
import { Field, Modal, Switch, Toolbar, useLoad } from '../../components/admin'

function SkillForm({ skill, all, onClose, onSaved }) {
  const isNew = !skill.id
  const [form, setForm] = useState({
    name: skill.name || '',
    category: skill.category || '',
    aliases: (skill.aliases || []).join(', '),
    prerequisite_ids: (skill.prerequisites || []).map((p) => p.id),
    is_active: skill.is_active ?? true,
  })
  const [filter, setFilter] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const categories = [...new Set(all.map((s) => s.category))].sort()

  const toggle = (id) => setForm((f) => ({
    ...f,
    prerequisite_ids: f.prerequisite_ids.includes(id) ? f.prerequisite_ids.filter((x) => x !== id) : [...f.prerequisite_ids, id],
  }))

  const save = async (e) => {
    e.preventDefault()
    setError(''); setBusy(true)
    const body = {
      name: form.name.trim(),
      category: form.category.trim() || 'General',
      aliases: form.aliases.split(',').map((a) => a.trim()).filter(Boolean),
      prerequisite_ids: form.prerequisite_ids,
      is_active: form.is_active,
    }
    try {
      if (isNew) await api.post('/admin/skills', body)
      else await api.put(`/admin/skills/${skill.id}`, body)
      onSaved()
    } catch (err) { setError(err.message); setBusy(false) }
  }

  const options = all.filter((s) => s.id !== skill.id && s.name.toLowerCase().includes(filter.toLowerCase()))

  return (
    <Modal title={isNew ? 'Add a skill' : `Edit ${skill.name}`} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <ErrorBox message={error} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Skill name"><input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Category">
            <input className="input" list="cats" required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            <datalist id="cats">{categories.map((c) => <option key={c} value={c} />)}</datalist>
          </Field>
        </div>
        <Field label="Other names (aliases)" hint="Comma separated. Used by the resume scanner, e.g. js, es6, ecmascript">
          <input className="input" value={form.aliases} onChange={(e) => setForm({ ...form, aliases: e.target.value })} />
        </Field>
        <Field label={`Prerequisites (${form.prerequisite_ids.length} selected)`} hint="Skills a student should learn before this one. The roadmap uses this order.">
          <input className="input mb-2" placeholder="Filter skills..." value={filter} onChange={(e) => setFilter(e.target.value)} />
          <div className="max-h-44 space-y-1 overflow-y-auto rounded-xl border border-line bg-panel2 p-2">
            {options.map((s) => (
              <label key={s.id} className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-white/5">
                <input type="checkbox" className="h-4 w-4 accent-violet-500" checked={form.prerequisite_ids.includes(s.id)} onChange={() => toggle(s.id)} />
                <span className="text-slate-200">{s.name}</span><span className="text-xs text-muted">{s.category}</span>
              </label>
            ))}
          </div>
        </Field>
        <Switch checked={form.is_active} onChange={(v) => setForm({ ...form, is_active: v })} label="Active (visible to students)" />
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} Save skill</button>
        </div>
      </form>
    </Modal>
  )
}

export default function Skills() {
  const { data, error, reload } = useLoad(() => api.get('/admin/skills'))
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [editing, setEditing] = useState(null)
  const [err, setErr] = useState('')

  const categories = useMemo(() => [...new Set((data || []).map((s) => s.category))].sort(), [data])
  const rows = (data || []).filter((s) => s.name.toLowerCase().includes(q.toLowerCase()) && (!cat || s.category === cat))

  const toggleActive = async (s) => {
    setErr('')
    try {
      if (s.is_active) await api.del(`/admin/skills/${s.id}`)
      else await api.put(`/admin/skills/${s.id}`, { is_active: true })
      reload()
    } catch (e) { setErr(e.message) }
  }

  if (error) return <ErrorBox message={error} />
  if (!data) return <Spinner />

  return (
    <div>
      <Toolbar action={<button className="btn-primary" onClick={() => setEditing({})}><Plus className="h-4 w-4" /> Add skill</button>}>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input className="input !w-56 !pl-9" placeholder="Search skills..." value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className="input !w-auto" value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
        <span className="text-sm text-muted">{rows.length} skills</span>
      </Toolbar>
      <div className="mb-4"><ErrorBox message={err} /></div>

      <div className="card divide-y divide-line">
        {rows.map((s) => (
          <div key={s.id} className={`flex flex-wrap items-center justify-between gap-3 p-4 ${s.is_active ? '' : 'opacity-50'}`}>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium text-white">{s.name}</span>
                <Badge tone="gray">{s.category}</Badge>
                <span className="text-xs text-muted">ID {s.id}</span>
                {!s.is_active && <Badge tone="red">Inactive</Badge>}
              </div>
              <div className="mt-1 text-xs text-muted">
                {s.prerequisites.length ? `Needs first: ${s.prerequisites.map((p) => p.name).join(', ')}` : 'No prerequisites'}
                {s.aliases.length ? ` · Also: ${s.aliases.join(', ')}` : ''}
              </div>
            </div>
            <div className="flex gap-2">
              <button className="btn-ghost !px-3 !py-2" onClick={() => setEditing(s)}><Pencil className="h-4 w-4" /> Edit</button>
              <button className="btn-ghost !px-3 !py-2" onClick={() => toggleActive(s)}>
                <Power className="h-4 w-4" /> {s.is_active ? 'Deactivate' : 'Activate'}
              </button>
            </div>
          </div>
        ))}
        {rows.length === 0 && <p className="p-8 text-center text-sm text-muted">No skills match.</p>}
      </div>

      {editing && <SkillForm skill={editing} all={data} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload() }} />}
    </div>
  )
}
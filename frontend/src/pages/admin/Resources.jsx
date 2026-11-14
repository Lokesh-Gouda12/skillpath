import { useState } from 'react'
import { ExternalLink, Loader2, Pencil, Plus, Power } from 'lucide-react'
import { api } from '../../api'
import { Badge, ErrorBox, Spinner } from '../../components/ui'
import { Field, Modal, Switch, Toolbar, useLoad } from '../../components/admin'

const LEVELS = { 1: 'Beginner', 2: 'Intermediate', 3: 'Advanced' }

function ResourceForm({ r, skills, defaultSkill, onClose, onSaved }) {
  const isNew = !r.id
  const [form, setForm] = useState({
    skill_id: r.skill_id || defaultSkill || skills[0]?.id || '',
    title: r.title || '', url: r.url || '', type: r.type || 'course',
    level: r.level || 1, duration_hours: r.duration_hours ?? 5,
    is_free: r.is_free ?? true, is_active: r.is_active ?? true,
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const save = async (e) => {
    e.preventDefault()
    setError(''); setBusy(true)
    const body = { ...form, skill_id: Number(form.skill_id), level: Number(form.level),
      duration_hours: Number(form.duration_hours), title: form.title.trim(), url: form.url.trim() }
    try {
      if (isNew) await api.post('/admin/resources', body)
      else await api.put(`/admin/resources/${r.id}`, body)
      onSaved()
    } catch (err) { setError(err.message); setBusy(false) }
  }

  return (
    <Modal title={isNew ? 'Add a learning resource' : 'Edit resource'} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <ErrorBox message={error} />
        <Field label="Skill">
          <select className="input" value={form.skill_id} onChange={set('skill_id')}>
            {skills.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
        <Field label="Title"><input className="input" required value={form.title} onChange={set('title')} /></Field>
        <Field label="Link (URL)"><input className="input" required placeholder="https://..." value={form.url} onChange={set('url')} /></Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Type">
            <select className="input" value={form.type} onChange={set('type')}>
              {['course', 'video', 'article', 'docs', 'project'].map((t) => <option key={t}>{t}</option>)}
            </select>
          </Field>
          <Field label="Level">
            <select className="input" value={form.level} onChange={set('level')}>
              {Object.entries(LEVELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
          <Field label="Hours">
            <input className="input" type="number" step="0.5" min="0.5" required value={form.duration_hours} onChange={set('duration_hours')} />
          </Field>
        </div>
        <div className="flex flex-wrap gap-8">
          <Switch checked={form.is_free} onChange={(v) => setForm({ ...form, is_free: v })} label="Free" />
          <Switch checked={form.is_active} onChange={(v) => setForm({ ...form, is_active: v })} label="Active" />
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />} Save resource</button>
        </div>
      </form>
    </Modal>
  )
}

export default function Resources() {
  const [skillFilter, setSkillFilter] = useState('')
  const { data: skills } = useLoad(() => api.get('/admin/skills'))
  const { data: items, error, reload } = useLoad(
    () => api.get(`/admin/resources${skillFilter ? `?skill_id=${skillFilter}` : ''}`), [skillFilter])
  const [editing, setEditing] = useState(null)
  const [err, setErr] = useState('')

  const toggleActive = async (r) => {
    setErr('')
    try {
      if (r.is_active) await api.del(`/admin/resources/${r.id}`)
      else await api.put(`/admin/resources/${r.id}`, { is_active: true })
      reload()
    } catch (e) { setErr(e.message) }
  }

  if (error) return <ErrorBox message={error} />
  if (!items || !skills) return <Spinner />

  return (
    <div>
      <Toolbar action={<button className="btn-primary" onClick={() => setEditing({})}><Plus className="h-4 w-4" /> Add resource</button>}>
        <select className="input !w-auto" value={skillFilter} onChange={(e) => setSkillFilter(e.target.value)}>
          <option value="">All skills</option>
          {skills.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <span className="text-sm text-muted">{items.length} resources</span>
      </Toolbar>
      <div className="mb-4"><ErrorBox message={err} /></div>

      <div className="card divide-y divide-line">
        {items.map((r) => (
          <div key={r.id} className={`flex flex-wrap items-center justify-between gap-3 p-4 ${r.is_active ? '' : 'opacity-50'}`}>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium text-white">{r.title}</span>
                <Badge tone="violet">{r.skill}</Badge>
                <Badge tone="gray">{r.type}</Badge>
                <Badge tone="blue">{LEVELS[r.level]}</Badge>
                {r.is_free && <Badge tone="green">Free</Badge>}
                {!r.is_active && <Badge tone="red">Inactive</Badge>}
              </div>
              <a href={r.url} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs text-muted hover:text-violet-300">
                {r.url} <ExternalLink className="h-3 w-3" /> · {r.duration_hours}h
              </a>
            </div>
            <div className="flex gap-2">
              <button className="btn-ghost !px-3 !py-2" onClick={() => setEditing(r)}><Pencil className="h-4 w-4" /> Edit</button>
              <button className="btn-ghost !px-3 !py-2" onClick={() => toggleActive(r)}><Power className="h-4 w-4" /> {r.is_active ? 'Deactivate' : 'Activate'}</button>
            </div>
          </div>
        ))}
        {items.length === 0 && <p className="p-8 text-center text-sm text-muted">No resources found.</p>}
      </div>

      {editing && <ResourceForm r={editing} skills={skills} defaultSkill={skillFilter} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload() }} />}
    </div>
  )
}
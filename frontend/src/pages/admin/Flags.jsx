import { useState } from 'react'
import { CheckCircle2, Loader2, ShieldCheck, Trash2 } from 'lucide-react'
import { api } from '../../api'
import { Badge, EmptyState, ErrorBox, Spinner } from '../../components/ui'
import { useLoad } from '../../components/admin'

const TABS = [['pending', 'Needs review'], ['removed', 'Removed'], ['dismissed', 'Dismissed']]

export default function Flags({ onChanged }) {
  const [status, setStatus] = useState('pending')
  const { data: flags, error, reload } = useLoad(() => api.get(`/admin/flags?status=${status}`), [status])
  const [notes, setNotes] = useState({})
  const [busy, setBusy] = useState(null)
  const [err, setErr] = useState('')

  const act = async (id, action) => {
    setErr(''); setBusy(id + action)
    try {
      await api.patch(`/admin/flags/${id}`, { action, note: notes[id]?.trim() || null })
      await reload()
      onChanged?.()
    } catch (e) { setErr(e.message) } finally { setBusy(null) }
  }

  if (error) return <ErrorBox message={error} />
  if (!flags) return <Spinner />

  return (
    <div>
      <div className="mb-5 flex gap-2">
        {TABS.map(([k, l]) => (
          <button key={k} onClick={() => setStatus(k)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${status === k ? 'gradient-bg text-white' : 'bg-white/5 text-muted hover:bg-white/10'}`}>{l}</button>
        ))}
      </div>
      <div className="mb-4"><ErrorBox message={err} /></div>

      {flags.length === 0 ? (
        <EmptyState icon={ShieldCheck} title={status === 'pending' ? 'All clear!' : 'Nothing here'}
          text={status === 'pending' ? 'No reported content is waiting for review.' : 'No flags with this status yet.'} />
      ) : (
        <div className="space-y-4">
          {flags.map((f) => (
            <div key={f.id} className="card p-5">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <Badge tone={f.content_type === 'question' ? 'violet' : 'blue'}>{f.content_type}</Badge>
                <span className="text-xs text-muted">ID {f.content_id} · reported by {f.reported_by} · {new Date(f.created_at).toLocaleString()}</span>
              </div>
              <div className="rounded-xl border border-line bg-panel2 p-3 text-sm text-slate-200">
                {f.content_preview ?? <span className="text-muted">Content no longer exists</span>}
              </div>
              <p className="mt-3 text-sm text-amber-200"><span className="font-semibold">Reason: </span>{f.reason}</p>

              {status === 'pending' && (
                <div className="mt-4 space-y-3">
                  <input className="input !py-2 text-sm" placeholder="Optional note about your decision"
                         value={notes[f.id] || ''} onChange={(e) => setNotes({ ...notes, [f.id]: e.target.value })} />
                  <div className="flex flex-wrap gap-3">
                    <button className="btn-ghost" disabled={!!busy} onClick={() => act(f.id, 'dismiss')}>
                      {busy === f.id + 'dismiss' ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />} Content is fine, dismiss
                    </button>
                    <button className="btn-primary !bg-none bg-red-600" disabled={!!busy} onClick={() => act(f.id, 'remove_content')}>
                      {busy === f.id + 'remove_content' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />} Remove this content
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
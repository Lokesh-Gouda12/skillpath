import { useState } from 'react'
import { Search } from 'lucide-react'
import { api } from '../../api'
import { useAuth } from '../../context/AuthContext'
import { Badge, ErrorBox, Spinner } from '../../components/ui'
import { Toolbar, useLoad } from '../../components/admin'

export default function Users() {
  const { user: me } = useAuth()
  const { data: users, error, reload } = useLoad(() => api.get('/admin/users'))
  const [q, setQ] = useState('')
  const [err, setErr] = useState('')

  const setActive = async (u, active) => {
    setErr('')
    try { await api.patch(`/admin/users/${u.id}/active?active=${active}`); reload() }
    catch (e) { setErr(e.message) }
  }

  if (error) return <ErrorBox message={error} />
  if (!users) return <Spinner />

  const rows = users.filter((u) => `${u.full_name} ${u.email}`.toLowerCase().includes(q.toLowerCase()))

  return (
    <div>
      <Toolbar>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input className="input !w-64 !pl-9" placeholder="Search name or email..." value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <span className="text-sm text-muted">{rows.length} users</span>
      </Toolbar>
      <div className="mb-4"><ErrorBox message={err} /></div>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-line text-xs uppercase tracking-wider text-muted">
            <tr><th className="p-4">User</th><th className="p-4">Role</th><th className="p-4">Joined</th><th className="p-4">Last login</th><th className="p-4 text-right">Status</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((u) => (
              <tr key={u.id} className={u.is_active ? '' : 'opacity-50'}>
                <td className="p-4"><div className="font-medium text-white">{u.full_name}</div><div className="text-xs text-muted">{u.email}</div></td>
                <td className="p-4"><Badge tone={u.role === 'admin' ? 'violet' : 'gray'}>{u.role}</Badge></td>
                <td className="p-4 text-slate-300">{new Date(u.created_at).toLocaleDateString()}</td>
                <td className="p-4 text-slate-300">{u.last_login ? new Date(u.last_login).toLocaleDateString() : 'Never'}</td>
                <td className="p-4 text-right">
                  {u.id === me.id ? <span className="text-xs text-muted">You</span> : u.is_active
                    ? <button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => setActive(u, false)}>Disable</button>
                    : <button className="btn-primary !px-3 !py-1.5 text-xs" onClick={() => setActive(u, true)}>Enable</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
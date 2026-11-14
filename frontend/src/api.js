// One place that talks to the FastAPI backend.
const BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000'

export const getToken = () => localStorage.getItem('sp_token')
export const setToken = (t) => localStorage.setItem('sp_token', t)
export const clearToken = () => localStorage.removeItem('sp_token')

function errorText(data, status) {
  if (!data) return `Request failed (${status})`
  if (typeof data.detail === 'string') return data.detail
  if (Array.isArray(data.detail)) {
    // FastAPI validation errors -> readable text
    return data.detail.map((d) => `${(d.loc || []).slice(1).join('.')}: ${d.msg}`).join(' | ')
  }
  return `Request failed (${status})`
}

async function request(path, { method = 'GET', body, form } = {}) {
  const headers = {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  let payload
  if (form) payload = form // FormData: browser sets the content-type
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }

  let res
  try {
    res = await fetch(BASE + path, { method, headers, body: payload })
  } catch {
    throw new Error('Cannot reach the server. Is the backend running on ' + BASE + '?')
  }
  const data = await res.json().catch(() => null)

  if (res.status === 401 && token && !path.startsWith('/auth/login')) {
    clearToken() // token expired -> back to login
    window.location.href = '/login'
  }
  if (!res.ok) throw new Error(errorText(data, res.status))
  return data
}

export const api = {
  get: (p) => request(p),
  post: (p, body) => request(p, { method: 'POST', body }),
  put: (p, body) => request(p, { method: 'PUT', body }),
  patch: (p, body) => request(p, { method: 'PATCH', body }),
  del: (p) => request(p, { method: 'DELETE' }),
  upload: (p, file) => {
    const form = new FormData()
    form.append('file', file)
    return request(p, { method: 'POST', form })
  },
}
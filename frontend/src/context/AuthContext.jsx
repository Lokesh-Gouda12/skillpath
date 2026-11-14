import { createContext, useContext, useEffect, useState } from 'react'
import { api, clearToken, getToken, setToken } from '../api'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(!!getToken())

  // on page load: if a token is saved, ask the backend who we are
  useEffect(() => {
    if (!getToken()) return
    api.get('/auth/me')
      .then(setUser)
      .catch(() => clearToken())
      .finally(() => setLoading(false))
  }, [])

  const handleAuth = (data) => {
    setToken(data.access_token)
    setUser(data.user)
    return data.user
  }

  const login = async (email, password) =>
    handleAuth(await api.post('/auth/login', { email, password }))

  const register = async (full_name, email, password) =>
    handleAuth(await api.post('/auth/register', { full_name, email, password }))

  const logout = () => {
    clearToken()
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
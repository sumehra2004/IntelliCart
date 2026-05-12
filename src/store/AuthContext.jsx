import { createContext, useCallback, useEffect, useMemo, useState } from 'react'

const AuthContext = createContext(null)

function readStoredAuth() {
  try {
    const userName = localStorage.getItem('userName')
    const userEmail = localStorage.getItem('userEmail') || ''
    const userRole = localStorage.getItem('userRole') || 'customer'
    if (!userName) return { isAuthenticated: false, user: null }
    return { isAuthenticated: true, user: { name: userName, email: userEmail, role: userRole } }
  } catch {
    return { isAuthenticated: false, user: null }
  }
}

export function AuthProvider({ children }) {
  const [{ isAuthenticated, user }, setState] = useState(() => readStoredAuth())

  const login = useCallback((userInfo) => {
    const u = {
      name: String(userInfo?.name || '').trim(),
      email: String(userInfo?.email || '').trim(),
      role: String(userInfo?.role || (userInfo?.is_admin ? 'admin' : 'customer')).trim(),
    }
    if (!u.name) return
    localStorage.setItem('userName', u.name)
    localStorage.setItem('userEmail', u.email || '')
    localStorage.setItem('userRole', u.role || 'customer')
    setState({ isAuthenticated: true, user: u })
  }, [])

  const loginMock = useCallback((name, email) => {
    const u = { name: String(name).trim(), email: String(email).trim() }
    localStorage.setItem('userName', u.name)
    localStorage.setItem('userEmail', u.email)
    localStorage.setItem('userRole', 'customer')
    setState({ isAuthenticated: true, user: u })
  }, [])

  const logout = useCallback(() => {
    localStorage.clear()
    setState({ isAuthenticated: false, user: null })
  }, [])

  /** Re-read persisted session (called from App on mount). */
  const syncFromStorage = useCallback(() => {
    setState(readStoredAuth())
  }, [])

  useEffect(() => {
    const onUnauthorized = () => logout()
    window.addEventListener('nexuscart:unauthorized', onUnauthorized)
    return () => window.removeEventListener('nexuscart:unauthorized', onUnauthorized)
  }, [logout])

  const value = useMemo(
    () => ({ isAuthenticated, user, login, loginMock, logout, syncFromStorage }),
    [isAuthenticated, user, login, loginMock, logout, syncFromStorage],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export { AuthContext }

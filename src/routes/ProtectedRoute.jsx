import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.js'

export default function ProtectedRoute({ children, role }) {
  const { isAuthenticated, user } = useAuth()
  const location = useLocation()
  const hasStoredSession = Boolean(localStorage.getItem('userName'))
  const storedRole = localStorage.getItem('userRole') || 'customer'
  const currentRole = user?.role || storedRole

  if (!isAuthenticated && !hasStoredSession) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (role && currentRole !== role) {
    return <Navigate to={currentRole === 'admin' ? '/admin' : '/'} replace />
  }

  return children
}

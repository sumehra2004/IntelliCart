import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import api from '../services/api.js'
import { useToast } from '../store/ToastContext.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { AuthInput, AuthScreen, AuthSubmitButton } from '../components/auth/AuthScreen.jsx'

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const searchParams = new URLSearchParams(location.search)
  const isAdminLogin = searchParams.get('role') === 'admin' || location.pathname === '/admin/login'
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoading, setLoading] = useState(false)
  const { showToast } = useToast()
  const { login } = useAuth()

  useEffect(() => {
    if (localStorage.getItem('userName')) {
      const role = localStorage.getItem('userRole') || 'customer'
      navigate(role === 'admin' ? '/admin' : (location.state?.from?.pathname || '/'), { replace: true })
    }
  }, [location.state, navigate])

  const onSubmit = async (e) => {
    e.preventDefault()
    if (isLoading) return
    setErrorMessage('')
    setLoading(true)
    const fd = new FormData(e.currentTarget)
    const email = String(fd.get('email') || '').trim()
    const password = String(fd.get('password') || '')

    try {
      const res = await api.post('/users/login', { email, password })
      const u = res.data?.user
      login(u)

      navigate(u?.role === 'admin' || u?.is_admin ? '/admin' : (location.state?.from?.pathname || '/'), { replace: true })
    } catch (error) {
      console.error('Login failed:', error?.response?.data || error)
      const message = error?.response?.data?.detail || 'Login failed. Please check your credentials.'
      setErrorMessage(message)
      showToast(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthScreen
      title={isAdminLogin ? 'Admin Login' : 'Login Account'}
      subtitle={isAdminLogin ? 'Manage products, orders, users, and retail dashboard insights.' : 'Access your IntelliCart account and continue smart shopping.'}
      message={errorMessage}
      messageTone="error"
      panelTitle={isAdminLogin ? 'IntelliCart Admin' : 'Welcome Back'}
      panelText={isAdminLogin ? 'Review demand trends, track orders, manage customers, and keep the smart retail catalog ready.' : 'Discover products faster with intelligent recommendations, smooth cart flow, and a personalized shopping experience.'}
      admin={isAdminLogin}
      footer={
        isAdminLogin ? (
          <>Need customer access? <Link className="font-bold text-slate-900 hover:underline" to="/login">User login</Link> <span className="mx-2 text-slate-300">|</span> <Link className="font-bold text-slate-900 hover:underline" to="/admin/register">Admin register</Link></>
        ) : (
          <>No account? <Link className="font-bold text-slate-900 hover:underline" to="/signup">Register here</Link> <span className="mx-2 text-slate-300">|</span> <Link className="font-bold text-slate-900 hover:underline" to="/admin/login">Admin</Link></>
        )
      }
    >
      <form onSubmit={onSubmit} className="space-y-5">
        <AuthInput name="email" type="email" placeholder="Email Address" required autoComplete="email" />
        <AuthInput icon="password" name="password" type="password" placeholder="Password" required autoComplete="current-password" />
        <AuthSubmitButton type="submit" loading={isLoading} icon={isAdminLogin ? 'shield' : 'user'}>
          {isLoading ? 'Signing in...' : isAdminLogin ? 'Admin Sign In' : 'Login'}
        </AuthSubmitButton>
      </form>
    </AuthScreen>
  )
}

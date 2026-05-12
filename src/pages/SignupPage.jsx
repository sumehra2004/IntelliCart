import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../services/api.js'
import { useToast } from '../store/ToastContext.jsx'
import { AuthInput, AuthScreen, AuthSubmitButton } from '../components/auth/AuthScreen.jsx'

export default function SignupPage() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [isLoading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const onSubmit = async (e) => {
    e.preventDefault()
    if (isLoading) return
    setError('')
    setLoading(true)

    const fd = new FormData(e.currentTarget)
    const name = String(fd.get('name') || '').trim()
    const email = String(fd.get('email') || '').trim()
    const password = String(fd.get('password') || '')

    if (!name || !email || !password) {
      setError('All fields are required.')
      setLoading(false)
      return
    }

    try {
      const res = await api.post('/users/register', { name, email, password })
      const message = res.data?.message || 'User created successfully'
      showToast(message)
      navigate('/login', { replace: true })
    } catch (err) {
      const detail = err?.response?.data?.detail
      const message =
        typeof detail === 'string'
          ? detail
          : Array.isArray(detail)
            ? detail.map((d) => d.msg).join(', ')
            : 'Signup failed. Please try again.'
      setError(message)
      showToast(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthScreen
      title="Create Account"
      subtitle="Join IntelliCart and shop smarter with personalized product discovery."
      message={error}
      messageTone="error"
      panelTitle="Welcome to IntelliCart"
      panelText="Explore premium products, get smarter suggestions, manage your cart easily, and enjoy a polished retail experience in one place."
      footer={<>Already have an account? <Link className="font-bold text-slate-900 hover:underline" to="/login">Login here</Link></>}
    >
      <form className="space-y-5" onSubmit={onSubmit} noValidate>
        <AuthInput icon="name" name="name" type="text" placeholder="Full Name" required autoComplete="name" />
        <AuthInput icon="email" name="email" type="email" placeholder="Email Address" required autoComplete="email" />
        <AuthInput icon="password" name="password" type="password" placeholder="Password" required autoComplete="new-password" />
        <AuthSubmitButton type="submit" loading={isLoading}>
          {isLoading ? 'Creating account...' : 'Register'}
        </AuthSubmitButton>
      </form>
    </AuthScreen>
  )
}

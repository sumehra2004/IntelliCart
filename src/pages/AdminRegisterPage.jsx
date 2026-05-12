import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AuthInput, AuthScreen, AuthSubmitButton } from '../components/auth/AuthScreen.jsx'

export default function AdminRegisterPage() {
  const [message, setMessage] = useState('')

  function onSubmit(e) {
    e.preventDefault()
    setMessage('Admin registration request captured. Use the existing admin login once access is approved.')
    e.currentTarget.reset()
  }

  return (
    <AuthScreen
      title="Admin Register"
      subtitle="Request access to manage IntelliCart retail operations."
      message={message}
      panelTitle="Secure Admin Access"
      panelText="Admin tools are reserved for approved staff, with a consistent IntelliCart experience across orders, users, products, and insights."
      admin
      footer={<>Already approved? <Link className="font-bold text-slate-900 hover:underline" to="/admin/login">Admin login</Link></>}
    >
      <form className="space-y-5" onSubmit={onSubmit}>
        <AuthInput icon="name" name="name" type="text" placeholder="Full Name" required autoComplete="name" />
        <AuthInput icon="email" name="email" type="email" placeholder="Work Email Address" required autoComplete="email" />
        <AuthInput icon="code" name="code" type="text" placeholder="Staff Access Code" required autoComplete="off" />
        <AuthSubmitButton type="submit" icon="shield">
          Request Admin Access
        </AuthSubmitButton>
      </form>
    </AuthScreen>
  )
}

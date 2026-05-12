import { Link } from 'react-router-dom'
import { BarChart3, Eye, Lock, Mail, PackageCheck, Search, ShieldCheck, ShoppingBag, Sparkles, User, UserPlus } from 'lucide-react'

const ICONS = {
  name: User,
  email: Mail,
  password: Lock,
  code: ShieldCheck,
}

export function AuthInput({ icon = 'email', className = '', ...props }) {
  const Icon = ICONS[icon] || Mail

  return (
    <label className="group relative block">
      <Icon className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500 transition group-focus-within:text-slate-800" />
      <input
        className={`h-[3.75rem] w-full rounded-lg border border-slate-200 bg-white px-14 py-4 text-base text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-slate-500 focus:ring-4 focus:ring-slate-500/12 ${className}`}
        {...props}
      />
      {props.type === 'password' && <Eye className="pointer-events-none absolute right-5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />}
    </label>
  )
}

export function AuthScreen({
  title,
  subtitle,
  message,
  messageTone = 'success',
  children,
  footer,
  panelTitle,
  panelText,
  admin = false,
}) {
  const toneClass =
    messageTone === 'error'
      ? 'border-rose-200 bg-rose-50 text-rose-700'
      : 'border-slate-200 bg-slate-50 text-slate-800'

  return (
    <section className="auth-stage">
      <div className="auth-card">
        <div className="auth-form-pane">
          <Link to="/" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-800 hover:text-slate-950">
            <ShoppingBag className="h-5 w-5" />
            IntelliCart
          </Link>
          <div className="mb-8">
            <div className="flex items-center gap-4">
              <div className="grid h-11 w-11 place-items-center rounded-full bg-slate-100 text-copper">
                {admin ? <ShieldCheck className="h-6 w-6" /> : <Sparkles className="h-6 w-6" />}
              </div>
              <h1 className="text-3xl font-extrabold tracking-normal text-slate-900 sm:text-4xl">{title}</h1>
            </div>
            <p className="mt-4 max-w-md text-lg leading-8 text-slate-500">{subtitle}</p>
          </div>

          {message && <div className={`mb-5 rounded-lg border px-5 py-4 text-base leading-7 ${toneClass}`}>{message}</div>}

          {children}

          {footer && <div className="mt-8 text-base text-slate-600">{footer}</div>}
        </div>

        <aside className="auth-dark-pane">
          <div className="auth-dark-content">
            <div className="mb-8 flex items-center gap-4">
              <ShoppingBag className="h-10 w-10 text-slate-700" />
              <h2 className="text-3xl font-extrabold leading-tight text-slate-950 sm:text-4xl">{panelTitle}</h2>
            </div>
            <p className="max-w-lg text-xl font-semibold leading-9 text-slate-700">{panelText}</p>
            <div className="mt-16 flex items-center gap-8 text-slate-600">
              <Search className="h-14 w-14" />
              <PackageCheck className="h-14 w-14" />
              <BarChart3 className="h-14 w-14" />
            </div>
          </div>
        </aside>
      </div>
    </section>
  )
}

export function AuthSubmitButton({ children, loading, icon = 'user', ...props }) {
  const Icon = icon === 'shield' ? ShieldCheck : UserPlus

  return (
    <button
      className="mt-1 flex h-[3.75rem] w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-slate-700 to-copper px-5 py-4 text-lg font-bold text-white shadow-lg shadow-slate-700/20 transition hover:from-slate-800 hover:to-slate-700 focus:outline-none focus:ring-4 focus:ring-copper/25 disabled:cursor-not-allowed disabled:opacity-70"
      disabled={loading}
      {...props}
    >
      <Icon className="h-5 w-5" />
      {children}
    </button>
  )
}

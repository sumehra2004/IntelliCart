import clsx from 'clsx'

export default function Button({ children, className, variant = 'primary', ...props }) {
  const styles = {
    primary: 'bg-gradient-to-r from-slate-700 to-copper text-white shadow-lg shadow-slate-700/20 hover:from-slate-800 hover:to-slate-700',
    ghost: 'border border-slate-200 bg-white/90 text-slate-800 shadow-sm hover:border-slate-300 hover:bg-slate-100 hover:text-slate-950',
  }

  return (
    <button className={clsx('rounded-lg px-4 py-2.5 text-sm font-semibold transition focus:outline-none focus:ring-4 focus:ring-copper/20 disabled:cursor-not-allowed disabled:opacity-60', styles[variant], className)} {...props}>
      {children}
    </button>
  )
}

import clsx from 'clsx'

export default function Badge({ children, className }) {
  return <span className={clsx('inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 ring-1 ring-inset ring-slate-200', className)}>{children}</span>
}

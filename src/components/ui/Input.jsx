export default function Input({ className = '', ...props }) {
  return <input className={`w-full rounded-lg border border-slate-200 bg-white/92 px-4 py-2.5 text-sm text-ink shadow-sm outline-none transition placeholder:text-slate-400 focus:border-slate-500 focus:ring-4 focus:ring-copper/15 ${className}`} {...props} />
}

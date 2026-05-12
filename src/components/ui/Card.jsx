import clsx from 'clsx'
import { forwardRef } from 'react'

const Card = forwardRef(function Card({ children, className, ...props }, ref) {
  return <div ref={ref} className={clsx('rounded-lg border border-slate-200/80 bg-white/94 p-5 shadow-soft backdrop-blur', className)} {...props}>{children}</div>
})

export default Card

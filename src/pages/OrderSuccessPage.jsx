import { Link, useLocation } from 'react-router-dom'
import { Check } from 'lucide-react'
import Card from '../components/ui/Card.jsx'

const btnPrimary = 'inline-flex w-full items-center justify-center rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 sm:w-auto'
const btnGhost = 'inline-flex w-full items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-100 sm:w-auto'

export default function OrderSuccessPage() {
  const location = useLocation()
  const orderId = location.state?.orderId

  return (
    <div className="storefront mx-auto max-w-lg space-y-6 px-4 py-16 text-center">
      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-slate-900 text-white shadow-lg shadow-slate-950/20" aria-hidden><Check size={28} /></div>
      <h1 className="text-3xl font-extrabold text-ink">Order placed successfully</h1>
      <Card className="border-white/80 bg-white/96 p-6 text-left text-sm text-slate-600 shadow-[0_18px_55px_rgba(15,23,42,0.08)]">
        <p>Thank you for your purchase. Your order has been saved to the backend and your cart is now cleared.</p>
        {orderId && (
          <p className="mt-3">
            Order ID:{' '}
            <span className="font-mono font-semibold text-ink">{orderId}</span>
          </p>
        )}
      </Card>
      <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
        <Link to="/orders" className={btnPrimary}>View my orders</Link>
        <Link to="/catalog" className={btnGhost}>Continue shopping</Link>
        <Link to="/" className={btnGhost}>Home</Link>
      </div>
    </div>
  )
}


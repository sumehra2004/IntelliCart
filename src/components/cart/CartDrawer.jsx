import { X, Minus, Plus } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../../hooks/useCart.js'
import { formatCurrency } from '../../utils/formatters.js'

export default function CartDrawer() {
  const { isDrawerOpen, setDrawerOpen, items, removeFromCart, updateQuantity, total } = useCart()
  const navigate = useNavigate()

  function onCheckoutClick() {
    const userEmail = localStorage.getItem('userEmail')
    console.log('Navigating to Checkout...')
    console.log('[cart-drawer] checkout click', { userEmail })
    setDrawerOpen(false)
    if (!userEmail) {
      // eslint-disable-next-line no-alert
      alert('Please login to checkout.')
      navigate('/login', { replace: true, state: { from: { pathname: '/checkout' } } })
      return
    }
    navigate('/checkout')
  }

  return (
    <>
      {isDrawerOpen && <button className="fixed inset-0 z-40 bg-ink/35 backdrop-blur-sm" onClick={() => setDrawerOpen(false)} aria-label="Close cart overlay" />}
      {isDrawerOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center px-4 py-6">
          <aside className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 bg-[#f8fbff] shadow-[0_28px_90px_rgba(15,23,42,0.28)]">
            <div className="m-5 mb-0 flex items-center justify-between rounded-[18px] bg-slate-950 px-4 py-3 text-white">
              <h2 className="text-lg font-bold">Your Cart</h2>
              <button className="rounded-lg p-2 hover:bg-white/10" onClick={() => setDrawerOpen(false)} aria-label="Close cart">
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {items.length === 0 && <p className="rounded-[16px] border border-slate-200 bg-white p-4 text-sm text-slate-500">Your cart is empty.</p>}
              {items.map((item) => (
                <div key={item.id} className="rounded-[16px] border border-slate-200 bg-white/94 p-3 shadow-sm">
                  <div className="flex justify-between gap-3"><p className="text-sm font-semibold text-ink">{item.name}</p><button className="text-xs font-medium text-rose-600" onClick={() => removeFromCart(item.id)}>Remove</button></div>
                  <p className="text-sm text-slate-500">{formatCurrency(item.price)}</p>
                  <div className="mt-2 flex items-center gap-2"><button className="rounded-md border border-slate-200 p-1 text-slate-900 hover:bg-slate-100" onClick={() => updateQuantity(item.id, -1)}><Minus size={14} /></button><span className="text-sm font-semibold">{item.quantity}</span><button className="rounded-md border border-slate-200 p-1 text-slate-900 hover:bg-slate-100" onClick={() => updateQuantity(item.id, 1)}><Plus size={14} /></button></div>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-200 bg-white/95 p-5">
              <p className="mb-3 text-sm text-slate-600">
                Subtotal: <span className="font-bold text-ink">{formatCurrency(total)}</span>
              </p>
              <div className="grid grid-cols-2 gap-2">
                <Link to="/cart" onClick={() => setDrawerOpen(false)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-center text-sm font-semibold text-slate-700 hover:bg-slate-100">
                  View Cart
                </Link>
                <button type="button" onClick={onCheckoutClick} className="rounded-lg bg-slate-900 px-4 py-2 text-center text-sm font-semibold text-white hover:bg-slate-800">
                  Checkout
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  )
}

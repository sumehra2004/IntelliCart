import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Minus, Plus, ReceiptText, ShieldCheck, ShoppingBag, Trash2, Truck, MapPinned } from 'lucide-react'
import Button from '../components/ui/Button.jsx'
import ProductImage from '../components/ui/ProductImage.jsx'
import { useCart } from '../hooks/useCart.js'
import { formatCurrency } from '../utils/formatters.js'

export default function CartPage() {
  const { items, total, removeFromCart, updateQuantity } = useCart()
  const navigate = useNavigate()

  function onCheckoutClick() {
    const userEmail = localStorage.getItem('userEmail')
    console.log('Navigating to Checkout...')
    console.log('[cart] checkout click', { userEmail })
    if (!userEmail) {
      alert('Please login to checkout.')
      navigate('/login', { replace: true, state: { from: { pathname: '/checkout' } } })
      return
    }
    navigate('/checkout')
  }

  const gst = Math.round(total * 0.18)
  const finalTotal = total + gst

  return (
    <div className="storefront mx-auto max-w-7xl px-4 pb-12 pt-6 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-slate-900">
            <ShoppingBag size={14} />
            Shopping Bag
          </p>
          <h1 className="mt-3 text-3xl font-extrabold text-slate-950 sm:text-4xl">Your Cart</h1>
          <p className="mt-2 text-sm text-slate-600">{items.length} item{items.length === 1 ? '' : 's'} ready for checkout.</p>
        </div>
        <Link to="/orders" className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900">
          <MapPinned size={17} />
          Track orders
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="grid min-h-[26rem] place-items-center rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center shadow-[0_24px_70px_rgba(15,23,42,0.07)]">
          <div className="max-w-md">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-slate-100 text-slate-900">
              <ShoppingBag size={30} />
            </span>
            <h2 className="mt-5 text-2xl font-extrabold text-slate-950">Your cart is empty</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">Add products to your bag and they will appear here with quantity controls and checkout totals.</p>
            <Link to="/products" className="mt-6 inline-flex rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-slate-950/20 transition hover:bg-slate-800">
              Browse products
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr),24rem]">
          <section className="space-y-4">
            {items.map((item) => (
              <article key={item.id} className="grid gap-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-[0_18px_55px_rgba(15,23,42,0.06)] transition hover:border-slate-300 hover:shadow-[0_20px_60px_rgba(15,23,42,0.10)] sm:grid-cols-[6rem,1fr,auto] sm:items-center">
                <ProductImage
                  src={item.image}
                  alt={item.name}
                  name={item.name}
                  category={item.category}
                  className="h-24 w-24 rounded-2xl border border-slate-100 object-cover"
                />
                <div className="min-w-0">
                  <p className="truncate text-lg font-extrabold text-slate-950">{item.name}</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{formatCurrency(item.price)}</p>
                  <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-800">
                    <Truck size={14} />
                    Eligible for quick delivery
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 sm:flex-col sm:items-end">
                  <div className="flex h-10 items-center overflow-hidden rounded-full border border-slate-200 bg-slate-50">
                    <button type="button" onClick={() => updateQuantity(item.id, -1)} className="grid h-10 w-10 place-items-center text-slate-700 transition hover:bg-white hover:text-slate-900" aria-label={`Decrease ${item.name} quantity`}>
                      <Minus size={15} />
                    </button>
                    <span className="min-w-10 text-center text-sm font-extrabold text-slate-950">{item.quantity}</span>
                    <button type="button" onClick={() => updateQuantity(item.id, 1)} className="grid h-10 w-10 place-items-center text-slate-700 transition hover:bg-white hover:text-slate-900" aria-label={`Increase ${item.name} quantity`}>
                      <Plus size={15} />
                    </button>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Item total</p>
                    <p className="mt-1 text-base font-extrabold text-slate-950">{formatCurrency(item.price * item.quantity)}</p>
                  </div>
                  <button type="button" onClick={() => removeFromCart(item.id)} className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold text-rose-600 transition hover:bg-rose-50">
                    <Trash2 size={15} />
                    Remove
                  </button>
                </div>
              </article>
            ))}
          </section>

          <aside className="h-fit rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_24px_70px_rgba(15,23,42,0.08)] lg:sticky lg:top-40">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-lg font-extrabold text-slate-950">Cart Summary</p>
                <p className="mt-1 text-xs font-medium text-slate-500">Taxes calculated before payment.</p>
              </div>
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-slate-100 text-slate-900">
                <ReceiptText size={22} />
              </span>
            </div>

            <dl className="mt-6 space-y-3 text-sm">
              <div className="flex justify-between gap-4 text-slate-600">
                <dt>Subtotal</dt>
                <dd className="font-bold text-slate-950">{formatCurrency(total)}</dd>
              </div>
              <div className="flex justify-between gap-4 text-slate-600">
                <dt>GST estimate</dt>
                <dd className="font-bold text-slate-950">{formatCurrency(gst)}</dd>
              </div>
              <div className="flex justify-between gap-4 text-slate-600">
                <dt>Delivery</dt>
                <dd className="font-bold text-slate-800">Free</dd>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-4 text-lg font-extrabold text-slate-950">
                <dt>Total</dt>
                <dd>{formatCurrency(finalTotal)}</dd>
              </div>
            </dl>

            <Button className="mt-6 inline-flex w-full items-center justify-center gap-2" type="button" onClick={onCheckoutClick}>
              Proceed to Checkout
              <ArrowRight size={17} />
            </Button>
            <div className="mt-4 rounded-2xl bg-slate-50 p-4">
              <p className="flex items-center gap-2 text-sm font-bold text-slate-800">
                <ShieldCheck size={17} className="text-slate-700" />
                Secure checkout
              </p>
              <p className="mt-1 text-xs leading-5 text-slate-500">Login is required before checkout so your order can be saved and tracked.</p>
            </div>
            <p className="mt-3 text-center text-xs text-stone-500">
              Need an account? <Link to="/signup" className="font-bold text-slate-900 hover:underline">Sign up</Link>
            </p>
          </aside>
        </div>
      )}
    </div>
  )
}

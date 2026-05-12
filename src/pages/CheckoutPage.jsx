import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, BadgeCheck, Banknote, CheckCircle2, CreditCard, LockKeyhole, Mail, MapPin, PackageCheck, ReceiptText, ShieldCheck, Smartphone, Truck, WalletCards } from 'lucide-react'
import Button from '../components/ui/Button.jsx'
import Input from '../components/ui/Input.jsx'
import ProductImage from '../components/ui/ProductImage.jsx'
import { useCart } from '../hooks/useCart.js'
import { useToast } from '../store/ToastContext.jsx'
import { formatCurrency } from '../utils/formatters.js'
import api from '../services/api.js'

const GST_RATE = 0.18

export default function CheckoutPage() {
  const navigate = useNavigate()
  const { items, total: subtotal, clearCart } = useCart()
  const { showToast } = useToast()
  const [step, setStep] = useState(1) // 1..4
  const [placingOrder, setPlacingOrder] = useState(false)
  const [orderId, setOrderId] = useState('')

  const [shipping, setShipping] = useState(() => ({
    name: '',
    email: localStorage.getItem('userEmail') || '',
    location: '',
  }))

  const [payment, setPayment] = useState(() => ({
    method: 'UPI',
    upiId: '',
    cardNumber: '',
  }))

  useEffect(() => {
    console.log('Checkout Component Loaded. Current Step:', step)
  }, [step])

  useEffect(() => {
    if (items.length > 0) return
    navigate('/cart', { replace: true })
  }, [items.length, navigate])

  const { gst, totalAmount } = useMemo(() => {
    const tax = Math.round(subtotal * GST_RATE)
    return { gst: tax, totalAmount: subtotal + tax }
  }, [subtotal])

  const canContinueShipping = Boolean(shipping.name.trim() && shipping.email.trim() && shipping.location.trim())
  const paymentMethod = payment.method
  const needsUpi = paymentMethod === 'UPI'
  const needsCard = paymentMethod === 'Card'
  const canContinuePayment =
    paymentMethod === 'Cash on Delivery' ||
    (needsUpi && payment.upiId.trim().length >= 3) ||
    (needsCard && payment.cardNumber.replace(/\s/g, '').length >= 8)

  function goNext() {
    if (step === 1 && !canContinueShipping) return
    if (step === 2 && !canContinuePayment) return
    setStep((s) => Math.min(s + 1, 4))
  }

  function goBack() {
    setStep((s) => Math.max(s - 1, 1))
  }

  const placeOrder = async () => {
    if (placingOrder) return
    const userEmail = (localStorage.getItem('userEmail') || shipping.email || '').trim().toLowerCase()
    console.log('[checkout] userEmail:', userEmail)
    if (!userEmail) {
      alert('Please login to place an order.')
      return
    }
    if (items.length === 0) {
      showToast('Your cart is empty.')
      return
    }

    setPlacingOrder(true)
    try {
      // keep localStorage in sync so My Orders can fetch by email
      localStorage.setItem('userEmail', userEmail)

      const payload = {
        user_email: userEmail,
        shipping_details: { name: shipping.name, email: userEmail, location: shipping.location },
        payment_method: {
          method: payment.method,
          upi_id: needsUpi ? payment.upiId.trim() : null,
          card_number: needsCard ? payment.cardNumber.replace(/\s/g, '') : null,
        },
        items: items.map((item) => ({
          product_id: String(item.id),
          name: item.name,
          image: item.image,
          price: Number(item.price) || 0,
          quantity: item.quantity,
        })),
        total_amount: totalAmount,
      }

      console.log('[checkout] order payload:', payload)
      const res = await api.post('/orders', payload)
      clearCart()
      setOrderId(res.data?.order_id || '')
      showToast('Order placed successfully!')
      setStep(4)
    } catch (err) {
      console.error('Server Response Error:', err?.response?.data || err)
      showToast(err?.response?.data?.detail || 'Could not place order')
    } finally {
      setPlacingOrder(false)
    }
  }

  const steps = [
    { n: 1, label: 'Address', icon: Truck },
    { n: 2, label: 'Payment', icon: WalletCards },
    { n: 3, label: 'Review', icon: ReceiptText },
    { n: 4, label: 'Done', icon: BadgeCheck },
  ]

  const paymentOptions = [
    { method: 'UPI', title: 'UPI', text: 'Fast mobile payment', icon: Smartphone },
    { method: 'Cash on Delivery', title: 'Cash', text: 'Pay at delivery', icon: Banknote },
    { method: 'Card', title: 'Card', text: 'Debit or credit card', icon: CreditCard },
  ]

  function renderStepContent() {
    switch (step) {
      case 1:
        return (
          <section className="space-y-6">
            <div>
              <p className="text-sm font-bold uppercase tracking-wide text-slate-800">Delivery address</p>
              <h2 className="mt-2 text-2xl font-extrabold text-slate-950">Where should this arrive?</h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">Add the receiver details and delivery location for this order.</p>
            </div>

            <div className="grid gap-4">
              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                Full name
                <Input placeholder="Full Name" value={shipping.name} onChange={(e) => setShipping((p) => ({ ...p, name: e.target.value }))} />
              </label>
              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                Email
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-2.5 text-slate-400" size={18} />
                  <Input className="pl-10" placeholder="Email" type="email" value={shipping.email} onChange={(e) => setShipping((p) => ({ ...p, email: e.target.value }))} />
                </div>
              </label>
              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                Location / Address
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3 top-2.5 text-slate-400" size={18} />
                  <Input className="pl-10" placeholder="Location / Address" value={shipping.location} onChange={(e) => setShipping((p) => ({ ...p, location: e.target.value }))} />
                </div>
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
              <Link to="/cart" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900">
                <ArrowLeft size={16} />
                Back to cart
              </Link>
              <Button type="button" onClick={() => setStep(2)} disabled={!canContinueShipping} className="inline-flex items-center gap-2">
                Continue
                <ArrowRight size={16} />
              </Button>
            </div>
          </section>
        )
      case 2:
        return (
          <section className="space-y-6">
            <div>
              <p className="text-sm font-bold uppercase tracking-wide text-slate-800">Payment</p>
              <h2 className="mt-2 text-2xl font-extrabold text-slate-950">Choose your payment style</h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">Pick the option that works best for this purchase.</p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {paymentOptions.map(({ method, title, text, icon: Icon }) => {
                const selected = payment.method === method
                return (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPayment((p) => ({ ...p, method }))}
                    className={`rounded-2xl border p-4 text-left transition ${
                      selected ? 'border-slate-1000 bg-slate-100 text-slate-900 shadow-sm shadow-slate-950/10' : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span className={`grid h-10 w-10 place-items-center rounded-xl ${selected ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'}`}>
                      <Icon size={19} />
                    </span>
                    <span className="mt-3 block text-sm font-extrabold">{title}</span>
                    <span className="mt-1 block text-xs font-medium text-slate-500">{text}</span>
                  </button>
                )
              })}
            </div>

            {needsUpi && (
              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                UPI ID
                <div className="relative">
                  <Smartphone className="pointer-events-none absolute left-3 top-2.5 text-slate-400" size={18} />
                  <Input className="pl-10" placeholder="example@upi" value={payment.upiId} onChange={(e) => setPayment((p) => ({ ...p, upiId: e.target.value }))} />
                </div>
              </label>
            )}

            {needsCard && (
              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                Card number
                <div className="relative">
                  <CreditCard className="pointer-events-none absolute left-3 top-2.5 text-slate-400" size={18} />
                  <Input className="pl-10" placeholder="1234 5678 9012 3456" value={payment.cardNumber} onChange={(e) => setPayment((p) => ({ ...p, cardNumber: e.target.value }))} />
                </div>
              </label>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
              <Button variant="ghost" type="button" onClick={goBack} className="inline-flex items-center gap-2">
                <ArrowLeft size={16} />
                Back
              </Button>
              <Button type="button" onClick={goNext} disabled={!canContinuePayment} className="inline-flex items-center gap-2">
                Continue
                <ArrowRight size={16} />
              </Button>
            </div>
          </section>
        )
      case 3:
        return (
          <section className="space-y-6">
            <div>
              <p className="text-sm font-bold uppercase tracking-wide text-slate-800">Final review</p>
              <h2 className="mt-2 text-2xl font-extrabold text-slate-950">Make sure everything looks right</h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">Confirm your address, payment method, and cart before placing the order.</p>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <p className="flex items-center gap-2 text-sm font-extrabold text-slate-950">
                  <Truck size={17} className="text-slate-800" />
                  Shipping
                </p>
                <p className="mt-2 text-sm font-semibold text-slate-800">{shipping.name}</p>
                <p className="mt-1 text-sm text-slate-600">{shipping.email}</p>
                <p className="mt-1 text-sm text-slate-600">{shipping.location}</p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <p className="flex items-center gap-2 text-sm font-extrabold text-slate-950">
                  <WalletCards size={17} className="text-slate-800" />
                  Payment
                </p>
                <p className="mt-2 text-sm font-semibold text-slate-800">{payment.method}</p>
                <p className="mt-1 text-sm text-slate-600">Payment details are attached to this checkout only.</p>
              </div>
            </div>

            <div>
              <p className="text-sm font-extrabold text-slate-950">Items</p>
              {items.length === 0 ? (
                <p className="mt-2 text-sm text-slate-600">
                  Your cart is empty.{' '}
                  <Link className="font-semibold text-slate-800 hover:underline" to="/catalog">Start shopping</Link>
                </p>
              ) : (
                <ul className="mt-3 max-h-[24rem] divide-y divide-slate-100 overflow-y-auto rounded-2xl border border-slate-200 bg-white">
                  {items.map((item) => (
                    <li key={item.id} className="grid grid-cols-[4rem,1fr,auto] gap-3 p-3 sm:p-4">
                      <ProductImage
                        src={item.image}
                        alt={item.name}
                        name={item.name}
                        category={item.category}
                        className="h-16 w-16 rounded-xl object-cover"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-950">{item.name}</p>
                        <p className="mt-1 text-sm text-slate-600">
                          {formatCurrency(item.price)} x {item.quantity}
                        </p>
                      </div>
                      <div className="text-right text-sm font-extrabold text-slate-950">{formatCurrency(item.price * item.quantity)}</div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
              <Button type="button" variant="ghost" className="inline-flex items-center gap-2" onClick={goBack} disabled={placingOrder}>
                <ArrowLeft size={16} />
                Back
              </Button>
              <Button type="button" className="inline-flex items-center gap-2" onClick={placeOrder} disabled={items.length === 0 || placingOrder}>
                {placingOrder ? 'Placing order...' : 'Place Order'}
                <PackageCheck size={16} />
              </Button>
            </div>
          </section>
        )
      case 4:
        return (
          <section className="grid min-h-[28rem] place-items-center text-center">
            <div className="max-w-md">
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-slate-200 text-slate-800">
                <CheckCircle2 size={34} />
              </span>
              <p className="mt-5 text-2xl font-extrabold text-slate-950">Order Placed Successfully!</p>
              {orderId && <p className="mt-2 text-sm text-slate-600">Order ID: <span className="font-mono font-semibold text-slate-900">{orderId}</span></p>}
              <p className="mt-2 text-sm leading-6 text-slate-600">Thanks for shopping with us. Your order is saved and ready to track.</p>
              <div className="mx-auto mt-6 flex max-w-sm flex-col gap-2">
                <Button type="button" onClick={() => navigate('/my-orders', { replace: true })}>
                  View My Orders
                </Button>
                <Link className="text-sm font-semibold text-slate-800 hover:underline" to="/catalog">
                  Continue shopping
                </Link>
              </div>
            </div>
          </section>
        )
      default:
        return null
    }
  }

  return (
    <div className="storefront mx-auto max-w-7xl px-4 pb-12 pt-6 sm:px-6 lg:px-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-slate-900">
            <LockKeyhole size={14} />
            Secure checkout
          </p>
          <h1 className="mt-3 text-3xl font-extrabold text-slate-950 sm:text-4xl">Checkout</h1>
        </div>
        <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-900">
          <ShieldCheck size={17} />
          Protected order flow
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr),23rem]">
        <main className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_24px_70px_rgba(15,23,42,0.08)]">
          <div className="border-b border-slate-200 bg-slate-50/70 px-4 py-4 sm:px-6">
            <div className="grid grid-cols-4 gap-2">
              {steps.map(({ n, label, icon: Icon }) => {
                const active = step === n
                const complete = step > n
                return (
                  <div
                    key={n}
                    className={`flex min-w-0 items-center gap-2 rounded-2xl px-2.5 py-2 text-xs font-bold transition sm:px-3 ${
                      active ? 'bg-slate-950 text-white shadow-sm' : complete ? 'bg-slate-200 text-slate-900' : 'bg-white text-slate-500'
                    }`}
                  >
                    <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${active ? 'bg-white/16' : complete ? 'bg-white/70' : 'bg-slate-100'}`}>
                      {complete ? <CheckCircle2 size={15} /> : <Icon size={15} />}
                    </span>
                    <span className="truncate">{label}</span>
                  </div>
                )
              })}
            </div>
          </div>
          <div className="p-5 sm:p-7 lg:p-8">{renderStepContent()}</div>
        </main>

        <aside className="h-fit rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_24px_70px_rgba(15,23,42,0.08)] lg:sticky lg:top-40">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-extrabold text-slate-950">Order summary</p>
              <p className="mt-1 text-xs font-medium text-slate-500">{items.length} item{items.length === 1 ? '' : 's'} in cart</p>
            </div>
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-slate-900">
              <ReceiptText size={20} />
            </span>
          </div>

          <ul className="mt-5 max-h-64 space-y-3 overflow-y-auto pr-1">
            {items.map((item) => (
              <li key={item.id} className="flex gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3">
                <ProductImage
                  src={item.image}
                  alt={item.name}
                  name={item.name}
                  category={item.category}
                  className="h-12 w-12 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">{item.name}</p>
                  <p className="mt-1 text-xs text-slate-500">Qty {item.quantity}</p>
                </div>
                <p className="text-sm font-bold text-slate-950">{formatCurrency(item.price * item.quantity)}</p>
              </li>
            ))}
          </ul>

          <dl className="mt-5 space-y-3 border-t border-slate-100 pt-5 text-sm">
            <div className="flex justify-between gap-4 text-slate-600">
              <dt>Subtotal</dt>
              <dd className="font-semibold text-slate-900">{formatCurrency(subtotal)}</dd>
            </div>
            <div className="flex justify-between gap-4 text-slate-600">
              <dt>GST (18%)</dt>
              <dd className="font-semibold text-slate-900">{formatCurrency(gst)}</dd>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-extrabold text-slate-950">
              <dt>Final total</dt>
              <dd>{formatCurrency(totalAmount)}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  )
}

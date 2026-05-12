import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Card from '../components/ui/Card.jsx'
import Button from '../components/ui/Button.jsx'
import ProductImage from '../components/ui/ProductImage.jsx'
import { formatCurrency } from '../utils/formatters.js'
import api from '../services/api.js'
import { useToast } from '../store/ToastContext.jsx'
import { CheckCircle2, Clock3, Loader2, MapPinned, MessageSquareText, PackageCheck, PackageSearch, ReceiptText, ShoppingBag, Star, Truck, X } from 'lucide-react'

const statusStyle = {
  Delivered: 'bg-slate-200 text-slate-900',
  Processing: 'bg-amber-100 text-amber-800',
  Pending: 'bg-slate-100 text-slate-700',
  Shipped: 'bg-blue-100 text-blue-800',
  Cancelled: 'bg-rose-100 text-rose-700',
  Canceled: 'bg-rose-100 text-rose-700',
}

const orderStatusTabs = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled']

const trackingSteps = [
  { key: 'placed', label: 'Placed', icon: ReceiptText },
  { key: 'processing', label: 'Processing', icon: PackageSearch },
  { key: 'shipping', label: 'Shipping', icon: Truck },
  { key: 'delivered', label: 'Delivered', icon: PackageCheck },
]

function getTrackingIndex(status = '') {
  const normalized = status.toLowerCase()
  if (normalized.includes('deliver')) return 3
  if (normalized.includes('ship') || normalized.includes('out')) return 2
  if (normalized.includes('process')) return 1
  return 0
}

function getErrorMessage(err, fallback) {
  const detail = err?.response?.data?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) return detail.map((item) => item?.msg || item?.message).filter(Boolean).join(' ') || fallback
  return fallback
}

export default function MyOrders() {
  const [loading, setLoading] = useState(true)
  const [orders, setOrders] = useState([])
  const [selectedStatus, setSelectedStatus] = useState('Processing')
  const [reviewTarget, setReviewTarget] = useState(null)
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewText, setReviewText] = useState('')
  const [reviewSubmitting, setReviewSubmitting] = useState(false)
  const { showToast } = useToast()

  useEffect(() => {
    let mounted = true
    async function load() {
      const userEmail = (localStorage.getItem('userEmail') || '').trim().toLowerCase()
      console.log('[my-orders] userEmail:', userEmail)
      if (!userEmail) {
        showToast('Please login to view your orders.')
        if (mounted) setLoading(false)
        return
      }
      try {
        const res = await api.get(`/orders/me?email=${encodeURIComponent(userEmail)}`)
        if (!mounted) return
        setOrders(res.data || [])
      } catch (err) {
        if (!mounted) return
        showToast(err?.response?.data?.detail || 'Failed to load orders')
      } finally {
        if (mounted) setLoading(false)
      }
    }
    load()
    return () => {
      mounted = false
    }
  }, [showToast])

  const statusCounts = useMemo(() => {
    const counts = Object.fromEntries(orderStatusTabs.map((status) => [status, 0]))
    orders.forEach((order) => {
      const status = String(order.status || 'Processing')
      const normalizedStatus = status.toLowerCase() === 'canceled' ? 'Cancelled' : status
      counts[normalizedStatus] = (counts[normalizedStatus] || 0) + 1
    })
    return counts
  }, [orders])

  const filteredOrders = useMemo(
    () => orders.filter((order) => {
      const status = String(order.status || 'Processing')
      const normalizedStatus = status.toLowerCase() === 'canceled' ? 'Cancelled' : status
      return normalizedStatus === selectedStatus
    }),
    [orders, selectedStatus],
  )

  useEffect(() => {
    if (orders.length > 0 && !statusCounts[selectedStatus]) {
      const firstStatusWithOrders = orderStatusTabs.find((status) => statusCounts[status] > 0)
      if (firstStatusWithOrders) setSelectedStatus(firstStatusWithOrders)
    }
  }, [orders.length, selectedStatus, statusCounts])

  function openReview(order, item) {
    setReviewTarget({ order, item })
    setReviewRating(5)
    setReviewText('')
  }

  function closeReview() {
    if (reviewSubmitting) return
    setReviewTarget(null)
    setReviewText('')
    setReviewRating(5)
  }

  async function submitReview(e) {
    e.preventDefault()
    if (!reviewTarget || reviewSubmitting) return
    const text = reviewText.trim()
    if (text.length < 3) {
      showToast('Please write a review before submitting.')
      return
    }

    setReviewSubmitting(true)
    try {
      await api.post('/reviews', {
        order_id: reviewTarget.order.order_id,
        product_id: reviewTarget.item.product_id,
        product_name: reviewTarget.item.name,
        rating: reviewRating,
        review_text: text,
      }, { timeout: 20000 })

      setOrders((prev) => prev.map((order) => {
        if (order.order_id !== reviewTarget.order.order_id) return order
        return {
          ...order,
          items: (order.items || []).map((item) => (
            item.product_id === reviewTarget.item.product_id ? { ...item, reviewed: true } : item
          )),
        }
      }))
      showToast('Review submitted successfully.')
      setReviewTarget(null)
      setReviewText('')
      setReviewRating(5)
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to submit review'))
    } finally {
      setReviewSubmitting(false)
    }
  }

  return (
    <div className="storefront mx-auto max-w-5xl space-y-6">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-[0_24px_70px_rgba(15,23,42,0.08)]">
        <p className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-slate-900">
          <MapPinned size={14} />
          Order tracking
        </p>
        <h1 className="mt-3 text-3xl font-extrabold text-slate-950">Track My Orders</h1>
        <p className="mt-2 text-sm text-slate-600">Follow each order from placement to delivery using your saved order history.</p>
      </div>

      {loading ? (
        <div className="grid min-h-[280px] place-items-center rounded-[20px] border border-slate-200 bg-white/94 shadow-sm">
          <div className="flex flex-col items-center gap-3">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-slate-900" />
            <p className="text-sm text-slate-600">Loading your orders...</p>
          </div>
        </div>
      ) : orders.length === 0 ? (
        <Card className="border-white/80 bg-white/96 p-12 text-center shadow-[0_18px_55px_rgba(15,23,42,0.08)]">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-slate-100 text-slate-900">
            <ShoppingBag size={30} />
          </span>
          <p className="mt-5 text-2xl font-semibold text-slate-900">No Orders Yet</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            You haven't placed any orders yet.
          </p>
          <Link
            to="/catalog"
            className="mx-auto mt-6 inline-flex rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800"
          >
            Go to Shop
          </Link>
        </Card>
      ) : (
        <div className="space-y-5">
          <Card className="border-white/80 bg-white/96 p-3 shadow-[0_18px_55px_rgba(15,23,42,0.08)]">
            <div className="flex flex-wrap gap-2">
              {orderStatusTabs.map((status) => {
                const isSelected = selectedStatus === status
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setSelectedStatus(status)}
                    className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold transition ${
                      isSelected
                        ? 'bg-slate-900 text-white shadow-lg shadow-slate-950/15'
                        : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span>{status}</span>
                    <span className={`rounded-full px-2 py-0.5 text-xs ${isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>
                      {statusCounts[status] || 0}
                    </span>
                  </button>
                )
              })}
            </div>
          </Card>

          {filteredOrders.length === 0 ? (
            <Card className="border-white/80 bg-white/96 p-12 text-center shadow-[0_18px_55px_rgba(15,23,42,0.08)]">
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-slate-100 text-slate-900">
                <PackageSearch size={30} />
              </span>
              <p className="mt-5 text-2xl font-semibold text-slate-900">No {selectedStatus.toLowerCase()} orders</p>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
                Choose another status to view matching orders.
              </p>
            </Card>
          ) : (
          <ul className="space-y-5">
          {filteredOrders.map((order) => {
            const trackingIndex = getTrackingIndex(order.status)
            const delivered = String(order.status || '').toLowerCase() === 'delivered'
            return (
            <li key={order.order_id}>
              <Card className="space-y-5 border border-slate-200 bg-white p-5 shadow-[0_18px_55px_rgba(15,23,42,0.07)]">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Order ID</p>
                    <p className="font-mono text-sm font-semibold text-slate-900">{order.order_id}</p>
                    <p className="mt-1 text-xs text-slate-500">Placed {new Date(order.timestamp).toLocaleString('en-IN')}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusStyle[order.status] || statusStyle.Processing}`}>
                    {order.status}
                  </span>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="mb-4 flex items-center gap-2">
                    <MapPinned size={18} className="text-slate-800" />
                    <p className="text-sm font-extrabold text-slate-950">Tracking status</p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-4">
                    {trackingSteps.map(({ key, label, icon: Icon }, index) => {
                      const complete = index <= trackingIndex
                      const current = index === trackingIndex
                      return (
                        <div key={key} className={`rounded-2xl border p-3 ${complete ? 'border-slate-300 bg-white' : 'border-slate-200 bg-white/70'}`}>
                          <span className={`grid h-9 w-9 place-items-center rounded-full ${complete ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-400'}`}>
                            {complete && !current ? <CheckCircle2 size={18} /> : <Icon size={18} />}
                          </span>
                          <p className={`mt-3 text-sm font-bold ${complete ? 'text-slate-950' : 'text-slate-400'}`}>{label}</p>
                          <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                            {current ? <Clock3 size={13} /> : null}
                            {current ? 'Current step' : complete ? 'Completed' : 'Pending'}
                          </p>
                        </div>
                      )
                    })}
                  </div>
                </div>

                <div className="space-y-3">
                  {(order.items || []).map((item, idx) => {
                    const qty = Number(item.quantity || 0)
                    const price = Number(item.price || 0)
                    const itemSubtotal = price * qty
                    return (
                      <div key={`${order.order_id}-${item.product_id || item.name}-${idx}`} className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 sm:flex-row sm:items-center">
                        <ProductImage
                          src={item.image_url || item.image}
                          alt={item.name || 'Ordered item'}
                          name={item.name}
                          className="h-16 w-16 rounded-lg border border-slate-200 object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-slate-900">{item.name || 'Unnamed product'} x{qty}</p>
                          <p className="text-xs text-slate-500">Unit Price: {formatCurrency(price)}</p>
                        </div>
                        <div className="flex items-center justify-between gap-3 sm:block sm:text-right">
                          <div>
                          <p className="text-xs text-slate-500">Subtotal</p>
                          <p className="text-sm font-semibold text-slate-900">{formatCurrency(itemSubtotal)}</p>
                          </div>
                          {delivered && item.product_id && (
                            item.reviewed ? (
                              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 ring-1 ring-emerald-100">
                                <CheckCircle2 size={14} /> Reviewed
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => openReview(order, item)}
                                className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-slate-900 px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800"
                              >
                                <MessageSquareText size={14} /> Write Review
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <p className="text-xs text-slate-500">Tracking updates use your current order status.</p>
                  <p className="text-base font-semibold text-slate-900">
                    Grand Total: {formatCurrency(order.total_amount)}
                  </p>
                </div>
              </Card>
            </li>
          )})}
          </ul>
          )}
        </div>
      )}

      {reviewTarget && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 px-4 py-6 backdrop-blur-sm">
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_28px_90px_rgba(15,23,42,0.28)]">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 p-5">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-500">Verified purchase</p>
                <h2 className="mt-1 text-xl font-black text-slate-950">Write Review</h2>
                <p className="mt-1 text-sm text-slate-600">{reviewTarget.item.name}</p>
              </div>
              <button type="button" onClick={closeReview} className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-100 hover:text-slate-950" aria-label="Close review form">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={submitReview} className="space-y-5 p-5">
              <div>
                <p className="mb-2 text-sm font-bold text-slate-900">Rating</p>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setReviewRating(value)}
                      className={`grid h-11 w-11 place-items-center rounded-xl border transition ${
                        value <= reviewRating
                          ? 'border-amber-300 bg-amber-50 text-amber-500'
                          : 'border-slate-200 bg-white text-slate-300 hover:bg-slate-50'
                      }`}
                      aria-label={`${value} star rating`}
                    >
                      <Star size={20} className={value <= reviewRating ? 'fill-amber-400' : ''} />
                    </button>
                  ))}
                </div>
              </div>

              <label className="block">
                <span className="mb-2 block text-sm font-bold text-slate-900">Review</span>
                <textarea
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  className="min-h-36 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-slate-500 focus:ring-4 focus:ring-copper/15"
                  placeholder="Tell us how the product performed after delivery"
                  maxLength={5000}
                />
              </label>

              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <Button type="button" variant="ghost" onClick={closeReview} disabled={reviewSubmitting}>Cancel</Button>
                <Button type="submit" disabled={reviewSubmitting || reviewText.trim().length < 3} className="inline-flex items-center justify-center gap-2">
                  {reviewSubmitting ? <Loader2 size={16} className="animate-spin" /> : <MessageSquareText size={16} />}
                  {reviewSubmitting ? 'Submitting...' : 'Submit Review'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

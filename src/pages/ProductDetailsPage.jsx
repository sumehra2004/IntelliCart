import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import Button from '../components/ui/Button.jsx'
import Card from '../components/ui/Card.jsx'
import ProductImage from '../components/ui/ProductImage.jsx'
import { useCart } from '../hooks/useCart.js'
import { formatCurrency } from '../utils/formatters.js'
import api from '../services/api.js'
import Skeleton from '../components/loaders/Skeleton.jsx'
import { useToast } from '../store/ToastContext.jsx'

export default function ProductDetailsPage() {
  const { id } = useParams()
  const { addToCart } = useCart()
  const { showToast } = useToast()
  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    async function load() {
      try {
        const res = await api.get(`/products/${id}`)
        if (!mounted) return
        setProduct(res.data)
      } catch (err) {
        if (!mounted) return
        showToast(err?.response?.data?.detail || 'Failed to load product details')
      } finally {
        if (mounted) setLoading(false)
      }
    }
    load()
    return () => {
      mounted = false
    }
  }, [id, showToast])

  if (loading) {
    return <Skeleton className="h-[420px]" />
  }
  if (!product) {
    return <p className="text-stone-600">Product not found.</p>
  }

  return (
    <div className="storefront grid gap-8 lg:grid-cols-[1.05fr_0.95fr]">
      <div className="space-y-4">
        <ProductImage src={product.image} alt={product.name} name={product.name} category={product.category} className="h-[440px] w-full rounded-[24px] border border-slate-200 object-cover shadow-[0_24px_70px_rgba(15,23,42,0.14)]" />
        <div className="grid grid-cols-3 gap-3">
          {[1, 2, 3].map((i) => <ProductImage key={i} src={product.image} alt="gallery" name={product.name} category={product.category} className="h-24 w-full rounded-lg border border-slate-200 object-cover opacity-90 shadow-sm transition hover:opacity-100" />)}
        </div>
      </div>
      <div className="space-y-5">
        <div className="space-y-5 rounded-[24px] border border-slate-200 bg-white/94 p-7 shadow-[0_20px_60px_rgba(15,23,42,0.09)] backdrop-blur">
          <p className="text-sm font-bold uppercase tracking-wide text-slate-800">{product.category}</p>
          <h1 className="text-3xl font-extrabold leading-tight text-ink sm:text-4xl">{product.name}</h1>
          <p className="leading-7 text-slate-600">{product.description}</p>
          <div className="rounded-xl border border-slate-200 bg-slate-100/70 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Current price</p>
            <p className="mt-1 text-3xl font-extrabold text-slate-900">{formatCurrency(product.price)}</p>
          </div>
          <Card className="border-slate-200 bg-white shadow-none">
            <h3 className="font-semibold text-slate-900">Smart Retail Insight</h3>
            <p className="text-sm text-slate-900/85">This item is performing well with similar shoppers. A good buying window is this week.</p>
          </Card>
          <Button onClick={() => addToCart(product)} className="w-full py-3">Add to Cart</Button>
        </div>

        <Card className="rounded-2xl border-slate-200 bg-white/95 shadow-[0_18px_55px_rgba(15,23,42,0.08)]">
          <h2 className="text-xl font-black text-ink">Customer reviews</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">Reviews are available after delivery from your Orders page, so feedback stays tied to verified purchases.</p>
        </Card>
      </div>
    </div>
  )
}

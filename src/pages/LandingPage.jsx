import { ArrowRight, BarChart3, PackageCheck, Search, ShieldCheck, Sparkles, Truck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ProductCard from '../components/product/ProductCard.jsx'
import Button from '../components/ui/Button.jsx'
import Badge from '../components/ui/Badge.jsx'
import { NAV_CATEGORIES } from '../constants/catalog.js'
import { useCart } from '../hooks/useCart.js'
import api from '../services/api.js'
import Skeleton from '../components/loaders/Skeleton.jsx'
import { useToast } from '../store/ToastContext.jsx'
import heroImage from '../assets/hero.png'

const valueCards = [
  { icon: Search, label: 'Fast discovery', text: 'Find products by category, rating, and price.' },
  { icon: PackageCheck, label: 'Smooth checkout', text: 'Cart, payment, and delivery in one flow.' },
  { icon: BarChart3, label: 'Smarter picks', text: 'Live catalog data keeps choices fresh.' },
]

const assuranceItems = [
  { icon: Truck, label: 'Track every order' },
  { icon: ShieldCheck, label: 'Verified checkout' },
  { icon: Sparkles, label: 'AI-assisted support' },
]

export default function LandingPage() {
  const { addToCart } = useCart()
  const { showToast } = useToast()
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    api.get('/products')
      .then((res) => {
        if (!mounted) return
        setProducts((res.data || []).slice(0, 8))
      })
      .catch((err) => {
        if (!mounted) return
        showToast(err?.response?.data?.detail || 'Failed to load trending products')
        setProducts([])
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })

    return () => {
      mounted = false
    }
  }, [showToast])

  return (
    <div className="storefront space-y-8">
      <section className="relative isolate min-h-[calc(100vh-12rem)] overflow-hidden rounded-[18px] border border-slate-200 bg-slate-950 text-white shadow-[0_28px_80px_rgba(15,23,42,0.22)]">
        <img src={heroImage} alt="IntelliCart featured products" className="absolute inset-0 h-full w-full object-cover opacity-80" />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/82 to-slate-900/24" />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-slate-950/95 to-transparent" />

        <div className="relative flex min-h-[calc(100vh-12rem)] flex-col justify-between px-5 py-7 sm:px-8 lg:px-10">
          <div className="max-w-3xl pt-8 lg:pt-14">
          <Badge className="mb-4 border border-white/15 bg-white/10 text-white ring-white/10">Smart Retail Assistant</Badge>
          <h1 className="text-4xl font-black leading-tight sm:text-6xl">Shop smarter with a catalog that moves with you.</h1>
          <p className="mt-5 max-w-2xl text-base leading-8 text-slate-200 sm:text-lg">Discover products faster, move through checkout cleanly, and track every order from the same polished storefront.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/catalog">
              <Button className="bg-white text-slate-950 hover:bg-slate-100">Shop Now <ArrowRight size={14} className="ml-1 inline" /></Button>
            </Link>
            <Link to="/orders" className="rounded-lg border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/16">Track Orders</Link>
          </div>
          </div>

          <div className="grid gap-3 pt-10 sm:grid-cols-3">
            {valueCards.map(({ icon: Icon, label, text }) => (
              <div key={label} className="rounded-xl border border-white/12 bg-white/10 p-4 backdrop-blur-md">
                <Icon className="mb-3 h-5 w-5 text-sky-200" />
                <p className="text-sm font-black">{label}</p>
                <p className="mt-1 text-xs leading-5 text-slate-300">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[1fr_0.8fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_18px_55px_rgba(15,23,42,0.07)]">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-500">Quick categories</p>
              <h2 className="mt-1 text-xl font-black text-slate-950">Start with what you need</h2>
            </div>
            <Link to="/products" className="text-sm font-bold text-slate-900 hover:underline">All products</Link>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]">
            {NAV_CATEGORIES.map((category) => (
              <Link
                key={category}
                to={`/products?category=${encodeURIComponent(category)}`}
                className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:border-slate-300 hover:bg-slate-900 hover:text-white"
              >
                {category}
              </Link>
            ))}
          </div>
        </div>

        <div className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-950 p-5 text-white shadow-[0_18px_55px_rgba(15,23,42,0.12)] sm:grid-cols-3 lg:grid-cols-1">
          {assuranceItems.map(({ icon: Icon, label }) => (
            <div key={label} className="flex items-center gap-3 rounded-lg border border-white/10 bg-white/8 p-3">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-white text-slate-950"><Icon size={17} /></span>
              <p className="text-sm font-bold">{label}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-500">Trending now</p>
            <h2 className="mt-1 text-2xl font-black text-slate-950">Fresh picks from the catalog</h2>
          </div>
          <Link to="/products" className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-800 shadow-sm transition hover:bg-slate-50">
            Browse all <ArrowRight size={14} />
          </Link>
        </div>
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-72" />)}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{products.map((product) => <ProductCard key={product.id} product={product} onAddToCart={addToCart} />)}</div>
        )}
      </section>
    </div>
  )
}

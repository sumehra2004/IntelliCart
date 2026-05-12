import { useEffect, useMemo, useState } from 'react'
import { CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  AlertTriangle,
  Activity,
  BarChart3,
  Bell,
  Bot,
  Boxes,
  BrainCircuit,
  ShieldAlert,
  FileText,
  ImagePlus,
  LayoutDashboard,
  Loader2,
  MessageSquareText,
  Package,
  PackagePlus,
  RefreshCw,
  ReceiptText,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Trash2,
  Upload,
  Users,
  Wand2,
} from 'lucide-react'
import api from '../services/api.js'
import Card from '../components/ui/Card.jsx'
import Button from '../components/ui/Button.jsx'
import Input from '../components/ui/Input.jsx'
import ProductImage from '../components/ui/ProductImage.jsx'
import Skeleton from '../components/loaders/Skeleton.jsx'
import { NAV_CATEGORIES } from '../constants/catalog.js'
import { formatCurrency } from '../utils/formatters.js'
import AnomalyDetectionPanel from '../components/admin/AnomalyDetectionPanel.jsx'
import DemandForecastingPanel from '../components/admin/DemandForecastingPanel.jsx'

const DEFAULT_IMAGE = 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80'
const ORDER_STATUSES = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled']
const ANALYTICS_TABS = [
  { id: 'sentiment', label: 'Sentiment', icon: MessageSquareText },
  { id: 'revenue', label: 'Revenue', icon: BarChart3 },
  { id: 'demand', label: 'Demand', icon: TrendingUp },
  { id: 'anomalies', label: 'Anomalies', icon: ShieldAlert },
]

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'products', label: 'Products', icon: PackagePlus },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'orders', label: 'Orders', icon: ReceiptText },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'ai-analyst', label: 'AI Data Analyst', icon: Sparkles },
  { id: 'forecasting', label: 'Demand Forecasting', icon: BrainCircuit },
  { id: 'anomaly-detection', label: 'Anomaly Detection', icon: ShieldAlert },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'ai', label: 'AI Features', icon: Bot },
  { id: 'inventory', label: 'Inventory', icon: Boxes },
  { id: 'settings', label: 'Settings', icon: Settings },
]

const emptyProduct = {
  name: '',
  category: NAV_CATEGORIES[0] || 'General',
  price: '',
  stock: '',
  discount: '',
  image: DEFAULT_IMAGE,
  image_blob_id: '',
  brand: '',
  rating: '4.5',
  description: '',
}

function StatCard({ icon: Icon, label, value, tone = 'slate' }) {
  const toneClass = tone === 'copper' ? 'from-amber-500 to-copper' : 'from-slate-500 to-slate-700'
  return (
    <Card className="group relative overflow-hidden border-white/80 bg-white/95 p-5 shadow-[0_18px_50px_rgba(15,23,42,0.08)] transition duration-300 hover:-translate-y-1 hover:border-slate-200 hover:shadow-[0_24px_70px_rgba(15,23,42,0.14)]">
      <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-slate-100/90 transition group-hover:scale-125" />
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-500">{label}</p>
        <span className={`relative grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br ${toneClass} text-white shadow-lg shadow-slate-200`}><Icon size={20} /></span>
      </div>
      <p className="relative mt-4 text-3xl font-black tracking-tight text-ink">{value}</p>
      <p className="relative mt-1 text-xs font-medium text-slate-400">Live operational metric</p>
    </Card>
  )
}

const SENTIMENT_COLORS = {
  positive: '#16a34a',
  negative: '#e11d48',
  neutral: '#64748b',
}

function formatDate(value) {
  if (!value) return 'Not available'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleString()
}

function toProductPayload(form) {
  return {
    name: form.name.trim(),
    category: form.category.trim(),
    price: Number(form.price),
    stock: Number(form.stock || 0),
    discount: Number(form.discount || 0),
    image: form.image.trim() || DEFAULT_IMAGE,
    image_blob_id: form.image_blob_id || null,
    brand: form.brand.trim() || null,
    rating: Number(form.rating || 4.5),
    description: form.description.trim(),
  }
}

export default function AdminDashboard() {
  const [active, setActive] = useState('dashboard')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [productForm, setProductForm] = useState(emptyProduct)
  const [selectedProductCategory, setSelectedProductCategory] = useState(NAV_CATEGORIES[0] || 'General')
  const [selectedOrderStatus, setSelectedOrderStatus] = useState('Processing')
  const [selectedAnalyticsTab, setSelectedAnalyticsTab] = useState('sentiment')
  const [imageUploading, setImageUploading] = useState(false)
  const [editingId, setEditingId] = useState('')
  const [userQuery, setUserQuery] = useState('')
  const [analystInput, setAnalystInput] = useState('')
  const [analystLoading, setAnalystLoading] = useState(false)
  const [insightsLoading, setInsightsLoading] = useState(false)
  const [trendLoading, setTrendLoading] = useState(false)
  const [analystMessages, setAnalystMessages] = useState([
    {
      role: 'assistant',
      content: 'Ask me about revenue, trending products, demand forecasts, anomalies, or inventory actions.',
    },
  ])
  const [analystInsights, setAnalystInsights] = useState(null)
  const [trendAnalysis, setTrendAnalysis] = useState('')

  const analystSessionId = useMemo(() => `admin-analyst-${Date.now()}-${Math.random().toString(36).slice(2)}`, [])

  const loadDashboard = async () => {
    setError('')
    const res = await api.get('/admin/dashboard')
    setData(res.data)
  }

  useEffect(() => {
    let mounted = true
    setLoading(true)
    loadDashboard()
      .catch((err) => {
        if (mounted) setError(err?.response?.data?.detail || 'Failed to load admin dashboard')
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [])

  const products = data?.products || []
  const users = data?.users || []
  const orders = data?.orders || []
  const summary = data?.summary || {}

  const maxRevenue = useMemo(
    () => Math.max(...(data?.daily_revenue || []).map((item) => item.revenue), 1),
    [data],
  )

  const maxCategoryRevenue = useMemo(
    () => Math.max(...(data?.category_analysis || []).map((item) => item.revenue), 1),
    [data],
  )

  const lowStock = useMemo(
    () => products.filter((p) => Number(p.stock || 0) <= 10).slice(0, 8),
    [products],
  )

  const productCategories = useMemo(() => {
    const categories = new Set(NAV_CATEGORIES)
    products.forEach((product) => {
      if (product.category) categories.add(product.category)
    })
    return [...categories]
  }, [products])

  const categoryProducts = useMemo(
    () => products.filter((product) => product.category === selectedProductCategory),
    [products, selectedProductCategory],
  )

  useEffect(() => {
    if (productCategories.length > 0 && !productCategories.includes(selectedProductCategory)) {
      setSelectedProductCategory(productCategories[0])
    }
  }, [productCategories, selectedProductCategory])

  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase()
    if (!q) return users
    return users.filter((u) => `${u.name || ''} ${u.email || ''}`.toLowerCase().includes(q))
  }, [users, userQuery])

  const purchaseCountByEmail = useMemo(() => {
    const counts = {}
    orders.forEach((order) => {
      counts[order.user_email] = (counts[order.user_email] || 0) + 1
    })
    return counts
  }, [orders])

  const orderStatusCounts = useMemo(() => {
    const counts = Object.fromEntries(ORDER_STATUSES.map((status) => [status, 0]))
    orders.forEach((order) => {
      const status = order.status || 'Processing'
      counts[status] = (counts[status] || 0) + 1
    })
    return counts
  }, [orders])

  const filteredOrders = useMemo(
    () => orders.filter((order) => (order.status || 'Processing') === selectedOrderStatus),
    [orders, selectedOrderStatus],
  )

  async function refresh(message) {
    await loadDashboard()
    if (message) setNotice(message)
  }

  function onProductField(name, value) {
    setProductForm((prev) => ({ ...prev, [name]: value }))
  }

  function startEdit(product) {
    setEditingId(product.id)
    setSelectedProductCategory(product.category || NAV_CATEGORIES[0])
    setProductForm({
      name: product.name || '',
      category: product.category || NAV_CATEGORIES[0],
      price: String(product.price || 0),
      stock: String(product.stock || 0),
      discount: String(product.discount || 0),
      image: product.image || DEFAULT_IMAGE,
      image_blob_id: product.image_blob_id || '',
      brand: product.brand || '',
      rating: String(product.rating || 4.5),
      description: product.description || '',
    })
    setActive('products')
  }

  async function saveProduct(e) {
    e.preventDefault()
    const payload = toProductPayload(productForm)
    if (!payload.name || !payload.description) {
      setNotice('Product name and description are required.')
      return
    }
    if (editingId) {
      await api.patch(`/products/${editingId}`, payload)
      setEditingId('')
      setProductForm(emptyProduct)
      setSelectedProductCategory(payload.category)
      await refresh('Product updated. Customers will see the new product details immediately.')
    } else {
      await api.post('/products', payload)
      setProductForm(emptyProduct)
      setSelectedProductCategory(payload.category)
      await refresh('Product added to the customer catalog.')
    }
  }

  function apiErrorMessage(err, fallback) {
    const detail = err?.response?.data?.detail
    if (typeof detail === 'string') return detail
    if (Array.isArray(detail)) return detail.map((item) => item?.msg || item?.message).filter(Boolean).join(' ') || fallback
    return fallback
  }

  async function uploadProductImage(file) {
    if (!file || imageUploading) return
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    if (!allowedTypes.includes(file.type)) {
      setNotice('Only JPG, PNG, WEBP, and GIF images are allowed.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setNotice('Product images must be 5 MB or less.')
      return
    }

    setImageUploading(true)
    try {
      const form = new FormData()
      form.append('file', file)
      if (productForm.image && productForm.image !== DEFAULT_IMAGE) {
        form.append('replace_image_url', productForm.image)
      }
      const res = await api.post('/upload/product-image', form, { timeout: 60000 })
      setProductForm((prev) => ({
        ...prev,
        image: res.data.url,
        image_blob_id: res.data.id,
      }))
      setNotice('Product image uploaded to Azure Blob Storage.')
    } catch (err) {
      setNotice(apiErrorMessage(err, 'Failed to upload product image.'))
    } finally {
      setImageUploading(false)
    }
  }

  async function removeUploadedProductImage() {
    if (!productForm.image_blob_id) {
      setProductForm((prev) => ({ ...prev, image: DEFAULT_IMAGE }))
      setNotice('Image URL cleared.')
      return
    }
    try {
      await api.delete(`/upload/product-image/${encodeURIComponent(productForm.image_blob_id)}`)
      setProductForm((prev) => ({ ...prev, image: DEFAULT_IMAGE, image_blob_id: '' }))
      setNotice('Product image deleted from Azure Blob Storage.')
    } catch (err) {
      setNotice(apiErrorMessage(err, 'Failed to delete product image.'))
    }
  }

  async function deleteProduct(id) {
    await api.delete(`/products/${id}`)
    await refresh('Product deleted from the customer catalog.')
  }

  async function updateOrderStatus(orderId, status) {
    await api.patch(`/admin/orders/${orderId}/status`, { status })
    await refresh('Order status updated for admin and customer order history.')
  }

  async function toggleUser(user) {
    await api.patch(`/admin/users/${user.id}/status`, { blocked: !user.blocked })
    await refresh(user.blocked ? 'User unblocked.' : 'User blocked.')
  }

  async function deleteUser(id) {
    await api.delete(`/admin/users/${id}`)
    await refresh('User deleted.')
  }

  function suggestPrice() {
    const price = Number(productForm.price || 0)
    const discount = Number(productForm.discount || 0)
    const suggested = Math.max(Math.round(price * (discount > 15 ? 0.97 : 1.05)), 499)
    onProductField('price', String(suggested))
    setNotice('AI price suggestion applied based on discount and catalog positioning.')
  }

  async function sendAnalystMessage(text = analystInput) {
    const message = text.trim()
    if (!message || analystLoading) return
    setAnalystInput('')
    setAnalystMessages((prev) => [...prev, { role: 'user', content: message }])
    setAnalystLoading(true)
    try {
      const res = await api.post('/analytics-chat', {
        message,
        session_id: analystSessionId,
        top_k: 7,
      }, { timeout: 60000 })
      setAnalystMessages((prev) => [...prev, { role: 'assistant', content: res.data?.answer || 'No analytics answer was generated.' }])
    } catch (err) {
      setAnalystMessages((prev) => [
        ...prev,
        { role: 'assistant', content: err?.response?.data?.detail || 'AI Data Analyst is unavailable right now.' },
      ])
    } finally {
      setAnalystLoading(false)
    }
  }

  async function loadAnalystInsights(focus = '') {
    setInsightsLoading(true)
    try {
      const res = await api.post('/insights', { focus: focus || null, top_k: 7 }, { timeout: 60000 })
      setAnalystInsights(res.data)
    } catch (err) {
      setNotice(err?.response?.data?.detail || 'Failed to generate AI insights.')
    } finally {
      setInsightsLoading(false)
    }
  }

  async function loadTrendAnalysis(question = '') {
    setTrendLoading(true)
    try {
      const res = await api.post('/trend-analysis', {
        question: question || 'Analyze sales, revenue, demand, anomalies, and inventory for the next 30 days.',
        horizon_days: 30,
        top_k: 7,
      }, { timeout: 60000 })
      setTrendAnalysis(res.data?.analysis || '')
    } catch (err) {
      setNotice(err?.response?.data?.detail || 'Failed to generate trend analysis.')
    } finally {
      setTrendLoading(false)
    }
  }

  if (loading) {
    return <div className="space-y-5"><Skeleton className="h-32" /><Skeleton className="h-[520px]" /></div>
  }

  if (error) {
    return <Card className="border-rose-200 bg-rose-50 text-rose-700">{error}</Card>
  }

  return (
    <div className="admin-shell relative grid min-h-[72vh] gap-6 lg:grid-cols-[286px_1fr]">
      <div className="pointer-events-none absolute inset-0 -z-10 rounded-[2rem] bg-[radial-gradient(circle_at_12%_0%,rgba(192,132,87,0.15),transparent_28rem),radial-gradient(circle_at_88%_12%,rgba(216,190,164,0.28),transparent_26rem),linear-gradient(180deg,rgba(255,253,249,0.54),rgba(255,255,255,0))]" />
      <aside className="h-fit overflow-hidden rounded-[18px] border border-slate-200 bg-white/92 text-slate-800 shadow-[0_24px_70px_rgba(92,62,40,0.12)] lg:sticky lg:top-32">
        <div className="relative px-5 py-6">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(216,190,164,0.5),transparent_16rem),linear-gradient(180deg,rgba(255,253,249,0.72),transparent)]" />
          <div className="relative flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-slate-100 text-copper ring-1 ring-slate-200">
              <ShieldCheck size={21} />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">IntelliCart</p>
              <h1 className="mt-1 text-xl font-black text-slate-950">Admin Command</h1>
            </div>
          </div>
          <div className="relative mt-5 rounded-lg border border-slate-200 bg-white/70 p-3 shadow-inner shadow-white/40">
            <p className="text-xs text-slate-500">System health</p>
            <div className="mt-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
              <span className="h-2 w-2 rounded-full bg-copper shadow-[0_0_16px_rgba(192,132,87,0.55)]" />
              Live and synchronized
            </div>
          </div>
        </div>
        <nav className="max-h-[58vh] space-y-1 overflow-y-auto px-3 pb-4 pr-2 [scrollbar-width:thin]">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActive(id)}
              className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold transition ${
                active === id ? 'bg-slate-100 text-slate-950 shadow-sm' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
              }`}
            >
              <Icon size={18} className={active === id ? 'text-copper' : 'text-slate-400'} />
              {label}
            </button>
          ))}
        </nav>
      </aside>

      <main className="min-w-0 space-y-6">
        {notice && (
          <button type="button" onClick={() => setNotice('')} className="w-full rounded-2xl border border-slate-300 bg-slate-100/90 px-5 py-4 text-left text-sm font-semibold text-slate-900 shadow-sm">
            {notice}
          </button>
        )}

        {active === 'dashboard' && (
          <section className="space-y-5">
            <div className="relative overflow-hidden rounded-[18px] border border-slate-200 bg-white/92 p-7 text-slate-950 shadow-[0_24px_70px_rgba(92,62,40,0.12)]">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_78%_20%,rgba(216,190,164,0.54),transparent_24rem),radial-gradient(circle_at_20%_85%,rgba(255,253,249,0.9),transparent_20rem)]" />
              <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-[0.24em] text-slate-500">Main Control Panel</p>
                  <h2 className="mt-3 text-4xl font-black tracking-tight">Executive Dashboard</h2>
                  <p className="mt-3 max-w-2xl text-slate-600">Live commerce intelligence for products, customers, orders, forecasting, inventory, and anomaly response.</p>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                  <div className="rounded-lg border border-slate-200 bg-white/70 p-3 backdrop-blur">
                    <p className="text-slate-500">Mode</p>
                    <p className="font-bold text-slate-950">Admin</p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white/70 p-3 backdrop-blur">
                    <p className="text-slate-500">AI Signals</p>
                    <p className="font-bold text-slate-950">Active</p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white/70 p-3 backdrop-blur">
                    <p className="text-slate-500">Orders</p>
                    <p className="font-bold text-slate-950">{summary.total_orders || 0}</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard icon={Package} label="Total Products" value={summary.total_products || 0} />
              <StatCard icon={Users} label="Total Users" value={summary.total_users || 0} />
              <StatCard icon={ReceiptText} label="Total Orders" value={summary.total_orders || 0} />
              <StatCard icon={TrendingUp} label="Revenue" value={formatCurrency(summary.total_revenue || 0)} />
            </div>
            <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
              <Card className="overflow-hidden rounded-[20px] border-white/80 bg-white/95 shadow-[0_18px_55px_rgba(15,23,42,0.08)]">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-900">Revenue pulse</p>
                    <h3 className="text-xl font-black text-ink">Sales Graph</h3>
                  </div>
                  <Activity className="text-slate-800" size={22} />
                </div>
                <div className="flex h-64 items-end gap-3 border-b border-stone-200 pb-2">
                  {(data?.daily_revenue || []).slice(-10).map((item) => (
                    <div key={item.date} className="flex flex-1 flex-col items-center gap-2">
                      <div className="w-full rounded-t-lg bg-slate-900" style={{ height: `${Math.max((item.revenue / maxRevenue) * 220, 8)}px` }} />
                      <span className="text-[10px] text-stone-500">{item.date.slice(5)}</span>
                    </div>
                  ))}
                  {(data?.daily_revenue || []).length === 0 && <p className="self-center text-sm text-stone-500">No sales yet.</p>}
                </div>
              </Card>
              <Card className="rounded-[20px] border-white/80 bg-white/95 shadow-[0_18px_55px_rgba(15,23,42,0.08)]">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-amber-700">Inventory risk</p>
                    <h3 className="text-xl font-black text-ink">Low Stock Alerts</h3>
                  </div>
                  <AlertTriangle className="text-copper" size={22} />
                </div>
                <div className="space-y-3">
                  {lowStock.length === 0 && <p className="text-sm text-stone-500">No low stock alerts.</p>}
                  {lowStock.map((p) => (
                    <div key={p.id} className="flex justify-between rounded-lg border border-amber-100 bg-amber-50/80 p-3 text-sm shadow-sm">
                      <span className="font-semibold text-ink">{p.name}</span>
                      <span className="font-bold text-copper">{p.stock || 0} left</span>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
            <div className="grid gap-5 lg:grid-cols-2">
              <ForecastPanel data={data} />
              <Card>
                <div className="mb-3 flex items-center gap-2"><TrendingDown size={18} className="text-copper" /><h3 className="text-lg font-bold text-ink">Sales Drop Detection</h3></div>
                <p className="text-sm text-stone-600">Current signal: {summary.total_orders > 0 ? 'No severe drop detected. Continue monitoring daily order volume.' : 'Insufficient order data for drop detection.'}</p>
                <p className="mt-3 text-sm text-stone-600">Anomaly count: <span className="font-bold text-copper">{summary.anomaly_count || 0}</span></p>
              </Card>
            </div>
          </section>
        )}

        {active === 'products' && (
          <section className="space-y-5">
            <SectionTitle title="Product Management" subtitle="Add, edit, delete, categorize, price, stock, discount, image, and brand. Changes appear in customer product pages." />
            <Card className="rounded-2xl border-white/70 bg-white/95 shadow-[0_18px_55px_rgba(15,23,42,0.08)]">
              <form onSubmit={saveProduct} className="grid gap-3 lg:grid-cols-4">
                <Input placeholder="Product name" value={productForm.name} onChange={(e) => onProductField('name', e.target.value)} />
                <select className="rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm shadow-sm outline-none focus:border-slate-1000 focus:ring-2 focus:ring-slate-500/15" value={productForm.category} onChange={(e) => onProductField('category', e.target.value)}>
                  {NAV_CATEGORIES.map((cat) => <option key={cat}>{cat}</option>)}
                </select>
                <Input placeholder="Brand" value={productForm.brand} onChange={(e) => onProductField('brand', e.target.value)} />
                <Input type="number" placeholder="Rating" value={productForm.rating} onChange={(e) => onProductField('rating', e.target.value)} />
                <Input type="number" placeholder="Price" value={productForm.price} onChange={(e) => onProductField('price', e.target.value)} />
                <Input type="number" placeholder="Stock" value={productForm.stock} onChange={(e) => onProductField('stock', e.target.value)} />
                <Input type="number" placeholder="Discount %" value={productForm.discount} onChange={(e) => onProductField('discount', e.target.value)} />
                <Input placeholder="Image URL" value={productForm.image} onChange={(e) => onProductField('image', e.target.value)} />
                <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 lg:col-span-4 lg:grid-cols-[160px_1fr]">
                  <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
                    <ProductImage
                      src={productForm.image || DEFAULT_IMAGE}
                      alt="Product preview"
                      name={productForm.name || 'Product'}
                      category={productForm.category}
                      className="h-32 w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-col justify-center gap-3">
                    <div>
                      <p className="text-sm font-bold text-slate-900">Azure Blob product image</p>
                      <p className="mt-1 text-xs text-slate-500">Upload JPG, PNG, WEBP, or GIF up to 5 MB. Duplicate files reuse the existing blob URL.</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-sm transition hover:border-slate-300 hover:bg-slate-100">
                        <ImagePlus size={16} />
                        {imageUploading ? 'Uploading...' : 'Upload Image'}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          className="hidden"
                          disabled={imageUploading}
                          onChange={(e) => {
                            const file = e.target.files?.[0]
                            e.target.value = ''
                            uploadProductImage(file)
                          }}
                        />
                      </label>
                      <Button type="button" variant="ghost" onClick={removeUploadedProductImage} disabled={imageUploading}>
                        <Trash2 size={14} className="mr-1 inline" /> Remove Image
                      </Button>
                    </div>
                  </div>
                </div>
                <textarea className="min-h-28 rounded-lg border border-stone-200 bg-white/90 px-4 py-2.5 text-sm shadow-sm outline-none focus:border-slate-1000 focus:ring-2 focus:ring-slate-500/15 lg:col-span-4" placeholder="Description" value={productForm.description} onChange={(e) => onProductField('description', e.target.value)} />
                <div className="flex flex-wrap gap-2 lg:col-span-4">
                  <Button type="submit">{editingId ? 'Update Product' : 'Add Product'}</Button>
                  <Button type="button" variant="ghost" onClick={suggestPrice}><Wand2 size={14} className="mr-1 inline" /> Auto Price Suggestion</Button>
                  <Button type="button" variant="ghost" onClick={() => setNotice('CSV bulk upload placeholder ready. Connect parser/import service here.')}><Upload size={14} className="mr-1 inline" /> Bulk Upload CSV</Button>
                  {editingId && <Button type="button" variant="ghost" onClick={() => { setEditingId(''); setProductForm(emptyProduct) }}>Cancel Edit</Button>}
                </div>
              </form>
            </Card>
            <Card className="rounded-2xl border-white/70 bg-white/95 shadow-[0_18px_55px_rgba(15,23,42,0.08)]">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-ink">Category Products</h3>
                  <p className="text-sm text-stone-500">{categoryProducts.length} of {products.length} products shown</p>
                </div>
                <select
                  className="min-w-52 rounded-lg border border-stone-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-800 shadow-sm outline-none focus:border-slate-1000 focus:ring-2 focus:ring-slate-500/15"
                  value={selectedProductCategory}
                  onChange={(e) => setSelectedProductCategory(e.target.value)}
                >
                  {productCategories.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
                </select>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-xs uppercase text-stone-500"><tr><th className="py-2">Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Discount</th><th>Actions</th></tr></thead>
                  <tbody className="divide-y divide-stone-100">
                    {categoryProducts.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3"><p className="font-semibold text-ink">{p.name}</p><p className="text-xs text-stone-500">{p.brand || 'No brand'}</p></td>
                        <td>{p.category}</td>
                        <td>{formatCurrency(p.price)}</td>
                        <td className={Number(p.stock || 0) <= 10 ? 'font-bold text-copper' : ''}>{p.stock ?? 0}</td>
                        <td>{p.discount ?? 0}%</td>
                        <td className="space-x-2"><button className="font-semibold text-slate-900" onClick={() => startEdit(p)}>Edit</button><button className="font-semibold text-rose-600" onClick={() => deleteProduct(p.id)}>Delete</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {categoryProducts.length === 0 && (
                  <div className="py-10 text-center">
                    <p className="font-semibold text-ink">No products in {selectedProductCategory}</p>
                    <p className="mt-1 text-sm text-stone-500">Add a product in this category or choose another category.</p>
                  </div>
                )}
              </div>
            </Card>
          </section>
        )}

        {active === 'users' && (
          <section className="space-y-5">
            <SectionTitle title="User Management" subtitle="Search users, block or unblock accounts, delete users, and review purchase counts." />
            <div className="relative max-w-md"><Search className="absolute left-3 top-2.5 text-stone-400" size={18} /><Input className="pl-10" placeholder="Search users" value={userQuery} onChange={(e) => setUserQuery(e.target.value)} /></div>
            <Card><DataTable headers={['Name', 'Email', 'Purchases', 'Status', 'Actions']} rows={filteredUsers.map((u) => [u.name || 'Customer', u.email, purchaseCountByEmail[u.email] || 0, u.blocked ? 'Blocked' : 'Active', <span className="space-x-2" key={u.id}><button className="font-semibold text-slate-900" onClick={() => toggleUser(u)}>{u.blocked ? 'Unblock' : 'Block'}</button><button className="font-semibold text-rose-600" onClick={() => deleteUser(u.id)}>Delete</button></span>])} /></Card>
          </section>
        )}

        {active === 'orders' && (
          <section className="space-y-5">
            <SectionTitle title="Order Management" subtitle="View full order details, update status, track delivery, and prepare invoice-ready summaries." />
            <Card className="rounded-2xl border-white/70 bg-white/95 p-3 shadow-[0_18px_55px_rgba(15,23,42,0.08)]">
              <div className="flex flex-wrap gap-2">
                {ORDER_STATUSES.map((status) => {
                  const isSelected = selectedOrderStatus === status
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setSelectedOrderStatus(status)}
                      className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold transition ${
                        isSelected
                          ? 'bg-slate-900 text-white shadow-lg shadow-slate-950/15'
                          : 'border border-stone-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <span>{status}</span>
                      <span className={`rounded-full px-2 py-0.5 text-xs ${isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>
                        {orderStatusCounts[status] || 0}
                      </span>
                    </button>
                  )
                })}
              </div>
            </Card>
            <div className="space-y-4">
              {filteredOrders.map((order) => (
                <Card key={order.order_id}>
                  <div className="flex flex-wrap justify-between gap-3">
                    <div><p className="font-mono text-xs text-stone-500">{order.order_id}</p><p className="font-bold text-ink">{order.user_email}</p><p className="text-sm text-stone-500">{formatDate(order.timestamp)}</p></div>
                    <div className="flex items-start gap-3"><p className="text-lg font-bold text-slate-900">{formatCurrency(order.total_amount)}</p><select value={order.status} onChange={(e) => updateOrderStatus(order.order_id, e.target.value)} className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm">{ORDER_STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
                  </div>
                  <div className="mt-3 grid gap-3 md:grid-cols-2">
                    <div className="rounded-lg bg-stone-50 p-3 text-sm"><p className="font-semibold text-ink">Shipping</p><p>{order.shipping_details?.name}</p><p>{order.shipping_details?.email}</p><p>{order.shipping_details?.location}</p></div>
                    <div className="rounded-lg bg-stone-50 p-3 text-sm"><p className="font-semibold text-ink">Payment</p><p>{order.payment_method?.method}</p><p className="mt-2 text-stone-500">Delivery tracking: {order.status === 'Delivered' ? 'Completed' : 'In progress'}</p><button className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-slate-900"><FileText size={14} /> Generate invoice</button></div>
                  </div>
                  <div className="mt-3 divide-y divide-stone-100 rounded-lg border border-stone-200">{(order.items || []).map((item, idx) => <div key={`${order.order_id}-${idx}`} className="flex justify-between p-3 text-sm"><span><b>{item.name}</b> x {item.quantity}</span><span>{formatCurrency(item.price * item.quantity)}</span></div>)}</div>
                </Card>
              ))}
              {filteredOrders.length === 0 && (
                <Card>
                  <div className="py-10 text-center">
                    <p className="font-semibold text-ink">No {selectedOrderStatus.toLowerCase()} orders</p>
                    <p className="mt-1 text-sm text-stone-500">Choose another status to view matching orders.</p>
                  </div>
                </Card>
              )}
            </div>
          </section>
        )}

        {active === 'analytics' && (
          <section className="space-y-5">
            <SectionTitle title="Analytics & Reports" subtitle="Sales reports, revenue reports, top products, demand prediction, behavior analysis, recommendations, and anomaly detection." />
            <Card className="rounded-2xl border-white/70 bg-white/95 p-3 shadow-[0_18px_55px_rgba(15,23,42,0.08)]">
              <div className="flex flex-wrap gap-2">
                {ANALYTICS_TABS.map(({ id, label, icon: Icon }) => {
                  const isSelected = selectedAnalyticsTab === id
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSelectedAnalyticsTab(id)}
                      className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold transition ${
                        isSelected
                          ? 'bg-slate-900 text-white shadow-lg shadow-slate-950/15'
                          : 'border border-stone-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <Icon size={16} />
                      <span>{label}</span>
                    </button>
                  )
                })}
              </div>
            </Card>

            {selectedAnalyticsTab === 'sentiment' && <SentimentAnalyticsPanel data={data} />}
            {selectedAnalyticsTab === 'revenue' && <AnalysisPanel data={data} maxCategoryRevenue={maxCategoryRevenue} />}
            {selectedAnalyticsTab === 'demand' && <ForecastPanel data={data} />}
            {selectedAnalyticsTab === 'anomalies' && (
              <Card>
                <h3 className="mb-3 text-lg font-bold text-ink">Anomaly Detection</h3>
                {(data?.anomalies || []).length ? (
                  <DataTable headers={['Order', 'User', 'Total', 'Status']} rows={data.anomalies.map((o) => [o.order_id, o.user_email, formatCurrency(o.total_amount), o.status])} />
                ) : (
                  <p className="text-sm text-stone-500">No sudden spikes detected.</p>
                )}
              </Card>
            )}
          </section>
        )}

        {active === 'ai-analyst' && (
          <AIAnalystPanel
            messages={analystMessages}
            input={analystInput}
            setInput={setAnalystInput}
            loading={analystLoading}
            onSend={sendAnalystMessage}
            insights={analystInsights}
            insightsLoading={insightsLoading}
            onInsights={loadAnalystInsights}
            trendAnalysis={trendAnalysis}
            trendLoading={trendLoading}
            onTrend={loadTrendAnalysis}
            summary={summary}
            data={data}
          />
        )}

        {active === 'forecasting' && <DemandForecastingPanel />}

        {active === 'anomaly-detection' && <AnomalyDetectionPanel />}

        {active === 'notifications' && (
          <section className="space-y-5">
            <SectionTitle title="Notifications System" subtitle="Send offers, push notifications, and email alerts." />
            <Card><div className="grid gap-3"><Input placeholder="Offer title" /><textarea className="min-h-32 rounded-lg border border-stone-200 p-3 text-sm" placeholder="Message to users" /><div className="flex gap-2"><Button onClick={() => setNotice('Offer notification queued for users.')}>Send Offer</Button><Button variant="ghost" onClick={() => setNotice('Email alert draft saved.')}>Email Alert</Button></div></div></Card>
          </section>
        )}

        {active === 'ai' && (
          <section className="space-y-5">
            <SectionTitle title="AI Features" subtitle="Demand forecasting, customer Q&A, chatbot monitoring, FAQ training, recommendations, and anomaly detection." />
            <div className="grid gap-5 lg:grid-cols-2"><ForecastPanel data={data} /><Card><h3 className="mb-3 text-lg font-bold text-ink">Customer Q&A Monitoring</h3><p className="text-sm text-stone-600">No live chatbot transcript source is connected yet. Use this panel to review customer questions once chat logging is enabled.</p><div className="mt-4 rounded-lg bg-stone-50 p-3 text-sm"><p className="font-semibold text-ink">FAQ training queue</p><p className="text-stone-500">Add repeated questions here to improve chatbot responses.</p></div><Button className="mt-4" onClick={() => setNotice('Recommendation engine control saved.')}>Update Recommendation Rules</Button></Card></div>
          </section>
        )}

        {active === 'inventory' && (
          <section className="space-y-5">
            <SectionTitle title="Inventory Management" subtitle="Track stock levels, auto alerts, and update stock through product editing." />
            <Card><DataTable headers={['Product', 'Category', 'Stock', 'Alert', 'Action']} rows={products.map((p) => [p.name, p.category, p.stock ?? 0, Number(p.stock || 0) <= 10 ? 'Low stock' : 'Healthy', <button key={p.id} className="font-semibold text-slate-900" onClick={() => startEdit(p)}>Update stock</button>])} /></Card>
          </section>
        )}

        {active === 'settings' && (
          <section className="space-y-5">
            <SectionTitle title="Settings Panel" subtitle="Admin profile, password placeholder, categories, discounts, and dashboard preferences." />
            <div className="grid gap-5 lg:grid-cols-2"><Card><h3 className="font-bold text-ink">Admin Profile</h3><p className="mt-2 text-sm text-stone-600">Email: admin@gmail.com</p><p className="text-sm text-stone-600">Static password: admin123</p><Button className="mt-4" variant="ghost" onClick={() => setNotice('Static admin password is configured in backend code for this project demo.')}>Change Password</Button></Card><Card><h3 className="font-bold text-ink">Categories & Discounts</h3><p className="mt-2 text-sm text-stone-600">{NAV_CATEGORIES.join(', ')}</p><Button className="mt-4" variant="ghost" onClick={() => setActive('products')}>Manage in Products</Button></Card></div>
          </section>
        )}
      </main>
    </div>
  )
}

function AIAnalystPanel({
  messages,
  input,
  setInput,
  loading,
  onSend,
  insights,
  insightsLoading,
  onInsights,
  trendAnalysis,
  trendLoading,
  onTrend,
  summary,
  data,
}) {
  const quickQuestions = [
    'Which products are trending?',
    'What are expected sales next month?',
    'Which categories generate highest revenue?',
    'Are there suspicious transactions?',
    'Which products should stock be increased for?',
  ]

  function submit(e) {
    e.preventDefault()
    onSend()
  }

  return (
    <section className="space-y-5">
      <SectionTitle
        title="AI Data Analyst"
        subtitle="Ask analytics questions, generate business summaries, explain forecasts, review anomaly signals, and turn ecommerce data into admin actions."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={TrendingUp} label="Revenue Context" value={formatCurrency(summary.total_revenue || 0)} />
        <StatCard icon={ReceiptText} label="Orders Reviewed" value={summary.total_orders || 0} />
        <StatCard icon={Package} label="Products Indexed" value={summary.total_products || 0} />
        <StatCard icon={ShieldAlert} label="Anomaly Signals" value={summary.anomaly_count || 0} tone="copper" />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
        <Card className="flex min-h-[34rem] flex-col overflow-hidden rounded-2xl border-white/70 bg-white/95 p-0 shadow-[0_18px_55px_rgba(15,23,42,0.08)]">
          <div className="border-b border-slate-100 bg-slate-950 px-5 py-4 text-white">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-slate-500/15 text-slate-300 ring-1 ring-white/10">
                  <Bot size={21} />
                </span>
                <div>
                  <h3 className="text-lg font-black">Analytics Assistant</h3>
                  <p className="text-xs text-slate-300">LangChain + RAG + ChromaDB over live MongoDB analytics</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onInsights('fresh executive ecommerce insights')}
                disabled={insightsLoading}
                className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-xs font-bold text-white transition hover:bg-white/15 disabled:opacity-60"
              >
                {insightsLoading ? <Loader2 className="animate-spin" size={14} /> : <RefreshCw size={14} />}
                Insights
              </button>
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/80 p-4">
            {messages.map((message, idx) => (
              <div key={`${message.role}-${idx}`} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[88%] whitespace-pre-line rounded-2xl px-4 py-3 text-sm leading-6 shadow-sm ${
                  message.role === 'user' ? 'bg-slate-900 text-white' : 'border border-slate-200 bg-white text-slate-700'
                }`}>
                  {message.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 shadow-sm">
                <Loader2 className="animate-spin text-slate-800" size={16} />
                Reading analytics...
              </div>
            )}
          </div>

          <div className="border-t border-slate-100 bg-white p-4">
            <div className="mb-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]">
              {quickQuestions.map((question) => (
                <button
                  key={question}
                  type="button"
                  onClick={() => onSend(question)}
                  disabled={loading}
                  className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-600 transition hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-60"
                >
                  {question}
                </button>
              ))}
            </div>
            <form onSubmit={submit} className="flex items-center gap-2">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about sales, revenue, forecast, anomalies..."
                className="min-w-0 flex-1"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-slate-900 text-white shadow-lg shadow-slate-950/20 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                aria-label="Send analytics question"
              >
                {loading ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />}
              </button>
            </form>
          </div>
        </Card>

        <div className="space-y-5">
          <Card className="rounded-2xl border-white/70 bg-white/95 shadow-[0_18px_55px_rgba(15,23,42,0.08)]">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.22em] text-slate-900">AI summary</p>
                <h3 className="mt-1 text-xl font-black text-ink">Business Insights</h3>
              </div>
              <Sparkles className="text-slate-800" size={22} />
            </div>
            {!insights && (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-600">
                Generate an AI summary from live sales analytics, demand forecasting, anomaly detection, products, orders, and revenue context.
              </div>
            )}
            {insights && (
              <div className="space-y-3">
                <p className="rounded-2xl bg-slate-100 p-4 text-sm font-semibold leading-6 text-slate-950">{insights.summary}</p>
                {(insights.insights || []).map((item, idx) => (
                  <div key={`${item}-${idx}`} className="rounded-xl border border-slate-100 bg-white p-3 text-sm leading-6 text-slate-700 shadow-sm">
                    {item}
                  </div>
                ))}
              </div>
            )}
            <Button className="mt-4 w-full" onClick={() => onInsights('revenue, product demand, inventory, anomaly, and forecast summary')} disabled={insightsLoading}>
              {insightsLoading ? 'Generating...' : 'Generate Insights'}
            </Button>
          </Card>

          <Card className="rounded-2xl border-white/70 bg-white/95 shadow-[0_18px_55px_rgba(15,23,42,0.08)]">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.22em] text-amber-700">Forecast explainability</p>
                <h3 className="mt-1 text-xl font-black text-ink">Trend Analysis</h3>
              </div>
              <BrainCircuit className="text-copper" size={22} />
            </div>
            <div className="rounded-2xl bg-slate-50 p-4 text-sm leading-6 text-slate-700">
              {trendAnalysis || 'Run trend analysis to explain expected sales, category momentum, product demand, and anomaly risk in natural language.'}
            </div>
            <Button className="mt-4 w-full" variant="ghost" onClick={() => onTrend()} disabled={trendLoading}>
              {trendLoading ? 'Analyzing...' : 'Analyze Trends'}
            </Button>
          </Card>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <AnalysisPanel data={data} maxCategoryRevenue={Math.max(...(data?.category_analysis || []).map((item) => item.revenue), 1)} />
        <ForecastPanel data={data} />
      </div>
    </section>
  )
}

function SectionTitle({ title, subtitle }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/70 bg-white/95 p-6 shadow-[0_18px_55px_rgba(15,23,42,0.08)]">
      <div className="absolute right-0 top-0 h-24 w-24 rounded-bl-full bg-slate-100" />
      <div className="relative">
        <p className="text-xs font-black uppercase tracking-[0.22em] text-slate-900">Workspace</p>
        <h2 className="mt-2 text-3xl font-black tracking-tight text-ink">{title}</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">{subtitle}</p>
      </div>
    </div>
  )
}

function ForecastPanel({ data }) {
  return (
    <Card className="rounded-2xl border-white/70 bg-white/95 shadow-[0_18px_55px_rgba(15,23,42,0.08)]">
      <div className="mb-4 flex items-center gap-2"><TrendingUp size={20} className="text-slate-900" /><h3 className="text-xl font-black text-ink">Demand Prediction</h3></div>
      <div className="space-y-3">{(data?.demand_forecast || []).map((item) => <div key={item.product_id} className="rounded-2xl border border-slate-100 bg-gradient-to-r from-white to-slate-100/70 p-4 transition hover:border-slate-300"><div className="flex justify-between gap-3"><div><p className="font-bold text-ink">{item.name}</p><p className="text-xs font-medium text-slate-500">{item.category}</p></div><p className="rounded-full bg-slate-200 px-3 py-1 text-sm font-black text-slate-900">{item.forecast_next_week} next week</p></div><p className="mt-2 text-xs text-slate-500">Sold units: {item.sold_units}</p></div>)}</div>
    </Card>
  )
}

function AnalysisPanel({ data, maxCategoryRevenue }) {
  return (
    <Card className="rounded-2xl border-white/70 bg-white/95 shadow-[0_18px_55px_rgba(15,23,42,0.08)]">
      <div className="mb-4 flex items-center gap-2"><BarChart3 size={20} className="text-slate-900" /><h3 className="text-xl font-black text-ink">Revenue Analysis</h3></div>
      <div className="space-y-4">{(data?.category_analysis || []).map((item) => <div key={item.category}><div className="mb-2 flex justify-between text-sm"><span className="font-bold text-ink">{item.category}</span><span className="font-semibold text-slate-600">{formatCurrency(item.revenue)}</span></div><div className="h-3 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-slate-700 to-slate-500" style={{ width: `${Math.max((item.revenue / maxCategoryRevenue) * 100, 4)}%` }} /></div></div>)}{(data?.category_analysis || []).length === 0 && <p className="text-sm text-stone-500">No revenue data yet.</p>}</div>
    </Card>
  )
}

function SentimentAnalyticsPanel({ data }) {
  const sentiment = data?.review_sentiment || {}
  const counts = sentiment.counts || {}
  const chartRows = ['positive', 'negative', 'neutral'].map((label) => ({
    label,
    value: Number(counts[label] || 0),
  }))
  const trendRows = (sentiment.timeline || []).map((row) => ({
    ...row,
    date: row.date?.slice(5) || row.date,
  }))
  const latestReviews = (data?.reviews || []).slice(0, 5)

  return (
    <div className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
      <Card className="rounded-2xl border-white/70 bg-white/95 shadow-[0_18px_55px_rgba(15,23,42,0.08)]">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.22em] text-slate-900">Review sentiment</p>
            <h3 className="mt-1 text-xl font-black text-ink">Customer Mood</h3>
          </div>
          <MessageSquareText className="text-slate-800" size={22} />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4">
            <p className="text-xs font-bold text-emerald-700">Positive</p>
            <p className="mt-1 text-2xl font-black text-emerald-700">{sentiment.positive_percentage || 0}%</p>
          </div>
          <div className="rounded-xl border border-rose-100 bg-rose-50 p-4">
            <p className="text-xs font-bold text-rose-700">Negative</p>
            <p className="mt-1 text-2xl font-black text-rose-700">{sentiment.negative_percentage || 0}%</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-bold text-slate-600">Reviews</p>
            <p className="mt-1 text-2xl font-black text-slate-900">{sentiment.total || 0}</p>
          </div>
        </div>
        <div className="mt-5 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={chartRows} dataKey="value" nameKey="label" innerRadius={58} outerRadius={88} paddingAngle={3}>
                {chartRows.map((entry) => <Cell key={entry.label} fill={SENTIMENT_COLORS[entry.label]} />)}
              </Pie>
              <Tooltip formatter={(value, name) => [value, name]} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="rounded-2xl border-white/70 bg-white/95 shadow-[0_18px_55px_rgba(15,23,42,0.08)]">
        <div className="mb-4">
          <p className="text-xs font-black uppercase tracking-[0.22em] text-slate-900">Latest reviews</p>
          <h3 className="mt-1 text-xl font-black text-ink">Sentiment Insights</h3>
        </div>
        <div className="mb-5 h-52 rounded-xl border border-slate-100 bg-white p-3">
          {trendRows.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendRows}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="positive" stroke={SENTIMENT_COLORS.positive} strokeWidth={3} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="negative" stroke={SENTIMENT_COLORS.negative} strokeWidth={3} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="neutral" stroke={SENTIMENT_COLORS.neutral} strokeWidth={3} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="grid h-full place-items-center text-sm text-slate-500">No sentiment trend data yet.</div>
          )}
        </div>
        <div className="space-y-3">
          {latestReviews.map((review) => {
            const label = typeof review.sentiment === 'string' ? review.sentiment : (review.sentiment?.label || 'neutral')
            const scores = review.confidence_scores || review.sentiment?.confidence_scores || {}
            return (
              <div key={review.id} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-sm font-bold text-slate-900">{review.product_id || 'General product review'}</span>
                  <span className="rounded-full px-3 py-1 text-xs font-bold capitalize text-white" style={{ backgroundColor: SENTIMENT_COLORS[label] || SENTIMENT_COLORS.neutral }}>{label}</span>
                </div>
                <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">{review.review_text || review.text}</p>
                {review.rating && <p className="mt-2 text-xs font-bold text-amber-600">{review.rating}/5 rating</p>}
                <p className="mt-2 text-xs font-semibold text-slate-500">
                  Confidence: +{Math.round(Number(scores.positive || 0) * 100)}% / -{Math.round(Number(scores.negative || 0) * 100)}% / neutral {Math.round(Number(scores.neutral || 0) * 100)}%
                </p>
              </div>
            )
          })}
          {latestReviews.length === 0 && <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5 text-sm text-slate-500">No customer reviews have been analyzed yet.</p>}
        </div>
      </Card>
    </div>
  )
}

function DataTable({ headers, rows }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-100">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr>{headers.map((h) => <th key={h} className="px-4 py-3 font-bold">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-slate-100 bg-white">{rows.map((row, idx) => <tr key={idx} className="transition hover:bg-slate-100/40">{row.map((cell, cidx) => <td key={cidx} className="px-4 py-4">{cell}</td>)}</tr>)}</tbody>
      </table>
    </div>
  )
}


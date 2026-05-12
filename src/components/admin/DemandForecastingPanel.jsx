import { useEffect, useMemo, useState } from 'react'
import { Area, AreaChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { BarChart3, BrainCircuit, PackageSearch, RefreshCw, TrendingUp, WalletCards } from 'lucide-react'
import api from '../../services/api.js'
import Card from '../ui/Card.jsx'
import Button from '../ui/Button.jsx'
import Skeleton from '../loaders/Skeleton.jsx'
import { formatCurrency } from '../../utils/formatters.js'

function ForecastStat({ icon: Icon, label, value }) {
  return (
    <Card className="relative overflow-hidden border-white/80 bg-white/95 p-5 shadow-[0_18px_50px_rgba(15,23,42,0.08)]">
      <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-slate-100" />
      <div className="relative flex items-center justify-between">
        <p className="text-sm font-bold text-slate-500">{label}</p>
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-slate-900 text-white shadow-lg shadow-slate-950/20">
          <Icon size={20} />
        </span>
      </div>
      <p className="relative mt-4 text-2xl font-extrabold text-ink">{value}</p>
    </Card>
  )
}

function formatChartData(items = [], keyName = 'predicted') {
  return items.map((item) => ({
    date: item.date?.slice(5) || item.date,
    predicted: Number(item[keyName] || item.predicted || 0),
    lower: Number(item.lower || 0),
    upper: Number(item.upper || 0),
  }))
}

export default function DemandForecastingPanel() {
  const [forecast, setForecast] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  async function loadForecast() {
    setError('')
    const res = await api.get('/admin/forecasting')
    setForecast(res.data)
  }

  useEffect(() => {
    let mounted = true
    setLoading(true)
    loadForecast()
      .catch((err) => {
        if (mounted) setError(err?.response?.data?.detail || 'Failed to load demand forecast')
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [])

  async function refreshForecast() {
    if (refreshing) return
    setRefreshing(true)
    setError('')
    try {
      const res = await api.post('/admin/forecasting/refresh')
      setForecast(res.data)
    } catch (err) {
      setError(err?.response?.data?.detail || 'Failed to refresh Prophet forecast')
    } finally {
      setRefreshing(false)
    }
  }

  const sales7 = useMemo(() => formatChartData(forecast?.next_7_days_sales), [forecast])
  const sales30 = useMemo(() => formatChartData(forecast?.next_30_days_sales), [forecast])
  const revenue30 = useMemo(() => formatChartData(forecast?.next_30_days_revenue), [forecast])

  if (loading) {
    return <div className="space-y-5"><Skeleton className="h-32" /><Skeleton className="h-[520px]" /></div>
  }

  if (error && !forecast) {
    return <Card className="border-rose-200 bg-rose-50 text-rose-700">{error}</Card>
  }

  const summary = forecast?.summary || {}

  return (
    <section className="space-y-6">
      <div className="relative overflow-hidden rounded-[28px] bg-slate-900 p-7 text-white shadow-[0_24px_70px_rgba(15,23,42,0.22)]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_10%,rgba(255,255,255,0.24),transparent_24rem),linear-gradient(160deg,#1068f5_0%,#2f8cff_58%,#4da2ff_100%)]" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.22em] text-white/75">Prophet ML Model</p>
            <h2 className="mt-2 text-4xl font-extrabold">Demand Forecasting</h2>
            <p className="mt-3 max-w-2xl text-white/85">
              Forecast sales units, revenue, and product demand from MongoDB order history using Prophet weekly and monthly seasonality.
            </p>
          </div>
          <Button type="button" onClick={refreshForecast} disabled={refreshing} className="bg-white text-slate-900 hover:bg-slate-100">
            <RefreshCw size={16} className={`mr-2 inline ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Retraining...' : 'Refresh Forecast'}
          </Button>
        </div>
      </div>

      {error && <Card className="border-rose-200 bg-rose-50 text-sm font-semibold text-rose-700">{error}</Card>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <ForecastStat icon={TrendingUp} label="Next 7 Days Sales" value={`${summary.predicted_units_7_days || 0} units`} />
        <ForecastStat icon={BarChart3} label="Next 30 Days Sales" value={`${summary.predicted_units_30_days || 0} units`} />
        <ForecastStat icon={WalletCards} label="30 Day Revenue" value={formatCurrency(summary.predicted_revenue_30_days || 0)} />
        <ForecastStat icon={PackageSearch} label="Top Product" value={summary.top_product || 'Not available'} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
        <Card className="border-white/80 bg-white/95 p-5 shadow-[0_18px_55px_rgba(15,23,42,0.08)]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-800">Next 30 days</p>
              <h3 className="text-xl font-extrabold text-ink">Sales Forecast</h3>
            </div>
          </div>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={sales30}>
                <CartesianGrid strokeDasharray="3 3" stroke="#dbeafe" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area type="monotone" dataKey="upper" stroke="none" fill="#dbeafe" />
                <Area type="monotone" dataKey="predicted" stroke="#334155" fill="#64748b" fillOpacity={0.22} strokeWidth={3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="border-white/80 bg-white/95 p-5 shadow-[0_18px_55px_rgba(15,23,42,0.08)]">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-800">Next 7 days</p>
          <h3 className="mb-4 text-xl font-extrabold text-ink">Short-Term Demand</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={sales7}>
                <CartesianGrid strokeDasharray="3 3" stroke="#dbeafe" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="predicted" stroke="#334155" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_0.8fr]">
        <Card className="border-white/80 bg-white/95 p-5 shadow-[0_18px_55px_rgba(15,23,42,0.08)]">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-800">Revenue prediction</p>
          <h3 className="mb-4 text-xl font-extrabold text-ink">Predicted Revenue Trend</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenue30}>
                <CartesianGrid strokeDasharray="3 3" stroke="#dbeafe" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(value) => formatCurrency(value)} />
                <Area type="monotone" dataKey="predicted" stroke="#475569" fill="#94a3b8" fillOpacity={0.24} strokeWidth={3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="border-white/80 bg-white/95 p-5 shadow-[0_18px_55px_rgba(15,23,42,0.08)]">
          <div className="mb-4 flex items-center gap-2">
            <BrainCircuit className="text-slate-800" size={22} />
            <h3 className="text-xl font-extrabold text-ink">AI Business Insights</h3>
          </div>
          <div className="space-y-3">
            {(forecast?.ai_insights || []).map((insight) => (
              <div key={insight} className="rounded-lg border border-slate-200 bg-slate-100/70 p-3 text-sm font-medium text-slate-700">
                {insight}
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-slate-500">
            Trained on {forecast?.training_points || 0} daily points from {forecast?.order_count || 0} orders.
          </p>
        </Card>
      </div>

      <Card className="border-white/80 bg-white/95 p-5 shadow-[0_18px_55px_rgba(15,23,42,0.08)]">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-800">Product demand trends</p>
        <h3 className="mb-4 text-xl font-extrabold text-ink">Top Forecast Inputs</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase text-slate-500">
              <tr><th className="py-2">Product</th><th>Category</th><th>Units Sold</th><th>Historical Revenue</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(forecast?.product_demand_trends || []).map((item) => (
                <tr key={item.product_id}>
                  <td className="py-3 font-semibold text-ink">{item.name}</td>
                  <td>{item.category}</td>
                  <td>{item.units_sold}</td>
                  <td>{formatCurrency(item.revenue || 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </section>
  )
}

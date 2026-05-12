import { useEffect, useMemo, useState } from 'react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AlertTriangle, BrainCircuit, RefreshCw, ShieldAlert, Siren, WalletCards } from 'lucide-react'
import api from '../../services/api.js'
import Button from '../ui/Button.jsx'
import Card from '../ui/Card.jsx'
import Skeleton from '../loaders/Skeleton.jsx'
import { formatCurrency } from '../../utils/formatters.js'

function RiskStat({ icon: Icon, label, value, tone = 'slate' }) {
  const toneClass = tone === 'rose' ? 'bg-rose-600 shadow-rose-600/20' : tone === 'amber' ? 'bg-amber-500 shadow-amber-500/20' : 'bg-slate-900 shadow-slate-950/20'

  return (
    <Card className="relative overflow-hidden border-white/80 bg-white/95 p-5 shadow-[0_18px_50px_rgba(15,23,42,0.08)]">
      <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-slate-100" />
      <div className="relative flex items-center justify-between">
        <p className="text-sm font-bold text-slate-500">{label}</p>
        <span className={`grid h-11 w-11 place-items-center rounded-xl text-white shadow-lg ${toneClass}`}>
          <Icon size={20} />
        </span>
      </div>
      <p className="relative mt-4 text-2xl font-extrabold text-ink">{value}</p>
    </Card>
  )
}

function riskBadge(level) {
  if (level === 'High') return 'bg-rose-100 text-rose-700 ring-rose-200'
  if (level === 'Medium') return 'bg-amber-100 text-amber-800 ring-amber-200'
  return 'bg-slate-200 text-slate-800 ring-slate-300'
}

export default function AnomalyDetectionPanel() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  async function loadData() {
    setError('')
    const res = await api.get('/admin/anomaly-detection')
    setData(res.data)
  }

  useEffect(() => {
    let mounted = true
    setLoading(true)
    loadData()
      .catch((err) => {
        if (mounted) setError(err?.response?.data?.detail || 'Failed to load anomaly detection')
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [])

  async function retrainModel() {
    if (refreshing) return
    setRefreshing(true)
    setError('')
    try {
      const res = await api.post('/admin/anomaly-detection/retrain')
      setData(res.data)
    } catch (err) {
      setError(err?.response?.data?.detail || 'Failed to retrain anomaly model')
    } finally {
      setRefreshing(false)
    }
  }

  const trendRows = useMemo(
    () => (data?.anomaly_trends || []).map((row) => ({ ...row, date: row.date?.slice(5) || row.date })),
    [data],
  )

  const suspiciousOrders = data?.suspicious_orders || []
  const summary = data?.summary || {}

  if (loading) {
    return <div className="space-y-5"><Skeleton className="h-32" /><Skeleton className="h-[520px]" /></div>
  }

  if (error && !data) {
    return <Card className="border-rose-200 bg-rose-50 text-rose-700">{error}</Card>
  }

  return (
    <section className="space-y-6">
      <div className="relative overflow-hidden rounded-[28px] bg-slate-950 p-7 text-white shadow-[0_24px_70px_rgba(15,23,42,0.24)]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_78%_18%,rgba(148,163,184,0.26),transparent_24rem),radial-gradient(circle_at_15%_95%,rgba(244,63,94,0.18),transparent_20rem)]" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.22em] text-slate-300">Isolation Forest ML Model</p>
            <h2 className="mt-2 text-4xl font-extrabold">Anomaly Detection</h2>
            <p className="mt-3 max-w-2xl text-slate-300">
              Detect suspicious ecommerce orders using engineered MongoDB order features, risk scoring, and Isolation Forest predictions.
            </p>
          </div>
          <Button type="button" onClick={retrainModel} disabled={refreshing} className="bg-white text-slate-900 hover:bg-slate-100">
            <RefreshCw size={16} className={`mr-2 inline ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Retraining...' : 'Refresh Detection Model'}
          </Button>
        </div>
      </div>

      {error && <Card className="border-rose-200 bg-rose-50 text-sm font-semibold text-rose-700">{error}</Card>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <RiskStat icon={BrainCircuit} label="Orders Scored" value={summary.total_orders_scored || 0} />
        <RiskStat icon={ShieldAlert} label="Suspicious Orders" value={summary.suspicious_orders || 0} tone="amber" />
        <RiskStat icon={Siren} label="High-Risk Transactions" value={summary.high_risk_transactions || 0} tone="rose" />
        <RiskStat icon={WalletCards} label="Highest Risk Score" value={`${summary.highest_risk_score || 0}/100`} tone="rose" />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
        <Card className="border-white/80 bg-white/95 p-5 shadow-[0_18px_55px_rgba(15,23,42,0.08)]">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-800">Last 30 days</p>
          <h3 className="mb-4 text-xl font-extrabold text-ink">Anomaly Trend</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendRows}>
                <CartesianGrid strokeDasharray="3 3" stroke="#dbeafe" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area type="monotone" dataKey="orders" stroke="#334155" fill="#64748b" fillOpacity={0.16} strokeWidth={2} />
                <Area type="monotone" dataKey="anomalies" stroke="#e11d48" fill="#fb7185" fillOpacity={0.28} strokeWidth={3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="border-white/80 bg-white/95 p-5 shadow-[0_18px_55px_rgba(15,23,42,0.08)]">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-800">Risk score</p>
          <h3 className="mb-4 text-xl font-extrabold text-ink">Average Daily Risk</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trendRows}>
                <CartesianGrid strokeDasharray="3 3" stroke="#dbeafe" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="average_risk" fill="#334155" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_0.85fr]">
        <Card className="border-white/80 bg-white/95 p-5 shadow-[0_18px_55px_rgba(15,23,42,0.08)]">
          <div className="mb-4 flex items-center gap-2">
            <AlertTriangle className="text-rose-600" size={22} />
            <h3 className="text-xl font-extrabold text-ink">Fraud Alerts</h3>
          </div>
          <div className="space-y-3">
            {(data?.fraud_alerts || []).map((alert) => (
              <div key={alert} className="rounded-lg border border-rose-100 bg-rose-50/75 p-3 text-sm font-medium text-slate-700">
                {alert}
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-slate-500">
            Model trained on {data?.training_rows || 0} orders. Last trained: {data?.model_trained_at ? new Date(data.model_trained_at).toLocaleString() : 'Not available'}.
          </p>
        </Card>

        <Card className="border-white/80 bg-white/95 p-5 shadow-[0_18px_55px_rgba(15,23,42,0.08)]">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-800">Suspicious activity</p>
          <h3 className="mb-4 text-xl font-extrabold text-ink">High-Risk Transactions</h3>
          <div className="space-y-3">
            {(data?.high_risk_transactions || []).slice(0, 6).map((order) => (
              <div key={order.order_id} className="rounded-lg border border-rose-100 bg-white p-3 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-mono text-xs text-slate-500">{order.order_id}</p>
                    <p className="truncate text-sm font-bold text-ink">{order.user_email}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${riskBadge(order.risk_level)}`}>{order.risk_level}</span>
                </div>
                <div className="mt-2 flex justify-between text-sm">
                  <span>{formatCurrency(order.total_amount)}</span>
                  <span className="font-bold text-rose-600">{order.anomaly_score}/100</span>
                </div>
              </div>
            ))}
            {(data?.high_risk_transactions || []).length === 0 && <p className="text-sm text-slate-500">No high-risk transactions detected.</p>}
          </div>
        </Card>
      </div>

      <Card className="border-white/80 bg-white/95 p-5 shadow-[0_18px_55px_rgba(15,23,42,0.08)]">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-800">Suspicious orders</p>
        <h3 className="mb-4 text-xl font-extrabold text-ink">Isolation Forest Results</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2">Order</th>
                <th>User</th>
                <th>Total</th>
                <th>Qty</th>
                <th>Hour</th>
                <th>Status</th>
                <th>Risk</th>
                <th>Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {suspiciousOrders.map((order) => (
                <tr key={order.order_id}>
                  <td className="py-3 font-mono text-xs text-slate-600">{order.order_id}</td>
                  <td className="max-w-[12rem] truncate font-semibold text-ink">{order.user_email}</td>
                  <td>{formatCurrency(order.total_amount)}</td>
                  <td>{order.quantity}</td>
                  <td>{order.hour_of_day}:00</td>
                  <td>{order.order_status}</td>
                  <td><span className={`rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${riskBadge(order.risk_level)}`}>{order.risk_level}</span></td>
                  <td className="font-bold text-rose-600">{order.anomaly_score}</td>
                </tr>
              ))}
              {suspiciousOrders.length === 0 && (
                <tr><td className="py-8 text-center text-slate-500" colSpan={8}>No suspicious orders detected.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </section>
  )
}

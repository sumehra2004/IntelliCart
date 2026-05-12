import { useMemo, useRef, useState } from 'react'
import { Bot, Loader2, MessageCircle, Send, Sparkles, X } from 'lucide-react'
import api from '../../services/api.js'

const starterPrompts = [
  'Track my latest order',
  'Suggest products under my budget',
  'What is the refund policy?',
]

function getSessionId() {
  const existing = localStorage.getItem('customerAgentSessionId')
  if (existing) return existing
  const next = `session-${Date.now()}-${Math.random().toString(36).slice(2)}`
  localStorage.setItem('customerAgentSessionId', next)
  return next
}

export default function AssistantFab() {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: 'Hi, I can help with products, delivery, refunds, shipping, and order tracking.',
    },
  ])
  const sessionId = useMemo(() => getSessionId(), [])
  const inputRef = useRef(null)

  async function sendMessage(text = input) {
    const message = text.trim()
    if (!message || loading) return
    setInput('')
    setMessages((prev) => [...prev, { role: 'user', content: message }])
    setLoading(true)
    try {
      const res = await api.post('/chat', {
        message,
        session_id: sessionId,
        user_email: localStorage.getItem('userEmail') || undefined,
      })
      setMessages((prev) => [...prev, { role: 'assistant', content: res.data?.answer || 'I could not find an answer for that yet.' }])
    } catch (err) {
      const detail = err?.response?.data?.detail
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: detail || 'The assistant is unavailable right now. Please try again in a moment.',
        },
      ])
    } finally {
      setLoading(false)
      requestAnimationFrame(() => inputRef.current?.focus())
    }
  }

  function onSubmit(e) {
    e.preventDefault()
    sendMessage()
  }

  return (
    <div className="fixed bottom-5 right-4 z-40 sm:bottom-6 sm:right-6">
      {open && (
        <section className="mb-4 flex h-[min(34rem,calc(100vh-8rem))] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_26px_80px_rgba(15,23,42,0.22)] sm:w-[24rem]">
          <header className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-950 px-4 py-3 text-white">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-2xl bg-white/12">
                <Bot size={21} />
              </span>
              <div>
                <p className="text-sm font-extrabold">IntelliCart AI</p>
                <p className="text-xs text-white/70">Customer Q&A agent</p>
              </div>
            </div>
            <button type="button" onClick={() => setOpen(false)} className="grid h-9 w-9 place-items-center rounded-full text-white/80 hover:bg-white/10 hover:text-white" aria-label="Close assistant">
              <X size={18} />
            </button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50/80 p-4">
            {messages.map((message, idx) => (
              <div key={`${message.role}-${idx}`} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm leading-6 shadow-sm ${message.role === 'user' ? 'bg-slate-900 text-white' : 'border border-slate-200 bg-white text-slate-700'}`}>
                  {message.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-600 shadow-sm">
                  <Loader2 className="animate-spin text-slate-700" size={16} />
                  Thinking...
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-slate-100 bg-white p-3">
            <div className="mb-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]">
              {starterPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendMessage(prompt)}
                  disabled={loading}
                  className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-600 transition hover:border-slate-300 hover:bg-slate-100 hover:text-slate-950 disabled:opacity-60"
                >
                  {prompt}
                </button>
              ))}
            </div>
            <form onSubmit={onSubmit} className="flex items-center gap-2">
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about orders, products, refunds..."
                className="min-w-0 flex-1 rounded-full border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none transition focus:border-slate-500 focus:bg-white focus:ring-4 focus:ring-slate-500/12"
              />
              <button type="submit" disabled={loading || !input.trim()} className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-slate-900 text-white shadow-lg shadow-slate-950/20 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50" aria-label="Send message">
                {loading ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />}
              </button>
            </form>
          </div>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="group flex h-14 w-14 items-center justify-center rounded-full bg-slate-950 text-white shadow-premium transition hover:scale-105 hover:bg-slate-800"
        aria-label="AI Shopping Assistant"
      >
        {open ? <X size={22} /> : <MessageCircle size={22} />}
        {!open && (
          <span className="absolute -left-2 -top-2 grid h-7 w-7 place-items-center rounded-full bg-slate-700 text-white shadow-sm">
            <Sparkles size={14} />
          </span>
        )}
      </button>
    </div>
  )
}

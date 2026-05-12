import { createContext, useCallback, useEffect, useMemo, useState } from 'react'
import api from '../services/api.js'
import { useAuth } from '../hooks/useAuth.js'

const CartContext = createContext(null)

const CART_KEY = 'nexuscart_cart'

function readCart() {
  try {
    const raw = localStorage.getItem(CART_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => readCart())
  const [isDrawerOpen, setDrawerOpen] = useState(false)
  const { isAuthenticated } = useAuth()

  useEffect(() => {
    let mounted = true
    if (!isAuthenticated) return undefined

    async function hydrateCart() {
      try {
        const [cartRes, productRes] = await Promise.all([api.get('/cart'), api.get('/products')])
        if (!mounted) return
        const productsById = new Map((productRes.data || []).map((p) => [String(p.id), p]))
        const merged = (cartRes.data?.items || [])
          .map((line) => {
            const p = productsById.get(String(line.product_id))
            if (!p) return null
            return { ...p, quantity: line.quantity }
          })
          .filter(Boolean)
        setItems(merged)
      } catch {
        // no-op: keep local cart snapshot
      }
    }

    hydrateCart()
    return () => {
      mounted = false
    }
  }, [isAuthenticated])

  useEffect(() => {
    if (items.length === 0) {
      localStorage.removeItem(CART_KEY)
      return
    }
    localStorage.setItem(CART_KEY, JSON.stringify(items))
  }, [items])

  const addToCart = (product) => {
    setItems((prev) => {
      const existing = prev.find((item) => item.id === product.id)
      if (existing) {
        return prev.map((item) => (item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item))
      }
      return [...prev, { ...product, quantity: 1 }]
    })
    setDrawerOpen(true)
  }

  const removeFromCart = (id) => setItems((prev) => prev.filter((item) => item.id !== id))

  const updateQuantity = (id, delta) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, quantity: Math.max(1, item.quantity + delta) } : item)),
    )
  }

  const clearCart = useCallback(() => {
    setItems([])
    localStorage.removeItem(CART_KEY)
    if (isAuthenticated) {
      api.delete('/cart').catch(() => {})
    }
  }, [isAuthenticated])

  useEffect(() => {
    if (!isAuthenticated) return
    const payload = { items: items.map((item) => ({ product_id: String(item.id), quantity: item.quantity })) }
    api.post('/cart', payload).catch(() => {})
  }, [items, isAuthenticated])

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0)
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0)

  const value = useMemo(
    () => ({
      items,
      isDrawerOpen,
      setDrawerOpen,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      itemCount,
      total,
    }),
    [items, isDrawerOpen, itemCount, total, clearCart],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export { CartContext }

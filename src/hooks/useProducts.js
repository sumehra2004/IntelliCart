import { useEffect, useMemo, useState } from 'react'
import api from '../services/api.js'
import { priceFilterBounds } from '../constants/catalog.js'

export function useProducts() {
  const [category, setCategory] = useState('All')
  const [sortBy, setSortBy] = useState('featured')
  const [maxPrice, setMaxPrice] = useState(priceFilterBounds.max)
  const [minRating, setMinRating] = useState(0)
  const [products, setProducts] = useState([])
  const [isLoading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let mounted = true
    setLoading(true)
    setError('')
    // Prevent leftover cards from the previous category while next data loads.
    setProducts([])

    const params = {}
    if (category !== 'All') params.category = category

    api
      .get('/products', { params })
      .then((res) => {
        if (!mounted) return
        setProducts(Array.isArray(res.data) ? res.data : [])
      })
      .catch((err) => {
        if (!mounted) return
        setProducts([])
        setError(err?.response?.data?.detail || 'Failed to load products')
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })

    return () => {
      mounted = false
    }
  }, [category])

  const filteredProducts = useMemo(() => {
    let list = [...products]

    list = list.filter((p) => p.price <= maxPrice && p.rating >= minRating)

    if (sortBy === 'price-asc') list.sort((a, b) => a.price - b.price)
    if (sortBy === 'price-desc') list.sort((a, b) => b.price - a.price)
    if (sortBy === 'rating') list.sort((a, b) => b.rating - a.rating)

    return list
  }, [products, maxPrice, minRating, sortBy])

  return {
    category,
    setCategory,
    sortBy,
    setSortBy,
    maxPrice,
    setMaxPrice,
    minRating,
    setMinRating,
    filteredProducts,
    priceFilterBounds,
    isLoading,
    error,
  }
}

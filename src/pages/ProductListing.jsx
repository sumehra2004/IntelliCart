import { useEffect, useMemo } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useSearchParams } from 'react-router-dom'
import { categories } from '../constants/catalog.js'
import ProductCard from '../components/product/ProductCard.jsx'
import Skeleton from '../components/loaders/Skeleton.jsx'
import Input from '../components/ui/Input.jsx'
import { useProducts } from '../hooks/useProducts.js'
import { useCart } from '../hooks/useCart.js'
import { formatCurrency } from '../utils/formatters.js'
import { useToast } from '../store/ToastContext.jsx'
import { Filter, SlidersHorizontal, Star, Tags, ArrowUpDown, PackageSearch, Sparkles } from 'lucide-react'

export default function ProductListing() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { addToCart } = useCart()
  const { showToast } = useToast()
  const {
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
  } = useProducts()
  const searchTerm = (searchParams.get('search') || '').trim()

  useEffect(() => {
    const raw = searchParams.get('category')
    const normalized = raw
      ? categories.find((cat) => cat.toLowerCase() === raw.trim().toLowerCase()) || 'All'
      : 'All'
    setCategory(normalized)
  }, [searchParams, setCategory])

  useEffect(() => {
    if (error) showToast(error)
  }, [error, showToast])

  const pageTitle = useMemo(
    () => {
      if (searchTerm) return `Search results for "${searchTerm}"`
      return category === 'All' ? 'All Products' : `Exploring ${category}`
    },
    [category, searchTerm],
  )

  const visibleProducts = useMemo(() => {
    const query = searchTerm.toLowerCase()
    if (!query) return filteredProducts

    return filteredProducts.filter((product) => (
      [
        product.name,
        product.brand,
        product.category,
        product.description,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(query)
    ))
  }, [filteredProducts, searchTerm])

  const filterSignature = useMemo(
    () => `${category}-${sortBy}-${maxPrice}-${minRating}-${searchTerm}`,
    [category, sortBy, maxPrice, minRating, searchTerm],
  )

  function updateCatalogParams(nextCategory = category, nextSearch = searchTerm) {
    const params = {}
    if (nextCategory !== 'All') params.category = nextCategory
    if (nextSearch.trim()) params.search = nextSearch.trim()
    setSearchParams(params)
  }

  function onSidebarCategoryChange(e) {
    updateCatalogParams(e.target.value)
  }

  function onCategoryChip(value) {
    updateCatalogParams(value)
  }

  return (
    <div className="storefront space-y-6">
      <section className="relative overflow-hidden rounded-[18px] border border-slate-200 bg-white/92 px-5 py-6 text-slate-950 shadow-[0_24px_70px_rgba(92,62,40,0.10)] sm:px-7">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_78%_16%,rgba(216,190,164,0.55),transparent_24rem),radial-gradient(circle_at_14%_80%,rgba(255,253,249,0.9),transparent_20rem)]" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-black uppercase tracking-[0.18em] text-slate-700">
              <Sparkles size={14} />
              Smart catalog
            </p>
            <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">{pageTitle}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
              Browse filtered products with live category, price, rating, and availability data.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
            <div className="rounded-lg border border-slate-200 bg-white/70 p-3">
              <p className="text-slate-500">Results</p>
              <p className="text-lg font-black">{visibleProducts.length}</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white/70 p-3">
              <p className="text-slate-500">Category</p>
              <p className="text-lg font-black">{category}</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white/70 p-3">
              <p className="text-slate-500">Max price</p>
              <p className="text-lg font-black">{formatCurrency(maxPrice)}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_18px_55px_rgba(15,23,42,0.07)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-slate-900 text-white shadow-sm shadow-slate-950/20">
              <SlidersHorizontal size={20} />
            </span>
            <div>
              <h3 className="text-base font-extrabold text-slate-950">Smart Filters</h3>
              <p className="mt-1 text-xs font-medium text-slate-500">Tune category, price, rating, and sort in one place.</p>
            </div>
          </div>
          <p className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
            {visibleProducts.length} matching products
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1.05fr_1.2fr_1fr_1fr_0.9fr]">
          <label className="min-w-0">
            <span className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
              <Tags size={15} className="text-slate-700" />
              Category
            </span>
            <select
              value={category}
              onChange={onSidebarCategoryChange}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-sm font-semibold text-ink shadow-sm outline-none transition focus:border-slate-500 focus:bg-white focus:ring-4 focus:ring-slate-500/12"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </label>

          <label className="min-w-0">
            <span className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
              <PackageSearch size={15} className="text-slate-700" />
              Search
            </span>
            <Input
              value={searchTerm}
              onChange={(e) => updateCatalogParams(category, e.target.value)}
              placeholder="Name, brand, category..."
              className="rounded-xl border-slate-200 bg-slate-50/80 focus:bg-white"
            />
          </label>

          <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <label className="mb-2 flex items-center justify-between gap-3 text-xs font-bold uppercase tracking-wide text-slate-500">
              <span className="flex items-center gap-2"><Filter size={15} className="text-slate-700" /> Max price</span>
              <span className="rounded-full bg-white px-2.5 py-1 text-slate-800 shadow-sm">{formatCurrency(maxPrice)}</span>
            </label>
            <Input
              type="range"
              min={priceFilterBounds.min}
              max={priceFilterBounds.max}
              step={priceFilterBounds.step}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
            />
          </div>

          <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <label className="mb-2 flex items-center justify-between gap-3 text-xs font-bold uppercase tracking-wide text-slate-500">
              <span className="flex items-center gap-2"><Star size={15} className="text-amber-500" /> Min rating</span>
              <span className="rounded-full bg-white px-2.5 py-1 text-slate-800 shadow-sm">{minRating}</span>
            </label>
            <Input
              type="range"
              min="0"
              max="5"
              step="0.1"
              value={minRating}
              onChange={(e) => setMinRating(Number(e.target.value))}
            />
          </div>

          <label className="min-w-0">
            <span className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-500">
              <ArrowUpDown size={15} className="text-slate-700" />
              Sort
            </span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-sm font-semibold text-ink shadow-sm outline-none transition focus:border-slate-500 focus:bg-white focus:ring-4 focus:ring-slate-500/12"
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
          </label>
        </div>
      </section>

      <section>
        <div className="mb-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onCategoryChip(cat)}
              className={`shrink-0 rounded-full border px-4 py-2 text-sm font-bold transition ${
                category === cat
                  ? 'border-slate-900 bg-slate-900 text-white shadow-sm shadow-slate-950/20'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-950'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="mb-5 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_18px_55px_rgba(15,23,42,0.07)] sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-slate-700">
              <PackageSearch size={14} />
              Catalog
            </p>
            <h2 className="mt-2 text-2xl font-extrabold text-ink">{pageTitle}</h2>
            <p className="mt-1 text-sm text-slate-500">{visibleProducts.length} products available</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-700">
            Sorted by {sortBy === 'featured' ? 'Featured' : sortBy === 'price-asc' ? 'Price: Low to High' : sortBy === 'price-desc' ? 'Price: High to Low' : 'Top Rated'}
          </div>
        </div>

        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <Skeleton key={idx} className="h-80 rounded-2xl" />
            ))}
          </div>
        ) : visibleProducts.length === 0 ? (
          <AnimatePresence mode="wait">
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="rounded-2xl border border-dashed border-slate-300 bg-white/90 px-8 py-16 text-center shadow-sm"
            >
              <p className="text-lg font-semibold text-ink">No products found</p>
              <p className="mt-2 text-sm text-slate-600">
                Adjust filters, clear the search, or pick another category from the navigation.
              </p>
            </motion.div>
          </AnimatePresence>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={filterSignature}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
              className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3"
            >
              {visibleProducts.map((product) => (
                <ProductCard key={product.id} product={product} onAddToCart={addToCart} />
              ))}
            </motion.div>
          </AnimatePresence>
        )}
      </section>
    </div>
  )
}

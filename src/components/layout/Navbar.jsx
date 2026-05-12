import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Search, ShoppingBag, User, Menu, ChevronDown, Sparkles, Home, PackageSearch, ClipboardList, LogOut, X, MapPinned } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import Input from '../ui/Input.jsx'
import { useCart } from '../../hooks/useCart.js'
import { NAV_CATEGORIES } from '../../constants/catalog.js'
import { useAuth } from '../../hooks/useAuth.js'

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const profileWrapRef = useRef(null)
  const location = useLocation()
  const navigate = useNavigate()
  const { itemCount, setDrawerOpen } = useCart()
  const { logout, user } = useAuth()
  const userName = localStorage.getItem('userName')
  const userRole = user?.role || localStorage.getItem('userRole') || 'customer'
  const isAdmin = userRole === 'admin'
  const searchParams = new URLSearchParams(location.search)
  const activeCategoryParam = searchParams.get('category')
  const onCatalog = location.pathname === '/catalog' || location.pathname === '/products'
  const allProductsActive = onCatalog && !activeCategoryParam
  const homeActive = isAdmin ? location.pathname === '/admin' : location.pathname === '/'
  const ordersActive = location.pathname === '/orders' || location.pathname === '/my-orders'

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setSearchQuery(searchParams.get('search') || '')
  }, [location.search])

  useEffect(() => {
    function onPointerDown(e) {
      if (!profileWrapRef.current?.contains(e.target)) setProfileOpen(false)
    }
    if (!profileOpen) return
    document.addEventListener('mousedown', onPointerDown)
    return () => document.removeEventListener('mousedown', onPointerDown)
  }, [profileOpen])

  const catClass = (active) =>
    `shrink-0 whitespace-nowrap rounded-xl border px-3.5 py-2 text-sm font-bold transition ${
      active ? 'border-slate-900 bg-slate-900 text-white shadow-sm shadow-slate-950/20' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-950'
    }`

  const mainLinkClass = (active) =>
    `hidden items-center gap-1.5 rounded-full px-3 py-2 text-sm font-semibold transition md:inline-flex ${
      active ? 'bg-slate-100 text-slate-950' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
    }`

  function onLogout() {
    logout()
    setProfileOpen(false)
    navigate('/login', { replace: true })
  }

  function closeMenus() {
    setMobileMenuOpen(false)
    setProfileOpen(false)
  }

  function submitSearch(e) {
    e.preventDefault()
    const query = searchQuery.trim()
    closeMenus()
    navigate(query ? `/products?search=${encodeURIComponent(query)}` : '/products')
  }

  return (
    <header
      className={`fixed left-0 right-0 top-0 z-30 transition ${
        scrolled ? 'border-b border-slate-200/80 bg-white/92 shadow-sm backdrop-blur-xl' : 'bg-white/82 backdrop-blur'
      }`}
    >
      <nav className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex shrink-0 items-center gap-2 lg:gap-4">
          <button
            type="button"
            className="grid h-10 w-10 place-items-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50 md:hidden"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <Link
            to={isAdmin ? '/admin' : '/'}
            onClick={closeMenus}
            className="flex shrink-0 items-center gap-2 rounded-2xl px-1.5 py-1 text-lg font-extrabold text-slate-950 transition hover:bg-slate-100"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-950 text-white shadow-lg shadow-slate-950/20">
              <ShoppingBag size={19} />
            </span>
            <span className="whitespace-nowrap tracking-tight">IntelliCart</span>
          </Link>
          <Link to={isAdmin ? '/admin' : '/'} onClick={closeMenus} className={mainLinkClass(homeActive)}>
            <Home size={16} />
            {isAdmin ? 'Dashboard' : 'Home'}
          </Link>
          {!isAdmin && (
            <>
              <Link to="/products" onClick={closeMenus} className={mainLinkClass(onCatalog)}>
                <PackageSearch size={16} />
                Products
              </Link>
              <Link to="/orders" onClick={closeMenus} className={mainLinkClass(ordersActive)}>
                <MapPinned size={16} />
                Track Order
              </Link>
            </>
          )}
        </div>

        {!isAdmin && (
          <div className="hidden w-full max-w-md md:block xl:max-w-lg">
            <form onSubmit={submitSearch} className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-2.5 text-slate-400" size={18} />
              <Input
                className="rounded-full border-slate-200 bg-slate-50/80 pl-10 focus:border-slate-500 focus:bg-white"
                placeholder="Search smart products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search products"
              />
            </form>
          </div>
        )}

        <div className="flex shrink-0 items-center gap-2">
          {!isAdmin && (
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="relative grid h-10 w-10 place-items-center rounded-full border border-slate-200 bg-white text-slate-800 shadow-sm transition hover:border-slate-300 hover:bg-slate-100 hover:text-slate-950"
              aria-label="Open cart"
            >
              <ShoppingBag size={18} />
              {itemCount > 0 && (
                <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-slate-900 px-1.5 text-center text-[10px] font-bold leading-5 text-white shadow-sm">{itemCount}</span>
              )}
            </button>
          )}

          {userName ? (
            <div className="relative" ref={profileWrapRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((o) => !o)}
                className="flex max-w-[12rem] items-center gap-2 rounded-full border border-slate-200 bg-white py-1.5 pl-2 pr-2 text-left text-sm font-semibold text-ink shadow-sm hover:bg-slate-50"
                aria-expanded={profileOpen}
                aria-haspopup="menu"
              >
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-slate-900 text-xs font-bold text-white">{userName.slice(0, 1).toUpperCase()}</span>
                <span className="hidden truncate sm:block">Hi, {userName}</span>
                <ChevronDown size={16} className={`shrink-0 text-stone-500 transition ${profileOpen ? 'rotate-180' : ''}`} />
              </button>
              {profileOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full z-50 mt-2 min-w-[13rem] overflow-hidden rounded-xl border border-slate-200 bg-white py-1 text-sm shadow-premium"
                >
                  <Link
                    role="menuitem"
                    to="/orders"
                    onClick={() => setProfileOpen(false)}
                    className={`flex items-center gap-2 px-4 py-2.5 hover:bg-slate-100 ${ordersActive ? 'bg-slate-100 text-slate-950' : 'text-slate-700'}`}
                  >
                    <MapPinned size={16} />
                    Track orders
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-rose-600 hover:bg-rose-50"
                    onClick={onLogout}
                  >
                    <LogOut size={16} />
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="grid h-10 w-10 place-items-center rounded-full border border-slate-200 bg-white text-slate-800 shadow-sm hover:bg-slate-100 hover:text-slate-950" title="Sign in" aria-label="Sign in">
              <User size={18} />
            </Link>
          )}
        </div>
      </nav>

      {!isAdmin && (
        <div className="border-t border-slate-200/70 bg-white/86 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-2 sm:px-6 lg:px-8">
            <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.18em] text-slate-700">
              <span className="grid h-5 w-5 place-items-center rounded-full bg-slate-100 text-slate-700"><Sparkles size={12} /></span>
              Smart Categories
            </p>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:thin]">
              <Link to="/products" onClick={closeMenus} className={catClass(allProductsActive)}>All Products</Link>
              {NAV_CATEGORIES.map((name) => {
                const href = `/products?category=${encodeURIComponent(name)}`
                const active = onCatalog && activeCategoryParam === name
                return (
                  <Link key={name} to={href} onClick={closeMenus} className={catClass(active)}>
                    {name}
                  </Link>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {!isAdmin && mobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 shadow-sm md:hidden">
          <div className="mx-auto grid max-w-7xl gap-2">
            <Link to="/" onClick={closeMenus} className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold ${homeActive ? 'bg-slate-100 text-slate-950' : 'text-slate-700 hover:bg-slate-50'}`}>
              <Home size={17} />
              Home
            </Link>
            <Link to="/products" onClick={closeMenus} className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold ${onCatalog ? 'bg-slate-100 text-slate-950' : 'text-slate-700 hover:bg-slate-50'}`}>
              <PackageSearch size={17} />
              Products
            </Link>
            <Link to="/orders" onClick={closeMenus} className={`flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold ${ordersActive ? 'bg-slate-100 text-slate-950' : 'text-slate-700 hover:bg-slate-50'}`}>
              <ClipboardList size={17} />
              Track Order
            </Link>
            <form onSubmit={submitSearch} className="relative pt-1">
              <Search className="pointer-events-none absolute left-3 top-3.5 text-slate-400" size={17} />
              <Input
                className="rounded-full border-slate-200 bg-slate-50 pl-10"
                placeholder="Search smart products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Search products"
              />
            </form>
          </div>
        </div>
      )}
    </header>
  )
}

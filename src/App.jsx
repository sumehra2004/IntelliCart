import { useEffect } from 'react'
import { AnimatePresence } from 'framer-motion'
import { useLocation } from 'react-router-dom'
import Navbar from './components/layout/Navbar.jsx'
import CartDrawer from './components/cart/CartDrawer.jsx'
import AssistantFab from './components/layout/AssistantFab.jsx'
import AppRoutes from './routes/AppRoutes.jsx'
import { useAuth } from './hooks/useAuth.js'

function AuthStorageBoot() {
  const { syncFromStorage } = useAuth()

  useEffect(() => {
    syncFromStorage()
  }, [syncFromStorage])

  return null
}

function App() {
  const location = useLocation()
  const { user } = useAuth()
  const isAdmin = (user?.role || localStorage.getItem('userRole')) === 'admin'
  const isAuthPage = ['/login', '/signup', '/admin/login', '/admin/register'].includes(location.pathname)
  return (
    <div className="min-h-screen bg-transparent text-ink">
      <AuthStorageBoot />
      {!isAuthPage && <Navbar />}
      <main className={isAuthPage ? 'min-h-screen px-4 py-6 sm:px-6' : 'mx-auto max-w-7xl px-4 pb-16 pt-36 sm:pt-[9.5rem] sm:px-6 lg:px-8'}>
        <AnimatePresence mode="wait">
          <AppRoutes key={location.pathname} />
        </AnimatePresence>
      </main>
      {!isAdmin && !isAuthPage && <CartDrawer />}
      {!isAdmin && !isAuthPage && <AssistantFab />}
    </div>
  )
}

export default App

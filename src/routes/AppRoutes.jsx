import { Routes, Route, Navigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import LandingPage from '../pages/LandingPage.jsx'
import ProductListing from '../pages/ProductListing.jsx'
import ProductDetailsPage from '../pages/ProductDetailsPage.jsx'
import CartPage from '../pages/CartPage.jsx'
import CheckoutPage from '../pages/CheckoutPage.jsx'
import OrderSuccessPage from '../pages/OrderSuccessPage.jsx'
import MyOrders from '../pages/MyOrders.jsx'
import LoginPage from '../pages/LoginPage.jsx'
import SignupPage from '../pages/SignupPage.jsx'
import AdminRegisterPage from '../pages/AdminRegisterPage.jsx'
import AdminDashboard from '../pages/AdminDashboard.jsx'
import ProtectedRoute from './ProtectedRoute.jsx'

const pageVariant = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
}

function WithMotion({ children }) {
  return (
    <motion.div variants={pageVariant} initial="initial" animate="animate" exit="exit" transition={{ duration: 0.35 }}>
      {children}
    </motion.div>
  )
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<WithMotion><LandingPage /></WithMotion>} />
      <Route path="/catalog" element={<WithMotion><ProductListing /></WithMotion>} />
      <Route path="/products" element={<WithMotion><ProductListing /></WithMotion>} />
      <Route path="/product/:id" element={<WithMotion><ProductDetailsPage /></WithMotion>} />
      <Route path="/cart" element={<WithMotion><CartPage /></WithMotion>} />
      <Route path="/checkout" element={<WithMotion><CheckoutPage /></WithMotion>} />
      <Route path="/order-success" element={<ProtectedRoute><WithMotion><OrderSuccessPage /></WithMotion></ProtectedRoute>} />
      <Route path="/orders" element={<ProtectedRoute><WithMotion><MyOrders /></WithMotion></ProtectedRoute>} />
      <Route path="/my-orders" element={<ProtectedRoute><WithMotion><MyOrders /></WithMotion></ProtectedRoute>} />
      <Route path="/admin" element={<ProtectedRoute role="admin"><WithMotion><AdminDashboard /></WithMotion></ProtectedRoute>} />
      <Route path="/login" element={<WithMotion><LoginPage /></WithMotion>} />
      <Route path="/signup" element={<WithMotion><SignupPage /></WithMotion>} />
      <Route path="/admin/login" element={<WithMotion><LoginPage /></WithMotion>} />
      <Route path="/admin/register" element={<WithMotion><AdminRegisterPage /></WithMotion>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

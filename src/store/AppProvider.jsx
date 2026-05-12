import { AuthProvider } from './AuthContext.jsx'
import { CartProvider } from './CartContext.jsx'
import { ToastProvider } from './ToastContext.jsx'

export function AppProvider({ children }) {
  return (
    <AuthProvider>
      <CartProvider>
        <ToastProvider>{children}</ToastProvider>
      </CartProvider>
    </AuthProvider>
  )
}

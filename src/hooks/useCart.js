import { useContext } from 'react'
import { CartContext } from '../store/CartContext.jsx'

export function useCart() {
  return useContext(CartContext)
}

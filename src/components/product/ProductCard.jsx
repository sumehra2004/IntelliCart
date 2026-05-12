import { ShoppingBag, Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import Card from '../ui/Card.jsx'
import Badge from '../ui/Badge.jsx'
import Button from '../ui/Button.jsx'
import ProductImage from '../ui/ProductImage.jsx'
import { formatCurrency } from '../../utils/formatters.js'

export default function ProductCard({ product, onAddToCart }) {
  return (
    <Card className="group flex h-full flex-col gap-3 overflow-hidden border-slate-200/80 bg-white p-3 shadow-[0_16px_42px_rgba(15,23,42,0.08)] transition duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-[0_24px_70px_rgba(15,23,42,0.14)]">
      <div className="relative overflow-hidden rounded-lg bg-slate-100">
        <ProductImage
          src={product.image}
          alt={product.name}
          name={product.name}
          category={product.category}
          className="h-52 w-full object-cover transition duration-500 group-hover:scale-105"
        />
        {Number(product.discount || 0) > 0 && (
          <span className="absolute left-3 top-3 rounded-full bg-rose-600 px-2.5 py-1 text-xs font-black text-white shadow-sm">
            {product.discount}% off
          </span>
        )}
      </div>
      <div className="flex items-center justify-between gap-2">
        <Badge>{product.category}</Badge>
        <span className="flex items-center gap-1 text-sm font-semibold text-slate-500">
          <Star size={14} className="fill-amber-400 text-amber-400" />{product.rating}
        </span>
      </div>
      <div className="min-h-[4rem]">
        <h3 className="line-clamp-2 text-base font-bold leading-snug text-ink">{product.name}</h3>
        <p className="mt-2 text-xl font-extrabold text-slate-900">{formatCurrency(product.price)}</p>
        <p className="mt-1 text-xs font-semibold text-slate-500">{product.brand || 'IntelliCart'} · {Number(product.stock || 0) > 0 ? `${product.stock} in stock` : 'Out of stock'}</p>
      </div>
      <div className="mt-auto grid grid-cols-2 gap-2">
        <Link to={`/product/${product.id}`} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-center text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-100 hover:text-slate-950">
          Details
        </Link>
        <Button onClick={() => onAddToCart(product)} className="inline-flex items-center justify-center gap-1 bg-slate-900 shadow-slate-950/20 hover:bg-slate-800">
          <ShoppingBag size={14} /> Add
        </Button>
      </div>
    </Card>
  )
}

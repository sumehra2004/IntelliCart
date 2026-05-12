import { useMemo, useState } from 'react'

const palettes = [
  ['#0f172a', '#14b8a6', '#f8fafc'],
  ['#312e81', '#f97316', '#fff7ed'],
  ['#064e3b', '#f59e0b', '#ecfdf5'],
  ['#111827', '#94a3b8', '#f8fafc'],
  ['#1f2937', '#a3e635', '#f7fee7'],
]

function fallbackImage(name = 'Product', category = 'Item') {
  const seed = `${name}${category}`.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0)
  const [bg, accent, text] = palettes[seed % palettes.length]
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase() || 'NC'

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
      <rect width="800" height="600" fill="${bg}"/>
      <circle cx="665" cy="105" r="150" fill="${accent}" opacity="0.82"/>
      <circle cx="95" cy="525" r="190" fill="${accent}" opacity="0.38"/>
      <path d="M120 410 C245 300 325 485 470 355 C575 260 635 320 720 245 L720 600 L120 600 Z" fill="${accent}" opacity="0.24"/>
      <rect x="196" y="150" width="408" height="300" rx="44" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.26)" stroke-width="4"/>
      <text x="400" y="315" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="108" font-weight="800" fill="${text}">${initials}</text>
      <text x="400" y="382" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="30" font-weight="700" fill="${text}" opacity="0.78">${category}</text>
    </svg>
  `

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`
}

export default function ProductImage({ src, alt, name, category, className = '' }) {
  const [failed, setFailed] = useState(false)
  const fallback = useMemo(() => fallbackImage(name || alt, category), [alt, category, name])
  const normalizedSrc = typeof src === 'string' ? src.trim() : ''
  const useFallback = failed || !normalizedSrc || normalizedSrc.includes('picsum.photos')

  return (
    <img
      src={useFallback ? fallback : normalizedSrc}
      alt={alt}
      className={className}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  )
}

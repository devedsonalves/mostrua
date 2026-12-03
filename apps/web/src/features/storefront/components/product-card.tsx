import { Eye } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { type StorefrontProduct, isPromoActive } from '@mostrua/contracts'
import { cx, imageSet } from '@/shared/lib/utils'
import { Price } from '@/shared/ui/price'
import { useStorefront } from '../lib/context'
import { QuickView } from './quick-view'

const SIZES = '(min-width: 1100px) 25vw, (min-width: 768px) 33vw, 50vw'

export const ProductCard = ({ product: p }: { product: StorefrontProduct }) => {
  const { base } = useStorefront()
  const [quick, setQuick] = useState(false)
  return (
    <li className="group relative min-w-0">
      <Link to={`${base}/produto/${p.slug}`} className="block">
        <div className="sf-img relative" style={{ aspectRatio: 'var(--sf-ratio)' }}>
          {p.coverUrl ? <img {...imageSet(p.coverUrl)} sizes={SIZES} alt={p.coverAlt} loading="lazy" className={cx('size-full object-cover', p.soldOut && 'opacity-60')} /> : <span className="grid size-full place-items-center p-3 text-center text-sm">{p.name}</span>}
          {p.hoverUrl && <img {...imageSet(p.hoverUrl)} sizes={SIZES} alt="" loading="lazy" className="absolute inset-0 hidden size-full object-cover opacity-0 transition-opacity group-hover:opacity-100 pointer-fine:block" />}
          {(p.soldOut || isPromoActive(p)) && (
            <span className="absolute top-2 left-2 px-3 py-1 text-[13px] font-semibold" style={{ background: 'var(--sf-ink)', color: 'var(--sf-on-ink)', borderRadius: 'var(--sf-btn-r)' }}>{p.soldOut ? 'Esgotado' : 'Promoção'}</span>
          )}
        </div>
        <span className="mt-3 block leading-snug font-semibold">{p.name}</span>
        <Price product={p} className="mt-0.5 block text-[15px]" />
      </Link>
      {p.colors.length > 1 && <p className="mt-2 flex gap-1.5" aria-label={`Cores: ${p.colors.map((c) => c.name).join(', ')}`}>{p.colors.slice(0, 5).map((c) => <span key={c.name} className="size-4 rounded-full border border-current/25" style={{ background: c.hex }} />)}</p>}
      <button type="button" onClick={() => setQuick(true)} aria-label={`Visualização rápida de ${p.name}`} title="Visualização rápida"
        className="absolute top-2 right-2 grid size-11 place-items-center rounded-full opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100" style={{ background: 'var(--sf-bg)' }}><Eye size={18} /></button>
      {quick && <QuickView slug={p.slug} onClose={() => setQuick(false)} />}
    </li>
  )
}

export const ProductGrid = ({ products }: { products: StorefrontProduct[] }) => <ul className="sf-grid">{products.map((p) => <ProductCard key={p.id} product={p} />)}</ul>

export const GridSkeleton = ({ count = 4 }: { count?: number }) => (
  <div className="sf-grid" role="status" aria-label="Carregando produtos">{Array.from({ length: count }, (_, i) => <div key={i} className="sf-img animate-pulse" style={{ aspectRatio: 'var(--sf-ratio)' }} />)}</div>
)

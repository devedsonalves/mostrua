import { useEffect } from 'react'
import { Link } from 'react-router'
import { imageSet } from '@/shared/lib/utils'
import { Dialog } from '@/shared/ui/dialog'
import { PageLoader } from '@/shared/ui/feedback'
import { useStorefront } from '../lib/context'
import { useProductPage } from '../lib/queries'
import { ProductBuy } from './product-buy'

export const QuickView = ({ slug, onClose }: { slug: string; onClose: () => void }) => {
  const { base, track } = useStorefront()
  const { data: p, error } = useProductPage(slug)
  const id = p?.id
  useEffect(() => {
    if (id) track({ type: 'product_view', productId: id })
  }, [id, track])
  return (
    <Dialog open onClose={onClose} title={p?.name ?? 'Produto'} className="sf-dialog max-w-3xl!">
      {error ? <p role="alert">Este produto não está mais disponível.</p> : !p ? <PageLoader /> : (
        <div className="grid gap-6 sm:grid-cols-2">
          {p.images[0] && <div className="sf-img" style={{ aspectRatio: 'var(--sf-ratio)' }}><img {...imageSet(p.images[0].url)} sizes="(min-width: 640px) 360px, 100vw" alt={p.images[0].alt || p.name} className="size-full object-cover" /></div>}
          <div className="grid content-start gap-4"><ProductBuy product={p} /><Link to={`${base}/produto/${p.slug}`} className="inline-flex min-h-11 items-center underline underline-offset-4">Ver todos os detalhes</Link></div>
        </div>
      )}
    </Dialog>
  )
}

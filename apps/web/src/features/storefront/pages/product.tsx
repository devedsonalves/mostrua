import { Plus } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useParams } from 'react-router'
import type { StorefrontProductDetails } from '@mostrua/contracts'
import { ApiError, errorMessage } from '@/shared/api/client'
import { imageSet, useTitle } from '@/shared/lib/utils'
import { PageLoader } from '@/shared/ui/feedback'
import { ProductBuy } from '../components/product-buy'
import { ProductGrid } from '../components/product-card'
import { useStorefront } from '../lib/context'
import { useProductPage } from '../lib/queries'

/** Carrossel por rolagem no celular; mosaico no desktop. Sem JavaScript para deslizar. */
const Gallery = ({ product: p }: { product: StorefrontProductDetails }) => (
  <ul aria-label="Fotos do produto" tabIndex={0} className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-2 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-2 md:gap-3 md:overflow-visible md:px-0">
    {p.images.map((image, i) => (
      <li key={image.url} className={`sf-img w-[88%] shrink-0 snap-center md:w-auto ${i === 0 && p.images.length % 2 ? 'md:col-span-2' : ''}`} style={{ aspectRatio: 'var(--sf-ratio)' }}>
        <img {...imageSet(image.url)} sizes="(min-width: 768px) 60vw, 88vw" alt={image.alt || `${p.name}, foto ${i + 1}`} fetchPriority={i ? 'auto' : 'high'} loading={i ? 'lazy' : 'eager'} className="size-full object-cover" />
      </li>
    ))}
    {!p.images.length && <li className="sf-img grid w-full place-items-center md:col-span-2" style={{ aspectRatio: 'var(--sf-ratio)' }}>Sem foto</li>}
  </ul>
)

export const ProductPage = () => {
  const { store, base, track } = useStorefront()
  const { product: slug } = useParams()
  const { data: p, error } = useProductPage(slug)
  useTitle(p && (p.seoTitle || `${p.name} | ${store.name}`))
  const id = p?.id
  useEffect(() => {
    if (id) track({ type: 'product_view', productId: id })
  }, [id, track])

  if (error) {
    const gone = error instanceof ApiError && error.status === 404
    return <div className="sf-wrap py-24 text-center"><h1 className="sf-h text-4xl">{gone ? 'Este produto saiu da vitrine' : 'Não foi possível carregar'}</h1><p className="mt-3 mb-6">{gone ? 'Veja o que está disponível agora.' : errorMessage(error)}</p><Link to={`${base}/catalogo`} className="sf-btn">Ver catálogo</Link></div>
  }
  if (!p) return <PageLoader />
  const blocks = [...(p.descriptionHtml ? [{ title: 'Descrição', html: p.descriptionHtml, body: '' }] : []), ...p.details.map((d) => ({ ...d, html: '' }))]
  return (
    <>
      <div className="sf-wrap grid gap-8 pt-3 md:grid-cols-[1.35fr_1fr] md:gap-12">
        <div className="min-w-0"><Gallery product={p} /></div>
        <div className="min-w-0">
          <div className="grid gap-5 md:sticky md:top-20">
            <div>{p.categorySlug && <Link to={`${base}/categoria/${p.categorySlug}`} className="inline-flex min-h-11 items-center underline underline-offset-4">{p.categoryName}</Link>}<h1 className="sf-h text-4xl lg:text-5xl">{p.name}</h1></div>
            <ProductBuy key={p.id} product={p} />
            <div className="mt-3 border-b" style={{ borderColor: 'var(--sf-line)' }}>
              {blocks.map((b, i) => (
                <details key={b.title} open={i === 0} className="group border-t" style={{ borderColor: 'var(--sf-line)' }}>
                  <summary className="flex min-h-14 list-none items-center justify-between font-semibold">{b.title}<Plus size={18} className="transition-transform group-open:rotate-45" /></summary>
                  {/* HTML já sanitizado pela API ao salvar. */}
                  {b.html ? <div className="prose-product pb-5" dangerouslySetInnerHTML={{ __html: b.html }} /> : <p className="pb-5 leading-relaxed whitespace-pre-line">{b.body}</p>}
                </details>
              ))}
            </div>
          </div>
        </div>
      </div>
      {p.related.length > 0 && <section className="sf-wrap mt-20"><h2 className="sf-h mb-6 text-3xl md:text-4xl">Combina com</h2><ProductGrid products={p.related} /></section>}
    </>
  )
}

import { Link } from 'react-router'
import type { SectionId } from '@mostrua/contracts'
import { imageSet, useTitle } from '@/shared/lib/utils'
import { CategoryNav } from '../components/category-nav'
import { Hero } from '../components/hero'
import { GridSkeleton, ProductGrid } from '../components/product-card'
import { Quiz } from '../components/quiz'
import { useStorefront } from '../lib/context'
import { useFacets, useShelf } from '../lib/queries'

const Shelf = ({ title, params, more }: { title: string; params: Record<string, string | number>; more: string }) => {
  const { base, store } = useStorefront()
  const { data } = useShelf({ ...params, pageSize: Math.max(store.theme.grid.cols, 4) })
  if (data && !data.items.length) return null
  return (
    <section className="sf-wrap sf-shelf" data-cols={store.theme.grid.cols}>
      <div className="mb-6 flex items-end justify-between gap-4"><h2 className="sf-h text-3xl md:text-4xl">{title}</h2><Link to={`${base}/catalogo${more}`} className="flex min-h-11 shrink-0 items-center font-semibold underline underline-offset-4">Ver tudo</Link></div>
      {data ? <ProductGrid products={data.items} /> : <GridSkeleton />}
    </section>
  )
}

const Promo = () => {
  const { store, base } = useStorefront()
  const { promo } = store.theme
  const { data } = useFacets()
  if (!data?.hasPromo) return null
  return (
    <section className="py-14 md:py-20" style={{ background: 'var(--sf-accent)', color: 'var(--sf-on-accent)' }}>
      <div className="sf-wrap grid items-end gap-6 md:grid-cols-[1.4fr_1fr_auto]">
        <h2 className="sf-h text-4xl md:text-6xl">{promo.title}</h2><p className="max-w-md text-lg">{promo.text}</p>
        {promo.cta && <Link to={`${base}/catalogo?promo=1`} className="sf-btn" style={{ background: 'var(--sf-on-accent)', color: 'var(--sf-accent)' }}>{promo.cta}</Link>}
      </div>
    </section>
  )
}

const About = () => {
  const { store } = useStorefront()
  const { about } = store.theme
  const text = about.text || store.description
  if (!text) return null
  return (
    <section className="sf-wrap grid items-center gap-8 md:grid-cols-2 md:gap-14">
      {about.image && <div className="sf-img aspect-square"><img {...imageSet(about.image)} sizes="(min-width: 768px) 50vw, 100vw" alt="" loading="lazy" className="size-full object-cover" /></div>}
      <div><h2 className="sf-h text-4xl md:text-5xl">{about.title}</h2><p className="mt-5 max-w-prose text-lg leading-relaxed whitespace-pre-line">{text}</p></div>
    </section>
  )
}

const Categories = () => {
  const { store } = useStorefront()
  const roots = store.categories.filter((c) => !c.parentId)
  return roots.length ? <section className="sf-wrap"><h2 className="sr-only">Categorias</h2><CategoryNav categories={roots} /></section> : null
}

const SECTIONS: Record<SectionId, () => React.ReactNode> = {
  hero: () => <Hero />, categories: () => <Categories />, promo: () => <Promo />, quiz: () => <Quiz />, about: () => <About />,
  featured: () => <Shelf title="Destaques" params={{ featured: 1 }} more="" />,
  new: () => <Shelf title="Novidades" params={{ sort: 'recent' }} more="?sort=recent" />,
}

export const HomePage = () => {
  const { store } = useStorefront()
  useTitle(store.name)
  const visible = store.theme.sections.filter((s) => s.visible)
  return (
    <div className="grid gap-16 md:gap-24">
      {!visible.some((s) => s.id === 'hero') && <h1 className="sr-only">{store.name}</h1>}
      {visible.map((s) => <div key={s.id} className="min-w-0 empty:hidden">{SECTIONS[s.id]()}</div>)}
    </div>
  )
}

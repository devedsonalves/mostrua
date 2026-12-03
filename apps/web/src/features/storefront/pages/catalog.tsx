import { SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { type Facets, formatCents } from '@mostrua/contracts'
import { errorMessage } from '@/shared/api/client'
import { cx, imageSet, useTitle } from '@/shared/lib/utils'
import { Dialog } from '@/shared/ui/dialog'
import { GridSkeleton, ProductGrid } from '../components/product-card'
import { useStorefront } from '../lib/context'
import { useCatalog, useFacets } from '../lib/queries'

const FILTER_KEYS = ['category', 'sizes', 'colors', 'min', 'max', 'promo'] as const

/** Quatro faixas com valores redondos, a partir dos preços reais da loja. */
const priceRanges = ({ minCents, maxCents }: Facets) => {
  if (maxCents - minCents < 4000) return []
  const rough = (maxCents - minCents) / 4
  const step = Math.ceil(rough / 10 ** Math.floor(Math.log10(rough))) * 10 ** Math.floor(Math.log10(rough))
  const start = Math.floor(minCents / step) * step
  const cuts = [1, 2, 3].map((i) => start + step * i).filter((c) => c < maxCents && c > minCents)
  const label = (c: number) => formatCents(c).replace(/,00$/, '')
  return [
    ...cuts.map((c, i) => ({ min: i ? String(cuts[i - 1]) : '', max: String(c), label: i ? `${label(cuts[i - 1]!)} a ${label(c)}` : `Até ${label(c)}` })),
    ...(cuts.length ? [{ min: String(cuts.at(-1)), max: '', label: `Acima de ${label(cuts.at(-1)!)}` }] : []),
  ]
}

const Filters = ({ inCategory }: { inCategory: boolean }) => {
  const { store } = useStorefront()
  const { data } = useFacets()
  const [params, setParams] = useSearchParams()
  const update = (changes: Record<string, string>) => setParams((current) => {
    const next = new URLSearchParams(current)
    for (const [k, v] of Object.entries(changes)) if (v) next.set(k, v)
    else next.delete(k)
    return next
  }, { replace: true, preventScrollReset: true })
  const list = (key: string) => (params.get(key) ?? '').split(',').filter(Boolean)
  const toggle = (key: string, value: string) => update({ [key]: (list(key).includes(value) ? list(key).filter((v) => v !== value) : [...list(key), value]).join(',') })
  const ranges = data ? priceRanges(data) : []
  const group = (title: string, children: React.ReactNode) => <fieldset><legend className="mb-3 font-semibold">{title}</legend><div className="flex flex-wrap gap-2">{children}</div></fieldset>
  return (
    <div className="grid gap-7">
      {data?.hasPromo && <button type="button" className="sf-chip justify-self-start" aria-pressed={params.has('promo')} onClick={() => update({ promo: params.has('promo') ? '' : '1' })}>Em promoção</button>}
      {!inCategory && store.categories.length > 0 && group('Categoria', store.categories.map((c) => <button key={c.id} type="button" className="sf-chip" aria-pressed={params.get('category') === c.slug} onClick={() => update({ category: params.get('category') === c.slug ? '' : c.slug })}>{c.name}</button>))}
      {Boolean(data?.sizes.length) && group('Tamanho', data!.sizes.map((s) => <button key={s} type="button" className="sf-chip" aria-pressed={list('sizes').includes(s)} onClick={() => toggle('sizes', s)}>{s}</button>))}
      {Boolean(data?.colors.length) && group('Cor', data!.colors.map((c) => <button key={c.name} type="button" className="sf-chip" aria-pressed={list('colors').includes(c.name)} onClick={() => toggle('colors', c.name)}><span aria-hidden className="size-4 rounded-full border border-current/30" style={{ background: c.hex }} />{c.name}</button>))}
      {ranges.length > 0 && group('Preço', ranges.map((r) => {
        const on = (params.get('min') ?? '') === r.min && (params.get('max') ?? '') === r.max
        return <button key={r.label} type="button" className="sf-chip" aria-pressed={on} onClick={() => update(on ? { min: '', max: '' } : { min: r.min, max: r.max })}>{r.label}</button>
      }))}
    </div>
  )
}

export const CatalogPage = () => {
  const { store, base } = useStorefront()
  const { category: slug } = useParams()
  const [params, setParams] = useSearchParams()
  const [filtering, setFiltering] = useState(false)
  const category = store.categories.find((c) => c.slug === slug)
  const children = category ? store.categories.filter((c) => c.parentId === category.id) : []
  const parent = category && store.categories.find((c) => c.id === category.parentId)
  const filters = Object.fromEntries(FILTER_KEYS.map((k) => [k, params.get(k)]))
  const active = FILTER_KEYS.filter((k) => params.get(k)).length
  const query = useCatalog({ ...filters, ...(slug ? { category: slug } : {}), sort: params.get('sort') })
  const items = query.data?.pages.flatMap((p) => p.items) ?? []
  const total = query.data?.pages[0]?.total ?? 0
  const title = slug ? (category?.name ?? 'Categoria') : 'Catálogo'
  useTitle(`${title} | ${store.name}`)
  const clear = () => setParams(params.get('sort') ? { sort: params.get('sort')! } : {}, { replace: true })

  return (
    <>
      <div className="sf-wrap pt-4">
        {category?.coverUrl ? (
          <div className="grid grid-cols-1 overflow-hidden md:grid-cols-[1.4fr_1fr]" style={{ background: 'var(--sf-tint)', borderRadius: 'var(--sf-r)' }}>
            <div className="min-w-0 self-end p-6 md:p-12">{parent && <Link to={`${base}/categoria/${parent.slug}`} className="mb-2 inline-flex min-h-11 items-center underline underline-offset-4">{parent.name}</Link>}<h1 className="sf-h text-[clamp(2rem,9vw,3rem)] md:text-6xl xl:text-7xl">{title}</h1><p className="mt-4 max-w-md text-lg">{category.description}</p></div>
            <img {...imageSet(category.coverUrl)} sizes="(min-width: 768px) 42vw, 100vw" alt="" className="h-56 w-full object-cover md:h-96" />
          </div>
        ) : <div className="py-6"><h1 className="sf-h text-[clamp(2rem,9vw,3rem)] md:text-6xl xl:text-7xl">{title}</h1>{category?.description && <p className="mt-4 max-w-md text-lg">{category.description}</p>}</div>}
        {children.length > 0 && <nav aria-label="Subcategorias" className="mt-5 flex flex-wrap gap-2">{children.map((c) => <Link key={c.id} to={`${base}/categoria/${c.slug}`} className="sf-chip">{c.name}</Link>)}</nav>}
      </div>
      <div className="sf-wrap mt-8 grid gap-10 lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside aria-label="Filtros" className="hidden lg:block"><Filters inCategory={Boolean(slug)} /></aside>
        <div className="min-w-0">
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <p role="status" className="mr-auto">{query.isPending ? 'Carregando' : `${total} ${total === 1 ? 'produto' : 'produtos'}`}</p>
            <button type="button" className="sf-chip lg:hidden" onClick={() => setFiltering(true)}><SlidersHorizontal size={17} />Filtrar{active > 0 && ` (${active})`}</button>
            <label><span className="sr-only">Ordenar</span>
              <select className="sf-field" style={{ background: 'var(--sf-bg)' }} value={params.get('sort') ?? 'featured'} onChange={(e) => setParams((p) => { p.set('sort', e.target.value); return p }, { replace: true, preventScrollReset: true })}>
                <option value="featured">Destaques</option><option value="recent">Novidades</option><option value="price-asc">Menor preço</option><option value="price-desc">Maior preço</option>
              </select>
            </label>
          </div>
          {query.error ? <div className="py-16 text-center"><p className="mb-5">{errorMessage(query.error)}</p><Link to={`${base}/catalogo`} className="sf-btn">Ver catálogo</Link></div>
            : query.isPending ? <GridSkeleton count={8} />
            : !items.length ? <div className="py-16 text-center"><p className="sf-h text-3xl">Nada por aqui</p><p className="mt-3 mb-6">{active ? 'Nenhum produto combina com esses filtros.' : 'Os produtos chegam em breve.'}</p>{active > 0 && <button type="button" className="sf-btn" onClick={clear}>Limpar filtros</button>}</div>
            : <div className={cx('transition-opacity', query.isPlaceholderData && 'opacity-60')}><ProductGrid products={items} />{query.hasNextPage && <div className="mt-12 text-center"><button type="button" className="sf-btn" data-outline disabled={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>Mostrar mais</button></div>}</div>}
        </div>
      </div>
      <Dialog open={filtering} onClose={() => setFiltering(false)} title="Filtrar" side="bottom" className="sf-dialog" footer={<>{active > 0 && <button type="button" className="sf-btn" data-outline onClick={clear}>Limpar</button>}<button type="button" className="sf-btn flex-1" onClick={() => setFiltering(false)}>Ver {total} {total === 1 ? 'produto' : 'produtos'}</button></>}><Filters inCategory={Boolean(slug)} /></Dialog>
    </>
  )
}

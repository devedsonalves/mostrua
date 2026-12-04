import { useMutation } from '@tanstack/react-query'
import { Archive, Camera, ImageOff, LayoutGrid, List, Package, Pencil, Plus, Search, Star, Upload } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { PLANS, type ProductStatus, type ProductSummary, isPromoActive } from '@mostrua/contracts'
import { api, toQuery } from '@/shared/api/client'
import { cx, storage, thumb, useDebounced, useTitle } from '@/shared/lib/utils'
import { Button, ButtonLink, IconButton } from '@/shared/ui/button'
import { EmptyState, LoadError, Skeleton, StatusPill } from '@/shared/ui/feedback'
import { Segmented, Select } from '@/shared/ui/form'
import { Price } from '@/shared/ui/price'
import { useToast } from '@/shared/ui/toast'
import { useAdmin, useCategories, useInvalidateCatalog, useProducts, useStorePath } from '../api'
import { PLANS_LINK } from '../settings/billing'
import { PageHeader } from '../layout/admin-layout'
import { QuickAdd } from './quick-add'

const PAGE_SIZE = 24
const VIEW_KEY = 'mostrua:produtos-visao'

const Cover = ({ p, className }: { p: ProductSummary; className: string }) =>
  p.coverUrl ? <img src={thumb(p.coverUrl)} alt="" loading="lazy" className={cx('object-cover', className)} /> : <span className={cx('grid place-items-center bg-line text-ink-3', className)}><ImageOff size={20} /></span>

const Actions = ({ p }: { p: ProductSummary }) => {
  const path = useStorePath()
  const toast = useToast()
  const invalidate = useInvalidateCatalog()
  const patch = useMutation({
    mutationFn: (data: { status?: ProductStatus; featured?: boolean }) => api.patch(`${path}/products/${p.id}`, data),
    onSuccess: invalidate,
    onError: toast.error,
  })
  const next: ProductStatus = p.status === 'published' ? 'archived' : 'published'
  return (
    <div className="flex shrink-0">
      <IconButton label={p.featured ? `Tirar ${p.name} dos destaques` : `Destacar ${p.name}`} disabled={patch.isPending} onClick={() => patch.mutate({ featured: !p.featured })}>
        <Star size={18} className={p.featured ? 'fill-accent text-accent' : ''} />
      </IconButton>
      <IconButton label={next === 'published' ? `Publicar ${p.name}` : `Arquivar ${p.name}`} disabled={patch.isPending}
        onClick={() => patch.mutate({ status: next }, { onSuccess: () => toast.success(next === 'published' ? 'Produto publicado' : 'Produto arquivado') })}>
        {next === 'published' ? <Upload size={18} /> : <Archive size={18} />}
      </IconButton>
      <Link to={`/painel/produtos/${p.id}/editar`} aria-label={`Editar ${p.name}`} title="Editar" className="hidden size-11 place-items-center rounded-full text-ink-2 hover:bg-line-2 sm:grid"><Pencil size={18} /></Link>
    </div>
  )
}

/** Publicado sem foto ou sem categoria vende menos: a linha ganha destaque. */
const issueOf = (p: ProductSummary) => (p.status !== 'published' ? null : !p.coverUrl ? 'Sem foto' : !p.categoryId ? 'Sem categoria' : null)

const Row = ({ p }: { p: ProductSummary }) => {
  const issue = issueOf(p)
  return (
    <li className={cx('flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl p-2.5 md:flex-nowrap', issue ? 'bg-accent-soft' : 'bg-row')}>
      <Link to={`/painel/produtos/${p.id}`} className="flex min-w-0 flex-1 basis-64 items-center gap-4">
        <Cover p={p} className="size-14 shrink-0 rounded-xl" />
        <span className="min-w-0"><span className="block truncate font-semibold">{p.name}</span><span className={cx('block truncate text-sm', issue ? 'font-medium text-[#8F3C13]' : 'text-ink-3')}>{issue ?? p.categoryName ?? 'Sem categoria'}</span></span>
      </Link>
      <Price product={p} className="w-auto text-[15px] font-medium md:w-48" />
      <span className="hidden w-24 text-sm text-ink-2 tabular-nums lg:block">{p.views} {p.views === 1 ? 'visita' : 'visitas'}</span>
      <span className="md:w-28"><StatusPill status={p.status} /></span>
      <div className="ml-auto"><Actions p={p} /></div>
    </li>
  )
}

const GridCard = ({ p }: { p: ProductSummary }) => (
  <li className="flex flex-col rounded-card bg-white p-3">
    <Link to={`/painel/produtos/${p.id}`} className="block">
      <Cover p={p} className="aspect-4/5 w-full rounded-2xl" />
      <span className="mt-3 block truncate px-1 font-semibold">{p.name}</span>
      <Price product={p} className="block px-1 text-sm text-ink-2" />
      {isPromoActive(p) && <span className="sr-only">Em promoção</span>}
    </Link>
    <div className="mt-2 flex flex-wrap items-center justify-between"><StatusPill status={p.status} /><Actions p={p} /></div>
  </li>
)

export const ProductsPage = () => {
  useTitle('Produtos | Mostrua')
  const [params, setParams] = useSearchParams()
  const [text, setText] = useState(params.get('q') ?? '')
  const [view, setView] = useState(() => storage.get<'list' | 'grid'>(VIEW_KEY, 'list'))
  const [quick, setQuick] = useState(false)
  const categories = useCategories()
  const q = useDebounced(text)
  const update = (changes: Record<string, string>) =>
    setParams((current) => {
      const next = new URLSearchParams(current)
      for (const [k, v] of Object.entries({ page: '', ...changes })) if (v) next.set(k, v)
      else next.delete(k)
      return next
    }, { replace: true })
  useEffect(() => {
    if (q !== (params.get('q') ?? '')) update({ q })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])

  const status = params.get('status') ?? ''
  const page = Number(params.get('page') ?? 1)
  const { data, error, refetch, isPlaceholderData } = useProducts(
    toQuery({ q: params.get('q'), status, categoryId: params.get('categoria'), sort: params.get('sort'), page, pageSize: PAGE_SIZE }),
  )
  const filtering = Boolean(params.get('q') || status || params.get('categoria'))
  const { store } = useAdmin()
  const plan = PLANS[store.plan]
  // Os contadores respeitam busca e categoria; sem esses filtros, valem para a loja toda.
  const published = !params.get('q') && !params.get('categoria') ? data?.counts.published : undefined
  const atLimit = plan.productLimit !== null && published !== undefined && published >= plan.productLimit
  const pages = data ? Math.ceil(data.total / PAGE_SIZE) : 0

  return (
    <>
      <PageHeader title="Produtos">
        <Button variant="secondary" icon={<Camera size={18} />} onClick={() => setQuick(true)} className="lg:hidden">Rápido</Button>
        <ButtonLink to="/painel/produtos/novo" icon={<Plus size={18} />}>Adicionar produto</ButtonLink>
      </PageHeader>
      {atLimit && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-accent-soft p-4">
          <p className="max-w-xl font-medium">A loja chegou a {plan.productLimit} produtos publicados, o limite do plano {plan.name}. Novos produtos ficam em rascunho até você arquivar algum ou mudar de plano.</p>
          {store.role === 'owner' && <ButtonLink to={PLANS_LINK} variant="secondary">Ver planos</ButtonLink>}
        </div>
      )}
      <div className="mb-4 grid gap-3">
        <Segmented label="Status" value={status} onChange={(v) => update({ status: v })} className="sm:w-fit"
          options={[
            { value: '', label: 'Todos', count: data?.counts.all }, { value: 'published', label: 'Publicados', count: data?.counts.published },
            { value: 'draft', label: 'Rascunhos', count: data?.counts.draft }, { value: 'archived', label: 'Arquivados', count: data?.counts.archived },
          ]} />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-[1fr_200px_200px_auto]">
          <label className="relative col-span-2 md:col-span-1">
            <span className="sr-only">Buscar produtos</span>
            <Search size={18} className="pointer-events-none absolute top-3.5 left-4 text-ink-3" />
            <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Buscar por nome ou tag" className="field bg-white pl-11" />
          </label>
          <Select label="Categoria" hideLabel className="bg-white" value={params.get('categoria') ?? ''} onChange={(e) => update({ categoria: e.target.value })}>
            <option value="">Todas as categorias</option>
            {categories.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <Select label="Ordenar" hideLabel className="bg-white" value={params.get('sort') ?? 'recent'} onChange={(e) => update({ sort: e.target.value })}>
            <option value="recent">Editados há pouco</option><option value="name">Nome</option><option value="price-asc">Menor preço</option><option value="price-desc">Maior preço</option><option value="views">Mais vistos</option>
          </Select>
          <div className="hidden md:block">
            <Segmented label="Visualização" value={view} onChange={(v) => { setView(v); storage.set(VIEW_KEY, v) }}
              options={[{ value: 'list', label: <><List size={17} /><span className="sr-only">Lista</span></> }, { value: 'grid', label: <><LayoutGrid size={17} /><span className="sr-only">Grade</span></> }]} />
          </div>
        </div>
      </div>
      {error ? <LoadError error={error} retry={() => void refetch()} /> : !data ? <Skeleton className="h-96" /> : !data.items.length ? (
        filtering ? (
          <EmptyState icon={<Search />} title="Nenhum produto encontrado" action={<Button variant="secondary" onClick={() => { setText(''); setParams({}, { replace: true }) }}>Limpar filtros</Button>}>Tente outro termo ou remova algum filtro.</EmptyState>
        ) : (
          <EmptyState icon={<Package />} title="Cadastre o primeiro produto" action={<><ButtonLink to="/painel/produtos/novo">Adicionar produto</ButtonLink><Button variant="secondary" icon={<Camera size={18} />} onClick={() => setQuick(true)}>Adicionar rápido</Button></>}>Uma foto, um nome e um preço já bastam para começar.</EmptyState>
        )
      ) : (
        <div className={cx('transition-opacity', isPlaceholderData && 'opacity-60')}>
          {view === 'list'
            ? <ul className="grid grid-cols-1 gap-2 rounded-card bg-white p-3">{data.items.map((p) => <Row key={p.id} p={p} />)}</ul>
            : <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">{data.items.map((p) => <GridCard key={p.id} p={p} />)}</ul>}
          {pages > 1 && (
            <nav aria-label="Páginas" className="mt-5 flex items-center justify-center gap-3">
              <Button variant="secondary" disabled={page <= 1} onClick={() => update({ page: String(page - 1) })}>Anterior</Button>
              <span className="text-sm">Página {page} de {pages}</span>
              <Button variant="secondary" disabled={page >= pages} onClick={() => update({ page: String(page + 1) })}>Próxima</Button>
            </nav>
          )}
        </div>
      )}
      <QuickAdd open={quick} onClose={() => setQuick(false)} />
    </>
  )
}

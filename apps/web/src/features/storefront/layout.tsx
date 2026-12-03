import { useQuery } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, Outlet, ScrollRestoration, useParams, useSearchParams } from 'react-router'
import { type LockedStore, type StorefrontResponse, type StorefrontStore, type Theme, readableOn } from '@mostrua/contracts'
import { ErrorPage } from '@/app/error-page'
import { ApiError, api, errorMessage } from '@/shared/api/client'
import { listenTheme } from '@/shared/lib/preview-bridge'
import { CookieConsent } from '@/shared/ui/cookie-consent'
import { storage, useTitle } from '@/shared/lib/utils'
import { LoadError, PageLoader } from '@/shared/ui/feedback'
import { FloatingWhatsapp, Footer, Header } from './components/chrome'
import { OrderDrawer } from './components/order-drawer'
import { type OrderItem, StoreContext, type StorefrontContext, sendEvent } from './lib/context'
import { loadFonts, themeVars } from './lib/theme'
import './storefront.css'

const LOCK_TEXT: Record<LockedStore['locked'], string> = {
  unpublished: 'Esta loja abre em breve.', maintenance: 'Estamos arrumando a vitrine. Volte daqui a pouco.', password: 'Esta loja é reservada. Digite a senha para entrar.',
}
const LockedPage = ({ store, onUnlock }: { store: LockedStore; onUnlock: () => void }) => {
  useTitle(store.name)
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const { bg, ink, accent } = store.colors
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center" style={{ background: bg, color: ink }}>
      <div className="w-full max-w-sm">
        <h1 className="text-4xl font-semibold tracking-tight">{store.name}</h1>
        <p className="mt-3">{LOCK_TEXT[store.locked]}</p>
        {store.locked === 'password' && (
          <form className="mt-6 grid gap-3" onSubmit={(e) => { e.preventDefault(); api.post(`/public/stores/${store.slug}/unlock`, { password }).then(onUnlock, (err) => setError(errorMessage(err))) }}>
            <input type="password" aria-label="Senha da loja" required autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} className="min-h-12 rounded-xl border border-current bg-transparent px-4 text-center text-base" />
            {error && <p role="alert" className="font-semibold">{error}</p>}
            <button className="min-h-12 rounded-xl font-semibold" style={{ background: accent, color: readableOn(accent, bg, ink) }}>Entrar</button>
          </form>
        )}
      </div>
    </main>
  )
}

const Shell = ({ initial, base, embedded }: { initial: StorefrontStore; base: string; embedded: boolean }) => {
  const [theme, setTheme] = useState<Theme>(initial.theme)
  const [orderOpen, setOrderOpen] = useState(false)
  const orderKey = `mostrua:pedido:${initial.id}`
  const [order, setOrder] = useState<OrderItem[]>(() => storage.get(orderKey, []))
  const store = useMemo(() => ({ ...initial, theme }), [initial, theme])
  const silent = initial.preview

  useEffect(() => setTheme(initial.theme), [initial.theme])
  useEffect(() => (embedded ? listenTheme(setTheme) : undefined), [embedded])
  useEffect(() => void loadFonts(theme), [theme])
  useEffect(() => storage.set(orderKey, order), [order, orderKey])

  // Abrir a visualização rápida e depois a página do mesmo produto conta como uma visita só.
  const viewed = useRef(new Set<string>())
  const track = useCallback<StorefrontContext['track']>((event) => {
    if (silent) return
    if (event.type === 'product_view' && event.productId) {
      if (viewed.current.has(event.productId)) return
      viewed.current.add(event.productId)
    }
    sendEvent(initial.slug, event)
  }, [silent, initial.slug])
  useEffect(() => {
    // Uma visita por sessão de navegação.
    const key = `mostrua:visita:${initial.id}`
    try {
      if (sessionStorage.getItem(key)) return
      sessionStorage.setItem(key, '1')
    } catch { /* sem armazenamento, conta a cada carregamento */ }
    track({ type: 'visit' })
  }, [track, initial.id])

  const value = useMemo<StorefrontContext>(() => ({
    store, base, order, track,
    openOrder: () => setOrderOpen(true),
    addToOrder: (item) => setOrder((list) => {
      const key = `${item.productId}:${item.variant}`
      return list.some((i) => i.key === key) ? list.map((i) => (i.key === key ? { ...i, ...item, quantity: i.quantity + 1 } : i)) : [...list, { ...item, key, quantity: 1 }]
    }),
    setQuantity: (key, quantity) => setOrder((list) => (quantity < 1 ? list.filter((i) => i.key !== key) : list.map((i) => (i.key === key ? { ...i, quantity: Math.min(quantity, 99) } : i)))),
  }), [store, base, order, track])

  return (
    <StoreContext value={value}>
      <div className="sf min-h-dvh" data-preset={theme.preset} style={themeVars(theme)}>
        {initial.preview && !embedded && (
          <p className="flex flex-wrap items-center justify-center gap-x-4 bg-night px-4 text-sm text-white"><span className="py-2">Você está vendo a loja como lojista. Suas visitas não contam.</span>{base && <Link to="/painel" className="flex min-h-11 items-center font-semibold underline">Ir para o painel</Link>}</p>
        )}
        <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-black focus:px-5 focus:py-3 focus:text-white">Ir para o conteúdo</a>
        <Header />
        <main id="conteudo"><Outlet /></main>
        <Footer />
        <FloatingWhatsapp />
        <OrderDrawer open={orderOpen} onClose={() => setOrderOpen(false)} />
        {/* Na prévia do lojista nada é medido, então não há o que perguntar. */}
        {!initial.preview && !embedded && <CookieConsent tone="store" />}
      </div>
      <ScrollRestoration />
    </StoreContext>
  )
}

export const StorefrontLayout = ({ hostSlug }: { hostSlug?: string }) => {
  const params = useParams()
  const [search] = useSearchParams()
  // Guardado na chegada: a navegação dentro da prévia não carrega o parâmetro adiante.
  const [embedded] = useState(() => search.get('preview') === '1')
  const slug = hostSlug ?? params.slug ?? ''
  const { data, error, refetch } = useQuery({ queryKey: ['storefront', slug, embedded], queryFn: () => api.get<StorefrontResponse>(`/public/stores/${slug}${embedded ? '?preview=1' : ''}`) })
  if (error instanceof ApiError && error.status === 404) return <ErrorPage notFound />
  if (error) return <div className="mx-auto max-w-lg p-6"><LoadError error={error} retry={() => void refetch()} /></div>
  if (!data) return <PageLoader />
  if (data.locked) return <LockedPage store={data} onUnlock={() => void refetch()} />
  return <Shell key={data.id} initial={data} base={hostSlug ? '' : `/s/${slug}`} embedded={embedded} />
}

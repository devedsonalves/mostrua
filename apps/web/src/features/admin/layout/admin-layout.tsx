import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell, ChevronsUpDown, ExternalLink, LayoutGrid, LogOut, Package, Palette, Plus, Settings, Tags } from 'lucide-react'
import { type ReactNode, useMemo, useState } from 'react'
import { NavLink, Navigate, Outlet, useNavigate } from 'react-router'
import type { StoreDetails } from '@mostrua/contracts'
import { api } from '@/shared/api/client'
import { cx, formatNumber, storage, timeAgo } from '@/shared/lib/utils'
import { Brand } from '@/shared/ui/brand'
import { ButtonLink, IconButton, buttonClass } from '@/shared/ui/button'
import { Dialog } from '@/shared/ui/dialog'
import { LoadError, PageLoader } from '@/shared/ui/feedback'
import { activeStore } from '../active-store'
import { AdminStoreContext, storeKey, useAdmin, useOverview, useSession } from '../api'

const NAV = [
  { to: '/painel', label: 'Visão geral', short: 'Início', icon: LayoutGrid, end: true },
  { to: '/painel/produtos', label: 'Produtos', short: 'Produtos', icon: Package },
  { to: '/painel/categorias', label: 'Categorias', short: 'Categorias', icon: Tags },
  { to: '/painel/personalizar', label: 'Personalizar', short: 'Visual', icon: Palette },
  { to: '/painel/configuracoes', label: 'Configurações', short: 'Ajustes', icon: Settings },
]

export const storeUrl = (slug: string) => `/s/${slug}`

const WeekCard = () => {
  const { data } = useOverview()
  if (!data) return null
  const { bySource, visits } = data.week
  const segments = [
    { label: 'WhatsApp', n: bySource.whatsapp, color: 'bg-accent' },
    { label: 'Instagram', n: bySource.instagram, color: 'bg-[#EBC4AE]' },
    { label: 'Direto e outros', n: bySource.direct + bySource.other, color: 'bg-mute' },
  ]
  return (
    <div className="rounded-card bg-night p-4 text-white">
      <p className="text-sm text-white/75">Esta semana</p>
      <p className="text-2xl font-semibold tabular-nums">{formatNumber(visits)} <span className="text-sm font-normal">{visits === 1 ? 'visita' : 'visitas'}</span></p>
      <div aria-hidden className="my-3 flex h-2 gap-0.5 overflow-hidden rounded-full">
        {visits ? segments.map((s) => s.n > 0 && <div key={s.label} className={s.color} style={{ flexGrow: s.n }} />) : <div className="flex-1 bg-white/20" />}
      </div>
      <ul className="grid gap-1 text-[13px]">
        {segments.map((s) => (
          <li key={s.label} className="flex items-center gap-2"><span aria-hidden className={cx('size-2 rounded-full', s.color)} />{s.label}<span className="ml-auto tabular-nums">{s.n}</span></li>
        ))}
      </ul>
    </div>
  )
}

const Sidebar = ({ onSwitch }: { onSwitch: () => void }) => {
  const { store } = useAdmin()
  const { data } = useOverview()
  return (
    <aside className="sticky top-0 hidden h-dvh w-[236px] shrink-0 flex-col gap-5 overflow-y-auto bg-white p-4 lg:flex">
      <div className="px-2 pt-2"><Brand /></div>
      <button onClick={onSwitch} className="flex min-h-12 items-center gap-2 rounded-field bg-shell px-4 text-left font-semibold">
        <span className="min-w-0 flex-1 truncate">{store.name}</span><ChevronsUpDown size={16} className="text-ink-3" /><span className="sr-only">Trocar de loja</span>
      </button>
      <nav aria-label="Principal" className="grid gap-1">
        {NAV.map(({ to, label, icon: Icon, end }) => {
          const drafts = to === '/painel/produtos' ? data?.products.draft : 0
          return (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => cx('group flex min-h-12 items-center gap-3 rounded-full p-1.5 pr-4 text-[15px] font-medium transition-colors', isActive ? 'bg-ink text-white' : 'text-ink-2 hover:bg-line-2')}>
              {({ isActive }) => (
                <>
                  <span className={cx('grid size-9 place-items-center rounded-full', isActive ? 'bg-white/15' : 'bg-shell')}><Icon size={17} /></span>
                  {label}
                  {Boolean(drafts) && <span title={`${drafts} em rascunho`} className="ml-auto rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-ink">{drafts}</span>}
                </>
              )}
            </NavLink>
          )
        })}
      </nav>
      <div className="mt-auto"><WeekCard /></div>
    </aside>
  )
}

const SEEN_KEY = 'mostrua:notificacoes'
const Notifications = () => {
  const { store } = useAdmin()
  const { data } = useOverview()
  const [open, setOpen] = useState(false)
  const [seen, setSeen] = useState(() => storage.get<Record<string, string>>(SEEN_KEY, {}))
  const items = data?.activities ?? []
  const unread = Boolean(items[0] && items[0].createdAt > (seen[store.id] ?? ''))
  const show = () => {
    setOpen(true)
    if (!items[0]) return
    const next = { ...seen, [store.id]: items[0].createdAt }
    setSeen(next)
    storage.set(SEEN_KEY, next)
  }
  return (
    <>
      <IconButton label={unread ? 'Notificações, há novidades' : 'Notificações'} onClick={show} className="relative bg-white">
        <Bell size={18} />{unread && <span aria-hidden className="absolute top-2.5 right-2.5 size-2.5 rounded-full border-2 border-white bg-accent" />}
      </IconButton>
      <Dialog open={open} onClose={() => setOpen(false)} title="Notificações" side="right">
        {items.length ? (
          <ul className="grid gap-2">{items.map((a) => <li key={a.id} className="rounded-2xl bg-row p-4"><p className="font-medium">{a.message}</p><p className="text-sm text-ink-3">{a.userName && `${a.userName}, `}{timeAgo(a.createdAt)}</p></li>)}</ul>
        ) : <p className="text-ink-2">As mudanças feitas na loja aparecem aqui.</p>}
      </Dialog>
    </>
  )
}

const StoreSwitcher = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const { user, store, selectStore } = useAdmin()
  const client = useQueryClient()
  const navigate = useNavigate()
  const logout = async () => {
    await api.post('/auth/logout').catch(() => null)
    client.clear()
    navigate('/entrar', { replace: true })
  }
  return (
    <Dialog open={open} onClose={onClose} title="Suas lojas" footer={<button onClick={logout} className={buttonClass('ghost')}><LogOut size={17} />Sair da conta</button>}>
      <ul className="grid gap-2">
        {user.stores.map((s) => (
          <li key={s.id}>
            <button aria-current={s.id === store.id} onClick={() => { selectStore(s.id); onClose(); navigate('/painel') }} className="flex min-h-14 w-full items-center justify-between rounded-field border-2 border-transparent bg-row px-4 text-left aria-current:border-ink">
              <span><span className="block font-semibold">{s.name}</span><span className="block font-mono text-xs text-ink-3">{s.slug}</span></span>
            </button>
          </li>
        ))}
      </ul>
      <ButtonLink to="/cadastro?nova" variant="secondary" icon={<Plus size={17} />} className="mt-3 w-full">Criar outra loja</ButtonLink>
    </Dialog>
  )
}

export const PageHeader = ({ title, children }: { title: string; children?: ReactNode }) => {
  const { store } = useAdmin()
  return (
    <header className="mb-6 flex flex-wrap items-center gap-3">
      <h1 className="mr-auto text-[28px] leading-tight font-semibold tracking-tight">{title}</h1>
      {children}
      <a href={storeUrl(store.slug)} target="_blank" rel="noreferrer" aria-label="Abrir a loja" title="Abrir a loja" className="hidden size-11 place-items-center rounded-full bg-white text-ink-2 sm:grid"><ExternalLink size={18} /></a>
      <span className="hidden lg:block"><Notifications /></span>
    </header>
  )
}

export const AdminLayout = () => {
  const session = useSession()
  const [selected, setSelected] = useState(activeStore.get)
  const [switching, setSwitching] = useState(false)
  const user = session.data
  const storeId = (user?.stores.find((s) => s.id === selected) ?? user?.stores[0])?.id
  const details = useQuery({ queryKey: storeKey(storeId ?? '', 'details'), queryFn: () => api.get<StoreDetails>(`/stores/${storeId}`), enabled: Boolean(storeId) })
  const context = useMemo(
    () => user && details.data ? { user, store: details.data, selectStore: (id: string) => { activeStore.set(id); setSelected(id) } } : null,
    [user, details.data],
  )

  if (session.isPending) return <PageLoader />
  if (session.error) return <LoadError error={session.error} retry={() => void session.refetch()} />
  if (!user) return <Navigate to="/entrar" replace />
  if (!storeId) return <Navigate to="/cadastro" replace />
  if (details.error) return <LoadError error={details.error} retry={() => void details.refetch()} />
  if (!context) return <PageLoader />
  return (
    <AdminStoreContext value={context}>
      <a href="#conteudo" className="sr-only z-50 rounded-full bg-ink px-5 py-3 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Ir para o conteúdo</a>
      <div className="min-h-dvh bg-shell">
        <div className="flex min-h-dvh">
          <Sidebar onSwitch={() => setSwitching(true)} />
          {/* A chave remonta as telas ao trocar de loja, descartando rascunhos locais da anterior. */}
          <div key={context.store.id} className="min-w-0 flex-1 pb-28 lg:pb-6">
            <div className="sticky top-0 z-20 flex items-center justify-between gap-2 bg-shell/95 px-4 py-2 backdrop-blur lg:hidden">
              <button onClick={() => setSwitching(true)} className="flex min-h-11 min-w-0 items-center gap-2 font-semibold"><span className="truncate">{context.store.name}</span><ChevronsUpDown size={16} /><span className="sr-only">Trocar de loja</span></button>
              <div className="flex gap-2">
                <a href={storeUrl(context.store.slug)} target="_blank" rel="noreferrer" aria-label="Abrir a loja" className="grid size-11 place-items-center rounded-full bg-white text-ink-2"><ExternalLink size={18} /></a>
                <Notifications />
              </div>
            </div>
            <main id="conteudo" className="mx-auto max-w-[1220px] px-4 pt-4 sm:px-6 lg:pt-8"><Outlet /></main>
          </div>
        </div>
      </div>
      <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-white px-1 pb-[env(safe-area-inset-bottom)] lg:hidden">
        {NAV.map(({ to, short, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => cx('flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium', isActive ? 'text-ink' : 'text-ink-3')}>
            {({ isActive }) => <><span className={cx('grid h-8 w-12 place-items-center rounded-full', isActive && 'bg-ink text-white')}><Icon size={18} /></span>{short}</>}
          </NavLink>
        ))}
      </nav>
      <StoreSwitcher open={switching} onClose={() => setSwitching(false)} />
    </AdminStoreContext>
  )
}

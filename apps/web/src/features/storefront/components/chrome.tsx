import { Menu, Search, ShoppingBag } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { cx, thumb } from '@/shared/lib/utils'
import { useAppConfig } from '@/features/admin/api'
import { openCookiePreferences } from '@/shared/lib/consent'
import { Dialog } from '@/shared/ui/dialog'
import { contactFor } from '../lib/contact'
import { useStorefront } from '../lib/context'
import { WhatsappIcon } from './whatsapp-icon'

export const Header = () => {
  const { store, base, order, openOrder } = useStorefront()
  const [menu, setMenu] = useState(false)
  const { theme } = store
  const count = order.reduce((n, i) => n + i.quantity, 0)
  const roots = store.categories.filter((c) => !c.parentId)
  const center = theme.header.logoPos === 'center'
  const links = (
    <nav aria-label="Categorias" className="hidden min-w-0 gap-6 overflow-hidden lg:flex">
      <Link to={`${base}/catalogo`} className="flex min-h-11 items-center whitespace-nowrap hover:underline hover:underline-offset-8">Catálogo</Link>
      {roots.slice(0, 5).map((c) => <Link key={c.id} to={`${base}/categoria/${c.slug}`} className="flex min-h-11 items-center whitespace-nowrap hover:underline hover:underline-offset-8">{c.name}</Link>)}
    </nav>
  )
  return (
    <>
      {theme.header.announcement.enabled && theme.header.announcement.text && <p className="px-4 py-2.5 text-center text-sm font-medium" style={{ background: 'var(--sf-ink)', color: 'var(--sf-on-ink)' }}>{theme.header.announcement.text}</p>}
      <header className="sticky top-0 z-20" style={{ background: 'var(--sf-bg)' }}>
        <div className={cx('sf-wrap grid min-h-16 items-center gap-4', center ? 'grid-cols-[1fr_auto_1fr]' : 'grid-cols-[auto_1fr_auto] lg:grid-cols-[auto_1fr_auto]')}>
          {center && <div className="flex"><button type="button" aria-label="Abrir menu" onClick={() => setMenu(true)} className="-ml-3 grid size-11 place-items-center lg:hidden"><Menu size={22} /></button>{links}</div>}
          <Link to={base || '/'} className="sf-h flex min-h-11 items-center text-xl md:text-2xl">{theme.logoUrl ? <img src={thumb(theme.logoUrl)} alt={store.name} className="max-h-10 max-w-40 object-contain" /> : store.name}</Link>
          {!center && <div className="flex justify-center">{links}</div>}
          <div className="-mr-3 flex justify-end">
            <Link to={`${base}/busca`} aria-label="Buscar" className="grid size-11 place-items-center"><Search size={21} /></Link>
            {theme.whatsapp.orderList && (
              <button type="button" onClick={openOrder} aria-label={`Lista de pedido, ${count} ${count === 1 ? 'item' : 'itens'}`} className="relative grid size-11 place-items-center"><ShoppingBag size={21} />
                {count > 0 && <span aria-hidden className="absolute top-0.5 right-0 grid h-5 min-w-5 place-items-center rounded-full px-1 text-xs font-bold" style={{ background: 'var(--sf-accent)', color: 'var(--sf-on-accent)' }}>{count}</span>}</button>
            )}
            {!center && <button type="button" aria-label="Abrir menu" onClick={() => setMenu(true)} className="grid size-11 place-items-center lg:hidden"><Menu size={22} /></button>}
          </div>
        </div>
      </header>
      <Dialog open={menu} onClose={() => setMenu(false)} title="Menu" side="right" className="sf-dialog">
        <nav aria-label="Menu" className="grid" onClick={(e) => (e.target as HTMLElement).closest('a') && setMenu(false)}>
          <Link to={`${base}/catalogo`} className="sf-h flex min-h-14 items-center text-2xl">Catálogo</Link>
          {roots.map((c) => (
            <div key={c.id} className="border-t" style={{ borderColor: 'var(--sf-line)' }}>
              <Link to={`${base}/categoria/${c.slug}`} className="sf-h flex min-h-14 items-center text-2xl">{c.name}</Link>
              {store.categories.filter((s) => s.parentId === c.id).map((s) => <Link key={s.id} to={`${base}/categoria/${s.slug}`} className="flex min-h-11 items-center pl-4">{s.name}</Link>)}
            </div>
          ))}
        </nav>
      </Dialog>
    </>
  )
}

const SOCIAL_URL = { instagram: 'https://instagram.com/', facebook: 'https://facebook.com/', tiktok: 'https://tiktok.com/@', pinterest: 'https://pinterest.com/' } as const
const SOCIAL_NAME = { instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', pinterest: 'Pinterest' } as const

export const Footer = () => {
  const { store, base, track } = useStorefront()
  const socials = (Object.keys(SOCIAL_URL) as (keyof typeof SOCIAL_URL)[]).filter((k) => store.social[k])
  const contact = contactFor(store, `Olá, ${store.name}!`)
  const legalBase = useAppConfig().data?.appUrl ?? ''
  return (
    <footer className="mt-24 pt-14 pb-28" style={{ background: 'var(--sf-ink)', color: 'var(--sf-on-ink)' }}>
      <div className="sf-wrap grid gap-10 md:grid-cols-[2fr_1fr_1fr]">
        <div><p className="sf-h text-3xl">{store.name}</p><p className="mt-3 max-w-md">{store.theme.footer.text || store.description}</p></div>
        <nav aria-label="Rodapé" className="grid content-start">{store.categories.filter((c) => !c.parentId).map((c) => <Link key={c.id} to={`${base}/categoria/${c.slug}`} className="flex min-h-11 items-center hover:underline">{c.name}</Link>)}</nav>
        <div className="grid content-start">
          {contact && <a href={contact.href} target="_blank" rel="noreferrer" onClick={() => track({ type: 'whatsapp_click' })} className="flex min-h-11 items-center gap-2 hover:underline">{contact.isWhatsapp && <WhatsappIcon size={18} />}Falar {contact.label}</a>}
          {socials.map((k) => <a key={k} href={SOCIAL_URL[k] + store.social[k]} target="_blank" rel="noreferrer" className="flex min-h-11 items-center hover:underline">{SOCIAL_NAME[k]}</a>)}
          {store.address && <p className="py-2">{store.address}</p>}
          {store.openingHours && <p className="py-2">{store.openingHours}</p>}
        </div>
      </div>
      <div className="sf-wrap mt-12 flex flex-wrap gap-x-6 gap-y-1 border-t border-current/15 pt-6 text-sm opacity-75">
        <a href={`${legalBase}/privacidade`} className="flex min-h-11 items-center hover:underline">Privacidade</a>
        <button type="button" onClick={openCookiePreferences} className="flex min-h-11 items-center hover:underline">Preferências de cookies</button>
        {store.badge && <a href={`${legalBase}/?utm_source=selo&utm_medium=${encodeURIComponent(store.slug)}`} target="_blank" rel="noreferrer" className="flex min-h-11 items-center hover:underline sm:ml-auto">Feito com Mostrua</a>}
      </div>
    </footer>
  )
}

export const FloatingWhatsapp = () => {
  const { store, track } = useStorefront()
  if (!store.theme.whatsapp.floating || !store.whatsapp) return null
  return (
    <a href={contactFor(store, `Olá, ${store.name}! Estou vendo a vitrine e queria uma ajuda.`)!.href} target="_blank" rel="noreferrer" onClick={() => track({ type: 'whatsapp_click' })}
      aria-label="Falar pelo WhatsApp" className="fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-20 grid size-14 place-items-center rounded-full bg-[#25D366] text-[#0B2E17] shadow-lg"><WhatsappIcon size={28} /></a>
  )
}

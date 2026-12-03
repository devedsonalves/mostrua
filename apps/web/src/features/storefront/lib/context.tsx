import { createContext, useContext } from 'react'
import type { Source, StorefrontStore, TrackEvent } from '@mostrua/contracts'
import { api } from '@/shared/api/client'
import { storage } from '@/shared/lib/utils'
import { consent } from '@/shared/lib/consent'

export interface OrderItem {
  key: string
  productId: string
  slug: string
  name: string
  variant: string
  priceCents: number
  coverUrl: string | null
  quantity: number
}
export interface StorefrontContext {
  store: StorefrontStore
  /** '' no domínio da loja; '/s/slug' no domínio da plataforma. */
  base: string
  order: OrderItem[]
  addToOrder: (item: Omit<OrderItem, 'key' | 'quantity'>) => void
  setQuantity: (key: string, quantity: number) => void
  openOrder: () => void
  track: (event: Pick<TrackEvent, 'type' | 'productId' | 'term'>) => void
}
export const StoreContext = createContext<StorefrontContext | null>(null)
export const useStorefront = () => {
  const value = useContext(StoreContext)
  if (!value) throw new Error('useStorefront fora do StorefrontLayout')
  return value
}

const VISITOR_KEY = 'mostrua:visitante'
// randomUUID exige HTTPS; getRandomValues não.
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
let sessionVisitor: string | null = null
/**
 * Com consentimento de medição, o identificador fica no navegador e reconhece quem volta.
 * Sem ele, vive só na memória desta aba: a visita conta, mas não é ligada a visitas futuras.
 */
const visitorId = () => {
  if (!consent.allowsMeasurement()) return (sessionVisitor ??= newId())
  const current = storage.get<string | null>(VISITOR_KEY, null)
  if (current) return current
  const id = sessionVisitor ?? newId()
  storage.set(VISITOR_KEY, id)
  return id
}

const detectSource = (): Source => {
  // O navegador do Instagram se identifica; o WhatsApp quase nunca, por isso os links do painel levam utm_source.
  const browser = `${document.referrer} ${navigator.userAgent}`.toLowerCase()
  const utm = new URLSearchParams(location.search).get('utm_source')?.toLowerCase() ?? ''
  for (const hint of [browser, utm]) {
    if (/instagram/.test(hint)) return 'instagram'
    if (/whatsapp|wa\.me/.test(hint)) return 'whatsapp'
  }
  return document.referrer && new URL(document.referrer).host !== location.host ? 'other' : 'direct'
}
/** Calculada na chegada: depois de navegar, o referrer e a UTM já não dizem de onde a pessoa veio. */
const source = detectSource()

export const sendEvent = (slug: string, event: Pick<TrackEvent, 'type' | 'productId' | 'term'>) =>
  void api.post(`/public/stores/${slug}/events`, { ...event, source, visitorId: visitorId() }).catch(() => null)

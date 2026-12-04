import { z } from 'zod'
import { idSchema } from './common.js'

/**
 * `order_item` registra cada produto de uma lista de pedido enviada. Entra no desempenho do produto,
 * mas não no total da loja, onde o pedido inteiro vale um único `whatsapp_click`.
 */
export const EVENT_TYPES = ['visit', 'product_view', 'whatsapp_click', 'search', 'order_item'] as const
export const SOURCES = ['whatsapp', 'instagram', 'direct', 'other'] as const
export type Source = (typeof SOURCES)[number]

export const trackEventSchema = z.object({
  type: z.enum(EVENT_TYPES),
  productId: idSchema.optional(),
  source: z.enum(SOURCES).default('direct'),
  term: z.string().trim().max(80).optional(),
  visitorId: z.string().min(8).max(64),
})
export type TrackEvent = z.output<typeof trackEventSchema>

export interface Activity {
  id: string
  message: string
  userName: string | null
  createdAt: string
}
export interface Overview {
  week: { visits: number; previousVisits: number; whatsappClicks: number; previousWhatsappClicks: number; bySource: Record<Source, number> }
  products: { published: number; draft: number; archived: number }
  categories: number
  months: { month: string; visits: number; whatsappClicks: number }[]
  /** No plano gratuito o histórico mensal não vem: `months` fica vazio. */
  historyLocked: boolean
  topProducts: { id: string; name: string; coverUrl: string | null; views: number; whatsappClicks: number }[]
  activities: Activity[]
  checklist: { id: 'product' | 'category' | 'customize' | 'whatsapp' | 'publish'; done: boolean }[]
}
export interface ProductPerformance {
  views: number
  whatsappClicks: number
  bySource: Record<Source, number>
  days: { day: string; views: number; whatsappClicks: number }[]
}

/** Por quanto tempo os eventos das lojas são guardados. A política de privacidade cita este prazo. */
export const EVENT_RETENTION_MONTHS = 24

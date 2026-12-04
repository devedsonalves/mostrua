import { z } from 'zod'
import { slugSchema } from './common.js'
import type { ProductDetails } from './catalog.js'
import type { Social } from './store.js'
import type { Theme } from './theme.js'

const csv = z
  .string()
  .max(400)
  .default('')
  .transform((v) => v.split(',').map((s) => s.trim()).filter(Boolean))

export const CATALOG_SORTS = ['featured', 'recent', 'price-asc', 'price-desc'] as const
export const catalogQuerySchema = z.object({
  q: z.string().trim().max(100).default(''),
  category: slugSchema.optional(),
  sizes: csv,
  colors: csv,
  tags: csv,
  min: z.coerce.number().int().min(0).optional(),
  max: z.coerce.number().int().min(0).optional(),
  promo: z.enum(['1']).optional(),
  featured: z.enum(['1']).optional(),
  sort: z.enum(CATALOG_SORTS).default('featured'),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  pageSize: z.coerce.number().int().min(1).max(48).default(24),
})
export type CatalogQuery = z.output<typeof catalogQuerySchema>

export interface StorefrontCategory {
  id: string
  name: string
  slug: string
  description: string
  coverUrl: string | null
  parentId: string | null
  productCount: number
}
export interface StorefrontStore {
  locked: false
  preview: boolean
  /** Selo "Feito com Mostrua" no rodapé (plano gratuito). */
  badge: boolean
  id: string
  name: string
  slug: string
  segment: string
  description: string
  email: string
  address: string
  openingHours: string
  whatsapp: string
  whatsappTemplate: string
  social: Social
  maxInstallments: number
  theme: Theme
  categories: StorefrontCategory[]
}
export interface LockedStore {
  locked: 'password' | 'maintenance' | 'unpublished'
  name: string
  slug: string
  colors: Theme['colors']
}
export type StorefrontResponse = StorefrontStore | LockedStore

export interface StorefrontProduct {
  id: string
  name: string
  slug: string
  priceCents: number
  promoPriceCents: number | null
  promoStartsAt: string | null
  promoEndsAt: string | null
  coverUrl: string | null
  coverAlt: string
  hoverUrl: string | null
  categoryName: string | null
  colors: { name: string; hex: string }[]
  hasOptions: boolean
  soldOut: boolean
}
export type StorefrontProductDetails = Omit<ProductDetails, 'status' | 'tags' | 'createdAt' | 'updatedAt'> & {
  categorySlug: string | null
  categoryName: string | null
  soldOut: boolean
  related: StorefrontProduct[]
}
export interface Facets {
  sizes: string[]
  colors: { name: string; hex: string }[]
  minCents: number
  maxCents: number
  hasPromo: boolean
}

import { z } from 'zod'
import { hexColorSchema, idSchema, mediaUrlSchema, slugSchema } from './common.js'

export const PRODUCT_STATUSES = ['draft', 'published', 'archived'] as const
export type ProductStatus = (typeof PRODUCT_STATUSES)[number]

const label = z.string().trim().min(1).max(40)
export const productOptionsSchema = z.object({
  colors: z.array(z.object({ name: label, hex: hexColorSchema })).max(20),
  sizes: z.array(label).max(20),
  materials: z.array(label).max(10),
})
export type ProductOptions = z.infer<typeof productOptionsSchema>

export const variantSchema = z.object({
  color: z.string().max(40).nullable(),
  size: z.string().max(40).nullable(),
  material: z.string().max(40).nullable(),
  available: z.boolean(),
})
export type Variant = z.infer<typeof variantSchema>

export const imageSchema = z.object({ url: mediaUrlSchema, alt: z.string().trim().max(200) })
export type ProductImage = z.infer<typeof imageSchema>

const productFields = z.object({
  name: z.string().trim().min(2, 'Informe o nome do produto').max(120),
  slug: slugSchema.optional(),
  descriptionHtml: z.string().max(20_000).default(''),
  priceCents: z.number().int().min(0, 'Informe o preço').max(100_000_000),
  promoPriceCents: z.number().int().min(0).max(100_000_000).nullable().default(null),
  promoStartsAt: z.iso.datetime({ offset: true }).nullable().default(null),
  promoEndsAt: z.iso.datetime({ offset: true }).nullable().default(null),
  categoryId: idSchema.nullable().default(null),
  status: z.enum(PRODUCT_STATUSES).default('draft'),
  featured: z.boolean().default(false),
  tags: z.array(z.string().trim().toLowerCase().min(1).max(40)).max(20).default([]),
  details: z.array(z.object({ title: label, body: z.string().trim().max(2000) })).max(8).default([]),
  options: productOptionsSchema.default({ colors: [], sizes: [], materials: [] }),
  variants: z.array(variantSchema).max(500, 'São no máximo 500 combinações por produto').default([]),
  images: z.array(imageSchema).max(12, 'São no máximo 12 imagens por produto').default([]),
  seoTitle: z.string().trim().max(70).default(''),
  seoDescription: z.string().trim().max(170).default(''),
})

export const productInputSchema = productFields
  .refine((p) => p.promoPriceCents === null || p.promoPriceCents < p.priceCents, {
    path: ['promoPriceCents'],
    message: 'O preço promocional precisa ser menor que o preço',
  })
  .refine((p) => !p.promoStartsAt || !p.promoEndsAt || new Date(p.promoStartsAt) < new Date(p.promoEndsAt), {
    path: ['promoEndsAt'],
    message: 'O fim da promoção precisa ser depois do início',
  })
  .refine((p) => p.status !== 'published' || p.priceCents > 0, { path: ['priceCents'], message: 'Informe o preço para publicar' })

export type ProductInput = z.input<typeof productInputSchema>
export type ProductData = z.output<typeof productInputSchema>

/** Atualização rápida (status e destaque) a partir da listagem. */
export const productPatchSchema = z
  .object({ status: z.enum(PRODUCT_STATUSES), featured: z.boolean() })
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Nada para atualizar')

export const PRODUCT_SORTS = ['recent', 'name', 'price-asc', 'price-desc', 'views'] as const
export const productQuerySchema = z.object({
  q: z.string().trim().max(100).default(''),
  status: z.enum(PRODUCT_STATUSES).optional(),
  categoryId: idSchema.optional(),
  sort: z.enum(PRODUCT_SORTS).default('recent'),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(24),
})
export type ProductQuery = z.output<typeof productQuerySchema>

export interface ProductSummary {
  id: string
  name: string
  slug: string
  status: ProductStatus
  featured: boolean
  priceCents: number
  promoPriceCents: number | null
  promoStartsAt: string | null
  promoEndsAt: string | null
  categoryId: string | null
  categoryName: string | null
  coverUrl: string | null
  coverAlt: string
  views: number
  updatedAt: string
}
export interface ProductList {
  items: ProductSummary[]
  total: number
  page: number
  pageSize: number
  counts: Record<ProductStatus | 'all', number>
}
export interface ProductDetails extends ProductData {
  id: string
  slug: string
  createdAt: string
  updatedAt: string
}

/** Combina todas as opções, preservando a disponibilidade já definida. */
export const combineVariants = (options: ProductOptions, current: Variant[]): Variant[] => {
  const axis = (values: string[]): (string | null)[] => (values.length ? values : [null])
  const key = (v: Omit<Variant, 'available'>) => JSON.stringify([v.color, v.size, v.material])
  const known = new Map(current.map((v) => [key(v), v.available]))
  if (!options.colors.length && !options.sizes.length && !options.materials.length) return []
  return axis(options.colors.map((c) => c.name)).flatMap((color) =>
    axis(options.sizes).flatMap((size) =>
      axis(options.materials).map((material) => {
        const v = { color, size, material }
        return { ...v, available: known.get(key(v)) ?? true }
      }),
    ),
  )
}

export const categoryInputSchema = z.object({
  name: z.string().trim().min(2, 'Informe o nome da categoria').max(60),
  description: z.string().trim().max(400).default(''),
  coverUrl: mediaUrlSchema.nullable().default(null),
  parentId: idSchema.nullable().default(null),
  visible: z.boolean().default(true),
})
export type CategoryInput = z.output<typeof categoryInputSchema>
export const reorderSchema = z.object({ ids: z.array(idSchema).min(1).max(200) })

export interface Category extends CategoryInput {
  id: string
  slug: string
  position: number
  productCount: number
}

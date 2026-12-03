import { sql } from 'drizzle-orm'
import {
  type AnyPgColumn, bigserial, boolean, check, index, integer, jsonb, pgEnum, pgTable, primaryKey, text, timestamp, unique, uniqueIndex, uuid,
} from 'drizzle-orm/pg-core'
import type { ProductOptions, Social, Theme } from '@mostrua/contracts'

const ts = (name: string) => timestamp(name, { withTimezone: true })
const id = () => uuid('id').primaryKey().defaultRandom()
const createdAt = () => ts('created_at').notNull().defaultNow()
const updatedAt = () => ts('updated_at').notNull().defaultNow().$onUpdate(() => new Date())
const storeRef = () => uuid('store_id').notNull().references(() => stores.id, { onDelete: 'cascade' })

export const roleEnum = pgEnum('role', ['owner', 'staff'])
export const visibilityEnum = pgEnum('visibility', ['public', 'password', 'maintenance'])
export const productStatusEnum = pgEnum('product_status', ['draft', 'published', 'archived'])
export const domainStatusEnum = pgEnum('domain_status', ['pending', 'verified'])
export const eventTypeEnum = pgEnum('event_type', ['visit', 'product_view', 'whatsapp_click', 'search', 'order_item'])
export const sourceEnum = pgEnum('event_source', ['whatsapp', 'instagram', 'direct', 'other'])

export const users = pgTable('users', {
  id: id(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash'),
  googleId: text('google_id').unique(),
  createdAt: createdAt(),
})

export const sessions = pgTable(
  'sessions',
  {
    tokenHash: text('token_hash').primaryKey(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: ts('expires_at').notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('sessions_user_idx').on(t.userId), index('sessions_expires_idx').on(t.expiresAt)],
)

export const passwordResets = pgTable('password_resets', {
  tokenHash: text('token_hash').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: ts('expires_at').notNull(),
})

export const stores = pgTable('stores', {
  id: id(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  segment: text('segment').notNull().default(''),
  description: text('description').notNull().default(''),
  email: text('email').notNull().default(''),
  address: text('address').notNull().default(''),
  openingHours: text('opening_hours').notNull().default(''),
  whatsapp: text('whatsapp').notNull().default(''),
  whatsappTemplate: text('whatsapp_template').notNull(),
  social: jsonb('social').$type<Social>().notNull(),
  maxInstallments: integer('max_installments').notNull().default(1),
  seoTitle: text('seo_title').notNull().default(''),
  seoDescription: text('seo_description').notNull().default(''),
  ogImageUrl: text('og_image_url'),
  visibility: visibilityEnum('visibility').notNull().default('public'),
  passwordHash: text('password_hash'),
  publishedAt: ts('published_at'),
  plan: text('plan').notNull().default('free'),
  theme: jsonb('theme').$type<Theme>().notNull(),
  draftTheme: jsonb('draft_theme').$type<Theme>().notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})

export const memberships = pgTable(
  'memberships',
  {
    storeId: storeRef(),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    role: roleEnum('role').notNull(),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.storeId] }), index('memberships_store_idx').on(t.storeId)],
)

/** Um mesmo hostname pode ser reivindicado por várias lojas, mas só uma consegue verificá-lo. */
export const domains = pgTable(
  'domains',
  {
    id: id(),
    storeId: storeRef().unique(),
    hostname: text('hostname').notNull(),
    token: text('token').notNull(),
    status: domainStatusEnum('status').notNull().default('pending'),
    lastCheckedAt: ts('last_checked_at'),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex('domains_verified_hostname_idx').on(t.hostname).where(sql`${t.status} = 'verified'`)],
)

export const categories = pgTable(
  'categories',
  {
    id: id(),
    storeId: storeRef(),
    parentId: uuid('parent_id').references((): AnyPgColumn => categories.id, { onDelete: 'set null' }),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    description: text('description').notNull().default(''),
    coverUrl: text('cover_url'),
    visible: boolean('visible').notNull().default(true),
    position: integer('position').notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [unique('categories_store_slug').on(t.storeId, t.slug)],
)

export const products = pgTable(
  'products',
  {
    id: id(),
    storeId: storeRef(),
    categoryId: uuid('category_id').references(() => categories.id, { onDelete: 'set null' }),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    descriptionHtml: text('description_html').notNull().default(''),
    priceCents: integer('price_cents').notNull(),
    promoPriceCents: integer('promo_price_cents'),
    promoStartsAt: ts('promo_starts_at'),
    promoEndsAt: ts('promo_ends_at'),
    status: productStatusEnum('status').notNull().default('draft'),
    featured: boolean('featured').notNull().default(false),
    tags: text('tags').array().notNull().default(sql`'{}'::text[]`),
    details: jsonb('details').$type<{ title: string; body: string }[]>().notNull().default([]),
    options: jsonb('options').$type<ProductOptions>().notNull(),
    seoTitle: text('seo_title').notNull().default(''),
    seoDescription: text('seo_description').notNull().default(''),
    searchText: text('search_text').notNull(),
    viewCount: integer('view_count').notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    unique('products_store_slug').on(t.storeId, t.slug),
    index('products_store_status_idx').on(t.storeId, t.status, t.createdAt.desc()),
    index('products_category_idx').on(t.categoryId),
    index('products_search_idx').using('gin', sql`${t.searchText} gin_trgm_ops`),
    check('products_promo_lower', sql`${t.promoPriceCents} is null or ${t.promoPriceCents} < ${t.priceCents}`),
  ],
)

export const productImages = pgTable(
  'product_images',
  {
    id: id(),
    productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
    url: text('url').notNull(),
    alt: text('alt').notNull().default(''),
    position: integer('position').notNull(),
  },
  (t) => [index('product_images_product_idx').on(t.productId, t.position)],
)

export const variants = pgTable(
  'variants',
  {
    id: id(),
    productId: uuid('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
    color: text('color'),
    size: text('size'),
    material: text('material'),
    available: boolean('available').notNull().default(true),
    position: integer('position').notNull(),
  },
  (t) => [unique('variants_combo').on(t.productId, t.color, t.size, t.material).nullsNotDistinct()],
)

export const events = pgTable(
  'events',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    storeId: storeRef(),
    type: eventTypeEnum('type').notNull(),
    productId: uuid('product_id').references(() => products.id, { onDelete: 'set null' }),
    source: sourceEnum('source').notNull(),
    term: text('term'),
    visitorId: text('visitor_id').notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    index('events_store_type_time_idx').on(t.storeId, t.type, t.createdAt),
    index('events_product_time_idx').on(t.productId, t.createdAt),
    // Para a limpeza dos eventos antigos (retenção) não varrer a tabela inteira.
    index('events_created_idx').on(t.createdAt),
  ],
)

export const activities = pgTable(
  'activities',
  {
    id: id(),
    storeId: storeRef(),
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    message: text('message').notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('activities_store_time_idx').on(t.storeId, t.createdAt.desc())],
)

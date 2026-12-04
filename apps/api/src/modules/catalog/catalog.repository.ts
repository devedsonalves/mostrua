import { type SQL, and, arrayOverlaps, asc, count, desc, eq, exists, gte, inArray, lte, ne, sql } from 'drizzle-orm'
import { type CatalogQuery, type Facets, type ProductQuery, type ProductStatus, normalizeSearch } from '@mostrua/contracts'
import type { Executor } from '../../db/client.js'
import { categories, productImages, products, variants } from '../../db/schema.js'

/** Espelha `isPromoActive` do pacote de contratos, para filtrar e ordenar no banco. */
export const promoActiveSql = sql<boolean>`(${products.promoPriceCents} is not null
  and (${products.promoStartsAt} is null or ${products.promoStartsAt} <= now())
  and (${products.promoEndsAt} is null or ${products.promoEndsAt} > now()))`
export const effectivePriceSql = sql<number>`(case when ${promoActiveSql} then ${products.promoPriceCents} else ${products.priceCents} end)`

const matches = (q: string): SQL | undefined => {
  const terms = normalizeSearch(q).split(' ').filter(Boolean).slice(0, 8)
  return and(...terms.map((t) => sql`${products.searchText} like ${`%${t.replace(/[\\%_]/g, '\\$&')}%`}`))
}

const SIZE_ORDER = ['PP', 'P', 'M', 'G', 'GG', 'XG', 'XGG', 'U']
const bySize = (a: string, b: string) => {
  const [x, y] = [SIZE_ORDER.indexOf(a.toUpperCase()), SIZE_ORDER.indexOf(b.toUpperCase())]
  if (x >= 0 && y >= 0) return x - y
  if (x >= 0 || y >= 0) return x >= 0 ? -1 : 1
  return a.localeCompare(b, 'pt-BR', { numeric: true })
}

const total = sql<number>`count(*) over()`.mapWith(Number)
type ProductInsert = typeof products.$inferInsert

export const createCatalogRepository = (db: Executor) => {
  const imagesOf = (ids: string[]) =>
    ids.length
      ? db.select().from(productImages).where(inArray(productImages.productId, ids)).orderBy(asc(productImages.position))
      : Promise.resolve([])
  const variantsOf = (ids: string[]) =>
    ids.length
      ? db.select().from(variants).where(inArray(variants.productId, ids)).orderBy(asc(variants.position))
      : Promise.resolve([])

  return {
    imagesOf,
    variantsOf,

    async countPublished(storeId: string, exceptId?: string) {
      const [row] = await db.select({ n: count() }).from(products)
        .where(and(eq(products.storeId, storeId), eq(products.status, 'published'), exceptId ? ne(products.id, exceptId) : undefined))
      return row?.n ?? 0
    },

    async listAdmin(storeId: string, q: ProductQuery) {
      const base = and(eq(products.storeId, storeId), matches(q.q), q.categoryId ? eq(products.categoryId, q.categoryId) : undefined)
      const order = {
        recent: desc(products.updatedAt),
        name: asc(sql`lower(${products.name})`),
        'price-asc': asc(effectivePriceSql),
        'price-desc': desc(effectivePriceSql),
        views: desc(products.viewCount),
      }[q.sort]
      const [rows, statusRows] = await Promise.all([
        db
          .select({ product: products, categoryName: categories.name })
          .from(products)
          .leftJoin(categories, eq(categories.id, products.categoryId))
          .where(and(base, q.status ? eq(products.status, q.status) : undefined))
          .orderBy(order, asc(products.id))
          .limit(q.pageSize)
          .offset((q.page - 1) * q.pageSize),
        db.select({ status: products.status, n: count() }).from(products).where(base).groupBy(products.status),
      ])
      const counts: Record<ProductStatus | 'all', number> = { all: 0, draft: 0, published: 0, archived: 0 }
      for (const row of statusRows) {
        counts[row.status] = row.n
        counts.all += row.n
      }
      return { rows, counts, total: counts[q.status ?? 'all'] }
    },

    /** `categoryIds` já vem resolvido (categoria e subcategorias). */
    async listPublic(storeId: string, q: CatalogQuery, categoryIds?: string[]) {
      const hasVariant = q.sizes.length || q.colors.length
        ? exists(
            db.select({ one: sql`1` }).from(variants).where(and(
              eq(variants.productId, products.id),
              eq(variants.available, true),
              q.sizes.length ? inArray(variants.size, q.sizes) : undefined,
              q.colors.length ? inArray(variants.color, q.colors) : undefined,
            )),
          )
        : undefined
      const order = {
        featured: [desc(products.featured), desc(products.createdAt)],
        recent: [desc(products.createdAt)],
        'price-asc': [asc(effectivePriceSql)],
        'price-desc': [desc(effectivePriceSql)],
      }[q.sort]
      const where = and(
        eq(products.storeId, storeId),
        eq(products.status, 'published'),
        matches(q.q),
        categoryIds ? inArray(products.categoryId, categoryIds) : undefined,
        q.tags.length ? arrayOverlaps(products.tags, q.tags) : undefined,
        q.promo ? promoActiveSql : undefined,
        q.featured ? eq(products.featured, true) : undefined,
        q.min !== undefined ? gte(effectivePriceSql, q.min) : undefined,
        q.max !== undefined ? lte(effectivePriceSql, q.max) : undefined,
        hasVariant,
      )
      const rows = await db
        .select({ product: products, categoryName: categories.name, total })
        .from(products)
        .leftJoin(categories, eq(categories.id, products.categoryId))
        .where(where)
        // Com tags (teste de produtos), quem combina com mais respostas vem primeiro.
        .orderBy(...(q.tags.length ? [desc(sql`cardinality(array(select unnest(${products.tags}) intersect select unnest(${sql.param(q.tags)}::text[])))`)] : []), ...order, asc(products.id))
        .limit(q.pageSize)
        .offset((q.page - 1) * q.pageSize)
      return { rows, total: rows[0]?.total ?? 0 }
    },

    async related(storeId: string, product: { id: string; categoryId: string | null }, limit: number) {
      return db
        .select({ product: products, categoryName: categories.name })
        .from(products)
        .leftJoin(categories, eq(categories.id, products.categoryId))
        .where(and(eq(products.storeId, storeId), eq(products.status, 'published'), ne(products.id, product.id)))
        .orderBy(desc(sql`${products.categoryId} is not distinct from ${product.categoryId}`), desc(products.featured), desc(products.viewCount))
        .limit(limit)
    },

    async facets(storeId: string): Promise<Facets> {
      const published = and(eq(products.storeId, storeId), eq(products.status, 'published'))
      const [[range], options] = await Promise.all([
        db
          .select({
            minCents: sql<number>`coalesce(min(${effectivePriceSql}), 0)`.mapWith(Number),
            maxCents: sql<number>`coalesce(max(${effectivePriceSql}), 0)`.mapWith(Number),
            hasPromo: sql<boolean>`coalesce(bool_or(${promoActiveSql}), false)`,
          })
          .from(products)
          .where(published),
        db.selectDistinct({ options: products.options }).from(products).where(published),
      ])
      const colors = new Map<string, { name: string; hex: string }>()
      const sizes = new Set<string>()
      for (const { options: o } of options) {
        for (const c of o.colors) if (!colors.has(c.name)) colors.set(c.name, c)
        for (const s of o.sizes) sizes.add(s)
      }
      return { ...range!, colors: [...colors.values()], sizes: [...sizes].sort(bySize) }
    },

    findProduct: (storeId: string, id: string) =>
      db.query.products.findFirst({ where: and(eq(products.storeId, storeId), eq(products.id, id)) }),
    findPublishedBySlug: (storeId: string, slug: string) =>
      db.query.products.findFirst({ where: and(eq(products.storeId, storeId), eq(products.slug, slug), eq(products.status, 'published')) }),
    async slugsLike(storeId: string, slug: string) {
      const rows = await db
        .select({ slug: products.slug })
        .from(products)
        .where(and(eq(products.storeId, storeId), sql`${products.slug} like ${`${slug}%`}`))
      return new Set(rows.map((r) => r.slug))
    },
    insertProduct: async (data: ProductInsert) => (await db.insert(products).values(data).returning())[0]!,
    updateProduct: async (storeId: string, id: string, data: Partial<ProductInsert>) =>
      (await db.update(products).set(data).where(and(eq(products.storeId, storeId), eq(products.id, id))).returning())[0] ?? null,
    deleteProduct: async (storeId: string, id: string) =>
      (await db.delete(products).where(and(eq(products.storeId, storeId), eq(products.id, id))).returning())[0] ?? null,
    async replaceImages(productId: string, list: { url: string; alt: string }[]) {
      await db.delete(productImages).where(eq(productImages.productId, productId))
      if (list.length) await db.insert(productImages).values(list.map((i, position) => ({ ...i, productId, position })))
    },
    async replaceVariants(productId: string, list: Omit<typeof variants.$inferInsert, 'productId' | 'position' | 'id'>[]) {
      await db.delete(variants).where(eq(variants.productId, productId))
      if (list.length) await db.insert(variants).values(list.map((v, position) => ({ ...v, productId, position })))
    },

    async listCategories(storeId: string, opts: { onlyPublished?: boolean } = {}) {
      const join = and(eq(products.categoryId, categories.id), opts.onlyPublished ? eq(products.status, 'published') : undefined)
      return db
        .select({ category: categories, productCount: count(products.id) })
        .from(categories)
        .leftJoin(products, join)
        .where(and(eq(categories.storeId, storeId), opts.onlyPublished ? eq(categories.visible, true) : undefined))
        .groupBy(categories.id)
        .orderBy(asc(categories.position), asc(categories.createdAt))
    },
    findCategory: (storeId: string, id: string) =>
      db.query.categories.findFirst({ where: and(eq(categories.storeId, storeId), eq(categories.id, id)) }),
    async categorySlugs(storeId: string) {
      const rows = await db.select({ slug: categories.slug }).from(categories).where(eq(categories.storeId, storeId))
      return new Set(rows.map((r) => r.slug))
    },
    hasChildren: async (id: string) => Boolean(await db.query.categories.findFirst({ where: eq(categories.parentId, id) })),
    insertCategory: async (data: typeof categories.$inferInsert) => (await db.insert(categories).values(data).returning())[0]!,
    updateCategory: async (storeId: string, id: string, data: Partial<typeof categories.$inferInsert>) =>
      (await db.update(categories).set(data).where(and(eq(categories.storeId, storeId), eq(categories.id, id))).returning())[0] ?? null,
    deleteCategory: async (storeId: string, id: string) =>
      (await db.delete(categories).where(and(eq(categories.storeId, storeId), eq(categories.id, id))).returning())[0] ?? null,
    async nextCategoryPosition(storeId: string) {
      const [row] = await db
        .select({ max: sql<number>`coalesce(max(${categories.position}), -1)`.mapWith(Number) })
        .from(categories)
        .where(eq(categories.storeId, storeId))
      return row!.max + 1
    },
  }
}
export type CatalogRepository = ReturnType<typeof createCatalogRepository>

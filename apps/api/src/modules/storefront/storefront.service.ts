import { type CatalogQuery, type Facets, type Paginated, type StorefrontProduct, type StorefrontProductDetails, type StorefrontResponse, PLANS, asPlan } from '@mostrua/contracts'
import { AppError, forbidden, notFound } from '../../core/errors.js'
import { safeEqual, sign, verifyPassword } from '../../core/crypto.js'
import type { Cache } from '../../infra/cache.js'
import type { CatalogRepository } from '../catalog/catalog.repository.js'
import type { PublicStore, StoresService } from '../stores/stores.service.js'

type Row = Awaited<ReturnType<CatalogRepository['related']>>[number]

export interface Visitor {
  userId?: string
  accessToken?: string
  preview: boolean
}

export const createStorefrontService = (deps: { stores: StoresService; repo: CatalogRepository; cache: Cache; secret: string }) => {
  const { stores, repo, cache, secret } = deps
  // Inclui o hash da senha: trocar a senha da loja invalida os acessos já liberados.
  const accessTokenFor = (store: PublicStore) => sign(secret, `${store.id}:${store.passwordHash}`)

  const find = async (slug: string) => {
    const store = await stores.findPublic(slug)
    if (!store) throw notFound('Loja não encontrada')
    return store
  }

  const access = async (store: PublicStore, visitor: Visitor) => {
    const lock = !store.publishedAt ? 'unpublished' as const : store.visibility === 'public' ? null : store.visibility
    const isMember = (lock || visitor.preview) && visitor.userId ? Boolean(await stores.roleOf(visitor.userId, store.id)) : false
    const unlocked = lock === 'password' && Boolean(visitor.accessToken) && safeEqual(visitor.accessToken!, accessTokenFor(store))
    return { lock: isMember || unlocked ? null : lock, isMember, cacheable: !lock && !visitor.preview }
  }

  const open = async (slug: string, visitor: Visitor) => {
    const store = await find(slug)
    const result = await access(store, visitor)
    if (result.lock) throw forbidden('Esta loja não está aberta no momento')
    return { store, cacheable: result.cacheable }
  }

  const toCards = async (rows: Row[]): Promise<StorefrontProduct[]> => {
    const ids = rows.map((r) => r.product.id)
    const [images, variantRows] = await Promise.all([repo.imagesOf(ids), repo.variantsOf(ids)])
    return rows.map(({ product: p, categoryName }) => {
      const own = images.filter((i) => i.productId === p.id)
      const combos = variantRows.filter((v) => v.productId === p.id)
      return {
        id: p.id, name: p.name, slug: p.slug, priceCents: p.priceCents, promoPriceCents: p.promoPriceCents,
        promoStartsAt: p.promoStartsAt?.toISOString() ?? null, promoEndsAt: p.promoEndsAt?.toISOString() ?? null,
        coverUrl: own[0]?.url ?? null, coverAlt: own[0]?.alt || p.name, hoverUrl: own[1]?.url ?? null,
        categoryName, colors: p.options.colors, hasOptions: combos.length > 0,
        soldOut: combos.length > 0 && combos.every((v) => !v.available),
      }
    })
  }

  return {
    open,

    async bundle(slug: string, visitor: Visitor): Promise<{ body: StorefrontResponse; cacheable: boolean }> {
      const store = await find(slug)
      const { lock, isMember, cacheable } = await access(store, visitor)
      if (lock) return { body: { locked: lock, name: store.name, slug: store.slug, colors: store.theme.colors }, cacheable: false }
      const categories = await repo.listCategories(store.id, { onlyPublished: true })
      const usePreview = isMember && visitor.preview
      return {
        cacheable,
        body: {
          locked: false, preview: isMember, badge: PLANS[asPlan(store.plan)].badge,
          id: store.id, name: store.name, slug: store.slug, segment: store.segment, description: store.description, email: store.email,
          address: store.address, openingHours: store.openingHours, whatsapp: store.whatsapp, whatsappTemplate: store.whatsappTemplate,
          social: store.social, maxInstallments: store.maxInstallments,
          theme: usePreview ? store.draftTheme : store.theme,
          categories: categories.map(({ category: c, productCount }) => ({
            id: c.id, name: c.name, slug: c.slug, description: c.description, coverUrl: c.coverUrl,
            // Subcategoria de categoria oculta aparece como principal, em vez de sumir.
            parentId: categories.some((x) => x.category.id === c.parentId) ? c.parentId : null,
            productCount: productCount + categories.filter((x) => x.category.parentId === c.id).reduce((n, x) => n + x.productCount, 0),
          })),
        },
      }
    },

    async unlock(slug: string, password: string) {
      const store = await find(slug)
      if (store.visibility !== 'password' || !store.passwordHash || !(await verifyPassword(store.passwordHash, password))) {
        throw new AppError(401, 'wrong_password', 'Senha incorreta', { password: 'Senha incorreta' })
      }
      return { storeId: store.id, token: accessTokenFor(store) }
    },

    async list(store: PublicStore, query: CatalogQuery): Promise<Paginated<StorefrontProduct>> {
      let categoryIds: string[] | undefined
      if (query.category) {
        const all = (await repo.listCategories(store.id, { onlyPublished: true })).map((r) => r.category)
        const current = all.find((c) => c.slug === query.category)
        if (!current) throw notFound('Categoria não encontrada')
        categoryIds = [current.id, ...all.filter((c) => c.parentId === current.id).map((c) => c.id)]
      }
      const { rows, total } = await repo.listPublic(store.id, query, categoryIds)
      return { items: await toCards(rows), total, page: query.page, pageSize: query.pageSize }
    },

    facets: (store: PublicStore): Promise<Facets> => cache.remember(`facets:${store.id}`, 60, () => repo.facets(store.id)),

    async product(store: PublicStore, slug: string): Promise<StorefrontProductDetails> {
      const p = await repo.findPublishedBySlug(store.id, slug)
      if (!p) throw notFound('Produto não encontrado')
      const [images, variantRows, related, category] = await Promise.all([
        repo.imagesOf([p.id]), repo.variantsOf([p.id]), repo.related(store.id, p, 4),
        p.categoryId ? repo.findCategory(store.id, p.categoryId) : undefined,
      ])
      return {
        id: p.id, name: p.name, slug: p.slug, descriptionHtml: p.descriptionHtml, priceCents: p.priceCents, promoPriceCents: p.promoPriceCents,
        promoStartsAt: p.promoStartsAt?.toISOString() ?? null, promoEndsAt: p.promoEndsAt?.toISOString() ?? null,
        categoryId: p.categoryId, featured: p.featured, details: p.details, options: p.options,
        seoTitle: p.seoTitle, seoDescription: p.seoDescription,
        images: images.map(({ url, alt }) => ({ url, alt })),
        variants: variantRows.map(({ color, size, material, available }) => ({ color, size, material, available })),
        soldOut: variantRows.length > 0 && variantRows.every((v) => !v.available),
        categorySlug: category?.visible ? category.slug : null,
        categoryName: category?.visible ? category.name : null,
        related: await toCards(related),
      }
    },
  }
}
export type StorefrontService = ReturnType<typeof createStorefrontService>

import sanitizeHtml from 'sanitize-html'
import {
  PLANS, asPlan, type ProductData, type ProductDetails, type ProductList, type ProductQuery, type ProductStatus, combineVariants, normalizeSearch, slugify,
} from '@mostrua/contracts'
import { badRequest, conflict, isUniqueViolation, notFound, planLimit } from '../../core/errors.js'
import type { Db } from '../../db/client.js'
import type { Actor } from '../../http/helpers.js'
import type { StoresRepository } from '../stores/stores.repository.js'
import { createStoresRepository } from '../stores/stores.repository.js'
import { type CatalogRepository, createCatalogRepository } from './catalog.repository.js'

const STATUS_VERB: Record<ProductStatus, string> = { published: 'publicado', draft: 'movido para rascunho', archived: 'arquivado' }
const MAX_VARIANTS = 500

const cleanHtml = (html: string) =>
  sanitizeHtml(html, {
    allowedTags: ['p', 'br', 'strong', 'em', 'u', 's', 'ul', 'ol', 'li', 'h3', 'h4', 'blockquote', 'a'],
    allowedAttributes: { a: ['href', 'rel', 'target'] },
    allowedSchemes: ['https', 'http', 'mailto', 'tel'],
    transformTags: { a: sanitizeHtml.simpleTransform('a', { rel: 'noopener nofollow', target: '_blank' }) },
  })

export const firstFreeSlug = (base: string, taken: Set<string>) => {
  let candidate = base
  for (let n = 2; taken.has(candidate); n++) candidate = `${base}-${n}`
  return candidate
}

export const createProductsService = (deps: { db: Db; repo: CatalogRepository; storesRepo: StoresRepository }) => {
  const { db, repo, storesRepo } = deps

  /** Publicar conta para o limite do plano; rascunhos e arquivados, não. Quem já está publicado continua. */
  const assertCanPublish = async (storeId: string, productId?: string) => {
    const store = await storesRepo.findById(storeId)
    const plan = PLANS[asPlan(store?.plan)]
    if (plan.productLimit === null) return
    if ((await repo.countPublished(storeId, productId)) >= plan.productLimit) {
      throw planLimit(`O plano ${plan.name} permite até ${plan.productLimit} produtos publicados. Arquive algum ou mude de plano para publicar mais`)
    }
  }

  const get = async (storeId: string, id: string): Promise<ProductDetails> => {
    const product = await repo.findProduct(storeId, id)
    if (!product) throw notFound('Produto não encontrado')
    const [images, variantRows] = await Promise.all([repo.imagesOf([id]), repo.variantsOf([id])])
    const { storeId: _s, searchText: _t, viewCount: _v, ...rest } = product
    return {
      ...rest,
      promoStartsAt: product.promoStartsAt?.toISOString() ?? null,
      promoEndsAt: product.promoEndsAt?.toISOString() ?? null,
      createdAt: product.createdAt.toISOString(),
      updatedAt: product.updatedAt.toISOString(),
      images: images.map(({ url, alt }) => ({ url, alt })),
      variants: variantRows.map(({ color, size, material, available }) => ({ color, size, material, available })),
    }
  }

  const save = async (actor: Actor, input: ProductData, id?: string) => {
    const { storeId, userId } = actor
    // Sem esta checagem, um ID de categoria de outra loja passaria pela chave estrangeira.
    if (input.categoryId && !(await repo.findCategory(storeId, input.categoryId))) {
      throw badRequest('Categoria não encontrada', { categoryId: 'Escolha uma categoria da sua loja' })
    }
    const { colors, sizes, materials } = input.options
    if ([colors, sizes, materials].reduce((n, axis) => n * Math.max(axis.length, 1), 1) > MAX_VARIANTS) {
      throw badRequest(`São no máximo ${MAX_VARIANTS} combinações por produto`)
    }
    for (const [label, names] of [['Cor', colors.map((c) => c.name)], ['Tamanho', sizes], ['Material', materials]] as const) {
      if (new Set(names).size !== names.length) throw badRequest(`${label} repetido nas variantes`)
    }
    if (input.status === 'published') {
      const current = id ? await repo.findProduct(storeId, id) : undefined
      if (current?.status !== 'published') await assertCanPublish(storeId, id)
    }
    const { images, variants, slug: requestedSlug, ...fields } = input
    const data = {
      ...fields,
      descriptionHtml: cleanHtml(input.descriptionHtml),
      promoStartsAt: input.promoStartsAt ? new Date(input.promoStartsAt) : null,
      promoEndsAt: input.promoEndsAt ? new Date(input.promoEndsAt) : null,
      searchText: normalizeSearch([input.name, ...input.tags].join(' ')),
    }
    try {
      const savedId = await db.transaction(async (tx) => {
        const txRepo = createCatalogRepository(tx)
        const base = slugify(input.name) || 'produto'
        let productId = id
        if (productId) {
          const updated = await txRepo.updateProduct(storeId, productId, { ...data, ...(requestedSlug ? { slug: requestedSlug } : {}) })
          if (!updated) throw notFound('Produto não encontrado')
        } else {
          const slug = requestedSlug ?? firstFreeSlug(base, await txRepo.slugsLike(storeId, base))
          productId = (await txRepo.insertProduct({ ...data, slug, storeId })).id
        }
        await txRepo.replaceImages(productId, images)
        await txRepo.replaceVariants(productId, combineVariants(input.options, variants))
        await createStoresRepository(tx).logActivity(storeId, userId, `Produto “${input.name}” ${id ? 'atualizado' : 'criado'}`)
        return productId
      })
      return await get(storeId, savedId)
    } catch (e) {
      if (isUniqueViolation(e)) throw conflict('Já existe um produto com este endereço', { slug: 'Já existe um produto com este endereço' })
      throw e
    }
  }

  return {
    get,
    create: (actor: Actor, input: ProductData) => save(actor, input),
    update: (actor: Actor, id: string, input: ProductData) => save(actor, input, id),

    async list(storeId: string, query: ProductQuery): Promise<ProductList> {
      const { rows, counts, total } = await repo.listAdmin(storeId, query)
      const covers = new Map<string, { url: string; alt: string }>()
      for (const image of await repo.imagesOf(rows.map((r) => r.product.id))) if (!covers.has(image.productId)) covers.set(image.productId, image)
      return {
        items: rows.map(({ product: p, categoryName }) => ({
          id: p.id, name: p.name, slug: p.slug, status: p.status, featured: p.featured,
          priceCents: p.priceCents, promoPriceCents: p.promoPriceCents,
          promoStartsAt: p.promoStartsAt?.toISOString() ?? null, promoEndsAt: p.promoEndsAt?.toISOString() ?? null,
          categoryId: p.categoryId, categoryName,
          coverUrl: covers.get(p.id)?.url ?? null, coverAlt: covers.get(p.id)?.alt ?? '',
          views: p.viewCount, updatedAt: p.updatedAt.toISOString(),
        })),
        total, counts, page: query.page, pageSize: query.pageSize,
      }
    },

    async patch(actor: Actor, id: string, data: { status?: ProductStatus; featured?: boolean }) {
      const current = await repo.findProduct(actor.storeId, id)
      if (!current) throw notFound('Produto não encontrado')
      if (data.status === 'published' && current.priceCents === 0) throw badRequest('Informe o preço antes de publicar')
      if (data.status === 'published' && current.status !== 'published') await assertCanPublish(actor.storeId, id)
      await repo.updateProduct(actor.storeId, id, data)
      if (data.status) await storesRepo.logActivity(actor.storeId, actor.userId, `Produto “${current.name}” ${STATUS_VERB[data.status]}`)
      return get(actor.storeId, id)
    },

    async remove(actor: Actor, id: string) {
      const removed = await repo.deleteProduct(actor.storeId, id)
      if (!removed) throw notFound('Produto não encontrado')
      await storesRepo.logActivity(actor.storeId, actor.userId, `Produto “${removed.name}” excluído`)
    },
  }
}
export type ProductsService = ReturnType<typeof createProductsService>

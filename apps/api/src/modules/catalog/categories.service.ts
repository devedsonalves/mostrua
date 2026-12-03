import { type Category, type CategoryInput, slugify } from '@mostrua/contracts'
import { badRequest, notFound } from '../../core/errors.js'
import type { Db } from '../../db/client.js'
import type { Actor } from '../../http/helpers.js'
import type { StoresRepository } from '../stores/stores.repository.js'
import { type CatalogRepository, createCatalogRepository } from './catalog.repository.js'
import { firstFreeSlug } from './products.service.js'

export const createCategoriesService = (deps: { db: Db; repo: CatalogRepository; storesRepo: StoresRepository }) => {
  const { db, repo, storesRepo } = deps

  const list = async (storeId: string): Promise<Category[]> =>
    (await repo.listCategories(storeId)).map(({ category, productCount }) => {
      const { storeId: _s, createdAt: _c, ...rest } = category
      return { ...rest, productCount }
    })

  /** Um único nível de subcategoria mantém a navegação simples no celular. */
  const assertParent = async (storeId: string, parentId: string | null, selfId?: string) => {
    if (!parentId) return
    const parent = await repo.findCategory(storeId, parentId)
    const message = 'Escolha uma categoria principal'
    if (!parent || parent.parentId || parentId === selfId) throw badRequest(message, { parentId: message })
    if (selfId && (await repo.hasChildren(selfId))) {
      throw badRequest('Esta categoria tem subcategorias', { parentId: 'Esta categoria já tem subcategorias e precisa continuar principal' })
    }
  }

  return {
    list,
    async create(actor: Actor, input: CategoryInput) {
      await assertParent(actor.storeId, input.parentId)
      const [taken, position] = await Promise.all([repo.categorySlugs(actor.storeId), repo.nextCategoryPosition(actor.storeId)])
      await repo.insertCategory({ ...input, storeId: actor.storeId, position, slug: firstFreeSlug(slugify(input.name) || 'categoria', taken) })
      await storesRepo.logActivity(actor.storeId, actor.userId, `Categoria “${input.name}” criada`)
      return list(actor.storeId)
    },
    async update(actor: Actor, id: string, input: CategoryInput) {
      await assertParent(actor.storeId, input.parentId, id)
      if (!(await repo.updateCategory(actor.storeId, id, input))) throw notFound('Categoria não encontrada')
      return list(actor.storeId)
    },
    async remove(actor: Actor, id: string) {
      const removed = await repo.deleteCategory(actor.storeId, id)
      if (!removed) throw notFound('Categoria não encontrada')
      await storesRepo.logActivity(actor.storeId, actor.userId, `Categoria “${removed.name}” excluída`)
      return list(actor.storeId)
    },
    async reorder(actor: Actor, ids: string[]) {
      await db.transaction(async (tx) => {
        const txRepo = createCatalogRepository(tx)
        for (const [position, id] of ids.entries()) await txRepo.updateCategory(actor.storeId, id, { position })
      })
      return list(actor.storeId)
    },
  }
}
export type CategoriesService = ReturnType<typeof createCategoriesService>

import { and, eq, inArray, ne, sql } from 'drizzle-orm'
import type { Executor } from '../../db/client.js'
import { domains, memberships, stores, users } from '../../db/schema.js'

export const createAccountRepository = (db: Executor) => ({
  findUser: (id: string) => db.query.users.findFirst({ where: eq(users.id, id) }),

  /** Lojas da pessoa, marcando as que têm outro proprietário (essas continuam existindo). */
  async storesOf(userId: string) {
    const otherOwner = db
      .select({ one: sql`1` })
      .from(memberships)
      .where(and(eq(memberships.storeId, stores.id), eq(memberships.role, 'owner'), ne(memberships.userId, userId)))
    return db
      .select({
        id: stores.id, name: stores.name, slug: stores.slug, role: memberships.role,
        hasOtherOwner: sql<boolean>`exists (${otherOwner})`,
      })
      .from(memberships)
      .innerJoin(stores, eq(stores.id, memberships.storeId))
      .where(eq(memberships.userId, userId))
  },

  hostnamesOf: async (storeIds: string[]) =>
    storeIds.length ? (await db.select({ hostname: domains.hostname }).from(domains).where(inArray(domains.storeId, storeIds))).map((d) => d.hostname) : [],

  /** Produtos, categorias, eventos, domínios e vínculos saem em cascata (ver schema.ts). */
  deleteStores: (storeIds: string[]) => (storeIds.length ? db.delete(stores).where(inArray(stores.id, storeIds)) : Promise.resolve()),
  /** Sessões, recuperações de senha e vínculos saem em cascata; atividades ficam sem autor. */
  deleteUser: (userId: string) => db.delete(users).where(eq(users.id, userId)),
})
export type AccountRepository = ReturnType<typeof createAccountRepository>

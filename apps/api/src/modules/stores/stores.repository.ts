import { and, desc, eq, inArray } from 'drizzle-orm'
import { PLANS, PLAN_IDS } from '@mostrua/contracts'
import type { Executor } from '../../db/client.js'
import { activities, domains, memberships, stores, users } from '../../db/schema.js'

export type StoreRow = typeof stores.$inferSelect

export const createStoresRepository = (db: Executor) => ({
  async roleOf(userId: string, storeId: string) {
    const row = await db.query.memberships.findFirst({ where: and(eq(memberships.userId, userId), eq(memberships.storeId, storeId)) })
    return row?.role ?? null
  },
  findById: (id: string) => db.query.stores.findFirst({ where: eq(stores.id, id) }),
  findBySlug: (slug: string) => db.query.stores.findFirst({ where: eq(stores.slug, slug) }),
  async slugByHostname(hostname: string) {
    const [row] = await db
      .select({ slug: stores.slug })
      .from(domains)
      .innerJoin(stores, eq(stores.id, domains.storeId))
      // Fora do plano com domínio próprio, o domínio para de abrir a loja (o endereço da plataforma continua).
      .where(and(eq(domains.hostname, hostname), eq(domains.status, 'verified'), inArray(stores.plan, PLAN_IDS.filter((p) => PLANS[p].customDomain))))
    return row?.slug ?? null
  },
  insert: async (data: typeof stores.$inferInsert) => (await db.insert(stores).values(data).returning())[0]!,
  update: async (id: string, data: Partial<typeof stores.$inferInsert>) =>
    (await db.update(stores).set(data).where(eq(stores.id, id)).returning())[0]!,
  insertMembership: (data: typeof memberships.$inferInsert) => db.insert(memberships).values(data),

  findDomain: (storeId: string) => db.query.domains.findFirst({ where: eq(domains.storeId, storeId) }),
  upsertDomain: (data: typeof domains.$inferInsert) =>
    db.insert(domains).values(data).onConflictDoUpdate({
      target: domains.storeId,
      set: { hostname: data.hostname, token: data.token, status: 'pending', lastCheckedAt: null },
    }),
  updateDomain: (storeId: string, data: Partial<typeof domains.$inferInsert>) =>
    db.update(domains).set(data).where(eq(domains.storeId, storeId)),
  deleteDomain: (storeId: string) => db.delete(domains).where(eq(domains.storeId, storeId)),

  logActivity: (storeId: string, userId: string, message: string) => db.insert(activities).values({ storeId, userId, message }),
  recentActivities: (storeId: string, limit: number) =>
    db
      .select({ id: activities.id, message: activities.message, userName: users.name, createdAt: activities.createdAt })
      .from(activities)
      .leftJoin(users, eq(users.id, activities.userId))
      .where(eq(activities.storeId, storeId))
      .orderBy(desc(activities.createdAt))
      .limit(limit),
})
export type StoresRepository = ReturnType<typeof createStoresRepository>

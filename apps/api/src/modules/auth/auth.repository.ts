import { and, asc, eq, gt, lt } from 'drizzle-orm'
import type { Executor } from '../../db/client.js'
import { memberships, passwordResets, sessions, stores, users } from '../../db/schema.js'

export const createAuthRepository = (db: Executor) => ({
  findByEmail: (email: string) => db.query.users.findFirst({ where: eq(users.email, email) }),
  findByGoogleId: (googleId: string) => db.query.users.findFirst({ where: eq(users.googleId, googleId) }),
  findById: (id: string) => db.query.users.findFirst({ where: eq(users.id, id) }),
  insertUser: async (data: typeof users.$inferInsert) => (await db.insert(users).values(data).returning())[0]!,
  updateUser: (id: string, data: Partial<typeof users.$inferInsert>) => db.update(users).set(data).where(eq(users.id, id)),
  storesOf: (userId: string) =>
    db
      .select({ id: stores.id, name: stores.name, slug: stores.slug, role: memberships.role })
      .from(memberships)
      .innerJoin(stores, eq(stores.id, memberships.storeId))
      .where(eq(memberships.userId, userId))
      .orderBy(asc(memberships.createdAt)),

  insertSession: (tokenHash: string, userId: string, expiresAt: Date) => db.insert(sessions).values({ tokenHash, userId, expiresAt }),
  async userBySession(tokenHash: string) {
    const [row] = await db
      .select({ id: users.id, name: users.name, email: users.email })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, new Date())))
    return row ?? null
  },
  deleteSession: (tokenHash: string) => db.delete(sessions).where(eq(sessions.tokenHash, tokenHash)),
  deleteSessionsOf: (userId: string) => db.delete(sessions).where(eq(sessions.userId, userId)),

  async replaceReset(userId: string, tokenHash: string, expiresAt: Date) {
    await db.delete(passwordResets).where(eq(passwordResets.userId, userId))
    await db.insert(passwordResets).values({ userId, tokenHash, expiresAt })
  },
  /** Apaga ao ler: o link vale uma única vez, mesmo com duas requisições simultâneas. */
  async consumeReset(tokenHash: string) {
    const [row] = await db
      .delete(passwordResets)
      .where(and(eq(passwordResets.tokenHash, tokenHash), gt(passwordResets.expiresAt, new Date())))
      .returning()
    return row ?? null
  },
  async deleteExpired() {
    const now = new Date()
    await db.delete(sessions).where(lt(sessions.expiresAt, now))
    await db.delete(passwordResets).where(lt(passwordResets.expiresAt, now))
  },
})
export type AuthRepository = ReturnType<typeof createAuthRepository>

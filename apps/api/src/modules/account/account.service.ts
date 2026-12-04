import type { Logger } from 'pino'
import type { AccountDeletionPreview } from '@mostrua/contracts'
import { verifyPassword } from '../../core/crypto.js'
import { badRequest, unauthorized } from '../../core/errors.js'
import type { Db } from '../../db/client.js'
import type { Cache } from '../../infra/cache.js'
import { captureError } from '../../infra/monitoring.js'
import type { Storage } from '../../infra/storage.js'
import { hostCacheKey, storeCacheKey } from '../stores/stores.service.js'
import { createAccountRepository } from './account.repository.js'

interface Deps {
  db: Db
  cache: Cache
  storage: Storage
  logger: Logger
  /** Grava os eventos em memória antes de apagar lojas, para o lote não falhar por loja inexistente. */
  flushEvents: () => Promise<void>
  /** Encerra as assinaturas das lojas que vão sumir; se falhar, a exclusão não acontece (senão o Asaas seguiria cobrando). */
  cancelBilling: (storeIds: string[]) => Promise<void>
}

export const createAccountService = ({ db, cache, storage, logger, flushEvents, cancelBilling }: Deps) => {
  const repo = createAccountRepository(db)

  const preview = async (userId: string): Promise<AccountDeletionPreview> => {
    const user = await repo.findUser(userId)
    if (!user) throw unauthorized()
    const all = await repo.storesOf(userId)
    // Só a proprietária sem outro proprietário leva a loja junto; equipe e coproprietários apenas saem dela.
    const deleted = all.filter((s) => s.role === 'owner' && !s.hasOtherOwner)
    const pick = ({ id, name, slug }: (typeof all)[number]) => ({ id, name, slug })
    return {
      requiresPassword: Boolean(user.passwordHash),
      storesDeleted: deleted.map(pick),
      storesKept: all.filter((s) => !deleted.includes(s)).map(pick),
    }
  }

  return {
    preview,

    async deleteAccount(userId: string, password: string | undefined) {
      const user = await repo.findUser(userId)
      if (!user) throw unauthorized()
      if (user.passwordHash && !(password && (await verifyPassword(user.passwordHash, password)))) {
        throw badRequest('Senha incorreta', { password: 'Senha incorreta' })
      }
      const { storesDeleted } = await preview(userId)
      const ids = storesDeleted.map((s) => s.id)
      const hostnames = await repo.hostnamesOf(ids)

      await cancelBilling(ids)
      await flushEvents()
      await db.transaction(async (tx) => {
        const r = createAccountRepository(tx)
        await r.deleteStores(ids)
        await r.deleteUser(userId)
      })

      // Depois do commit: o que falhar aqui não desfaz a exclusão, só fica registrado para limpar à mão.
      await cache.forget(...storesDeleted.map((s) => storeCacheKey(s.slug)), ...hostnames.map(hostCacheKey))
        .catch((err) => logger.warn({ err }, 'Falha ao limpar o cache das lojas excluídas'))
      for (const id of ids) {
        await storage.removePrefix(`${id}/`).catch((err) => {
          logger.error({ err, storeId: id }, 'Falha ao apagar as fotos de uma loja excluída')
          captureError(err, { task: 'delete-store-media' })
        })
      }
      logger.info({ userId, stores: ids.length }, 'Conta excluída')
    },
  }
}
export type AccountService = ReturnType<typeof createAccountService>

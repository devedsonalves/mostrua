import {
  type CreateStoreInput, type DomainInfo, type Role, type StoreDetails, type Theme, type UpdateStoreInput, type Visibility,
  DEFAULT_WHATSAPP_TEMPLATE, PLANS, PRESET_THEMES, asPlan,
} from '@mostrua/contracts'
import { badRequest, conflict, isUniqueViolation, notFound, planLimit } from '../../core/errors.js'
import { hashPassword, randomToken } from '../../core/crypto.js'
import type { Db } from '../../db/client.js'
import type { Cache } from '../../infra/cache.js'
import type { Actor } from '../../http/helpers.js'
import { type DnsVerifier, txtRecordName } from '../domains/dns.js'
import { type StoresRepository, createStoresRepository } from './stores.repository.js'

const RESERVED_SLUGS = new Set(['www', 'app', 'api', 'admin', 'painel', 'media', 'lojas', 'mail', 'static', 'assets', 'suporte', 'blog'])
const slugTaken = () => conflict('Este endereço já está em uso', { slug: 'Este endereço já está em uso' })
const assertSlug = (slug: string) => {
  if (RESERVED_SLUGS.has(slug)) throw slugTaken()
}

export const storeCacheKey = (slug: string) => `store:${slug}`
export const hostCacheKey = (host: string) => `host:${host}`

interface Deps {
  db: Db
  repo: StoresRepository
  cache: Cache
  dns: DnsVerifier
  rootDomain: string
  cnameTarget: string
}

export const createStoresService = ({ db, repo, cache, dns, rootDomain, cnameTarget }: Deps) => {
  const domainInfo = (row: Awaited<ReturnType<StoresRepository['findDomain']>>): DomainInfo | null =>
    row
      ? {
          hostname: row.hostname,
          status: row.status,
          lastCheckedAt: row.lastCheckedAt?.toISOString() ?? null,
          records: [
            { type: 'CNAME', name: row.hostname, value: cnameTarget },
            { type: 'TXT', name: txtRecordName(row.hostname), value: row.token },
          ],
        }
      : null

  const details = async (storeId: string, role: Role): Promise<StoreDetails> => {
    const [store, domain] = await Promise.all([repo.findById(storeId), repo.findDomain(storeId)])
    if (!store) throw notFound('Loja não encontrada')
    const { passwordHash, createdAt: _c, updatedAt: _u, publishedAt, ...rest } = store
    return { ...rest, plan: asPlan(rest.plan), publishedAt: publishedAt?.toISOString() ?? null, hasPassword: Boolean(passwordHash), domain: domainInfo(domain), role }
  }

  const assertCustomDomain = async (storeId: string) => {
    const store = await repo.findById(storeId)
    if (!PLANS[asPlan(store?.plan)].customDomain) throw planLimit('Domínio próprio faz parte do plano Marca')
  }

  const save = async (actor: Actor, data: Parameters<StoresRepository['update']>[1]) => {
    const before = await repo.findById(actor.storeId)
    if (!before) throw notFound('Loja não encontrada')
    const after = await repo.update(actor.storeId, data)
    await cache.forget(storeCacheKey(before.slug), storeCacheKey(after.slug))
    return details(actor.storeId, actor.role)
  }

  return {
    roleOf: repo.roleOf,
    details,

    async create(userId: string, input: CreateStoreInput) {
      assertSlug(input.slug)
      const theme: Theme = PRESET_THEMES[input.preset]
      try {
        const store = await db.transaction(async (tx) => {
          const txRepo = createStoresRepository(tx)
          const created = await txRepo.insert({
            ...input,
            whatsappTemplate: DEFAULT_WHATSAPP_TEMPLATE,
            social: { instagram: '', facebook: '', tiktok: '', pinterest: '' },
            theme,
            draftTheme: theme,
          })
          await txRepo.insertMembership({ storeId: created.id, userId, role: 'owner' })
          await txRepo.logActivity(created.id, userId, 'Loja criada')
          return created
        })
        await cache.forget(storeCacheKey(store.slug))
        return details(store.id, 'owner')
      } catch (e) {
        if (isUniqueViolation(e)) throw slugTaken()
        throw e
      }
    },

    async isSlugAvailable(slug: string) {
      return !RESERVED_SLUGS.has(slug) && !(await repo.findBySlug(slug))
    },

    async update(actor: Actor, input: UpdateStoreInput) {
      if (input.slug) assertSlug(input.slug)
      try {
        return await save(actor, input)
      } catch (e) {
        if (isUniqueViolation(e)) throw slugTaken()
        throw e
      }
    },

    async saveDraftTheme(actor: Actor, theme: Theme) {
      await repo.update(actor.storeId, { draftTheme: theme })
    },
    async publishTheme(actor: Actor, theme: Theme) {
      const result = await save(actor, { theme, draftTheme: theme })
      await repo.logActivity(actor.storeId, actor.userId, 'Novo visual publicado')
      return result
    },
    async publish(actor: Actor) {
      const result = await save(actor, { publishedAt: new Date() })
      await repo.logActivity(actor.storeId, actor.userId, 'Loja publicada')
      return result
    },

    async setVisibility(actor: Actor, visibility: Visibility, password?: string) {
      const store = await repo.findById(actor.storeId)
      if (visibility === 'password' && !password && !store?.passwordHash) {
        throw badRequest('Defina uma senha para a loja', { password: 'Defina uma senha para a loja' })
      }
      return save(actor, { visibility, ...(password ? { passwordHash: await hashPassword(password) } : {}) })
    },

    async setDomain(actor: Actor, hostname: string) {
      await assertCustomDomain(actor.storeId)
      if (hostname === rootDomain || hostname.endsWith(`.${rootDomain}`)) {
        throw badRequest('Use um domínio seu', { hostname: 'Use um domínio seu. O endereço da plataforma é alterado em Endereço' })
      }
      const current = await repo.findDomain(actor.storeId)
      if (current?.hostname !== hostname) {
        await repo.upsertDomain({ storeId: actor.storeId, hostname, token: `mostrua-${randomToken(18)}` })
        if (current) await cache.forget(hostCacheKey(current.hostname))
      }
      return details(actor.storeId, actor.role)
    },
    async verifyDomain(actor: Actor) {
      const domain = await repo.findDomain(actor.storeId)
      if (!domain) throw notFound('Cadastre um domínio primeiro')
      await assertCustomDomain(actor.storeId)
      const result = await dns.verify(domain.hostname, domain.token)
      const verified = result.txt && result.cname
      try {
        await repo.updateDomain(actor.storeId, { status: verified ? 'verified' : 'pending', lastCheckedAt: new Date() })
      } catch (e) {
        if (isUniqueViolation(e)) throw conflict('Este domínio já está ligado a outra loja')
        throw e
      }
      await cache.forget(hostCacheKey(domain.hostname))
      return details(actor.storeId, actor.role)
    },
    async removeDomain(actor: Actor) {
      const domain = await repo.findDomain(actor.storeId)
      await repo.deleteDomain(actor.storeId)
      if (domain) await cache.forget(hostCacheKey(domain.hostname))
      return details(actor.storeId, actor.role)
    },

    /** Descobre a loja pelo Host: subdomínio da plataforma ou domínio próprio verificado. */
    async slugFromHost(host: string): Promise<string | null> {
      const suffix = `.${rootDomain}`
      if (host.endsWith(suffix)) {
        const slug = host.slice(0, -suffix.length)
        return RESERVED_SLUGS.has(slug) || slug.includes('.') ? null : slug
      }
      return cache.remember(hostCacheKey(host), 300, () => repo.slugByHostname(host))
    },
    findPublic: (slug: string) =>
      cache.remember(storeCacheKey(slug), 60, async () => {
        const store = await repo.findBySlug(slug)
        if (!store) return null
        return { ...store, publishedAt: store.publishedAt?.toISOString() ?? null, createdAt: undefined, updatedAt: undefined }
      }),
  }
}
export type StoresService = ReturnType<typeof createStoresService>
export type PublicStore = NonNullable<Awaited<ReturnType<StoresService['findPublic']>>>

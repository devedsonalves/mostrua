import { existsSync } from 'node:fs'
import path from 'node:path'
import compression from 'compression'
import cookieParser from 'cookie-parser'
import { sql } from 'drizzle-orm'
import express, { Router } from 'express'
import helmet from 'helmet'
import { Redis } from 'ioredis'
import { type Logger, pino } from 'pino'
import { pinoHttp } from 'pino-http'
import type { AppConfig } from '@mostrua/contracts'
import type { Env } from './config/env.js'
import { notFound } from './core/errors.js'
import { createDb } from './db/client.js'
import { actorOf } from './http/helpers.js'
import { createLimiter, errorHandler, loadUser, requireAuth, requireMember, verifyOrigin } from './http/middleware.js'
import { webRoutes } from './http/web.js'
import { type PaymentGateway, asaasBaseUrl, createAsaasGateway } from './infra/asaas.js'
import { createMemoryCache, createRedisCache } from './infra/cache.js'
import { type Mailer, createMailer } from './infra/mailer.js'
import { createStorage } from './infra/storage.js'
import { createAnalyticsRepository } from './modules/analytics/analytics.repository.js'
import { createAnalyticsService } from './modules/analytics/analytics.service.js'
import { accountRoutes } from './modules/account/account.routes.js'
import { billingRoutes, billingWebhookRoutes } from './modules/billing/billing.routes.js'
import { createBillingService } from './modules/billing/billing.service.js'
import { createAccountService } from './modules/account/account.service.js'
import { createAuthRepository } from './modules/auth/auth.repository.js'
import { authRoutes } from './modules/auth/auth.routes.js'
import { createAuthService } from './modules/auth/auth.service.js'
import { createCatalogRepository } from './modules/catalog/catalog.repository.js'
import { categoryRoutes, productRoutes } from './modules/catalog/catalog.routes.js'
import { createCategoriesService } from './modules/catalog/categories.service.js'
import { createProductsService } from './modules/catalog/products.service.js'
import { type DnsVerifier, createDnsVerifier } from './modules/domains/dns.js'
import { mediaRoutes } from './modules/media/media.routes.js'
import { createMediaService } from './modules/media/media.service.js'
import { storefrontRoutes } from './modules/storefront/storefront.routes.js'
import { createStorefrontService } from './modules/storefront/storefront.service.js'
import { createStoresRepository } from './modules/stores/stores.repository.js'
import { storeRoutes, storesRootRoutes } from './modules/stores/stores.routes.js'
import { createStoresService } from './modules/stores/stores.service.js'

/** Composition root: o único lugar que conhece as implementações concretas. */
export const createContainer = (env: Env, overrides: { mailer?: Mailer; dns?: DnsVerifier; logger?: Logger; gateway?: PaymentGateway | null } = {}) => {
  const logger = overrides.logger ?? pino({ level: env.NODE_ENV === 'test' ? 'silent' : 'info' })
  const { db, pool } = createDb(env.DATABASE_URL)
  const redis = env.REDIS_URL ? new Redis(env.REDIS_URL, { maxRetriesPerRequest: 1, connectTimeout: 3000 }) : null
  redis?.on('error', (err) => logger.warn({ err: err.message }, 'Redis indisponível'))
  pool.on('error', (err) => logger.error({ err }, 'Conexão ociosa com o banco caiu'))
  const cache = redis ? createRedisCache(redis) : createMemoryCache()

  const storesRepo = createStoresRepository(db)
  const catalogRepo = createCatalogRepository(db)
  const auth = createAuthService({ repo: createAuthRepository(db), mailer: overrides.mailer ?? createMailer(env, logger), appUrl: env.APP_URL })
  const stores = createStoresService({
    db, repo: storesRepo, cache, dns: overrides.dns ?? createDnsVerifier(env.DOMAIN_CNAME_TARGET),
    rootDomain: env.STORE_ROOT_DOMAIN, cnameTarget: env.DOMAIN_CNAME_TARGET,
  })
  const products = createProductsService({ db, repo: catalogRepo, storesRepo })
  const categories = createCategoriesService({ db, repo: catalogRepo, storesRepo })
  const analytics = createAnalyticsService({ repo: createAnalyticsRepository(db), storesRepo, cache, logger })
  const gateway = overrides.gateway !== undefined
    ? overrides.gateway
    : env.ASAAS_API_KEY ? createAsaasGateway({ apiKey: env.ASAAS_API_KEY, baseUrl: asaasBaseUrl(env.ASAAS_API_KEY, env.ASAAS_API_URL) }) : null
  const billing = createBillingService({ db, gateway, webhookToken: env.ASAAS_WEBHOOK_TOKEN, cache, logger })
  const storage = createStorage(env)
  const media = createMediaService(storage)
  const account = createAccountService({ db, cache, storage, logger, flushEvents: () => analytics.flush(), cancelBilling: (ids) => billing.cancelForStores(ids) })
  const storefront = createStorefrontService({ stores, repo: catalogRepo, cache, secret: env.APP_SECRET })

  return {
    env, logger, db, redis, auth, account, billing, stores, products, categories, analytics, media, storefront,
    async close() {
      await analytics.flush()
      redis?.disconnect()
      await pool.end()
    },
  }
}
export type Container = ReturnType<typeof createContainer>

export const createApp = (c: Container) => {
  const { env } = c
  const app = express()
  const limiter = createLimiter(c.redis, env.NODE_ENV !== 'test')
  app.set('trust proxy', env.TRUST_PROXY)
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          imgSrc: ["'self'", 'data:', 'blob:', 'https:', ...(env.S3_PUBLIC_URL ? [new URL(env.S3_PUBLIC_URL).origin] : [])],
          styleSrc: ["'self'", "'unsafe-inline'"],
          // O navegador envia os erros direto ao Sentry.
          connectSrc: ["'self'", ...(env.SENTRY_WEB_DSN ? [new URL(env.SENTRY_WEB_DSN).origin] : [])],
          fontSrc: ["'self'", 'data:'],
          upgradeInsecureRequests: env.NODE_ENV === 'production' && env.APP_URL.startsWith('https') ? [] : null,
        },
      },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    }),
    compression(),
  )
  // Com S3, a pasta local continua servida se existir: fotos enviadas antes da troca não quebram.
  if (env.STORAGE_DRIVER === 'local' || existsSync(env.UPLOAD_DIR)) {
    app.use('/media', express.static(path.resolve(env.UPLOAD_DIR), { immutable: true, maxAge: '1y', fallthrough: false }))
  }
  app.use('/api', pinoHttp({ logger: c.logger, redact: ['req.headers.cookie', 'res.headers["set-cookie"]'] }))

  app.get('/api/health', (_req, res) => void res.json({ ok: true }))
  app.get('/api/ready', async (_req, res) => {
    await c.db.execute(sql`select 1`)
    res.json({ ok: true })
  })

  // Antes do roteador da API: o Asaas não manda cookie nem Origin, e o corpo é lido aqui mesmo.
  app.use('/api/webhooks', billingWebhookRoutes(c.billing))

  const api = Router()
  api.use(express.json({ limit: '1mb' }), cookieParser(), loadUser(c.auth))
  // As lojas rodam em outros domínios; por isso a checagem de Origin vale só para o painel.
  api.use('/public/stores', storefrontRoutes(c.storefront, c.analytics, limiter, env.NODE_ENV === 'production'))
  api.use(verifyOrigin(env), (_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })
  api.get('/config', (_req, res) => {
    const config: AppConfig = { googleEnabled: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET), storeRootDomain: env.STORE_ROOT_DOMAIN, appUrl: env.APP_URL }
    res.json(config)
  })
  api.use('/auth', authRoutes(c.auth, env, limiter))
  api.use('/account', accountRoutes(c.account, env, limiter))
  api.use('/stores', requireAuth, storesRootRoutes(c.stores))

  const tenant = Router({ mergeParams: true })
  tenant.use(requireMember(c.stores))
  tenant.use('/products', productRoutes(c.products, c.analytics))
  tenant.use('/categories', categoryRoutes(c.categories))
  tenant.use('/media', mediaRoutes(c.media, limiter))
  tenant.use('/billing', billingRoutes(c.billing, limiter))
  tenant.get('/overview', async (req, res) => void res.json(await c.analytics.overview(actorOf(req).storeId)))
  tenant.use('/', storeRoutes(c.stores, limiter))
  api.use('/stores/:storeId', requireAuth, tenant)
  api.use((_req, _res, next) => next(notFound()))

  app.use('/api', api)
  app.use(webRoutes(c))
  app.use((_req, _res, next) => next(notFound()))
  app.use(errorHandler(c.logger))
  return app
}

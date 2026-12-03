import { type Request, type Response, Router } from 'express'
import { z } from 'zod'
import { catalogQuerySchema, trackEventSchema } from '@mostrua/contracts'
import { noContent, parse, strParam } from '../../http/helpers.js'
import type { Limiter } from '../../http/middleware.js'
import type { AnalyticsService } from '../analytics/analytics.service.js'
import type { StorefrontService, Visitor } from './storefront.service.js'

const accessCookie = (slug: string) => `sf_${slug}`

export const storefrontRoutes = (storefront: StorefrontService, analytics: AnalyticsService, limiter: Limiter, secure: boolean) => {
  const router = Router()
  const visitorOf = (req: Request): Visitor => {
    const token = req.cookies?.[accessCookie(strParam(req, 'slug'))]
    return { userId: req.user?.id, accessToken: typeof token === 'string' ? token : undefined, preview: req.query.preview === '1' }
  }
  /** Respostas iguais para todo mundo podem ficar no CDN; as demais nunca. */
  const cacheFor = (res: Response, cacheable: boolean) =>
    res.set('Cache-Control', cacheable ? 'public, max-age=0, s-maxage=30' : 'private, no-store')
  const open = async (req: Request, res: Response) => {
    const { store, cacheable } = await storefront.open(strParam(req, 'slug'), visitorOf(req))
    cacheFor(res, cacheable)
    return store
  }

  router.get('/:slug', async (req, res) => {
    const { body, cacheable } = await storefront.bundle(strParam(req, 'slug'), visitorOf(req))
    cacheFor(res, cacheable).json(body)
  })
  router.post('/:slug/unlock', limiter('unlock', 15, 15 * 60_000), async (req, res) => {
    const slug = strParam(req, 'slug')
    const { token } = await storefront.unlock(slug, parse(z.object({ password: z.string().max(60) }), req.body).password)
    res.cookie(accessCookie(slug), token, { httpOnly: true, sameSite: 'lax', secure, maxAge: 7 * 86_400_000 })
    noContent(res)
  })
  router.get('/:slug/products', async (req, res) => {
    const store = await open(req, res)
    res.json(await storefront.list(store, parse(catalogQuerySchema, req.query)))
  })
  router.get('/:slug/products/:product', async (req, res) => {
    const store = await open(req, res)
    res.json(await storefront.product(store, strParam(req, 'product')))
  })
  router.get('/:slug/facets', async (req, res) => void res.json(await storefront.facets(await open(req, res))))
  router.get('/:slug/popular-searches', async (req, res) => void res.json(await analytics.popularSearches((await open(req, res)).id)))
  router.post('/:slug/events', limiter('events', 300, 5 * 60_000), async (req, res) => {
    const { store } = await storefront.open(strParam(req, 'slug'), visitorOf(req))
    analytics.track(store.id, parse(trackEventSchema, req.body))
    noContent(res)
  })
  return router
}

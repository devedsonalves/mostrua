import { Router } from 'express'
import { createStoreSchema, domainSchema, slugSchema, themeSchema, updateStoreSchema, updateVisibilitySchema } from '@mostrua/contracts'
import { actorOf, noContent, parse, strParam, userOf } from '../../http/helpers.js'
import { requireOwner, type Limiter } from '../../http/middleware.js'
import type { StoresService } from './stores.service.js'

export const storesRootRoutes = (stores: StoresService) => {
  const router = Router()
  router.post('/', async (req, res) => void res.status(201).json(await stores.create(userOf(req).id, parse(createStoreSchema, req.body))))
  router.get('/slug-available/:slug', async (req, res) => {
    const slug = slugSchema.safeParse(strParam(req, 'slug'))
    res.json({ available: slug.success && (await stores.isSlugAvailable(slug.data)) })
  })
  return router
}

export const storeRoutes = (stores: StoresService, limiter: Limiter) => {
  const router = Router({ mergeParams: true })
  router.get('/', async (req, res) => {
    const { storeId, role } = actorOf(req)
    res.json(await stores.details(storeId, role))
  })
  router.patch('/', requireOwner, async (req, res) => void res.json(await stores.update(actorOf(req), parse(updateStoreSchema, req.body))))
  router.put('/theme/draft', async (req, res) => {
    await stores.saveDraftTheme(actorOf(req), parse(themeSchema, req.body))
    noContent(res)
  })
  router.post('/theme/publish', async (req, res) => void res.json(await stores.publishTheme(actorOf(req), parse(themeSchema, req.body))))
  router.post('/publish', requireOwner, async (req, res) => void res.json(await stores.publish(actorOf(req))))
  router.put('/visibility', requireOwner, async (req, res) => {
    const { visibility, password } = parse(updateVisibilitySchema, req.body)
    res.json(await stores.setVisibility(actorOf(req), visibility, password))
  })
  router.put('/domain', requireOwner, async (req, res) =>
    void res.json(await stores.setDomain(actorOf(req), parse(domainSchema, req.body).hostname)))
  router.post('/domain/verify', requireOwner, limiter('dns', 20, 5 * 60_000), async (req, res) =>
    void res.json(await stores.verifyDomain(actorOf(req))))
  router.delete('/domain', requireOwner, async (req, res) => void res.json(await stores.removeDomain(actorOf(req))))
  return router
}

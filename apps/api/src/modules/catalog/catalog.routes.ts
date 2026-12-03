import { Router } from 'express'
import { categoryInputSchema, productInputSchema, productPatchSchema, productQuerySchema, reorderSchema } from '@mostrua/contracts'
import { actorOf, idParam, noContent, parse } from '../../http/helpers.js'
import type { AnalyticsService } from '../analytics/analytics.service.js'
import type { CategoriesService } from './categories.service.js'
import type { ProductsService } from './products.service.js'

export const productRoutes = (products: ProductsService, analytics: AnalyticsService) => {
  const router = Router({ mergeParams: true })
  router.get('/', async (req, res) => void res.json(await products.list(actorOf(req).storeId, parse(productQuerySchema, req.query))))
  router.post('/', async (req, res) => void res.status(201).json(await products.create(actorOf(req), parse(productInputSchema, req.body))))
  router.get('/:id', async (req, res) => void res.json(await products.get(actorOf(req).storeId, idParam(req, 'id'))))
  router.put('/:id', async (req, res) => void res.json(await products.update(actorOf(req), idParam(req, 'id'), parse(productInputSchema, req.body))))
  router.patch('/:id', async (req, res) => void res.json(await products.patch(actorOf(req), idParam(req, 'id'), parse(productPatchSchema, req.body))))
  router.delete('/:id', async (req, res) => {
    await products.remove(actorOf(req), idParam(req, 'id'))
    noContent(res)
  })
  router.get('/:id/performance', async (req, res) =>
    void res.json(await analytics.productPerformance(actorOf(req).storeId, idParam(req, 'id'))))
  return router
}

export const categoryRoutes = (categories: CategoriesService) => {
  const router = Router({ mergeParams: true })
  router.get('/', async (req, res) => void res.json(await categories.list(actorOf(req).storeId)))
  router.post('/', async (req, res) => void res.status(201).json(await categories.create(actorOf(req), parse(categoryInputSchema, req.body))))
  router.put('/order', async (req, res) => void res.json(await categories.reorder(actorOf(req), parse(reorderSchema, req.body).ids)))
  router.put('/:id', async (req, res) =>
    void res.json(await categories.update(actorOf(req), idParam(req, 'id'), parse(categoryInputSchema, req.body))))
  router.delete('/:id', async (req, res) => void res.json(await categories.remove(actorOf(req), idParam(req, 'id'))))
  return router
}

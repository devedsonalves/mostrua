import express, { Router } from 'express'
import { checkoutSchema } from '@mostrua/contracts'
import { actorOf, parse, userOf } from '../../http/helpers.js'
import { type Limiter, requireOwner } from '../../http/middleware.js'
import type { BillingService } from './billing.service.js'

/** Plano da loja: só a proprietária vê os dados de cobrança e contrata. */
export const billingRoutes = (billing: BillingService, limiter: Limiter) => {
  const router = Router({ mergeParams: true })
  router.use(requireOwner)
  router.get('/', async (req, res) => void res.json(await billing.summary(actorOf(req).storeId, userOf(req).id)))
  router.post('/checkout', limiter('billing', 10, 10 * 60_000), async (req, res) =>
    void res.json(await billing.checkout(actorOf(req), userOf(req), parse(checkoutSchema, req.body))))
  router.post('/cancel', limiter('billing', 10, 10 * 60_000), async (req, res) => void res.json(await billing.cancel(actorOf(req))))
  return router
}

/** Webhook do Asaas: sem sessão nem checagem de origem; a autenticação é o token no cabeçalho. */
export const billingWebhookRoutes = (billing: BillingService) => {
  const router = Router()
  router.post('/asaas', express.json({ limit: '256kb' }), async (req, res) => {
    await billing.handleWebhook(req.get('asaas-access-token'), req.body)
    res.json({ received: true })
  })
  return router
}

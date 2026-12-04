import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import request from 'supertest'
import { createApp, createContainer } from '../src/app.js'
import { loadEnv } from '../src/config/env.js'
import type { GatewayPayer, GatewayPayment, PaymentGateway } from '../src/infra/asaas.js'

export const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL ?? 'postgres://mostrua:mostrua@localhost:5440/mostrua_test'

export const WEBHOOK_TOKEN = 'token-de-teste-do-webhook-com-32-caracteres'

/** Asaas em memória: guarda clientes, assinaturas e cobranças como o de verdade guardaria. */
export const fakeGateway = () => {
  let n = 0
  const next = (prefix: string) => `${prefix}_${++n}`
  const customers = new Map<string, GatewayPayer>()
  const subs = new Map<string, { customer: string; value: number; cycle: string; nextDueDate: string; canceled: boolean }>()
  const payments = new Map<string, GatewayPayment>()
  const gateway: PaymentGateway = {
    async createCustomer({ externalReference: _r, ...payer }) {
      const id = next('cus')
      customers.set(id, payer)
      return { id }
    },
    async updateCustomer(id, payer) { customers.set(id, payer) },
    async createSubscription({ customer, value, cycle, nextDueDate }) {
      const id = next('sub')
      subs.set(id, { customer, value, cycle, nextDueDate, canceled: false })
      const pay = next('pay')
      payments.set(pay, { id: pay, subscription: id, status: 'PENDING', value, dueDate: nextDueDate, invoiceUrl: `https://asaas.test/i/${pay}` })
      return { id }
    },
    async cancelSubscription(id) {
      const sub = subs.get(id)
      if (sub) sub.canceled = true
      for (const [key, p] of payments) if (p.subscription === id && p.status === 'PENDING') payments.delete(key)
    },
    async subscriptionPayments(id) { return [...payments.values()].filter((p) => p.subscription === id) },
    async getPayment(id) {
      const p = payments.get(id)
      if (!p) throw Object.assign(new Error('not found'), { status: 404 })
      return { ...p }
    },
  }
  const pendingOf = (sub: string) => [...payments.values()].find((p) => p.subscription === sub && p.status === 'PENDING')!
  return {
    gateway, customers, subs, payments,
    /** Marca a cobrança em aberto como paga e devolve o webhook que o Asaas mandaria. */
    pay(sub: string, status = 'CONFIRMED') {
      const p = pendingOf(sub)
      p.status = status
      return { id: next('evt'), event: 'PAYMENT_CONFIRMED', payment: { id: p.id, subscription: sub, status, invoiceUrl: p.invoiceUrl } }
    },
    event(event: string, payment: GatewayPayment) {
      return { id: next('evt'), event, payment: { id: payment.id, subscription: payment.subscription, status: payment.status, invoiceUrl: payment.invoiceUrl } }
    },
  }
}

export const setup = () => {
  const mails: { to: string; text: string }[] = []
  const dnsState = { txt: false, cname: false }
  const env = loadEnv({
    NODE_ENV: 'test', DATABASE_URL: TEST_DATABASE_URL, WEB_DIST: './nao-existe',
    UPLOAD_DIR: mkdtempSync(path.join(tmpdir(), 'mostrua-test-')), ASAAS_WEBHOOK_TOKEN: WEBHOOK_TOKEN,
  })
  const asaas = fakeGateway()
  const container = createContainer(env, {
    mailer: { send: async (mail) => void mails.push(mail) },
    dns: { verify: async () => ({ ...dnsState }) },
    gateway: asaas.gateway,
  })
  const app = createApp(container)
  let n = 0
  return {
    app, container, mails, dnsState, asaas,
    async merchant() {
      const tag = `${Date.now().toString(36)}${n++}`
      const agent = request.agent(app)
      const email = `lojista-${tag}@exemplo.com`
      await agent.post('/api/auth/register').send({ name: 'Lojista', email, password: 'senha-forte-1' }).expect(201)
      const slug = `loja-${tag}`
      const store = await agent.post('/api/stores').send({ name: `Loja ${tag}`, slug, preset: 'suave', whatsapp: '(11) 91234-5678' }).expect(201)
      return { agent, email, slug, storeId: store.body.id as string, base: `/api/stores/${store.body.id}`, store: store.body }
    },
  }
}
export type Merchant = Awaited<ReturnType<ReturnType<typeof setup>['merchant']>>

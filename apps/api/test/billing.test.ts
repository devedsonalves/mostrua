import { eq } from 'drizzle-orm'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { subscriptions } from '../src/db/schema.js'
import { periodEnd } from '../src/modules/billing/billing.service.js'
import { type Merchant, WEBHOOK_TOKEN, setup } from './helpers.js'

const ctx = setup()
const { app, container, asaas } = ctx
const anon = request(app)
const payer = { name: 'Maria Lojista', document: '529.982.247-25', email: 'maria@exemplo.com' }
const product = (name: string, status = 'published') => ({ name, priceCents: 10000, status })
const DAY = 24 * 60 * 60_000

const webhook = (body: object, token = WEBHOOK_TOKEN) => anon.post('/api/webhooks/asaas').set('asaas-access-token', token).send(body)
const subOf = async (m: Merchant) => (await container.db.query.subscriptions.findFirst({ where: eq(subscriptions.storeId, m.storeId) }))!
const planOf = async (m: Merchant) => (await m.agent.get(m.base).expect(200)).body.plan

/** Contrata e paga: deixa a loja no plano pedido. */
const subscribe = async (m: Merchant, plan: 'loja' | 'marca', cycle = 'monthly') => {
  await m.agent.post(`${m.base}/billing/checkout`).send({ plan, cycle, payer }).expect(200)
  const sub = await subOf(m)
  await webhook(asaas.pay(sub.providerId!)).expect(200)
  return subOf(m)
}

let m: Merchant
beforeAll(async () => {
  m = await ctx.merchant()
})
afterAll(() => container.close())

describe('plano gratuito', () => {
  it('limita produtos publicados, mas não rascunhos', async () => {
    const f = await ctx.merchant()
    for (let i = 0; i < 30; i++) await f.agent.post(`${f.base}/products`).send(product(`Peça ${i}`)).expect(201)
    const blocked = await f.agent.post(`${f.base}/products`).send(product('Peça 31')).expect(403)
    expect(blocked.body.error.code).toBe('plan_limit')
    const draft = await f.agent.post(`${f.base}/products`).send(product('Rascunho', 'draft')).expect(201)
    await f.agent.patch(`${f.base}/products/${draft.body.id}`).send({ status: 'published' }).expect(403)
    // Editar um produto que já está publicado continua permitido.
    const list = await f.agent.get(`${f.base}/products?pageSize=1&status=published`).expect(200)
    await f.agent.put(`${f.base}/products/${list.body.items[0].id}`).send(product('Peça editada')).expect(200)
  })
  it('não conecta domínio próprio, mostra o selo e esconde o histórico', async () => {
    expect((await m.agent.put(`${m.base}/domain`).send({ hostname: 'www.minhamarca.com.br' }).expect(403)).body.error.code).toBe('plan_limit')
    await m.agent.post(`${m.base}/publish`).expect(200)
    expect((await anon.get(`/api/public/stores/${m.slug}`).expect(200)).body.badge).toBe(true)
    const overview = (await m.agent.get(`${m.base}/overview`).expect(200)).body
    expect(overview).toMatchObject({ historyLocked: true, months: [] })
  })
})

describe('contratação', () => {
  it('exige dados de cobrança válidos e só a proprietária acessa', async () => {
    const f = await ctx.merchant()
    await f.agent.post(`${f.base}/billing/checkout`).send({ plan: 'loja', cycle: 'monthly' }).expect(400)
    const bad = await f.agent.post(`${f.base}/billing/checkout`).send({ plan: 'loja', cycle: 'monthly', payer: { ...payer, document: '111.111.111-11' } }).expect(422)
    expect(bad.body.error.fields['payer.document']).toBeTruthy()
    await f.agent.post(`${f.base}/billing/checkout`).send({ plan: 'free', cycle: 'monthly', payer }).expect(422)
    await m.agent.get(`${f.base}/billing`).expect(403)
    await anon.get(`${f.base}/billing`).expect(401)
  })

  it('cria a assinatura com o preço do servidor e só libera o plano depois do pagamento', async () => {
    const { body } = await m.agent.post(`${m.base}/billing/checkout`).send({ plan: 'loja', cycle: 'monthly', payer, priceCents: 1 }).expect(200)
    expect(body.invoiceUrl).toMatch(/^https:\/\/asaas\.test\//)
    expect(body.summary).toMatchObject({ plan: 'free', subscription: { plan: 'loja', status: 'pending' }, payer: { documentHint: 'CPF final 4725' } })
    const sub = await subOf(m)
    expect(asaas.subs.get(sub.providerId!)!.value).toBe(29)
    // O CPF completo vai só para o Asaas.
    expect(JSON.stringify(await m.agent.get(`${m.base}/billing`))).not.toContain('52998224725')
    expect(await planOf(m)).toBe('free')
  })

  it('recusa webhook sem o token certo', async () => {
    const sub = await subOf(m)
    const pending = (await asaas.gateway.subscriptionPayments(sub.providerId!))[0]!
    await webhook(asaas.event('PAYMENT_CONFIRMED', { ...pending, status: 'CONFIRMED' }), 'errado').expect(401)
    await anon.post('/api/webhooks/asaas').send({}).expect(401)
  })

  it('não acredita no corpo do webhook: confere o pagamento no Asaas', async () => {
    const sub = await subOf(m)
    const pending = (await asaas.gateway.subscriptionPayments(sub.providerId!))[0]!
    await webhook(asaas.event('PAYMENT_CONFIRMED', { ...pending, status: 'CONFIRMED' })).expect(200)
    expect(await planOf(m)).toBe('free')
  })

  it('libera o plano com o pagamento confirmado, uma vez só', async () => {
    const sub = await subOf(m)
    const event = asaas.pay(sub.providerId!)
    await webhook(event).expect(200)
    await webhook(event).expect(200)
    expect(await planOf(m)).toBe('loja')
    const paid = await subOf(m)
    expect(paid).toMatchObject({ status: 'active', paidPlan: 'loja', invoiceUrl: null })
    expect(paid.paidUntil!.getTime()).toBe(periodEnd(asaas.payments.get(event.payment.id)!.dueDate, 'monthly').getTime())
    expect((await anon.get(`/api/public/stores/${m.slug}`).expect(200)).body.badge).toBe(false)
    expect((await m.agent.get(`${m.base}/overview`).expect(200)).body.historyLocked).toBe(false)
  })

  it('upgrade vale na hora, sem cobrar de novo o período já pago', async () => {
    const before = await subOf(m)
    const { body } = await m.agent.post(`${m.base}/billing/checkout`).send({ plan: 'marca', cycle: 'monthly' }).expect(200)
    expect(body.invoiceUrl).toBeNull()
    expect(body.summary.plan).toBe('marca')
    expect(asaas.subs.get(before.providerId!)!.canceled).toBe(true)
    const after = await subOf(m)
    expect(asaas.subs.get(after.providerId!)!.nextDueDate).toBe(before.paidUntil!.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }))
    await m.agent.put(`${m.base}/domain`).send({ hostname: `www.${m.slug}.com.br` }).expect(200)
    await m.agent.post(`${m.base}/billing/checkout`).send({ plan: 'marca', cycle: 'monthly' }).expect(409)
  })

  it('downgrade só vale quando o período pago acaba', async () => {
    // Paga a renovação do Marca: o período atual passa a ser do Marca.
    await webhook(asaas.pay((await subOf(m)).providerId!)).expect(200)
    expect(await subOf(m)).toMatchObject({ paidPlan: 'marca' })
    await m.agent.post(`${m.base}/billing/checkout`).send({ plan: 'loja', cycle: 'monthly' }).expect(200)
    expect(await planOf(m)).toBe('marca')
    // Com a renovação paga, já no valor do Loja, o plano muda.
    await webhook(asaas.pay((await subOf(m)).providerId!)).expect(200)
    expect(await planOf(m)).toBe('loja')
  })

  it('cancelamento mantém o plano até o fim do período e depois volta ao gratuito', async () => {
    const { body } = await m.agent.post(`${m.base}/billing/cancel`).expect(200)
    expect(body).toMatchObject({ plan: 'loja', subscription: { status: 'canceled' } })
    const sub = await subOf(m)
    expect(asaas.subs.get(sub.providerId!)!.canceled).toBe(true)
    await container.billing.expirePlans(new Date(sub.paidUntil!.getTime() + 2 * DAY))
    expect(await planOf(m)).toBe('loja')
    await container.billing.expirePlans(new Date(sub.paidUntil!.getTime() + 4 * DAY))
    expect(await planOf(m)).toBe('free')
    expect((await m.agent.get(`${m.base}/billing`).expect(200)).body.subscription).toBeNull()
  })
})

describe('eventos do Asaas', () => {
  it('atraso mostra a fatura; estorno tira o plano na hora', async () => {
    const f = await ctx.merchant()
    const sub = await subscribe(f, 'loja')
    expect(await planOf(f)).toBe('loja')
    const renewal = { id: 'pay_renovacao', subscription: sub.providerId, status: 'OVERDUE', value: 29, dueDate: '2030-01-10', invoiceUrl: 'https://asaas.test/i/renovacao' }
    await webhook(asaas.event('PAYMENT_OVERDUE', renewal)).expect(200)
    expect((await f.agent.get(`${f.base}/billing`).expect(200)).body.subscription).toMatchObject({ status: 'overdue', invoiceUrl: renewal.invoiceUrl })
    const paid = [...asaas.payments.values()].find((p) => p.subscription === sub.providerId && p.status === 'CONFIRMED')!
    await webhook(asaas.event('PAYMENT_REFUNDED', { ...paid, status: 'REFUNDED' })).expect(200)
    expect(await planOf(f)).toBe('free')
  })
  it('ignora assinatura desconhecida e responde 200 (para o Asaas não pausar a fila)', async () => {
    await webhook({ id: 'evt_x', event: 'PAYMENT_CREATED', payment: { id: 'pay_x', subscription: 'sub_desconhecida', status: 'PENDING' } }).expect(200)
    await webhook({ id: 'evt_y', event: 'PAYMENT_CREATED' }).expect(200)
  })
  it('excluir a conta encerra a assinatura no Asaas', async () => {
    const f = await ctx.merchant()
    const sub = await subscribe(f, 'marca', 'yearly')
    expect(asaas.subs.get(sub.providerId!)!.value).toBe(590)
    await f.agent.post('/api/account/deletion').send({ password: 'senha-forte-1', confirmation: 'EXCLUIR' }).expect(204)
    expect(asaas.subs.get(sub.providerId!)!.canceled).toBe(true)
  })
})

import { existsSync } from 'node:fs'
import path from 'node:path'
import { eq, inArray } from 'drizzle-orm'
import request from 'supertest'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { events, memberships, stores } from '../src/db/schema.js'
import { type Merchant, setup } from './helpers.js'

const ctx = setup()
const { app, container, mails, dnsState } = ctx
let a: Merchant
let b: Merchant
const anon = request(app)
const product = { name: 'Blazer Ônix', priceCents: 50000, status: 'published' }

beforeAll(async () => {
  a = await ctx.merchant()
  b = await ctx.merchant()
  // Estes testes cobrem recursos do plano mais completo; a cobrança tem a própria suíte (billing.test.ts).
  await container.db.update(stores).set({ plan: 'marca' }).where(inArray(stores.id, [a.storeId, b.storeId]))
})
afterAll(() => container.close())

describe('autenticação', () => {
  it('recusa senha errada e e-mail repetido', async () => {
    await anon.post('/api/auth/login').send({ email: a.email, password: 'errada' }).expect(401)
    const res = await anon.post('/api/auth/register').send({ name: 'Outro', email: a.email.toUpperCase(), password: 'senha-forte-1' }).expect(409)
    expect(res.body.error.fields.email).toBeTruthy()
  })
  it('recupera a senha com link de uso único e encerra sessões', async () => {
    const m = await ctx.merchant()
    await anon.post('/api/auth/forgot-password').send({ email: m.email }).expect(204)
    await anon.post('/api/auth/forgot-password').send({ email: 'ninguem@exemplo.com' }).expect(204)
    await expect.poll(() => mails.find((x) => x.to === m.email)).toBeTruthy()
    const token = /token=([\w-]+)/.exec(mails.find((x) => x.to === m.email)!.text)![1]
    await anon.post('/api/auth/reset-password').send({ token, password: 'nova-senha-1' }).expect(204)
    await anon.post('/api/auth/reset-password').send({ token, password: 'nova-senha-2' }).expect(400)
    expect((await m.agent.get('/api/auth/me')).body).toBeNull()
    await anon.post('/api/auth/login').send({ email: m.email, password: 'nova-senha-1' }).expect(200)
  })
  it('conta do Google assume o e-mail e derruba a senha antiga não confirmada', async () => {
    const m = await ctx.merchant()
    await container.auth.loginWithGoogle({ sub: `g-${m.slug}`, email: m.email, email_verified: true })
    await anon.post('/api/auth/login').send({ email: m.email, password: 'senha-forte-1' }).expect(401)
    expect((await m.agent.get('/api/auth/me')).body).toBeNull()
  })
  it('bloqueia escrita vinda de outra origem', () =>
    a.agent.post(`${a.base}/publish`).set('Origin', 'https://malicioso.com').expect(403))
})

describe('isolamento entre lojas', () => {
  it('nega acesso a outra loja e a visitantes', async () => {
    for (const path of ['', '/products', '/categories', '/overview']) {
      await a.agent.get(b.base + path).expect(403)
      await anon.get(b.base + path).expect(401)
    }
  })
  it('não alcança produto de outra loja pela própria rota', async () => {
    const { body } = await b.agent.post(`${b.base}/products`).send(product).expect(201)
    await a.agent.get(`${a.base}/products/${body.id}`).expect(404)
    await a.agent.put(`${a.base}/products/${body.id}`).send(product).expect(404)
    await a.agent.delete(`${a.base}/products/${body.id}`).expect(404)
  })
  it('não aceita categoria de outra loja', async () => {
    const { body } = await b.agent.post(`${b.base}/categories`).send({ name: 'Alheia' }).expect(201)
    await a.agent.post(`${a.base}/products`).send({ ...product, categoryId: body[0].id }).expect(400)
  })
})

describe('produtos', () => {
  it('sanitiza HTML, gera slug livre e busca sem acento', async () => {
    const first = await a.agent.post(`${a.base}/products`).send({ ...product, descriptionHtml: '<p onclick="x()">Oi<script>1</script></p>' }).expect(201)
    const second = await a.agent.post(`${a.base}/products`).send(product).expect(201)
    expect(first.body).toMatchObject({ slug: 'blazer-onix', descriptionHtml: '<p>Oi</p>' })
    expect(second.body.slug).toBe('blazer-onix-2')
    const list = await a.agent.get(`${a.base}/products?q=onix%20bla`).expect(200)
    expect(list.body.total).toBe(2)
    expect((await a.agent.get(`${a.base}/products?q=%25`)).body.total).toBe(0)
  })
  it('recusa preço promocional maior e publicação sem preço', async () => {
    const res = await a.agent.post(`${a.base}/products`).send({ ...product, promoPriceCents: 60000 }).expect(422)
    expect(res.body.error.fields.promoPriceCents).toBeTruthy()
    const draft = await a.agent.post(`${a.base}/products`).send({ name: 'Sem preço', priceCents: 0 }).expect(201)
    await a.agent.patch(`${a.base}/products/${draft.body.id}`).send({ status: 'published' }).expect(400)
  })
  it('recodifica imagens e recusa arquivo que não é imagem', async () => {
    const png = await sharp({ create: { width: 20, height: 20, channels: 3, background: 'red' } }).png().toBuffer()
    const ok = await a.agent.post(`${a.base}/media`).attach('file', png, 'foto.png').expect(201)
    const served = await anon.get(ok.body.url).expect(200)
    expect(served.headers['content-type']).toBe('image/webp')
    await a.agent.post(`${a.base}/media`).attach('file', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'), 'x.png').expect(400)
  })
})

describe('categorias', () => {
  it('limita a um nível e ordena', async () => {
    await a.agent.post(`${a.base}/categories`).send({ name: 'Roupas' }).expect(201)
    const parent = (await a.agent.get(`${a.base}/categories`)).body[0]
    const { body } = await a.agent.post(`${a.base}/categories`).send({ name: 'Calças', parentId: parent.id }).expect(201)
    const child = body[1]
    await a.agent.post(`${a.base}/categories`).send({ name: 'Neta', parentId: child.id }).expect(400)
    const ordered = await a.agent.put(`${a.base}/categories/order`).send({ ids: [child.id, parent.id] }).expect(200)
    expect(ordered.body.map((c: { id: string }) => c.id)).toEqual([child.id, parent.id])
  })
})

describe('loja pública', () => {
  it('só abre depois de publicada, mas o lojista já vê', async () => {
    const m = await ctx.merchant()
    expect((await anon.get(`/api/public/stores/${m.slug}`)).body.locked).toBe('unpublished')
    await anon.get(`/api/public/stores/${m.slug}/products`).expect(403)
    expect((await m.agent.get(`/api/public/stores/${m.slug}`)).body).toMatchObject({ locked: false, preview: true })
    await m.agent.post(`${m.base}/publish`).expect(200)
    const open = await anon.get(`/api/public/stores/${m.slug}`).expect(200)
    expect(open.body.locked).toBe(false)
    expect(JSON.stringify(open.body)).not.toMatch(/passwordHash|draftTheme/)
  })
  it('loja com senha libera pelo desbloqueio e revoga ao trocar a senha', async () => {
    const m = await ctx.merchant()
    await m.agent.post(`${m.base}/publish`).expect(200)
    await m.agent.put(`${m.base}/visibility`).send({ visibility: 'password' }).expect(400)
    await m.agent.put(`${m.base}/visibility`).send({ visibility: 'password', password: 'abre' }).expect(200)
    const visitor = request.agent(app)
    const url = `/api/public/stores/${m.slug}`
    await visitor.get(`${url}/products`).expect(403)
    await visitor.post(`${url}/unlock`).send({ password: 'nada' }).expect(401)
    await visitor.post(`${url}/unlock`).send({ password: 'abre' }).expect(204)
    const res = await visitor.get(`${url}/products`).expect(200)
    expect(res.headers['cache-control']).toContain('no-store')
    await m.agent.put(`${m.base}/visibility`).send({ visibility: 'password', password: 'outra' }).expect(200)
    await visitor.get(`${url}/products`).expect(403)
  })
  it('filtra por variante disponível, promoção e preço vigente', async () => {
    const m = await ctx.merchant()
    await m.agent.post(`${m.base}/publish`)
    const options = { colors: [{ name: 'Preto', hex: '#000000' }], sizes: ['P', 'M'], materials: [] }
    const variants = [{ color: 'Preto', size: 'P', material: null, available: false }]
    await m.agent.post(`${m.base}/products`).send({ ...product, options, variants, promoPriceCents: 20000 }).expect(201)
    await m.agent.post(`${m.base}/products`).send({ ...product, name: 'Futuro', promoPriceCents: 100, promoStartsAt: '2999-01-01T00:00:00Z' }).expect(201)
    await m.agent.post(`${m.base}/products`).send({ ...product, name: 'Rascunho', status: 'draft' }).expect(201)
    const totalOf = async (q: string) => (await anon.get(`/api/public/stores/${m.slug}/products?${q}`).expect(200)).body.total
    expect(await totalOf('')).toBe(2)
    expect(await totalOf('sizes=M')).toBe(1)
    expect(await totalOf('sizes=P')).toBe(0)
    expect(await totalOf('promo=1')).toBe(1)
    expect(await totalOf('max=20000')).toBe(1)
    const detail = await anon.get(`/api/public/stores/${m.slug}/products/blazer-onix`).expect(200)
    expect(detail.body.variants).toHaveLength(2)
    await anon.get(`/api/public/stores/${m.slug}/products/rascunho`).expect(404)
  })
  it('rascunho do tema só aparece na prévia do lojista', async () => {
    const m = await ctx.merchant()
    await m.agent.post(`${m.base}/publish`)
    const theme = { ...m.store.theme, radius: 3 }
    await m.agent.put(`${m.base}/theme/draft`).send(theme).expect(204)
    const url = `/api/public/stores/${m.slug}?preview=1`
    expect((await anon.get(url)).body.theme.radius).toBe(24)
    expect((await m.agent.get(url)).body.theme.radius).toBe(3)
    await m.agent.post(`${m.base}/theme/publish`).send(theme).expect(200)
    expect((await anon.get(url)).body.theme.radius).toBe(3)
  })
})

/** Loja num plano pago, que mostra o histórico de 12 meses. */
const paidMerchant = async () => {
  const m = await ctx.merchant()
  await container.db.update(stores).set({ plan: 'loja' }).where(eq(stores.id, m.storeId))
  return m
}

describe('métricas e domínio', () => {
  it('conta eventos e descarta produto de outra loja', async () => {
    const m = await paidMerchant()
    await m.agent.post(`${m.base}/publish`)
    const own = (await m.agent.post(`${m.base}/products`).send(product)).body.id
    const foreign = (await b.agent.post(`${b.base}/products`).send(product)).body.id
    const send = (body: object) => anon.post(`/api/public/stores/${m.slug}/events`).send({ visitorId: 'visitante-1', source: 'whatsapp', ...body }).expect(204)
    await send({ type: 'visit' })
    await send({ type: 'product_view', productId: own })
    await send({ type: 'product_view', productId: foreign })
    await send({ type: 'whatsapp_click', productId: own })
    await container.analytics.flush()
    const { body } = await m.agent.get(`${m.base}/overview`).expect(200)
    expect(body.week).toMatchObject({ visits: 1, whatsappClicks: 1, bySource: { whatsapp: 1 } })
    expect(body.months).toHaveLength(12)
    expect(body.months.at(-1)).toMatchObject({ visits: 1, whatsappClicks: 1 })
    expect(body.topProducts).toEqual([expect.objectContaining({ id: own, views: 1, whatsappClicks: 1 })])
    const perf = await m.agent.get(`${m.base}/products/${own}/performance`).expect(200)
    expect(perf.body).toMatchObject({ views: 1, whatsappClicks: 1 })
    expect(perf.body.days).toHaveLength(30)
  })
  it('pedido com vários produtos conta um clique na loja e um em cada produto', async () => {
    const m = await paidMerchant()
    await m.agent.post(`${m.base}/publish`)
    const ids = [(await m.agent.post(`${m.base}/products`).send(product)).body.id, (await m.agent.post(`${m.base}/products`).send(product)).body.id]
    for (const body of [{ type: 'whatsapp_click' }, ...ids.map((productId) => ({ type: 'order_item', productId }))]) {
      await anon.post(`/api/public/stores/${m.slug}/events`).send({ visitorId: 'visitante-1', ...body }).expect(204)
    }
    await container.analytics.flush()
    const { body } = await m.agent.get(`${m.base}/overview`).expect(200)
    expect(body.week.whatsappClicks).toBe(1)
    expect(body.months.at(-1).whatsappClicks).toBe(1)
    expect(body.topProducts.map((p: { whatsappClicks: number }) => p.whatsappClicks)).toEqual([1, 1])
    expect((await m.agent.get(`${m.base}/products/${ids[0]}/performance`)).body.whatsappClicks).toBe(1)
  })
  it('só uma loja consegue verificar o mesmo domínio', async () => {
    const hostname = `www.${a.slug}.com.br`
    await a.agent.put(`${a.base}/domain`).send({ hostname }).expect(200)
    await b.agent.put(`${b.base}/domain`).send({ hostname }).expect(200)
    expect((await a.agent.post(`${a.base}/domain/verify`)).body.domain.status).toBe('pending')
    Object.assign(dnsState, { txt: true, cname: true })
    expect((await a.agent.post(`${a.base}/domain/verify`)).body.domain.status).toBe('verified')
    await b.agent.post(`${b.base}/domain/verify`).expect(409)
    expect(await container.stores.slugFromHost(hostname)).toBe(a.slug)
    expect(await container.stores.slugFromHost('verso.mostrua.app')).toBe('verso')
  })
})

describe('exclusão de conta', () => {
  it('mostra o que vai sumir e exige a senha e a palavra de confirmação', async () => {
    const m = await ctx.merchant()
    const { body } = await m.agent.get('/api/account/deletion').expect(200)
    expect(body).toMatchObject({ requiresPassword: true, storesDeleted: [{ id: m.storeId }], storesKept: [] })
    await m.agent.post('/api/account/deletion').send({ password: 'senha-forte-1', confirmation: 'apagar' }).expect(422)
    const wrong = await m.agent.post('/api/account/deletion').send({ password: 'errada', confirmation: 'EXCLUIR' }).expect(400)
    expect(wrong.body.error.fields.password).toBeTruthy()
    await anon.post('/api/account/deletion').send({ password: 'senha-forte-1', confirmation: 'EXCLUIR' }).expect(401)
    await m.agent.get(m.base).expect(200)
  })

  it('apaga conta, sessões, loja, produtos e fotos', async () => {
    const m = await ctx.merchant()
    const png = await sharp({ create: { width: 20, height: 20, channels: 3, background: 'blue' } }).png().toBuffer()
    await m.agent.post(`${m.base}/media`).attach('file', png, 'foto.png').expect(201)
    await m.agent.post(`${m.base}/products`).send(product).expect(201)
    await m.agent.post(`${m.base}/publish`).expect(200)
    await anon.get(`/api/public/stores/${m.slug}`).expect(200)
    const photos = path.resolve(container.env.UPLOAD_DIR, m.storeId)
    expect(existsSync(photos)).toBe(true)

    await m.agent.post('/api/account/deletion').send({ password: 'senha-forte-1', confirmation: 'excluir' }).expect(204)

    expect((await m.agent.get('/api/auth/me')).body).toBeNull()
    await anon.post('/api/auth/login').send({ email: m.email, password: 'senha-forte-1' }).expect(401)
    await anon.get(`/api/public/stores/${m.slug}`).expect(404)
    expect(existsSync(photos)).toBe(false)
    // O e-mail fica livre para um novo cadastro.
    await anon.post('/api/auth/register').send({ name: 'De novo', email: m.email, password: 'senha-forte-1' }).expect(201)
  })

  it('mantém a loja que tem outro proprietário', async () => {
    const owner = await ctx.merchant()
    const partner = await ctx.merchant()
    await container.db.insert(memberships).values({ storeId: owner.storeId, userId: (await partner.agent.get('/api/auth/me')).body.id, role: 'owner' })
    const { body } = await owner.agent.get('/api/account/deletion').expect(200)
    expect(body.storesDeleted).toEqual([])
    expect(body.storesKept.map((s: { id: string }) => s.id)).toEqual([owner.storeId])

    await owner.agent.post('/api/account/deletion').send({ password: 'senha-forte-1', confirmation: 'EXCLUIR' }).expect(204)
    await partner.agent.get(owner.base).expect(200)
  })
})

describe('retenção de eventos', () => {
  it('apaga só os eventos mais antigos que o prazo, em lotes', async () => {
    const m = await ctx.merchant()
    const now = new Date('2026-12-03T12:00:00Z')
    const at = (months: number, days = 0) => { const d = new Date(now); d.setMonth(d.getMonth() - months); d.setDate(d.getDate() - days); return d }
    const row = (createdAt: Date) => ({ storeId: m.storeId, type: 'visit' as const, source: 'direct' as const, visitorId: 'visitante-teste', createdAt })
    await container.db.insert(events).values([row(at(30)), row(at(24, 1)), row(at(24, -1)), row(at(1)), row(now)])

    const repo = (await import('../src/modules/analytics/analytics.repository.js')).createAnalyticsRepository(container.db)
    const cutoff = at(24)
    // Lote de 1 força várias voltas do laço.
    expect(await repo.deleteEventsBefore(cutoff, 1)).toBeGreaterThanOrEqual(2)
    const left = await container.db.select({ createdAt: events.createdAt }).from(events).where(eq(events.storeId, m.storeId))
    expect(left).toHaveLength(3)
    expect(left.every((e) => e.createdAt >= cutoff)).toBe(true)
    expect(await container.analytics.purgeOldEvents(now)).toBe(0)
  })
})

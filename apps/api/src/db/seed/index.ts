import { eq, inArray } from 'drizzle-orm'
import { type Source, combineVariants, normalizeSearch, productInputSchema } from '@mostrua/contracts'
import { createContainer } from '../../app.js'
import { loadEnv } from '../../config/env.js'
import { hashPassword } from '../../core/crypto.js'
import { activities, events, memberships, products as productsTable, stores as storesTable, users } from '../schema.js'
import { renderArt } from './art.js'
import { SEED_STORES, type SeedProduct } from './data.js'

const EMAIL = 'demo@mostrua.app'
const PASSWORD = 'mostrua123'
/** Sem esta opção, as lojas nascem zeradas e o painel só mostra dados captados de verdade. */
const WITH_METRICS = process.argv.includes('--metrics')

const env = loadEnv()
if (env.NODE_ENV === 'production') throw new Error('O seed não roda em produção')
const c = createContainer(env)

// Remove apenas o que o próprio seed criou antes.
const previous = await c.db.query.users.findFirst({ where: eq(users.email, EMAIL) })
if (previous) {
  const owned = await c.db.select({ id: memberships.storeId }).from(memberships).where(eq(memberships.userId, previous.id))
  if (owned.length) await c.db.delete(storesTable).where(inArray(storesTable.id, owned.map((s) => s.id)))
  await c.db.delete(users).where(eq(users.id, previous.id))
}
const [user] = await c.db.insert(users).values({ name: 'Marina Demo', email: EMAIL, passwordHash: await hashPassword(PASSWORD) }).returning()

/** Gerador determinístico: o seed produz sempre os mesmos números. */
let state = 7
const random = () => (state = (state * 16807) % 2147483647) / 2147483647
const pick = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)]!
const SOURCE_MIX: Source[] = ['whatsapp', 'whatsapp', 'whatsapp', 'whatsapp', 'instagram', 'instagram', 'instagram', 'direct', 'direct', 'other']
const DAY = 86_400_000

for (const s of SEED_STORES) {
  const store = await c.stores.create(user!.id, { name: s.name, slug: s.slug, segment: s.segment, preset: s.theme.preset, whatsapp: s.whatsapp })
  const actor = { userId: user!.id, storeId: store.id, role: 'owner' as const }
  const upload = async (scene: Parameters<typeof renderArt>[0]) => (await c.media.uploadImage(store.id, await renderArt(scene))).url

  const wide = s.theme.hero.layout === 'split' || s.theme.hero.layout === 'centered'
  const hero = await upload({ ...s.heroArt, width: wide ? 1400 : 2000, height: 1200 })
  const about = await upload({ ...s.heroArt, zoom: true, width: 1200, height: 1200 })
  await c.stores.publishTheme(actor, { ...s.theme, hero: { ...s.theme.hero, image: hero }, about: { ...s.theme.about, image: about } })
  await c.stores.update(actor, {
    description: s.description, address: s.address, openingHours: 'Segunda a sábado, das 10h às 19h', maxInstallments: s.installments,
    social: { instagram: s.instagram, facebook: '', tiktok: '', pinterest: '' },
    ogImageUrl: hero, seoDescription: s.description,
  })
  await c.stores.publish(actor)

  const categoryIds = new Map<string, string>()
  for (const cat of s.categories) {
    const list = await c.categories.create(actor, {
      name: cat.name, description: cat.description, visible: true, parentId: cat.parent ? categoryIds.get(cat.parent)! : null,
      coverUrl: await upload({ art: cat.art, color: cat.color, backdrop: s.backdrop }),
    })
    categoryIds.set(cat.name, list.find((x) => x.name === cat.name)!.id)
  }

  const created: { id: string; seed: SeedProduct }[] = []
  for (const p of s.products) {
    const colors = (p.colors ?? []).map(([name, hex]) => ({ name, hex }))
    const options = { colors, sizes: p.sizes ?? [], materials: [] }
    const tones = colors.length ? colors.map((x) => x.hex) : [p.color ?? '#888888']
    const images = await Promise.all([
      upload({ art: p.art, color: tones[0]!, backdrop: s.backdrop }),
      upload({ art: p.art, color: tones[0]!, backdrop: s.backdrop, zoom: true }),
      ...tones.slice(1).map((color) => upload({ art: p.art, color, backdrop: s.backdrop })),
    ])
    const product = await c.products.create(actor, productInputSchema.parse({
      name: p.name, descriptionHtml: `<p>${p.text}</p>`, priceCents: p.price * 100, promoPriceCents: p.promo ? p.promo * 100 : null,
      categoryId: categoryIds.get(p.category), status: p.status ?? 'published', featured: p.featured ?? false, tags: p.tags, details: s.details,
      options, images: images.map((url, i) => ({ url, alt: i === 1 ? `${p.name}, detalhe` : p.name })),
      variants: combineVariants(options, []).map((v) => ({ ...v, available: !(v.size && p.soldOut?.includes(v.size)) })),
    }))
    created.push({ id: product.id, seed: p })
  }

  const visible = created.filter((x) => !x.seed.status)
  const rows: (typeof events.$inferInsert)[] = []
  const views = new Map<string, number>()
  for (let day = 0; day < (WITH_METRICS ? 365 : 0); day++) {
    const visits = Math.round((24 - day * 0.05) * (0.7 + random() * 0.6))
    for (let v = 0; v < visits; v++) {
      const base = { storeId: store.id, source: pick(SOURCE_MIX), visitorId: `seed-${day}-${v}`, createdAt: new Date(Date.now() - day * DAY - random() * DAY * 0.9) }
      rows.push({ ...base, type: 'visit' })
      for (let k = 0; k < 2; k++) {
        const product = visible[Math.floor(random() ** 2 * visible.length)]!
        rows.push({ ...base, type: 'product_view', productId: product.id })
        views.set(product.id, (views.get(product.id) ?? 0) + 1)
        if (random() < 0.12) rows.push({ ...base, type: 'whatsapp_click', productId: product.id })
      }
      if (random() < 0.15) rows.push({ ...base, type: 'search', term: normalizeSearch(pick(visible).seed.name.split(' ')[0]!) })
    }
  }
  for (let i = 0; i < rows.length; i += 2000) await c.db.insert(events).values(rows.slice(i, i + 2000))
  for (const [id, viewCount] of views) await c.db.update(productsTable).set({ viewCount }).where(eq(productsTable.id, id))
  await c.db.delete(activities).where(eq(activities.storeId, store.id))
  await c.db.insert(activities).values(
    [`Produto “${visible[0]!.seed.name}” atualizado`, 'Novo visual publicado', `Produto “${visible[1]!.seed.name}” publicado`, 'Loja publicada']
      .map((message, i) => ({ storeId: store.id, userId: user!.id, message, createdAt: new Date(Date.now() - (i * 7 + 1) * 3_600_000) })),
  )
  console.log(`✓ ${s.name}: ${created.length} produtos, ${rows.length} eventos → ${env.APP_URL}/s/${s.slug}`)
}
await c.close()
console.log(`\nAcesso de demonstração: ${EMAIL} / ${PASSWORD}`)

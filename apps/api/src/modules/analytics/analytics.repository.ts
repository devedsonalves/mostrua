import { and, count, desc, eq, gte, inArray, sql } from 'drizzle-orm'
import type { Executor } from '../../db/client.js'
import { categories, events, productImages, products, stores } from '../../db/schema.js'

export type EventRow = Pick<typeof events.$inferInsert, 'storeId' | 'type' | 'productId' | 'source' | 'term' | 'visitorId' | 'createdAt'>
const TZ = sql.raw(`'America/Sao_Paulo'`)
const productViews = sql<number>`count(*) filter (where ${events.type} = 'product_view')`.mapWith(Number)
const productClicks = sql<number>`count(*) filter (where ${events.type} in ('whatsapp_click', 'order_item'))`.mapWith(Number)

export const createAnalyticsRepository = (db: Executor) => ({
  /** Apaga em lotes, para não segurar a tabela por muito tempo. Devolve quantos eventos saíram. */
  async deleteEventsBefore(cutoff: Date, batch = 5000) {
    let total = 0
    for (;;) {
      const { rowCount } = await db.execute(sql`
        delete from ${events} where ${events.id} in (
          select ${events.id} from ${events} where ${events.createdAt} < ${cutoff} limit ${batch}
        )`)
      total += rowCount ?? 0
      if ((rowCount ?? 0) < batch) return total
    }
  },

  async insertEvents(rows: EventRow[]) {
    // O ID vem do navegador: só mantém o vínculo quando o produto é mesmo daquela loja.
    const ids = [...new Set(rows.flatMap((r) => r.productId ?? []))]
    const owners = new Map(
      ids.length ? (await db.select({ id: products.id, storeId: products.storeId }).from(products).where(inArray(products.id, ids))).map((p) => [p.id, p.storeId]) : [],
    )
    const valid = rows.filter((r) => !r.productId || owners.get(r.productId) === r.storeId)
    if (!valid.length) return
    await db.insert(events).values(valid)
    const views = new Map<string, number>()
    for (const r of valid) if (r.type === 'product_view' && r.productId) views.set(r.productId, (views.get(r.productId) ?? 0) + 1)
    // Ordem fixa evita deadlock entre instâncias gravando ao mesmo tempo. SQL direto para não mexer em updated_at.
    for (const [id, n] of [...views].sort(([a], [b]) => a.localeCompare(b))) {
      await db.execute(sql`update ${products} set view_count = view_count + ${n} where id = ${id}`)
    }
  },

  async weekTotals(storeId: string) {
    const week = sql`${events.createdAt} >= now() - interval '7 days'`
    const [row] = await db
      .select({
        visits: sql<number>`count(*) filter (where ${events.type} = 'visit' and ${week})`.mapWith(Number),
        previousVisits: sql<number>`count(*) filter (where ${events.type} = 'visit' and not ${week})`.mapWith(Number),
        whatsappClicks: sql<number>`count(*) filter (where ${events.type} = 'whatsapp_click' and ${week})`.mapWith(Number),
        previousWhatsappClicks: sql<number>`count(*) filter (where ${events.type} = 'whatsapp_click' and not ${week})`.mapWith(Number),
      })
      .from(events)
      .where(and(eq(events.storeId, storeId), gte(events.createdAt, sql`now() - interval '14 days'`)))
    return row!
  },
  weekSources: (storeId: string) =>
    db
      .select({ source: events.source, n: count() })
      .from(events)
      .where(and(eq(events.storeId, storeId), eq(events.type, 'visit'), gte(events.createdAt, sql`now() - interval '7 days'`)))
      .groupBy(events.source),
  async months(storeId: string) {
    const result = await db.execute<{ month: string; visits: number; whatsappClicks: number }>(sql`
      select to_char(m, 'YYYY-MM') as month,
        count(e.id) filter (where e.type = 'visit')::int as visits,
        count(e.id) filter (where e.type = 'whatsapp_click')::int as "whatsappClicks"
      from generate_series(date_trunc('month', now() at time zone ${TZ}) - interval '11 months', date_trunc('month', now() at time zone ${TZ}), '1 month') m
      left join ${events} e on e.store_id = ${storeId} and e.type in ('visit', 'whatsapp_click')
        and e.created_at >= m at time zone ${TZ} and e.created_at < (m + interval '1 month') at time zone ${TZ}
      group by m order by m`)
    return result.rows
  },
  topProducts: (storeId: string, limit: number) =>
    db
      .select({
        id: products.id,
        name: products.name,
        coverUrl: sql<string | null>`(select url from ${productImages} where product_id = ${products.id} order by position limit 1)`,
        views: productViews,
        whatsappClicks: productClicks,
      })
      .from(events)
      .innerJoin(products, eq(products.id, events.productId))
      .where(and(eq(events.storeId, storeId), inArray(events.type, ['product_view', 'whatsapp_click', 'order_item']), gte(events.createdAt, sql`now() - interval '30 days'`)))
      .groupBy(products.id)
      .orderBy(desc(productViews))
      .limit(limit),
  async inventory(storeId: string) {
    const [statuses, [cats], [store]] = await Promise.all([
      db.select({ status: products.status, n: count() }).from(products).where(eq(products.storeId, storeId)).groupBy(products.status),
      db.select({ n: count() }).from(categories).where(eq(categories.storeId, storeId)),
      db.select({ whatsapp: stores.whatsapp, publishedAt: stores.publishedAt, theme: stores.theme, plan: stores.plan }).from(stores).where(eq(stores.id, storeId)),
    ])
    return { statuses, categories: cats!.n, store: store! }
  },
  async productTotals(storeId: string, productId: string) {
    const scope = and(
      eq(events.storeId, storeId), eq(events.productId, productId),
      inArray(events.type, ['product_view', 'whatsapp_click', 'order_item']), gte(events.createdAt, sql`now() - interval '30 days'`),
    )
    const [sources, days] = await Promise.all([
      db.select({ source: events.source, n: count() }).from(events).where(and(scope, eq(events.type, 'product_view'))).groupBy(events.source),
      db.execute<{ day: string; views: number; whatsappClicks: number }>(sql`
        select to_char(d, 'YYYY-MM-DD') as day,
          count(e.id) filter (where e.type = 'product_view')::int as views,
          count(e.id) filter (where e.type in ('whatsapp_click', 'order_item'))::int as "whatsappClicks"
        from generate_series(date_trunc('day', now() at time zone ${TZ}) - interval '29 days', date_trunc('day', now() at time zone ${TZ}), '1 day') d
        left join ${events} e on e.store_id = ${storeId} and e.product_id = ${productId}
          and e.created_at >= d at time zone ${TZ} and e.created_at < (d + interval '1 day') at time zone ${TZ}
        group by d order by d`),
    ])
    return { sources, days: days.rows }
  },
  /** Só termos buscados por várias pessoas e que encontram algo: o texto aparece na loja. */
  async popularSearches(storeId: string, limit: number) {
    const rows = await db
      .select({ term: events.term })
      .from(events)
      .where(and(
        eq(events.storeId, storeId), eq(events.type, 'search'), gte(events.createdAt, sql`now() - interval '30 days'`),
        sql`exists (select 1 from ${products} p where p.store_id = ${storeId} and p.status = 'published' and p.search_text like '%' || ${events.term} || '%')`,
      ))
      .groupBy(events.term)
      .having(sql`count(distinct ${events.visitorId}) >= 3`)
      .orderBy(desc(count()))
      .limit(limit)
    return rows.flatMap((r) => r.term ?? [])
  },
})
export type AnalyticsRepository = ReturnType<typeof createAnalyticsRepository>

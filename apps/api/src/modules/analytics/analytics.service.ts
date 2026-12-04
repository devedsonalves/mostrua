import type { Logger } from 'pino'
import { type Overview, type ProductPerformance, type Source, type TrackEvent, EVENT_RETENTION_MONTHS, PLANS, PRESET_THEMES, SOURCES, asPlan, normalizeSearch } from '@mostrua/contracts'
import type { Cache } from '../../infra/cache.js'
import { captureError } from '../../infra/monitoring.js'
import type { StoresRepository } from '../stores/stores.repository.js'
import type { AnalyticsRepository, EventRow } from './analytics.repository.js'

const FLUSH_MS = 2000
const FLUSH_SIZE = 200
const MAX_BUFFER = 10_000

const bySource = (rows: { source: Source; n: number }[]) =>
  Object.fromEntries(SOURCES.map((s) => [s, rows.find((r) => r.source === s)?.n ?? 0])) as Record<Source, number>

export const createAnalyticsService = (deps: { repo: AnalyticsRepository; storesRepo: StoresRepository; cache: Cache; logger: Logger }) => {
  const { repo, storesRepo, cache, logger } = deps
  let buffer: EventRow[] = []
  let timer: NodeJS.Timeout | null = null

  /** Eventos são gravados em lote: um pico de visitas vira poucos INSERTs. Perder um lote numa queda é aceitável. */
  const flush = async () => {
    if (timer) clearTimeout(timer)
    timer = null
    const batch = buffer
    buffer = []
    if (batch.length) {
      await repo.insertEvents(batch).catch((err) => {
        logger.error({ err, lost: batch.length }, 'Falha ao gravar eventos')
        captureError(err, { task: 'flush-events' })
      })
    }
  }

  return {
    flush,
    /** Retenção: apaga eventos mais antigos que EVENT_RETENTION_MONTHS. */
    async purgeOldEvents(now = new Date()) {
      const cutoff = new Date(now)
      cutoff.setMonth(cutoff.getMonth() - EVENT_RETENTION_MONTHS)
      const deleted = await repo.deleteEventsBefore(cutoff)
      if (deleted) logger.info({ deleted, before: cutoff.toISOString() }, 'Eventos antigos apagados')
      return deleted
    },
    track(storeId: string, event: TrackEvent) {
      if (buffer.length >= MAX_BUFFER) return
      const term = event.type === 'search' ? normalizeSearch(event.term ?? '').replace(/[^a-z0-9 -]/g, '').trim() : null
      if (event.type === 'search' && !term) return
      buffer.push({ storeId, type: event.type, productId: event.productId, source: event.source, term, visitorId: event.visitorId, createdAt: new Date() })
      if (buffer.length >= FLUSH_SIZE) void flush()
      else timer ??= setTimeout(() => void flush(), FLUSH_MS)
    },

    async overview(storeId: string): Promise<Overview> {
      const inventory = await repo.inventory(storeId)
      const historyLocked = !PLANS[asPlan(inventory.store.plan)].history
      const [week, sources, months, topProducts, activities] = await Promise.all([
        repo.weekTotals(storeId),
        repo.weekSources(storeId),
        historyLocked ? Promise.resolve([]) : repo.months(storeId),
        repo.topProducts(storeId, 5),
        storesRepo.recentActivities(storeId, 8),
      ])
      const products = { published: 0, draft: 0, archived: 0 }
      for (const row of inventory.statuses) products[row.status] = row.n
      const { store } = inventory
      const untouched = JSON.stringify(sortKeys(store.theme)) === JSON.stringify(sortKeys(PRESET_THEMES[store.theme.preset]))
      return {
        week: { ...week, bySource: bySource(sources) },
        months,
        historyLocked,
        topProducts,
        products,
        categories: inventory.categories,
        activities: activities.map((a) => ({ ...a, createdAt: a.createdAt.toISOString() })),
        checklist: [
          { id: 'product', done: products.published > 0 },
          { id: 'category', done: inventory.categories > 0 },
          { id: 'customize', done: !untouched },
          { id: 'whatsapp', done: Boolean(store.whatsapp) },
          { id: 'publish', done: Boolean(store.publishedAt) },
        ],
      }
    },

    async productPerformance(storeId: string, productId: string): Promise<ProductPerformance> {
      const { sources, days } = await repo.productTotals(storeId, productId)
      return {
        days,
        bySource: bySource(sources),
        views: days.reduce((n, d) => n + d.views, 0),
        whatsappClicks: days.reduce((n, d) => n + d.whatsappClicks, 0),
      }
    },

    popularSearches: (storeId: string) => cache.remember(`popular:${storeId}`, 300, () => repo.popularSearches(storeId, 6)),
  }
}
export type AnalyticsService = ReturnType<typeof createAnalyticsService>

/** O jsonb do Postgres não preserva a ordem das chaves. */
const sortKeys = (value: unknown): unknown =>
  Array.isArray(value)
    ? value.map(sortKeys)
    : value && typeof value === 'object'
      ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, sortKeys(v)]))
      : value

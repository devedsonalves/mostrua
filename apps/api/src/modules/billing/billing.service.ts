import { and, eq, inArray, lt, ne, sql } from 'drizzle-orm'
import type { Logger } from 'pino'
import { z } from 'zod'
import {
  BILLING_GRACE_DAYS, type BillingCycle, type BillingSummary, type CheckoutInput, type CheckoutResult, PLANS, type PaidPlanId, type PlanId,
  asPlan, documentHint, planRank,
} from '@mostrua/contracts'
import { safeEqual, sha256 } from '../../core/crypto.js'
import { AppError, badRequest, conflict, notFound, unauthorized } from '../../core/errors.js'
import type { Db, Executor } from '../../db/client.js'
import { billingCustomers, billingEvents, domains, products, stores, subscriptions } from '../../db/schema.js'
import type { PaymentGateway } from '../../infra/asaas.js'
import type { Cache } from '../../infra/cache.js'
import { captureError } from '../../infra/monitoring.js'
import type { Actor, AuthUser } from '../../http/helpers.js'
import { hostCacheKey, storeCacheKey } from '../stores/stores.service.js'
import { createStoresRepository } from '../stores/stores.repository.js'

type SubscriptionRow = typeof subscriptions.$inferSelect

const DAY = 24 * 60 * 60_000
const CYCLE_LABEL: Record<BillingCycle, string> = { monthly: 'mensal', yearly: 'anual' }
const PAID = new Set(['CONFIRMED', 'RECEIVED', 'RECEIVED_IN_CASH'])
const REVERSED = new Set(['REFUNDED', 'REFUND_REQUESTED', 'REFUND_IN_PROGRESS', 'CHARGEBACK_REQUESTED', 'CHARGEBACK_DISPUTE', 'AWAITING_CHARGEBACK_REVERSAL'])
/** Eventos que liberam o plano: o pagamento é conferido na API do Asaas antes de valer. */
const GRANTING_EVENTS = new Set(['PAYMENT_CONFIRMED', 'PAYMENT_RECEIVED'])

/** Data no fuso de Brasília, como o Asaas usa nos vencimentos. */
export const brDate = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })

/** Fim do período pago: o mesmo dia do vencimento, um ciclo depois, às 23h59 de Brasília. 31/01 vira 28/02 (ou 29). */
export const periodEnd = (dueDate: string, cycle: BillingCycle) => {
  const [y, m, d] = dueDate.split('-').map(Number) as [number, number, number]
  const months = cycle === 'yearly' ? 12 : 1
  const lastDay = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate()
  return new Date(Date.UTC(y, m - 1 + months, Math.min(d, lastDay), 23 + 3, 59, 59))
}

/**
 * O plano que vale agora. Dentro do período pago (mais a carência), vale o plano pago;
 * um upgrade já contratado vale na hora, e um downgrade só depois do período atual.
 */
export const effectivePlan = (sub: Pick<SubscriptionRow, 'plan' | 'status' | 'paidPlan' | 'paidUntil'> | undefined, now = new Date()): PlanId => {
  if (!sub?.paidUntil || !sub.paidPlan) return 'free'
  if (now.getTime() > sub.paidUntil.getTime() + BILLING_GRACE_DAYS * DAY) return 'free'
  const paid = asPlan(sub.paidPlan)
  const wanted = asPlan(sub.plan)
  return sub.status !== 'canceled' && planRank(wanted) > planRank(paid) ? wanted : paid
}

const webhookSchema = z.object({
  id: z.string().min(1).max(100),
  event: z.string().min(1).max(100),
  payment: z.object({ id: z.string(), subscription: z.string().nullish(), status: z.string().optional(), invoiceUrl: z.string().nullish() }).loose().optional(),
  subscription: z.object({ id: z.string() }).loose().optional(),
}).loose()

const billingDisabled = () => new AppError(503, 'billing_disabled', 'A contratação de planos ainda não está disponível. Tente mais tarde')

interface Deps {
  db: Db
  gateway: PaymentGateway | null
  webhookToken: string | undefined
  cache: Cache
  logger: Logger
}

export const createBillingService = ({ db, gateway, webhookToken, cache, logger }: Deps) => {
  const findSubscription = (ex: Executor, storeId: string) => ex.query.subscriptions.findFirst({ where: eq(subscriptions.storeId, storeId) })

  /** Recalcula o plano em vigor e, se mudou, atualiza a loja e o cache da vitrine. */
  const syncStorePlan = async (storeId: string, now = new Date()) => {
    const [store, sub] = await Promise.all([db.query.stores.findFirst({ where: eq(stores.id, storeId) }), findSubscription(db, storeId)])
    if (!store) return
    const plan = effectivePlan(sub, now)
    if (store.plan === plan) return
    await db.update(stores).set({ plan }).where(eq(stores.id, storeId))
    const domain = await db.query.domains.findFirst({ where: eq(domains.storeId, storeId) })
    await cache.forget(storeCacheKey(store.slug), ...(domain ? [hostCacheKey(domain.hostname)] : []))
    logger.info({ storeId, from: store.plan, to: plan }, 'Plano da loja mudou')
  }

  const summary = async (storeId: string, userId: string): Promise<BillingSummary> => {
    const [store, sub, customer, [usage]] = await Promise.all([
      db.query.stores.findFirst({ where: eq(stores.id, storeId) }),
      findSubscription(db, storeId),
      db.query.billingCustomers.findFirst({ where: eq(billingCustomers.userId, userId) }),
      db.select({ n: sql<number>`count(*)`.mapWith(Number) }).from(products).where(and(eq(products.storeId, storeId), eq(products.status, 'published'))),
    ])
    if (!store) throw notFound('Loja não encontrada')
    // Assinatura cancelada e já vencida é só histórico: não aparece mais.
    const visible = sub && !(sub.status === 'canceled' && store.plan === 'free')
    return {
      enabled: Boolean(gateway),
      plan: asPlan(store.plan),
      usage: { publishedProducts: usage?.n ?? 0 },
      subscription: visible
        ? {
            plan: sub.plan as PaidPlanId, cycle: sub.cycle as BillingCycle, status: sub.status,
            paidUntil: sub.paidUntil?.toISOString() ?? null, invoiceUrl: sub.status === 'canceled' ? null : sub.invoiceUrl,
          }
        : null,
      payer: customer ? { name: customer.name, email: customer.email, documentHint: customer.documentHint } : null,
    }
  }

  /** A primeira cobrança é gerada logo após a assinatura, mas não necessariamente no mesmo instante. */
  const firstInvoiceUrl = async (subscriptionId: string) => {
    for (let attempt = 0; attempt < 4; attempt++) {
      const pending = (await gateway!.subscriptionPayments(subscriptionId)).find((p) => p.invoiceUrl && !PAID.has(p.status))
      if (pending) return pending.invoiceUrl
      await new Promise((r) => setTimeout(r, 500 * (attempt + 1)))
    }
    return null
  }

  return {
    summary,
    syncStorePlan,

    async checkout(actor: Actor, user: AuthUser, input: CheckoutInput): Promise<CheckoutResult> {
      if (!gateway) throw billingDisabled()
      const now = new Date()
      // Se a assinatura for criada no Asaas mas a gravação aqui falhar, ela é desfeita para ninguém ser cobrado à toa.
      let orphan: string | null = null
      const result = await db.transaction(async (tx) => {
        // Duas contratações ao mesmo tempo na mesma loja criariam duas assinaturas: uma espera a outra.
        await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${`billing:${actor.storeId}`}, 0))`)
        const [store, current, customer] = await Promise.all([
          tx.query.stores.findFirst({ where: eq(stores.id, actor.storeId) }),
          findSubscription(tx, actor.storeId),
          tx.query.billingCustomers.findFirst({ where: eq(billingCustomers.userId, user.id) }),
        ])
        if (!store) throw notFound('Loja não encontrada')
        const live = current && current.status !== 'canceled' ? current : undefined
        if (live && live.plan === input.plan && live.cycle === input.cycle) throw conflict('A loja já está neste plano')

        let providerCustomer = customer?.providerId
        if (input.payer) {
          const values = { name: input.payer.name, email: input.payer.email, documentHint: documentHint(input.payer.document) }
          if (providerCustomer) {
            await gateway.updateCustomer(providerCustomer, input.payer)
            await tx.update(billingCustomers).set(values).where(eq(billingCustomers.userId, user.id))
          } else {
            providerCustomer = (await gateway.createCustomer({ ...input.payer, externalReference: user.id })).id
            await tx.insert(billingCustomers).values({ userId: user.id, providerId: providerCustomer, ...values })
          }
        }
        if (!providerCustomer) throw badRequest('Informe os dados de cobrança', { 'payer.name': 'Informe os dados de cobrança' })

        // Com período já pago, a nova assinatura só cobra quando ele acabar: ninguém paga duas vezes pelo mesmo mês.
        const paidActive = Boolean(current?.paidUntil && current.paidUntil > now)
        const plan = PLANS[input.plan]
        const created = await gateway.createSubscription({
          customer: providerCustomer,
          value: plan.priceCents[input.cycle] / 100,
          cycle: input.cycle === 'yearly' ? 'YEARLY' : 'MONTHLY',
          nextDueDate: brDate(paidActive ? current!.paidUntil! : now),
          description: `Mostrua ${plan.name} (${CYCLE_LABEL[input.cycle]}) · ${store.name}`.slice(0, 500),
          externalReference: actor.storeId,
        })
        orphan = created.id
        const values = {
          payerId: user.id, plan: input.plan, cycle: input.cycle, status: paidActive ? 'active' as const : 'pending' as const,
          providerId: created.id, invoiceUrl: null,
        }
        await tx.insert(subscriptions).values({ storeId: actor.storeId, ...values }).onConflictDoUpdate({ target: subscriptions.storeId, set: values })
        await createStoresRepository(tx).logActivity(actor.storeId, user.id, `Plano ${plan.name} (${CYCLE_LABEL[input.cycle]}) contratado`)
        return { created, previous: live?.providerId ?? null, paidActive }
      }).catch(async (err) => {
        if (orphan) {
          await gateway.cancelSubscription(orphan).catch((cancelErr) => {
            logger.error({ err: cancelErr, subscription: orphan }, 'Assinatura órfã no Asaas: cancele à mão')
            captureError(cancelErr, { task: 'billing-orphan' })
          })
        }
        throw err
      })

      // A assinatura anterior só é encerrada depois que a nova está salva. Se falhar, alguém precisa ver: a pessoa seria cobrada duas vezes.
      if (result.previous) {
        await gateway.cancelSubscription(result.previous).catch((err) => {
          logger.error({ err, subscription: result.previous }, 'Falha ao cancelar a assinatura anterior no Asaas')
          captureError(err, { task: 'billing-cancel-previous' })
        })
      }
      let invoiceUrl: string | null = null
      if (!result.paidActive) {
        invoiceUrl = await firstInvoiceUrl(result.created.id).catch((err) => {
          logger.warn({ err }, 'Não foi possível buscar a primeira cobrança')
          return null
        })
        if (invoiceUrl) await db.update(subscriptions).set({ invoiceUrl }).where(eq(subscriptions.providerId, result.created.id))
      }
      await syncStorePlan(actor.storeId, now)
      return { summary: await summary(actor.storeId, user.id), invoiceUrl }
    },

    async cancel(actor: Actor): Promise<BillingSummary> {
      if (!gateway) throw billingDisabled()
      const current = await findSubscription(db, actor.storeId)
      if (!current || current.status === 'canceled') throw notFound('A loja não tem assinatura ativa')
      if (current.providerId) await gateway.cancelSubscription(current.providerId)
      await db.update(subscriptions).set({ status: 'canceled', invoiceUrl: null }).where(eq(subscriptions.storeId, actor.storeId))
      await createStoresRepository(db).logActivity(actor.storeId, actor.userId, `Assinatura do plano ${PLANS[asPlan(current.plan)].name} cancelada`)
      await syncStorePlan(actor.storeId)
      return summary(actor.storeId, actor.userId)
    },

    /** Antes de apagar lojas (exclusão de conta): sem isto, o Asaas continuaria cobrando. */
    async cancelForStores(storeIds: string[]) {
      if (!storeIds.length) return
      const rows = await db.select().from(subscriptions).where(and(inArray(subscriptions.storeId, storeIds), ne(subscriptions.status, 'canceled')))
      for (const row of rows) {
        if (!row.providerId) continue
        if (!gateway) throw billingDisabled()
        await gateway.cancelSubscription(row.providerId)
      }
    },

    async handleWebhook(token: string | undefined, body: unknown) {
      // Compara os hashes: o tempo da comparação não revela nem o tamanho do token.
      if (!webhookToken || !token || !safeEqual(sha256(token), sha256(webhookToken))) throw unauthorized('Webhook não autorizado')
      const parsed = webhookSchema.safeParse(body)
      if (!parsed.success) throw badRequest('Evento inválido')
      const event = parsed.data
      const providerSub = event.payment?.subscription ?? event.subscription?.id
      if (!providerSub) return { ignored: true }

      // Quem libera plano não é o corpo do webhook, é a consulta à API do Asaas.
      let payment: { status: string; invoiceUrl: string | null; dueDate: string } | null = event.payment
        ? { status: event.payment.status ?? '', invoiceUrl: event.payment.invoiceUrl ?? null, dueDate: '' }
        : null
      if (event.payment && GRANTING_EVENTS.has(event.event)) {
        if (!gateway) throw billingDisabled()
        const fresh = await gateway.getPayment(event.payment.id)
        if (fresh.subscription !== providerSub) throw badRequest('Cobrança não pertence à assinatura')
        payment = fresh
      }

      const storeId = await db.transaction(async (tx) => {
        const [first] = await tx.insert(billingEvents).values({ id: event.id, type: event.event }).onConflictDoNothing().returning({ id: billingEvents.id })
        if (!first) return null
        const [row] = await tx.select().from(subscriptions).where(eq(subscriptions.providerId, providerSub)).for('update')
        // Assinatura antiga (trocada ou cancelada) ou de outro sistema na mesma conta do Asaas: nada a fazer.
        if (!row) return null
        const patch: Partial<typeof subscriptions.$inferInsert> = {}
        const now = new Date()

        if (event.event === 'SUBSCRIPTION_DELETED' || event.event === 'SUBSCRIPTION_INACTIVATED') {
          Object.assign(patch, { status: 'canceled', invoiceUrl: null })
        } else if (payment && PAID.has(payment.status) && payment.dueDate) {
          const end = periodEnd(payment.dueDate, row.cycle as BillingCycle)
          Object.assign(patch, {
            paidPlan: row.plan,
            paidUntil: row.paidUntil && row.paidUntil > end ? row.paidUntil : end,
            invoiceUrl: row.invoiceUrl === payment.invoiceUrl ? null : row.invoiceUrl,
            ...(row.status !== 'canceled' ? { status: 'active' } : {}),
          })
        } else if (payment && REVERSED.has(payment.status)) {
          // Estorno ou contestação: o acesso pago acaba agora, sem carência.
          Object.assign(patch, { paidPlan: null, paidUntil: row.paidUntil && row.paidUntil < now ? row.paidUntil : now, ...(row.status !== 'canceled' ? { status: 'overdue' } : {}) })
        } else if (payment && event.event === 'PAYMENT_OVERDUE' && row.status !== 'canceled') {
          Object.assign(patch, { status: 'overdue', invoiceUrl: payment.invoiceUrl ?? row.invoiceUrl })
        } else if (payment && event.event === 'PAYMENT_DELETED') {
          if (row.invoiceUrl && row.invoiceUrl === payment.invoiceUrl) patch.invoiceUrl = null
        } else if (payment && payment.status === 'PENDING' && row.status !== 'canceled' && payment.invoiceUrl) {
          patch.invoiceUrl = payment.invoiceUrl
        }
        if (Object.keys(patch).length) await tx.update(subscriptions).set(patch).where(eq(subscriptions.storeId, row.storeId))
        return row.storeId
      })
      if (storeId) await syncStorePlan(storeId)
      return { ignored: !storeId }
    },

    /** Rotina periódica: derruba para o gratuito as lojas cujo período pago (mais a carência) acabou. */
    async expirePlans(now = new Date()) {
      const rows = await db.select({ id: stores.id }).from(stores).where(ne(stores.plan, 'free'))
      for (const { id } of rows) await syncStorePlan(id, now)
      const cutoff = new Date(now.getTime() - 90 * DAY)
      await db.delete(billingEvents).where(lt(billingEvents.receivedAt, cutoff))
      return rows.length
    },
  }
}
export type BillingService = ReturnType<typeof createBillingService>

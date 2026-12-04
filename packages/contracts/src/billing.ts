import { z } from 'zod'

/* ---------- Planos ---------- */

export const PLAN_IDS = ['free', 'loja', 'marca'] as const
export type PlanId = (typeof PLAN_IDS)[number]
export const PAID_PLAN_IDS = ['loja', 'marca'] as const
export type PaidPlanId = (typeof PAID_PLAN_IDS)[number]

export const BILLING_CYCLES = ['monthly', 'yearly'] as const
export type BillingCycle = (typeof BILLING_CYCLES)[number]

export interface Plan {
  id: PlanId
  name: string
  tagline: string
  /** Preço por ciclo, em centavos. O anual custa 10 mensalidades. */
  priceCents: Record<BillingCycle, number>
  /** Produtos publicados ao mesmo tempo. `null` = sem limite. Rascunhos e arquivados não contam. */
  productLimit: number | null
  customDomain: boolean
  /** Selo "Feito com Mostrua" no rodapé da loja. */
  badge: boolean
  /** Gráfico dos últimos 12 meses na visão geral. */
  history: boolean
}

export const PLANS: Record<PlanId, Plan> = {
  free: {
    id: 'free', name: 'Grátis', tagline: 'Para colocar a primeira vitrine no ar.',
    priceCents: { monthly: 0, yearly: 0 }, productLimit: 30, customDomain: false, badge: true, history: false,
  },
  loja: {
    id: 'loja', name: 'Loja', tagline: 'Para quem vende toda semana.',
    priceCents: { monthly: 2900, yearly: 29000 }, productLimit: 500, customDomain: false, badge: false, history: true,
  },
  marca: {
    id: 'marca', name: 'Marca', tagline: 'Para a loja com endereço próprio.',
    priceCents: { monthly: 5900, yearly: 59000 }, productLimit: null, customDomain: true, badge: false, history: true,
  },
}

export const isPlanId = (value: unknown): value is PlanId => PLAN_IDS.includes(value as PlanId)
/** Valores desconhecidos no banco viram o plano gratuito: nunca liberam recurso por engano. */
export const asPlan = (value: unknown): PlanId => (isPlanId(value) ? value : 'free')
export const planRank = (plan: PlanId) => PLAN_IDS.indexOf(plan)

/** O que cada plano inclui, na ordem em que aparece nos cartões. */
export const planFeatures = (plan: PlanId): string[] => {
  const p = PLANS[plan]
  return [
    p.productLimit === null ? 'Produtos publicados sem limite' : `Até ${p.productLimit} produtos publicados`,
    p.customDomain ? 'Domínio próprio (loja.suamarca.com.br)' : 'Endereço sualoja.mostrua.app',
    p.history ? 'Visitas e cliques dos últimos 12 meses' : 'Visitas e cliques da semana',
    p.badge ? 'Selo "Feito com Mostrua" no rodapé' : 'Sem o selo da Mostrua',
  ]
}

/** Depois do vencimento, o plano continua por estes dias: boleto e Pix podem levar um tempo para compensar. */
export const BILLING_GRACE_DAYS = 3

/* ---------- CPF e CNPJ (inclusive o CNPJ alfanumérico, em vigor desde julho de 2026) ---------- */

export const cleanDocument = (value: string) => value.toUpperCase().replace(/[^0-9A-Z]/g, '')

const checkDigit = (chars: string, weights: number[]) => {
  const sum = weights.reduce((n, w, i) => n + (chars.charCodeAt(i) - 48) * w, 0)
  const rest = sum % 11
  return rest < 2 ? 0 : 11 - rest
}

export const isValidCpf = (doc: string) => {
  if (!/^\d{11}$/.test(doc) || /^(\d)\1+$/.test(doc)) return false
  const d1 = checkDigit(doc, [10, 9, 8, 7, 6, 5, 4, 3, 2])
  const d2 = checkDigit(doc, [11, 10, 9, 8, 7, 6, 5, 4, 3, 2])
  return doc.endsWith(`${d1}${d2}`)
}

export const isValidCnpj = (doc: string) => {
  if (!/^[0-9A-Z]{12}\d{2}$/.test(doc) || /^(.)\1+$/.test(doc)) return false
  const d1 = checkDigit(doc, [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2])
  const d2 = checkDigit(doc, [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2])
  return doc.endsWith(`${d1}${d2}`)
}

export const isValidDocument = (doc: string) => (doc.length === 11 ? isValidCpf(doc) : isValidCnpj(doc))

/** Máscara progressiva: CPF até 11 caracteres, CNPJ depois disso. */
export const formatDocument = (value: string) => {
  const d = cleanDocument(value).slice(0, 14)
  if (d.length <= 11) {
    return d.replace(/^(.{3})(.)/, '$1.$2').replace(/^(.{3})\.(.{3})(.)/, '$1.$2.$3').replace(/^(.{3})\.(.{3})\.(.{3})(.)/, '$1.$2.$3-$4')
  }
  return d.replace(/^(.{2})(.{3})(.{3})(.{4})(.{0,2})$/, (_, a, b, c, e, f) => `${a}.${b}.${c}/${e}${f ? `-${f}` : ''}`)
}

/** Só os 4 últimos caracteres ficam guardados, para a pessoa reconhecer o documento salvo. */
export const documentHint = (doc: string) => `${doc.length === 11 ? 'CPF' : 'CNPJ'} final ${doc.slice(-4)}`

/* ---------- Contratação ---------- */

export const payerSchema = z.object({
  name: z.string().trim().min(3, 'Informe o nome completo ou a razão social').max(100),
  document: z.string().transform(cleanDocument).refine(isValidDocument, 'Informe um CPF ou CNPJ válido'),
  email: z.email('Informe um e-mail válido').max(120),
})
export type PayerInput = z.infer<typeof payerSchema>

export const checkoutSchema = z.object({
  plan: z.enum(PAID_PLAN_IDS),
  cycle: z.enum(BILLING_CYCLES),
  /** Opcional quando a conta já tem dados de cobrança salvos. */
  payer: payerSchema.optional(),
})
export type CheckoutInput = z.infer<typeof checkoutSchema>

export const SUBSCRIPTION_STATUSES = ['pending', 'active', 'overdue', 'canceled'] as const
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number]

export interface BillingSummary {
  /** Falso enquanto o gateway não estiver configurado no servidor. */
  enabled: boolean
  /** Plano em vigor agora, já considerando pagamento, carência e cancelamento. */
  plan: PlanId
  usage: { publishedProducts: number }
  subscription: {
    plan: PaidPlanId
    cycle: BillingCycle
    status: SubscriptionStatus
    /** Até quando o período já pago vale. */
    paidUntil: string | null
    /** Fatura em aberto (primeira cobrança, renovação ou atraso). */
    invoiceUrl: string | null
  } | null
  payer: { name: string; email: string; documentHint: string } | null
}

export interface CheckoutResult {
  summary: BillingSummary
  /** Página de pagamento do Asaas (Pix, boleto ou cartão). Vazia quando não há nada a pagar agora. */
  invoiceUrl: string | null
}

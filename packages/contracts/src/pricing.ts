export interface Priced {
  priceCents: number
  promoPriceCents: number | null
  promoStartsAt: string | null
  promoEndsAt: string | null
}

/** Mesma regra aplicada em SQL por `effectivePriceSql` na API. */
export const isPromoActive = (p: Priced, now = new Date()) =>
  p.promoPriceCents !== null &&
  p.promoPriceCents < p.priceCents &&
  (!p.promoStartsAt || new Date(p.promoStartsAt) <= now) &&
  (!p.promoEndsAt || new Date(p.promoEndsAt) > now)

export const effectivePrice = (p: Priced, now = new Date()) =>
  isPromoActive(p, now) ? (p.promoPriceCents as number) : p.priceCents

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
export const formatCents = (cents: number) => brl.format(cents / 100)

/** Aceita "1.299,90", "1299,90", "1299.90" e "1299". */
export const parseCents = (input: string): number | null => {
  const raw = input.replace(/[^\d.,]/g, '')
  if (!raw) return null
  const normalized = raw.includes(',')
    ? raw.replace(/\./g, '').replace(',', '.')
    : /^\d{1,3}(\.\d{3})+$/.test(raw)
      ? raw.replace(/\./g, '')
      : raw
  const value = Number(normalized)
  return Number.isFinite(value) ? Math.round(value * 100) : null
}

export const MIN_INSTALLMENT_CENTS = 1000

/** Maior parcelamento sem juros, respeitando a parcela mínima. */
export const installmentsFor = (cents: number, max: number) => {
  const count = Math.min(max, Math.floor(cents / MIN_INSTALLMENT_CENTS))
  return count >= 2 ? { count, valueCents: Math.ceil(cents / count) } : null
}

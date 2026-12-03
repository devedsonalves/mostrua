export const DEFAULT_WHATSAPP_TEMPLATE = 'Olá! Tenho interesse em {produto} ({cor}, tamanho {tamanho}) — {link}'

export interface MessageVars {
  produto: string
  cor?: string | null
  tamanho?: string | null
  material?: string | null
  preco?: string | null
  link: string
}

const PLACEHOLDER = /\{(produto|cor|tamanho|material|preco|link)\}/g

/**
 * Preenche o modelo da mensagem. Dentro de parênteses, trechos separados por vírgula cujo
 * campo está vazio são removidos, para nunca enviar "(, tamanho )".
 */
export const buildProductMessage = (template: string, vars: MessageVars) => {
  const isEmpty = (part: string) => [...part.matchAll(PLACEHOLDER)].some((m) => !vars[m[1] as keyof MessageVars])
  return template
    .replace(/\s*\(([^()]*)\)/g, (group, inner: string) => {
      const parts = inner.split(',')
      const kept = parts.filter((part) => !isEmpty(part)).map((p) => p.trim())
      if (kept.length === parts.length) return group
      return kept.length ? ` (${kept.join(', ')})` : ''
    })
    .replace(PLACEHOLDER, (_, key: keyof MessageVars) => vars[key] ?? '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim()
}

export interface OrderLine {
  name: string
  variant?: string
  quantity: number
  priceCents: number
  link: string
}

export const buildOrderMessage = (storeName: string, lines: OrderLine[], format: (cents: number) => string) => {
  const items = lines.map(
    (l) => `• ${l.quantity}x ${l.name}${l.variant ? ` (${l.variant})` : ''} — ${format(l.priceCents * l.quantity)}\n  ${l.link}`,
  )
  const total = lines.reduce((sum, l) => sum + l.priceCents * l.quantity, 0)
  return `Olá, ${storeName}! Quero pedir:\n\n${items.join('\n')}\n\nTotal: ${format(total)}`
}

export const normalizePhone = (value: string) => {
  const digits = value.replace(/\D/g, '')
  return digits.length === 10 || digits.length === 11 ? `55${digits}` : digits
}

export const whatsappUrl = (phone: string, message: string) =>
  `https://wa.me/${normalizePhone(phone)}?text=${encodeURIComponent(message)}`

import { describe, expect, it } from 'vitest'
import {
  AA_TEXT, DEFAULT_WHATSAPP_TEMPLATE, PRESET_THEMES, buildOrderMessage, buildProductMessage, combineVariants, contrastRatio,
  effectivePrice, formatCents, installmentsFor, normalizePhone, parseCents, productInputSchema, readableOn, slugify, themeSchema,
} from './index.js'

describe('mensagem do WhatsApp', () => {
  const link = 'https://x.co/p'
  const build = (vars: object) => buildProductMessage(DEFAULT_WHATSAPP_TEMPLATE, { produto: 'Blazer', link, ...vars })
  it('preenche todos os campos', () =>
    expect(build({ cor: 'Preto', tamanho: 'M' })).toBe(`Olá! Tenho interesse em Blazer (Preto, tamanho M) — ${link}`))
  it('remove só o campo vazio', () => expect(build({ tamanho: 'M' })).toBe(`Olá! Tenho interesse em Blazer (tamanho M) — ${link}`))
  it('remove os parênteses sem variação', () => expect(build({})).toBe(`Olá! Tenho interesse em Blazer — ${link}`))
  it('não interpreta $& do nome do produto', () => expect(build({ produto: 'Kit $& (2)' })).toContain('Kit $& (2) —'))
  it('soma o pedido', () =>
    expect(buildOrderMessage('Oca', [{ name: 'A', quantity: 2, priceCents: 1000, link }], (c) => String(c))).toContain('Total: 2000'))
  it('normaliza telefone brasileiro', () => expect(normalizePhone('(11) 91234-5678')).toBe('5511912345678'))
})

describe('preço', () => {
  const p = { priceCents: 1000, promoPriceCents: 800, promoStartsAt: '2026-01-10T00:00:00Z', promoEndsAt: '2026-01-20T00:00:00Z' }
  it.each([['2026-01-09', 1000], ['2026-01-15', 800], ['2026-01-20', 1000]])('em %s custa %i', (d, v) =>
    expect(effectivePrice(p, new Date(`${d}T00:00:00Z`))).toBe(v))
  it.each([['1.299,90', 129990], ['1299.90', 129990], ['1.299', 129900], ['89', 8900], ['R$ 10,5', 1050], ['', null]])('lê %s', (s, v) =>
    expect(parseCents(s)).toBe(v))
  it('respeita a parcela mínima', () => {
    expect(installmentsFor(5000, 10)?.count).toBe(5)
    expect(installmentsFor(1500, 10)).toBeNull()
  })
  it('formata em reais', () => expect(formatCents(129990).replace(/\s/g, ' ')).toBe('R$ 1.299,90'))
})

describe('catálogo', () => {
  it('preserva disponibilidade ao recombinar', () => {
    const v = combineVariants({ colors: [], sizes: ['P', 'M'], materials: [] }, [{ color: null, size: 'P', material: null, available: false }])
    expect(v.map((x) => x.available)).toEqual([false, true])
  })
  it('recusa promoção maior que o preço', () =>
    expect(productInputSchema.safeParse({ name: 'Peça', priceCents: 10, promoPriceCents: 20 }).success).toBe(false))
  it('gera slug sem acentos', () => expect(slugify('  Calça Pantalona — Linho ')).toBe('calca-pantalona-linho'))
})

describe('temas', () => {
  it.each(Object.entries(PRESET_THEMES))('%s é válido e legível', (_, t) => {
    expect(themeSchema.safeParse(t).success).toBe(true)
    expect(contrastRatio(t.colors.bg, t.colors.ink)).toBeGreaterThan(AA_TEXT)
    expect(contrastRatio(t.colors.accent, readableOn(t.colors.accent, t.colors.bg, t.colors.ink))).toBeGreaterThan(AA_TEXT)
  })
})

import { describe, expect, it } from 'vitest'
import { PLANS, asPlan, checkoutSchema, cleanDocument, documentHint, formatDocument, isValidDocument } from './index.js'

describe('CPF e CNPJ', () => {
  it('aceita documentos válidos, com ou sem máscara', () => {
    expect(isValidDocument(cleanDocument('529.982.247-25'))).toBe(true)
    expect(isValidDocument(cleanDocument('11.222.333/0001-81'))).toBe(true)
  })
  it('aceita o CNPJ alfanumérico (exemplo oficial da Receita)', () => {
    expect(isValidDocument(cleanDocument('12.ABC.345/01DE-35'))).toBe(true)
    expect(isValidDocument(cleanDocument('12.abc.345/01de-35'))).toBe(true)
  })
  it('recusa dígito errado, sequência repetida e tamanho estranho', () => {
    for (const doc of ['529.982.247-26', '111.111.111-11', '11.222.333/0001-82', '12.ABC.345/01DE-36', '1234', 'AAAAAAAAAAAAAA']) {
      expect(isValidDocument(cleanDocument(doc)), doc).toBe(false)
    }
  })
  it('formata enquanto digita', () => {
    expect(formatDocument('5299822')).toBe('529.982.2')
    expect(formatDocument('52998224725')).toBe('529.982.247-25')
    expect(formatDocument('11222333000181')).toBe('11.222.333/0001-81')
    expect(formatDocument('12abc34501de35')).toBe('12.ABC.345/01DE-35')
  })
  it('guarda só o final do documento', () => {
    expect(documentHint('52998224725')).toBe('CPF final 4725')
    expect(documentHint('11222333000181')).toBe('CNPJ final 0181')
  })
})

describe('planos', () => {
  it('o anual custa 10 mensalidades', () => {
    for (const p of Object.values(PLANS)) expect(p.priceCents.yearly).toBe(p.priceCents.monthly * 10)
  })
  it('valor desconhecido nunca libera recurso', () => expect(asPlan('premium')).toBe('free'))
  it('o preço não vem do navegador', () => {
    const parsed = checkoutSchema.parse({ plan: 'loja', cycle: 'monthly', priceCents: 1 })
    expect(parsed).not.toHaveProperty('priceCents')
    expect(() => checkoutSchema.parse({ plan: 'free', cycle: 'monthly' })).toThrow()
  })
})

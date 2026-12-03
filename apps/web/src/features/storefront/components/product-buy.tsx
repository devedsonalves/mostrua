import { ListPlus } from 'lucide-react'
import { useState } from 'react'
import { type StorefrontProductDetails, type Variant, buildProductMessage, effectivePrice, formatCents, installmentsFor } from '@mostrua/contracts'
import { Price } from '@/shared/ui/price'
import { useToast } from '@/shared/ui/toast'
import { contactFor } from '../lib/contact'
import { useStorefront } from '../lib/context'
import { WhatsappIcon } from './whatsapp-icon'

type Axis = 'color' | 'size' | 'material'
const AXES: { key: Axis; label: string; ask: string }[] = [
  { key: 'color', label: 'Cor', ask: 'a cor' }, { key: 'size', label: 'Tamanho', ask: 'o tamanho' }, { key: 'material', label: 'Material', ask: 'o material' },
]

export const ProductBuy = ({ product: p }: { product: StorefrontProductDetails }) => {
  const { store, base, track, addToOrder } = useStorefront()
  const toast = useToast()
  const values: Record<Axis, string[]> = { color: p.options.colors.map((c) => c.name), size: p.options.sizes, material: p.options.materials }
  const only = (list: string[]) => (list.length === 1 ? list[0]! : null)
  const [chosen, setChosen] = useState<Record<Axis, string | null>>({ color: only(values.color), size: only(values.size), material: only(values.material) })
  const [asked, setAsked] = useState(false)

  const matches = (v: Variant, pick: Record<Axis, string | null>) => AXES.every(({ key }) => !pick[key] || v[key] === pick[key])
  const isAvailable = (pick: Record<Axis, string | null>) => !p.variants.length || p.variants.some((v) => v.available && matches(v, pick))
  const missing = AXES.filter(({ key }) => values[key].length && !chosen[key])
  const available = isAvailable(chosen)

  const price = effectivePrice(p)
  const installments = installmentsFor(price, store.maxInstallments)
  const link = `${location.origin}${base}/produto/${p.slug}`
  const vars = { produto: p.name, cor: chosen.color, tamanho: chosen.size, material: chosen.material, preco: formatCents(price), link }
  const message = available ? buildProductMessage(store.whatsappTemplate, vars) : buildProductMessage('Olá! Quando {produto} ({cor}, tamanho {tamanho}, {material}) volta? {link}', vars)
  const contact = contactFor(store, message)
  const missingText = `Escolha ${missing.map((m) => m.ask).join(' e ')}`

  return (
    <div className="grid gap-5">
      <div>
        <Price product={p} className="text-2xl font-semibold" />
        {installments && <p className="mt-1" style={{ color: 'var(--sf-soft)' }}>ou {installments.count}x de {formatCents(installments.valueCents)} sem juros</p>}
      </div>
      {AXES.map(({ key, label }) => values[key].length > 0 && (
        <fieldset key={key}>
          <legend className="mb-2 font-semibold">{label}{chosen[key] && <span className="font-normal">: {chosen[key]}</span>}</legend>
          <div className="flex flex-wrap gap-2">
            {values[key].map((value) => {
              const off = !isAvailable({ ...chosen, [key]: value })
              const hex = key === 'color' ? p.options.colors.find((c) => c.name === value)?.hex : undefined
              return (
                <button key={value} type="button" className="sf-chip" data-off={off} aria-pressed={chosen[key] === value} onClick={() => setChosen({ ...chosen, [key]: chosen[key] === value && values[key].length > 1 ? null : value })}>
                  {hex && <span aria-hidden className="size-5 rounded-full border border-current/30" style={{ background: hex }} />}{value}{off && <span className="sr-only"> (indisponível)</span>}
                </button>
              )
            })}
          </div>
        </fieldset>
      ))}
      {asked && missing.length > 0 && <p role="alert" className="font-semibold">{missingText} para continuar.</p>}
      {!available && <p role="status" className="font-semibold">{p.soldOut ? 'Este produto está esgotado.' : 'Esta combinação está indisponível.'} Você pode perguntar à loja quando volta.</p>}
      {contact && (
        <div className="grid gap-3">
          <a href={contact.href} target="_blank" rel="noreferrer" className="sf-btn" onClick={(e) => {
            if (missing.length && available) {
              e.preventDefault()
              setAsked(true)
              return
            }
            track({ type: 'whatsapp_click', productId: p.id })
          }}>{contact.isWhatsapp && <WhatsappIcon />}{available ? 'Comprar' : 'Perguntar'} {contact.label}</a>
          {store.theme.whatsapp.orderList && available && (
            <button type="button" className="sf-btn" data-outline onClick={() => {
              if (missing.length) return setAsked(true)
              addToOrder({ productId: p.id, slug: p.slug, name: p.name, variant: AXES.flatMap(({ key }) => chosen[key] ?? []).join(', '), priceCents: price, coverUrl: p.images[0]?.url ?? null })
              toast.success('Adicionado à lista de pedido')
            }}><ListPlus size={19} />Adicionar à lista de pedido</button>
          )}
          {contact.isWhatsapp && (
            <div style={{ color: 'var(--sf-soft)' }} className="text-sm">
              Mensagem que será enviada:
              <p className="mt-1.5 rounded-2xl rounded-br-sm p-3 break-words" style={{ background: 'var(--sf-tint)', color: 'var(--sf-ink)' }}>{message}</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

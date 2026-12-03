import { Minus, Plus } from 'lucide-react'
import { Link } from 'react-router'
import { buildOrderMessage, formatCents } from '@mostrua/contracts'
import { thumb } from '@/shared/lib/utils'
import { Dialog } from '@/shared/ui/dialog'
import { contactFor } from '../lib/contact'
import { useStorefront } from '../lib/context'
import { WhatsappIcon } from './whatsapp-icon'

export const OrderDrawer = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const { store, base, order, setQuantity, track } = useStorefront()
  const total = order.reduce((n, i) => n + i.priceCents * i.quantity, 0)
  const message = buildOrderMessage(store.name, order.map((i) => ({ ...i, link: `${location.origin}${base}/produto/${i.slug}` })), formatCents)
  const contact = contactFor(store, message)
  return (
    <Dialog open={open} onClose={onClose} title="Lista de pedido" side="right" className="sf-dialog" footer={order.length > 0 && contact ? (
      <div className="grid w-full gap-3">
        <p className="flex justify-between text-lg font-semibold"><span>Total</span><span className="tabular-nums">{formatCents(total)}</span></p>
        <a href={contact.href} target="_blank" rel="noreferrer" className="sf-btn" onClick={() => {
          track({ type: 'whatsapp_click' })
          new Set(order.map((i) => i.productId)).forEach((productId) => track({ type: 'order_item', productId }))
        }}>{contact.isWhatsapp && <WhatsappIcon />}Enviar pedido {contact.label}</a>
        <p className="text-sm" style={{ color: 'var(--sf-soft)' }}>Pagamento e entrega são combinados na conversa.</p>
      </div>
    ) : undefined}>
      {!order.length ? (
        <div className="py-10 text-center"><p className="mb-5">Sua lista está vazia. Junte os produtos que quiser e envie tudo numa mensagem só.</p><Link to={`${base}/catalogo`} onClick={onClose} className="sf-btn">Ver catálogo</Link></div>
      ) : (
        <ul className="grid gap-4">
          {order.map((i) => (
            <li key={i.key} className="flex gap-4">
              <div className="sf-img size-24 shrink-0">{i.coverUrl && <img src={thumb(i.coverUrl)} alt="" className="size-full object-cover" />}</div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{i.name}</p>
                {i.variant && <p className="text-sm" style={{ color: 'var(--sf-soft)' }}>{i.variant}</p>}
                <div className="mt-1 flex items-center justify-between">
                  <div className="-ml-3 flex items-center">
                    <button type="button" aria-label={i.quantity === 1 ? `Remover ${i.name}` : `Diminuir ${i.name}`} onClick={() => setQuantity(i.key, i.quantity - 1)} className="grid size-11 place-items-center"><Minus size={16} /></button>
                    <span className="min-w-5 text-center tabular-nums">{i.quantity}</span>
                    <button type="button" aria-label={`Aumentar ${i.name}`} onClick={() => setQuantity(i.key, i.quantity + 1)} className="grid size-11 place-items-center"><Plus size={16} /></button>
                  </div>
                  <span className="tabular-nums">{formatCents(i.priceCents * i.quantity)}</span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  )
}

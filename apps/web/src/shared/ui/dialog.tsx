import { X } from 'lucide-react'
import { type ReactNode, useEffect, useId, useRef } from 'react'
import { cx } from '../lib/utils'
import { Button, IconButton } from './button'

/** Usa <dialog>, que já traz foco preso, Esc e camada superior do navegador. */
export const Dialog = ({ open, onClose, title, children, side = 'center', className, footer }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode; side?: 'center' | 'right' | 'bottom'; className?: string; footer?: ReactNode
}) => {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const el = ref.current
    if (!el || !open) return
    el.showModal()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
      el.close()
    }
  }, [open])
  if (!open) return null
  return (
    <dialog ref={ref} data-side={side} aria-labelledby={titleId} onCancel={(e) => { e.preventDefault(); onClose() }}
      onMouseDown={(e) => e.target === ref.current && onClose()}
      className={cx(
        'sheet bg-white',
        side === 'center' && 'm-auto max-h-[92dvh] w-[calc(100%-32px)] max-w-lg rounded-card',
        side === 'right' && 'mr-0 ml-auto h-dvh w-full max-w-md sm:rounded-l-card',
        side === 'bottom' && 'mx-auto mt-auto mb-0 max-h-[88dvh] w-full max-w-2xl rounded-t-card',
        className,
      )}>
      <div className={cx('flex flex-col', side === 'right' ? 'h-full' : 'max-h-[inherit]')}>
        <header className="flex items-center justify-between gap-4 py-3 pr-3 pl-6">
          <h2 id={titleId} className="text-lg font-semibold">{title}</h2>
          <IconButton label="Fechar" onClick={onClose} className="text-inherit! hover:bg-current/10"><X size={20} /></IconButton>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 pt-1 pb-6">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-current/10 px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</footer>}
      </div>
    </dialog>
  )
}

export const ConfirmDialog = ({ open, title, children, confirmLabel, onConfirm, onClose, loading }: {
  open: boolean; title: string; children: ReactNode; confirmLabel: string; onConfirm: () => void; onClose: () => void; loading?: boolean
}) => (
  <Dialog open={open} onClose={onClose} title={title} footer={<>
    <Button variant="secondary" onClick={onClose}>Cancelar</Button>
    <Button variant="danger" loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
  </>}>
    <div className="text-ink-2">{children}</div>
  </Dialog>
)

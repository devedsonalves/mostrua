import { LoaderCircle, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import type { ProductStatus } from '@mostrua/contracts'
import { errorMessage } from '../api/client'
import { cx } from '../lib/utils'
import { Button } from './button'

export const Card = ({ className, children, title, action }: { className?: string; children: ReactNode; title?: string; action?: ReactNode }) => (
  <section className={cx('min-w-0 rounded-card bg-white p-5 sm:p-6', className)}>
    {title && (
      <div className="mb-4 flex min-h-8 items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        {action}
      </div>
    )}
    {children}
  </section>
)

export const Skeleton = ({ className }: { className?: string }) => <div aria-hidden className={cx('animate-pulse rounded-card bg-line', className)} />

export const PageLoader = () => (
  <div role="status" className="grid min-h-60 place-items-center p-10 opacity-60">
    <LoaderCircle className="animate-spin" />
    <span className="sr-only">Carregando</span>
  </div>
)

export const EmptyState = ({ icon, title, children, action }: { icon: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) => (
  <div className="flex flex-col items-center rounded-card bg-white px-6 py-14 text-center">
    <div className="mb-4 grid size-14 place-items-center rounded-full bg-accent-soft text-accent-ink">{icon}</div>
    <h2 className="text-lg font-semibold">{title}</h2>
    {children && <p className="mt-1 max-w-sm text-ink-2">{children}</p>}
    {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
  </div>
)

export const LoadError = ({ error, retry }: { error: unknown; retry: () => void }) => (
  <EmptyState icon={<TriangleAlert />} title="Não foi possível carregar" action={<Button onClick={retry}>Tentar de novo</Button>}>
    {errorMessage(error)}
  </EmptyState>
)

const STATUS: Record<ProductStatus, { label: string; dot: string }> = {
  published: { label: 'Publicado', dot: 'bg-ok' },
  draft: { label: 'Rascunho', dot: 'bg-warn' },
  archived: { label: 'Arquivado', dot: 'bg-mute' },
}
export const StatusPill = ({ status }: { status: ProductStatus }) => (
  <span className="inline-flex items-center gap-2 rounded-full bg-line-2 px-3 py-1 text-[13px] font-medium whitespace-nowrap">
    <span aria-hidden className={cx('size-2 rounded-full', STATUS[status].dot)} />
    {STATUS[status].label}
  </span>
)

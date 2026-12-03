import { useMutation } from '@tanstack/react-query'
import { ArrowLeft, Copy, ExternalLink, Pencil, Send, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { api } from '@/shared/api/client'
import { formatNumber, thumb, timeAgo, useTitle, whatsappShareUrl } from '@/shared/lib/utils'
import { BarChart } from '@/shared/ui/bar-chart'
import { Button, ButtonLink, IconButton, buttonClass } from '@/shared/ui/button'
import { ConfirmDialog } from '@/shared/ui/dialog'
import { Card, LoadError, Skeleton, StatusPill } from '@/shared/ui/feedback'
import { Price } from '@/shared/ui/price'
import { useToast } from '@/shared/ui/toast'
import { useAdmin, useCategories, useInvalidateCatalog, useProduct, useProductPerformance, useStorePath } from '../api'
import { storeUrl } from '../layout/admin-layout'

const SOURCE_LABELS = { whatsapp: 'WhatsApp', instagram: 'Instagram', direct: 'Direto', other: 'Outros' } as const
const dayLabel = (day: string) => new Date(`${day}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '')

const Performance = ({ id }: { id: string }) => {
  const { data } = useProductPerformance(id)
  if (!data) return <Skeleton className="h-96" />
  const rate = data.views ? Math.round((data.whatsappClicks / data.views) * 100) : 0
  return (
    <Card title="Desempenho em 30 dias">
      <dl className="mb-12 grid grid-cols-3 gap-4">
        {[['Visitas', formatNumber(data.views)], ['Cliques no WhatsApp', formatNumber(data.whatsappClicks)], ['Cliques por visita', `${rate}%`]].map(([label, value]) => (
          <div key={label}><dt className="text-sm text-ink-2">{label}</dt><dd className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">{value}</dd></div>
        ))}
      </dl>
      <BarChart unit="visitas" height={180} bars={data.days.map((d, i) => ({ key: d.day, tick: i % 7 === 3 ? dayLabel(d.day) : '', label: dayLabel(d.day), value: d.views }))} />
      <h3 className="mt-7 mb-3 font-semibold">De onde vieram</h3>
      <ul className="grid gap-3">
        {(Object.keys(SOURCE_LABELS) as (keyof typeof SOURCE_LABELS)[]).map((s) => (
          <li key={s} className="grid grid-cols-[90px_1fr_48px] items-center gap-3 text-sm">
            <span>{SOURCE_LABELS[s]}</span>
            <span aria-hidden className="h-3 overflow-hidden rounded-full bg-line-2"><span className="block h-full rounded-full bg-ink" style={{ width: `${data.views ? (data.bySource[s] / data.views) * 100 : 0}%` }} /></span>
            <span className="text-right tabular-nums">{data.bySource[s]}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}

export const ProductDetailsPage = () => {
  const { id = '' } = useParams()
  const { store } = useAdmin()
  const path = useStorePath()
  const navigate = useNavigate()
  const toast = useToast()
  const invalidate = useInvalidateCatalog()
  const categories = useCategories()
  const { data: p, error, refetch } = useProduct(id)
  const [confirming, setConfirming] = useState(false)
  useTitle(`${p?.name ?? 'Produto'} | Mostrua`)
  const remove = useMutation({
    mutationFn: () => api.delete(`${path}/products/${id}`),
    onSuccess: () => {
      toast.success('Produto excluído')
      navigate('/painel/produtos', { replace: true })
      void invalidate()
    },
    onError: toast.error,
  })
  if (error) return <LoadError error={error} retry={() => void refetch()} />
  if (!p) return <Skeleton className="h-96" />
  const url = `${storeUrl(store.slug)}/produto/${p.slug}`
  const unavailable = p.variants.filter((v) => !v.available)
  const copy = () => navigator.clipboard.writeText(location.origin + url).then(() => toast.success('Link copiado'), () => toast.error('Não foi possível copiar o link'))
  return (
    <>
      <header className="mb-6 flex flex-wrap items-center gap-2">
        <Link to="/painel/produtos" aria-label="Voltar para produtos" className="grid size-11 place-items-center rounded-full bg-white"><ArrowLeft size={18} /></Link>
        <h1 className="mr-auto min-w-0 truncate text-2xl font-semibold">{p.name}</h1>
        {p.status === 'published' && <><a href={whatsappShareUrl(p.name, location.origin + url)} target="_blank" rel="noreferrer" aria-label="Enviar pelo WhatsApp" title="Enviar pelo WhatsApp" className="grid size-11 place-items-center rounded-full bg-white text-ink-2"><Send size={18} /></a><IconButton label="Copiar link" onClick={copy} className="bg-white"><Copy size={18} /></IconButton><a href={url} target="_blank" rel="noreferrer" className={buttonClass('secondary')}><ExternalLink size={17} />Ver na loja</a></>}
        <ButtonLink to="editar" icon={<Pencil size={17} />}>Editar</ButtonLink>
      </header>
      <div className="grid items-start gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
        <Card>
          {p.images[0] && <img src={thumb(p.images[0].url)} alt={p.images[0].alt} className="mb-4 aspect-4/5 w-full rounded-2xl object-cover" />}
          <StatusPill status={p.status} />
          <Price product={p} className="mt-3 block text-xl font-semibold" />
          <dl className="mt-4 grid gap-3 text-[15px]">
            <div><dt className="text-sm text-ink-3">Categoria</dt><dd>{categories.data?.find((c) => c.id === p.categoryId)?.name ?? 'Sem categoria'}</dd></div>
            {p.variants.length > 0 && <div><dt className="text-sm text-ink-3">Variantes</dt><dd>{p.variants.length} combinações{unavailable.length ? `, ${unavailable.length} indisponíveis` : ', todas disponíveis'}</dd></div>}
            {p.tags.length > 0 && <div><dt className="text-sm text-ink-3">Tags</dt><dd>{p.tags.join(', ')}</dd></div>}
            <div><dt className="text-sm text-ink-3">Última edição</dt><dd>{timeAgo(p.updatedAt)}</dd></div>
          </dl>
          <Button variant="ghost" icon={<Trash2 size={17} />} className="mt-5 -ml-3 text-accent-ink" onClick={() => setConfirming(true)}>Excluir produto</Button>
        </Card>
        <Performance id={id} />
      </div>
      <ConfirmDialog open={confirming} title="Excluir este produto?" confirmLabel="Excluir produto" loading={remove.isPending} onClose={() => setConfirming(false)} onConfirm={() => remove.mutate()}>
        “{p.name}” sai da loja e não pode ser recuperado. Se quiser só esconder, mude o status para arquivado.
      </ConfirmDialog>
    </>
  )
}

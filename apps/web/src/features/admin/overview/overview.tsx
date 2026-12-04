import { Check, ChevronRight, Copy, ImageOff, Package, Palette, Plus, Tags } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import type { Overview } from '@mostrua/contracts'
import { api } from '@/shared/api/client'
import { cx, formatNumber, thumb, timeAgo, useTitle, whatsappShareUrl, withSource } from '@/shared/lib/utils'
import { BarChart } from '@/shared/ui/bar-chart'
import { Button, ButtonLink } from '@/shared/ui/button'
import { Card, LoadError, Skeleton } from '@/shared/ui/feedback'
import { Segmented } from '@/shared/ui/form'
import { useToast } from '@/shared/ui/toast'
import { useAdmin, useOverview, useStoreMutation } from '../api'
import { PageHeader, storeUrl } from '../layout/admin-layout'
import { PLANS_LINK } from '../settings/billing'

const Delta = ({ now, before }: { now: number; before: number }) => {
  if (!before) return <span className="text-sm text-ink-3">Sem semana anterior para comparar</span>
  const pct = Math.round(((now - before) / before) * 100)
  return <span className="text-sm text-ink-2"><strong className={cx('font-semibold', pct < 0 && 'text-accent-ink')}>{pct > 0 ? '+' : ''}{pct}%</strong> que na semana anterior</span>
}

const WeekSummary = ({ data }: { data: Overview }) => (
  <Card className="lg:col-span-12">
    <dl className="grid grid-cols-2 gap-x-6 gap-y-6 md:grid-cols-[1.5fr_1.5fr_1fr_1fr_1fr]">
      {[
        { label: 'Visitas na semana', value: data.week.visits, extra: <Delta now={data.week.visits} before={data.week.previousVisits} /> },
        { label: 'Cliques no WhatsApp', value: data.week.whatsappClicks, extra: <Delta now={data.week.whatsappClicks} before={data.week.previousWhatsappClicks} /> },
        { label: 'Produtos ativos', value: data.products.published },
        { label: 'Categorias', value: data.categories },
        { label: 'Rascunhos', value: data.products.draft },
      ].map((s) => (
        <div key={s.label}>
          <dt className="text-sm text-ink-2">{s.label}</dt>
          <dd className="mt-1"><span className="block text-3xl font-semibold tracking-tight tabular-nums">{formatNumber(s.value)}</span>{s.extra}</dd>
        </div>
      ))}
    </dl>
  </Card>
)

const monthName = (month: string, style: 'short' | 'long') =>
  new Date(`${month}-15T12:00:00`).toLocaleDateString('pt-BR', { month: style, ...(style === 'long' ? { year: 'numeric' } : {}) }).replace('.', '')

const MonthlyChart = ({ data }: { data: Overview }) => {
  const [metric, setMetric] = useState<'visits' | 'whatsappClicks'>('visits')
  const { store } = useAdmin()
  if (data.historyLocked) {
    return (
      <Card className="flex flex-col lg:col-span-8">
        <h2 className="text-lg font-semibold">Últimos 12 meses</h2>
        <div aria-hidden className="mt-8 flex h-40 items-end gap-2 opacity-40">
          {[30, 42, 38, 55, 48, 62, 58, 70, 66, 80, 76, 92].map((h, i) => <span key={i} className="flex-1 rounded-md bg-line" style={{ height: `${h}%` }} />)}
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-md text-ink-2">Veja como as visitas e os cliques evoluem mês a mês nos planos Loja e Marca. No Grátis, os números da semana ficam aqui em cima.</p>
          {store.role === 'owner' && <ButtonLink to={PLANS_LINK} variant="secondary">Ver planos</ButtonLink>}
        </div>
      </Card>
    )
  }
  return (
    <Card className="lg:col-span-8">
      <div className="mb-10 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Últimos 12 meses</h2>
        <Segmented label="Métrica" value={metric} onChange={setMetric} options={[{ value: 'visits', label: 'Visitas' }, { value: 'whatsappClicks', label: 'WhatsApp' }]} />
      </div>
      <BarChart unit={metric === 'visits' ? 'visitas' : 'cliques'} bars={data.months.map((m) => ({ key: m.month, tick: monthName(m.month, 'short'), label: monthName(m.month, 'long'), value: m[metric] }))} />
    </Card>
  )
}

const CHECKLIST: Record<Overview['checklist'][number]['id'], { label: string; to?: string }> = {
  product: { label: 'Publicar o primeiro produto', to: '/painel/produtos/novo' },
  category: { label: 'Criar uma categoria', to: '/painel/categorias' },
  customize: { label: 'Deixar o visual com a sua cara', to: '/painel/personalizar' },
  whatsapp: { label: 'Informar o WhatsApp', to: '/painel/configuracoes?aba=contato' },
  publish: { label: 'Publicar a loja' },
}

const Checklist = ({ data }: { data: Overview }) => {
  const toast = useToast()
  const publish = useStoreMutation((path) => api.post(`${path}/publish`))
  const done = data.checklist.filter((c) => c.done).length
  return (
    <section className="rounded-card bg-night p-6 text-white lg:col-span-4">
      <h2 className="text-lg font-semibold">Coloque a loja no ar</h2>
      <p className="mt-1 text-sm text-white/75">{done} de {data.checklist.length} etapas concluídas</p>
      <div aria-hidden className="my-4 flex gap-1">{data.checklist.map((c, i) => <span key={c.id} className={cx('h-2 flex-1 rounded-full', i < done ? 'bg-accent' : 'bg-white/15')} />)}</div>
      <ul className="grid gap-1">
        {data.checklist.map((c) => {
          const item = CHECKLIST[c.id]
          const content = <><span className={cx('grid size-6 shrink-0 place-items-center rounded-full border-2', c.done ? 'border-accent bg-accent text-ink' : 'border-white/40')}>{c.done && <Check size={14} strokeWidth={3} />}</span>{item.label}{c.done && <span className="sr-only"> (concluída)</span>}</>
          return (
            <li key={c.id}>
              {c.done || !item.to
                ? <span className={cx('flex min-h-11 items-center gap-3', c.done && 'text-white/70')}>{content}</span>
                : <Link to={item.to} className="flex min-h-11 items-center gap-3 font-medium">{content}<ChevronRight size={16} className="ml-auto" /></Link>}
            </li>
          )
        })}
      </ul>
      {!data.checklist.find((c) => c.id === 'publish')?.done && (
        <Button variant="light" className="mt-4 w-full" loading={publish.isPending} onClick={() => publish.mutate(undefined, { onSuccess: () => toast.success('Loja publicada'), onError: toast.error })}>Publicar a loja</Button>
      )}
    </section>
  )
}

const ShareCard = () => {
  const { store } = useAdmin()
  const toast = useToast()
  const url = store.domain?.status === 'verified' ? `https://${store.domain.hostname}` : location.origin + storeUrl(store.slug)
  const copy = (source: 'whatsapp' | 'instagram') => navigator.clipboard.writeText(withSource(url, source)).then(() => toast.success('Link copiado'), () => toast.error('Não foi possível copiar. Selecione o link e copie'))
  return (
    <section className="flex flex-col rounded-card bg-night p-6 text-white lg:col-span-4">
      <h2 className="text-lg font-semibold">Sua loja está no ar</h2>
      <p className="mt-1 text-sm text-white/75">Envie o link para os clientes ou coloque na bio do Instagram.</p>
      <p className="mt-5 rounded-field bg-white/10 px-4 py-3 font-mono text-sm break-all">{url}</p>
      <div className="mt-auto grid gap-2 pt-5">
        <a href={whatsappShareUrl('Conheça a nossa vitrine', url)} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center rounded-full bg-white px-5 font-semibold text-ink">Enviar pelo WhatsApp</a>
        <p className="mt-2 text-sm text-white/75">Copie o link certo para cada lugar e veja de onde vêm as visitas.</p>
        <div className="grid grid-cols-2 gap-2">
          {(['whatsapp', 'instagram'] as const).map((s) => (
            <button key={s} onClick={() => void copy(s)} aria-label={`Copiar link para o ${s === 'whatsapp' ? 'WhatsApp' : 'Instagram'}`} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/30 px-3 text-sm font-semibold"><Copy size={15} />{s === 'whatsapp' ? 'WhatsApp' : 'Instagram'}</button>
          ))}
        </div>
      </div>
    </section>
  )
}

export const OverviewPage = () => {
  useTitle('Visão geral | Mostrua')
  const { user } = useAdmin()
  const { data, error, refetch } = useOverview()
  const actions = [
    { to: '/painel/produtos/novo', label: 'Adicionar produto', icon: Package },
    { to: '/painel/categorias', label: 'Organizar categorias', icon: Tags },
    { to: '/painel/personalizar', label: 'Mudar o visual', icon: Palette },
  ]
  return (
    <>
      <PageHeader title={`Olá, ${user.name.split(' ')[0]}`}><ButtonLink to="/painel/produtos/novo" icon={<Plus size={18} />}>Adicionar produto</ButtonLink></PageHeader>
      {error ? <LoadError error={error} retry={() => void refetch()} /> : !data ? (
        <div className="grid gap-4"><Skeleton className="h-32" /><Skeleton className="h-80" /></div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-12">
          <WeekSummary data={data} />
          <MonthlyChart data={data} />
          {data.checklist.every((c) => c.done) ? <ShareCard /> : <Checklist data={data} />}
          <Card title="Mais vistos em 30 dias" className="lg:col-span-5">
            {data.topProducts.length ? (
              <ol className="grid gap-2">
                {data.topProducts.map((p) => (
                  <li key={p.id}>
                    <Link to={`/painel/produtos/${p.id}`} className="flex items-center gap-3 rounded-2xl bg-row p-2 pr-4 hover:bg-line-2">
                      {p.coverUrl ? <img src={thumb(p.coverUrl)} alt="" className="size-12 rounded-xl object-cover" /> : <span className="grid size-12 place-items-center rounded-xl bg-line"><ImageOff size={16} /></span>}
                      <span className="min-w-0 flex-1 truncate font-medium">{p.name}</span>
                      <span className="text-right text-sm text-ink-2 tabular-nums">{p.views} {p.views === 1 ? 'visita' : 'visitas'}<br />{p.whatsappClicks} no WhatsApp</span>
                    </Link>
                  </li>
                ))}
              </ol>
            ) : <p className="text-ink-2">Quando os clientes abrirem seus produtos, os preferidos aparecem aqui.</p>}
          </Card>
          <Card title="Atividade recente" className="lg:col-span-4">
            <ul className="grid gap-4">
              {data.activities.slice(0, 5).map((a) => <li key={a.id}><p className="font-medium">{a.message}</p><p className="text-sm text-ink-3">{timeAgo(a.createdAt)}</p></li>)}
              {!data.activities.length && <li className="text-ink-2">Nenhuma mudança ainda.</li>}
            </ul>
          </Card>
          <Card title="Ações rápidas" className="lg:col-span-3">
            <ul className="grid gap-2">
              {actions.map(({ to, label, icon: Icon }) => <li key={to}><Link to={to} className="flex min-h-12 items-center gap-3 rounded-full bg-row px-4 font-medium hover:bg-line-2"><Icon size={17} />{label}</Link></li>)}
            </ul>
          </Card>
        </div>
      )}
    </>
  )
}

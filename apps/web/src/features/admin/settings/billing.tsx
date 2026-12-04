import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, ExternalLink, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import {
  type BillingCycle, type BillingSummary, type CheckoutResult, PLANS, PLAN_IDS, type PaidPlanId,
  formatCents, formatDocument, planFeatures, planRank,
} from '@mostrua/contracts'
import { api, fieldErrors } from '@/shared/api/client'
import { cx } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { ConfirmDialog, Dialog } from '@/shared/ui/dialog'
import { Card, LoadError, Skeleton } from '@/shared/ui/feedback'
import { Input, Segmented } from '@/shared/ui/form'
import { useToast } from '@/shared/ui/toast'
import { storeKey, useAdmin } from '../api'

const dateBR = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
const perCycle: Record<BillingCycle, string> = { monthly: '/mês', yearly: '/ano' }
const cycleName: Record<BillingCycle, string> = { monthly: 'mensal', yearly: 'anual' }

const useBilling = () => {
  const { store } = useAdmin()
  return useQuery({ queryKey: storeKey(store.id, 'billing'), queryFn: () => api.get<BillingSummary>(`/stores/${store.id}/billing`) })
}

/** Depois de uma mudança de plano, tudo o que depende dele (limites, selo, histórico) é recarregado. */
const useApplySummary = () => {
  const client = useQueryClient()
  const { store } = useAdmin()
  return (summary: BillingSummary) => {
    client.setQueryData(storeKey(store.id, 'billing'), summary)
    for (const key of ['details', 'overview', 'products']) void client.invalidateQueries({ queryKey: storeKey(store.id, key) })
  }
}

export const PlanSection = () => {
  const { store } = useAdmin()
  if (store.role !== 'owner') {
    return (
      <Card title="Plano">
        <p className="text-ink-2">{store.name} está no plano <strong className="text-ink">{PLANS[store.plan].name}</strong>. Só a proprietária da loja pode mudar de plano.</p>
      </Card>
    )
  }
  return <OwnerPlans />
}

const OwnerPlans = () => {
  const { data, error, refetch, isPending } = useBilling()
  const [cycle, setCycle] = useState<BillingCycle>('monthly')
  const [choice, setChoice] = useState<PaidPlanId | null>(null)
  if (isPending) return <Skeleton className="h-96" />
  if (error) return <LoadError error={error} retry={() => void refetch()} />
  const sub = data.subscription
  const live = sub && sub.status !== 'canceled' ? sub : null

  return (
    <>
      <CurrentPlan data={data} />
      <Card title="Planos" action={<Segmented label="Cobrança" value={cycle} onChange={setCycle} options={[{ value: 'monthly', label: 'Mensal' }, { value: 'yearly', label: 'Anual · 2 meses grátis' }]} />}>
        {!data.enabled && <p className="mb-4 rounded-2xl bg-accent-soft p-4 font-medium">A contratação dos planos pagos abre em breve. Enquanto isso, a loja segue no plano Grátis.</p>}
        <ul className="grid gap-3 md:grid-cols-3">
          {PLAN_IDS.map((id) => {
            const plan = PLANS[id]
            const chosen = live?.plan === id && live.cycle === cycle
            return (
              <li key={id} className={cx('flex flex-col rounded-2xl p-5', id === 'marca' ? 'bg-night text-white' : 'bg-row')}>
                <p className="text-lg font-semibold">{plan.name}</p>
                <p className={cx('mt-1 text-sm', id === 'marca' ? 'text-white/70' : 'text-ink-2')}>{plan.tagline}</p>
                <p className="mt-5"><span className="text-3xl font-semibold tracking-tight">{plan.priceCents[cycle] ? formatCents(plan.priceCents[cycle]) : 'R$ 0'}</span><span className={id === 'marca' ? 'text-white/70' : 'text-ink-2'}>{perCycle[cycle]}</span></p>
                {cycle === 'yearly' && plan.priceCents.monthly > 0 && <p className={cx('text-sm', id === 'marca' ? 'text-white/70' : 'text-ink-3')}>Equivale a {formatCents(Math.round(plan.priceCents.yearly / 12))} por mês</p>}
                <ul className="mt-5 mb-6 grid gap-2 text-sm">
                  {planFeatures(id).map((f) => (
                    <li key={f} className="flex gap-2"><Check size={16} strokeWidth={2.6} className={cx('mt-0.5 shrink-0', id === 'marca' ? 'text-accent' : 'text-ok')} aria-hidden />{f}</li>
                  ))}
                </ul>
                <div className="mt-auto">
                  {id === 'free' ? (
                    <p className={cx('min-h-11 content-center text-sm font-medium', id === data.plan ? 'text-ink' : 'text-ink-3')}>
                      {data.plan === 'free' ? 'Plano atual' : 'Para voltar ao Grátis, cancele a assinatura'}
                    </p>
                  ) : chosen ? (
                    <p className={cx('min-h-11 content-center text-sm font-semibold', id === 'marca' && 'text-white')}>{live?.status === 'pending' ? 'Aguardando pagamento' : 'Plano atual'}</p>
                  ) : (
                    <Button variant={id === 'marca' ? 'light' : 'primary'} className="w-full justify-center" disabled={!data.enabled}
                      onClick={() => setChoice(id)}>
                      {!live ? 'Assinar' : planRank(id) > planRank(live.plan) ? `Mudar para ${plan.name}` : live.plan === id ? `Mudar para ${cycleName[cycle]}` : `Mudar para ${plan.name}`}
                    </Button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
        <p className="mt-4 flex items-start gap-2 text-sm text-ink-3">
          <ShieldCheck size={16} className="mt-0.5 shrink-0" aria-hidden />
          O pagamento é feito no Asaas, por Pix, boleto ou cartão. Os dados do cartão não passam pela Mostrua. Sem fidelidade: cancele quando quiser.
        </p>
      </Card>
      {choice && <CheckoutDialog plan={choice} cycle={cycle} data={data} onClose={() => setChoice(null)} />}
    </>
  )
}

const STATUS: Record<NonNullable<BillingSummary['subscription']>['status'], { label: string; tone: string }> = {
  pending: { label: 'Aguardando pagamento', tone: 'bg-warn' },
  active: { label: 'Ativa', tone: 'bg-ok' },
  overdue: { label: 'Pagamento em atraso', tone: 'bg-accent' },
  canceled: { label: 'Cancelada', tone: 'bg-mute' },
}

const CurrentPlan = ({ data }: { data: BillingSummary }) => {
  const toast = useToast()
  const { store } = useAdmin()
  const apply = useApplySummary()
  const [canceling, setCanceling] = useState(false)
  const cancel = useMutation({
    mutationFn: () => api.post<BillingSummary>(`/stores/${store.id}/billing/cancel`),
    onSuccess: (summary) => { apply(summary); setCanceling(false); toast.success('Assinatura cancelada') },
    onError: toast.error,
  })
  const plan = PLANS[data.plan]
  const sub = data.subscription
  const limit = plan.productLimit
  const used = data.usage.publishedProducts

  return (
    <Card title="Seu plano">
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-2xl font-semibold tracking-tight">{plan.name}</p>
        {sub && <span className="inline-flex items-center gap-2 rounded-full bg-line-2 px-3 py-1 text-sm font-medium"><span aria-hidden className={cx('size-2 rounded-full', STATUS[sub.status].tone)} />{STATUS[sub.status].label}</span>}
      </div>

      {sub && <p className="mt-2 text-ink-2"><SubscriptionLine data={data} /></p>}

      {sub?.invoiceUrl && (sub.status === 'pending' || sub.status === 'overdue') && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-accent-soft p-4">
          <p className="max-w-md text-sm">
            {sub.status === 'pending'
              ? 'Assim que o pagamento for confirmado, o plano muda sozinho. Pix confirma em instantes; boleto, em até 3 dias úteis.'
              : 'Pague a fatura em aberto para manter os recursos do plano.'}
          </p>
          <a href={sub.invoiceUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-[15px] font-semibold text-white hover:bg-[#33302c]">
            Pagar agora <ExternalLink size={16} aria-hidden />
          </a>
        </div>
      )}

      <div className="mt-5">
        <div className="flex justify-between text-sm"><span className="text-ink-2">Produtos publicados</span><span className="font-medium tabular-nums">{used}{limit !== null && ` de ${limit}`}</span></div>
        {limit !== null && (
          <div aria-hidden className="mt-2 h-2 overflow-hidden rounded-full bg-line-2">
            <div className={cx('h-full rounded-full', used >= limit ? 'bg-accent' : 'bg-ink')} style={{ width: `${Math.min(100, (used / limit) * 100)}%` }} />
          </div>
        )}
      </div>

      {data.payer && <p className="mt-5 text-sm text-ink-3">Cobrança em nome de {data.payer.name} ({data.payer.documentHint}), {data.payer.email}.</p>}

      {sub && sub.status !== 'canceled' && (
        <Button variant="ghost" className="mt-4 -ml-3" onClick={() => setCanceling(true)}>Cancelar assinatura</Button>
      )}
      <ConfirmDialog open={canceling} title="Cancelar a assinatura?" confirmLabel="Cancelar assinatura" loading={cancel.isPending} onClose={() => setCanceling(false)} onConfirm={() => cancel.mutate()}>
        {sub?.paidUntil && sub.status !== 'pending'
          ? <>Nada mais será cobrado. O plano {PLANS[data.plan].name} continua até {dateBR(sub.paidUntil)}; depois, a loja volta ao Grátis.</>
          : <>Nada mais será cobrado e a fatura em aberto é cancelada. A loja continua no plano Grátis.</>}
        {' '}No Grátis, o selo da Mostrua volta ao rodapé, o domínio próprio deixa de abrir a loja e só dá para publicar novos produtos abaixo de {PLANS.free.productLimit}. Nada é apagado.
      </ConfirmDialog>
    </Card>
  )
}

const SubscriptionLine = ({ data }: { data: BillingSummary }) => {
  const sub = data.subscription!
  const billed = `${PLANS[sub.plan].name} ${cycleName[sub.cycle]}, ${formatCents(PLANS[sub.plan].priceCents[sub.cycle])}${perCycle[sub.cycle]}`
  if (sub.status === 'canceled') return <>Assinatura cancelada. Os recursos continuam até {sub.paidUntil ? dateBR(sub.paidUntil) : 'o fim do período pago'}.</>
  if (sub.status === 'pending') return <>{billed}. Aguardando o primeiro pagamento.</>
  const changing = sub.plan !== data.plan
  return (
    <>
      {sub.paidUntil && <>Pago até {dateBR(sub.paidUntil)}. </>}
      {changing ? <>A partir da próxima cobrança: {billed}.</> : <>Próxima cobrança: {billed}.</>}
    </>
  )
}

const CheckoutDialog = ({ plan, cycle, data, onClose }: { plan: PaidPlanId; cycle: BillingCycle; data: BillingSummary; onClose: () => void }) => {
  const { store, user } = useAdmin()
  const toast = useToast()
  const apply = useApplySummary()
  const [editing, setEditing] = useState(!data.payer)
  const [payer, setPayer] = useState({ name: user.name, document: '', email: user.email })
  const checkout = useMutation({
    mutationFn: () => api.post<CheckoutResult>(`/stores/${store.id}/billing/checkout`, { plan, cycle, payer: editing ? payer : undefined }),
    onSuccess: ({ summary, invoiceUrl }) => {
      apply(summary)
      if (invoiceUrl) {
        // Mesma aba: o Asaas mostra Pix, boleto e cartão; a pessoa volta pelo botão "Pagar agora" se fechar.
        window.location.assign(invoiceUrl)
        return
      }
      toast.success(`Plano ${PLANS[plan].name} ${cycleName[cycle]} contratado`)
      onClose()
    },
  })
  const errors = fieldErrors(checkout.error)
  const price = PLANS[plan].priceCents[cycle]
  const paidUntil = data.subscription?.paidUntil && new Date(data.subscription.paidUntil) > new Date() ? data.subscription.paidUntil : null
  const upgrade = planRank(plan) > planRank(data.plan)
  const generalError = checkout.error && !Object.keys(errors).length ? checkout.error.message : null

  return (
    <Dialog open onClose={onClose} title={`Plano ${PLANS[plan].name} ${cycleName[cycle]}`}
      footer={<>
        <Button variant="ghost" onClick={onClose}>Voltar</Button>
        <Button type="submit" form="checkout" loading={checkout.isPending}>{paidUntil ? 'Confirmar mudança' : 'Ir para o pagamento'}</Button>
      </>}>
      <form id="checkout" className="grid gap-5" onSubmit={(e) => { e.preventDefault(); checkout.mutate() }}>
        <div className="rounded-2xl bg-row p-4">
          <p className="flex justify-between gap-3 font-semibold"><span>{PLANS[plan].name} · {cycleName[cycle]}</span><span className="tabular-nums">{formatCents(price)}{perCycle[cycle]}</span></p>
          <p className="mt-1 text-sm text-ink-2">
            {paidUntil
              ? <>Nada é cobrado agora. A próxima cobrança, em {dateBR(paidUntil)}, já vem com o novo valor. {upgrade ? 'Os recursos novos valem a partir de agora.' : `Até lá, a loja continua com os recursos do plano ${PLANS[data.plan].name}.`}</>
              : <>A primeira cobrança vence hoje. Depois, a cada {cycle === 'monthly' ? 'mês' : 'ano'}, no mesmo dia. O plano é liberado assim que o pagamento for confirmado.</>}
          </p>
        </div>

        {editing ? (
          <fieldset className="grid gap-4">
            <legend className="mb-1 font-semibold">Dados para a cobrança</legend>
            <Input label="Nome completo ou razão social" required autoComplete="name" value={payer.name} error={errors['payer.name']} onChange={(e) => setPayer({ ...payer, name: e.target.value })} />
            <Input label="CPF ou CNPJ" required inputMode="text" autoComplete="off" placeholder="000.000.000-00" value={payer.document} error={errors['payer.document']}
              hint="Vai na nota e no recibo. Guardamos só os 4 últimos caracteres"
              onChange={(e) => setPayer({ ...payer, document: formatDocument(e.target.value) })} />
            <Input label="E-mail para as faturas" type="email" required autoComplete="email" value={payer.email} error={errors['payer.email']} onChange={(e) => setPayer({ ...payer, email: e.target.value })} />
          </fieldset>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <p className="text-ink-2">Cobrança em nome de <strong className="text-ink">{data.payer!.name}</strong> ({data.payer!.documentHint}), {data.payer!.email}</p>
            <Button variant="ghost" onClick={() => setEditing(true)}>Alterar</Button>
          </div>
        )}

        {generalError && <p role="alert" className="rounded-2xl bg-accent-soft p-4 text-sm font-medium">{generalError}</p>}
        <p className="flex items-start gap-2 text-sm text-ink-3"><ShieldCheck size={16} className="mt-0.5 shrink-0" aria-hidden />{paidUntil ? 'A cobrança continua pelo Asaas, com Pix, boleto ou cartão.' : 'Você vai para a página segura do Asaas para pagar com Pix, boleto ou cartão.'}</p>
      </form>
    </Dialog>
  )
}

/** Outras telas mandam para cá quando um recurso depende do plano. */
export const PLANS_LINK = '/painel/configuracoes?aba=conta'

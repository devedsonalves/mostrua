import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { type Preset, type SessionUser, type StoreDetails, PRESETS, PRESET_LABELS, PRESET_THEMES, slugify } from '@mostrua/contracts'
import { sessionKey, storeKey, useAppConfig, useSession } from '@/features/admin/api'
import { activeStore } from '@/features/admin/active-store'
import { ApiError, api, fieldErrors } from '@/shared/api/client'
import { cx, nextPhoneValue, useDebounced, useTitle } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { PageLoader } from '@/shared/ui/feedback'
import { Input, PasswordInput } from '@/shared/ui/form'
import { AuthLayout } from './auth-layout'
import { FormError, GoogleButton } from './login'

const STEPS = ['Conta', 'Loja', 'Estilo', 'WhatsApp']
const SEGMENTS = ['Moda', 'Móveis e decoração', 'Cosméticos', 'Eletrônicos', 'Acessórios', 'Alimentos', 'Outro']

const Progress = ({ step }: { step: number }) => (
  <ol className="mb-8 grid grid-cols-4 gap-2">
    {STEPS.map((name, i) => (
      <li key={name} aria-current={i === step ? 'step' : undefined} className={cx('border-t-4 pt-2 text-sm font-medium', i <= step ? 'border-ink' : 'border-line text-ink-3')}>
        {name}{i < step && <Check size={14} className="ml-1 inline" aria-label="concluída" />}
      </li>
    ))}
  </ol>
)

export const PresetPreview = ({ preset }: { preset: Preset }) => {
  const t = PRESET_THEMES[preset]
  const r = t.radius / 3
  return (
    <div aria-hidden className="grid gap-1.5 rounded-xl p-3" style={{ background: t.colors.bg }}>
      <div className="h-3 w-3/5" style={{ background: t.colors.ink, borderRadius: r }} />
      <div className="h-9" style={{ background: t.colors.accent, borderRadius: r }} />
      <div className="grid grid-cols-3 gap-1.5">
        {[0, 1, 2].map((i) => <div key={i} className="h-7 opacity-25" style={{ background: t.colors.ink, borderRadius: r }} />)}
      </div>
    </div>
  )
}

export const OnboardingPage = () => {
  useTitle('Criar loja | Mostrua')
  const client = useQueryClient()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const session = useSession()
  const { data: config } = useAppConfig()
  const [current, setStep] = useState(1)
  const [account, setAccount] = useState({ name: '', email: '', password: '' })
  // A landing manda o nome digitado em ?loja=, para o cadastro já começar preenchido.
  const [store, setStore] = useState(() => {
    const name = params.get('loja')?.trim().slice(0, 80) ?? ''
    return { name, slug: slugify(name), segment: '', preset: 'editorial' as Preset, whatsapp: '' }
  })
  const [slugEdited, setSlugEdited] = useState(false)

  const slug = useDebounced(store.slug, 400)
  const availability = useQuery({
    queryKey: ['slug', slug],
    queryFn: () => api.get<{ available: boolean }>(`/stores/slug-available/${encodeURIComponent(slug)}`),
    enabled: slug.length >= 2 && Boolean(session.data),
  })
  const register = useMutation({
    mutationFn: () => api.post<SessionUser>('/auth/register', account),
    onSuccess: (user) => client.setQueryData(sessionKey, user),
  })
  const create = useMutation({
    mutationFn: () => api.post<StoreDetails>('/stores', store),
    onSuccess: async (created) => {
      activeStore.set(created.id)
      client.setQueryData(storeKey(created.id, 'details'), created)
      await client.invalidateQueries({ queryKey: sessionKey })
      navigate('/painel', { replace: true })
    },
    onError: (e) => {
      const fields = e instanceof ApiError ? e.fields : {}
      if (fields.slug || fields.name) setStep(1)
    },
  })

  if (session.isPending) return <PageLoader />
  // Quem já tem conta (ou atualizou a página depois da etapa 1) continua da etapa da loja.
  const step = session.data ? current : 0
  if (session.data?.stores.length && !params.has('nova') && !create.isPending && !create.isSuccess) return <Navigate to="/painel" replace />

  const accountErrors = fieldErrors(register.error)
  const storeErrors = fieldErrors(create.error)
  const slugTaken = availability.data?.available === false && slug === store.slug
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (step === 0) register.mutate()
    else if (step < 3) setStep(step + 1)
    else create.mutate()
  }

  return (
    <AuthLayout>
      <Progress step={step} />
      <form onSubmit={submit} className="grid gap-4">
        {step === 0 && (
          <>
            <h1 className="text-3xl font-semibold tracking-tight">Crie sua conta</h1>
            <div><GoogleButton /></div>
            <FormError error={register.error} />
            <Input label="Seu nome" autoComplete="name" required value={account.name} error={accountErrors.name} onChange={(e) => setAccount({ ...account, name: e.target.value })} />
            <Input label="E-mail" type="email" autoComplete="email" required value={account.email} error={accountErrors.email} onChange={(e) => setAccount({ ...account, email: e.target.value })} />
            <PasswordInput label="Senha" autoComplete="new-password" required minLength={8} hint="Pelo menos 8 caracteres" value={account.password} error={accountErrors.password} onChange={(e) => setAccount({ ...account, password: e.target.value })} />
          </>
        )}
        {step === 1 && (
          <>
            <h1 className="text-3xl font-semibold tracking-tight">Fale da sua loja</h1>
            <Input label="Nome da loja" required minLength={2} autoFocus value={store.name} error={storeErrors.name}
              onChange={(e) => setStore({ ...store, name: e.target.value, slug: slugEdited ? store.slug : slugify(e.target.value) })} />
            <Input label="Endereço da loja" required value={store.slug}
              error={storeErrors.slug ?? (slugTaken ? 'Este endereço já está em uso. Tente outro' : undefined)}
              hint={<span className="font-mono">{store.slug || 'sua-loja'}.{config?.storeRootDomain}</span>}
              onChange={(e) => { setSlugEdited(true); setStore({ ...store, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') }) }}
              onBlur={() => setStore((s) => ({ ...s, slug: slugify(s.slug) }))} />
            <fieldset>
              <legend className="mb-2 text-sm font-medium">O que você vende?</legend>
              <div className="flex flex-wrap gap-2">
                {SEGMENTS.map((s) => (
                  <button key={s} type="button" aria-pressed={store.segment === s} onClick={() => setStore({ ...store, segment: s })}
                    className={cx('min-h-11 rounded-full border px-4 text-sm font-medium', store.segment === s ? 'border-ink bg-ink text-white' : 'border-line bg-white')}>{s}</button>
                ))}
              </div>
            </fieldset>
          </>
        )}
        {step === 2 && (
          <fieldset>
            <legend className="text-3xl font-semibold tracking-tight">Escolha um ponto de partida</legend>
            <p className="mt-2 mb-5 text-ink-2">Cores, fontes e imagens podem mudar depois.</p>
            <div className="grid grid-cols-2 gap-3">
              {PRESETS.map((p) => (
                <label key={p} className="cursor-pointer rounded-card border-2 border-transparent bg-white p-3 has-checked:border-ink has-focus-visible:outline-2">
                  <input type="radio" name="preset" className="sr-only" checked={store.preset === p} onChange={() => setStore({ ...store, preset: p })} />
                  <PresetPreview preset={p} />
                  <span className="mt-3 block font-semibold">{PRESET_LABELS[p].name}</span>
                  <span className="block text-[13px] text-ink-3">{PRESET_LABELS[p].description}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {step === 3 && (
          <>
            <h1 className="text-3xl font-semibold tracking-tight">Onde os clientes falam com você?</h1>
            <p className="text-ink-2">Cada produto terá um botão que abre a conversa neste número, com a mensagem pronta.</p>
            <FormError error={create.error} />
            <Input label="WhatsApp da loja" type="tel" inputMode="numeric" autoComplete="tel-national" autoFocus maxLength={15} placeholder="(11) 91234-5678" hint="Você pode preencher depois em Configurações" value={store.whatsapp} error={storeErrors.whatsapp} onChange={(e) => setStore({ ...store, whatsapp: nextPhoneValue(store.whatsapp, e.target.value) })} />
          </>
        )}
        <div className="mt-2 flex gap-2">
          {step > 1 && <Button variant="secondary" onClick={() => setStep(step - 1)}>Voltar</Button>}
          <Button type="submit" className="flex-1" disabled={step === 1 && slugTaken} loading={register.isPending || create.isPending}>
            {step === 0 ? 'Criar conta' : step === 3 ? 'Criar loja' : 'Continuar'}
          </Button>
        </div>
      </form>
      {step === 0 && (
        <p className="mt-4 text-sm leading-relaxed text-ink-3">
          Ao criar a conta, você concorda com os <Link to="/termos" target="_blank" className="font-semibold text-ink-2 underline underline-offset-2">Termos de uso</Link> e
          com a <Link to="/privacidade" target="_blank" className="font-semibold text-ink-2 underline underline-offset-2">Política de privacidade</Link>.
        </p>
      )}
      {step === 0 && <p className="mt-6 text-ink-2">Já tem conta? <Link to="/entrar" className="font-semibold text-ink underline underline-offset-4">Entre</Link></p>}
    </AuthLayout>
  )
}

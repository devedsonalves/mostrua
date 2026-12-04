import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Copy } from 'lucide-react'
import { type ReactNode, createContext, useCallback, useContext, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { type AccountDeletionPreview, DELETE_ACCOUNT_WORD, type SessionUser, type StoreDetails, type UpdateStoreInput, type Visibility, PLANS, buildProductMessage, formatCents } from '@mostrua/contracts'
import { api, fieldErrors } from '@/shared/api/client'
import { timeAgo, useTitle } from '@/shared/lib/utils'
import { Button, ButtonLink, IconButton } from '@/shared/ui/button'
import { ConfirmDialog, Dialog } from '@/shared/ui/dialog'
import { Card } from '@/shared/ui/feedback'
import { Input, PasswordInput, Segmented, Select, Textarea } from '@/shared/ui/form'
import { ImagePicker } from '@/shared/ui/image-picker'
import { useToast } from '@/shared/ui/toast'
import { UnsavedGuard } from '@/shared/ui/unsaved-guard'
import { sessionKey, useAdmin, useAppConfig, useStoreMutation } from '../api'
import { PageHeader } from '../layout/admin-layout'
import { PLANS_LINK, PlanSection } from './billing'

type EditableKey = Exclude<keyof UpdateStoreInput, undefined>
type Editable = Pick<StoreDetails, EditableKey>

/** O roteador aceita um único bloqueio por vez, então os cartões avisam a página quando têm mudanças. */
const DirtyContext = createContext<(card: string, dirty: boolean) => void>(() => {})

/** Formulário de uma fatia da loja: só envia os campos daquele cartão. */
const StoreForm = <K extends EditableKey>({ title, keys, children }: {
  title: string; keys: readonly K[]
  children: (form: Pick<Editable, K>, set: (changes: Partial<Pick<Editable, K>>) => void, errors: Record<string, string>) => ReactNode
}) => {
  const { store } = useAdmin()
  const toast = useToast()
  const pick = (s: StoreDetails) => Object.fromEntries(keys.map((k) => [k, s[k]])) as unknown as Pick<Editable, K>
  const [form, setForm] = useState(() => pick(store))
  const save = useStoreMutation<Pick<Editable, K>>((path, data) => api.patch(path, data))
  const dirty = JSON.stringify(form) !== JSON.stringify(pick(store))
  const report = useContext(DirtyContext)
  useEffect(() => {
    report(title, dirty)
    return () => report(title, false)
  }, [report, title, dirty])
  return (
    <Card title={title}>
      <form className="grid gap-4" onSubmit={(e) => {
        e.preventDefault()
        // Adota a resposta: o servidor normaliza telefone, usuário e espaços.
        save.mutate(form, { onSuccess: (next) => { setForm(pick(next)); toast.success('Alterações salvas') }, onError: toast.error })
      }}>
        {children(form, (changes) => setForm((f) => ({ ...f, ...changes })), fieldErrors(save.error))}
        <Button type="submit" className="justify-self-start" loading={save.isPending} disabled={!dirty}>Salvar alterações</Button>
      </form>
    </Card>
  )
}

const DomainCard = () => {
  const { store } = useAdmin()
  const toast = useToast()
  const [hostname, setHostname] = useState('')
  const [removing, setRemoving] = useState(false)
  const add = useStoreMutation((path) => api.put(`${path}/domain`, { hostname }))
  const verify = useStoreMutation((path) => api.post(`${path}/domain/verify`))
  const remove = useStoreMutation((path) => api.delete(`${path}/domain`))
  const { domain } = store
  const copy = (value: string) => navigator.clipboard.writeText(value).then(() => toast.success('Copiado'), () => toast.error('Não foi possível copiar'))
  if (!PLANS[store.plan].customDomain) {
    return (
      <Card title="Domínio próprio">
        <p className="text-ink-2">
          {domain?.status === 'verified'
            ? <>{domain.hostname} está desligado porque a loja saiu do plano Marca. A loja continua no endereço da plataforma.</>
            : <>Use o endereço da sua marca, como loja.suamarca.com.br. O domínio próprio faz parte do plano Marca.</>}
        </p>
        <ButtonLink to={PLANS_LINK} className="mt-4">Ver planos</ButtonLink>
      </Card>
    )
  }
  return (
    <Card title="Domínio próprio">
      {!domain ? (
        <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); add.mutate(undefined, { onError: toast.error }) }}>
          <Input label="Domínio" required placeholder="www.sualoja.com.br" value={hostname} error={fieldErrors(add.error).hostname} hint="Use um domínio que você já comprou, com www na frente" onChange={(e) => setHostname(e.target.value)} />
          <Button type="submit" className="justify-self-start" loading={add.isPending}>Conectar domínio</Button>
        </form>
      ) : (
        <div className="grid gap-4">
          <p className="flex flex-wrap items-center gap-3"><strong className="font-mono font-medium">{domain.hostname}</strong><span className="inline-flex items-center gap-2 rounded-full bg-line-2 px-3 py-1 text-sm font-medium"><span aria-hidden className={`size-2 rounded-full ${domain.status === 'verified' ? 'bg-ok' : 'bg-warn'}`} />{domain.status === 'verified' ? 'Conectado' : 'Aguardando DNS'}</span></p>
          {domain.status === 'pending' && (
            <>
              <p className="text-ink-2">No site onde você comprou o domínio, crie estes dois registros. A mudança pode levar algumas horas.</p>
              <ul className="grid gap-2">
                {domain.records.map((r) => (
                  <li key={r.type} className="flex items-center gap-3 rounded-2xl bg-row p-4">
                    <div className="min-w-0 flex-1 font-mono text-sm"><strong>{r.type}</strong><span className="block break-all">{r.name}</span><span className="block break-all text-ink-2">{r.value}</span></div>
                    <IconButton label={`Copiar valor do ${r.type}`} onClick={() => void copy(r.value)}><Copy size={17} /></IconButton>
                  </li>
                ))}
              </ul>
              {domain.lastCheckedAt && <p className="text-sm text-ink-3">Última verificação {timeAgo(domain.lastCheckedAt)}. Os registros ainda não foram encontrados.</p>}
            </>
          )}
          <div className="flex flex-wrap gap-2">
            <Button loading={verify.isPending} onClick={() => verify.mutate(undefined, { onSuccess: (s) => (s.domain?.status === 'verified' ? toast.success('Domínio conectado') : toast.error('Os registros ainda não foram encontrados')), onError: toast.error })}>Verificar agora</Button>
            <Button variant="ghost" onClick={() => setRemoving(true)}>Remover domínio</Button>
          </div>
        </div>
      )}
      <ConfirmDialog open={removing} title="Remover o domínio?" confirmLabel="Remover domínio" loading={remove.isPending} onClose={() => setRemoving(false)} onConfirm={() => remove.mutate(undefined, { onSuccess: () => setRemoving(false), onError: toast.error })}>
        Quem abrir {domain?.hostname} deixa de encontrar a loja. O endereço da plataforma continua funcionando.
      </ConfirmDialog>
    </Card>
  )
}

const VISIBILITY: Record<Visibility, { label: string; text: string }> = {
  public: { label: 'Pública', text: 'Qualquer pessoa com o link entra.' },
  password: { label: 'Com senha', text: 'Só entra quem tiver a senha.' },
  maintenance: { label: 'Em manutenção', text: 'Os visitantes veem um aviso. Você continua vendo a loja.' },
}
const VisibilityCard = () => {
  const { store } = useAdmin()
  const toast = useToast()
  const [visibility, setVisibility] = useState(store.visibility)
  const [password, setPassword] = useState('')
  const save = useStoreMutation((path) => api.put(`${path}/visibility`, { visibility, password: visibility === 'password' && password ? password : undefined }))
  const publish = useStoreMutation((path) => api.post(`${path}/publish`))
  return (
    <Card title="Quem pode ver a loja">
      {!store.publishedAt && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-accent-soft p-4"><p className="font-medium">A loja ainda não foi publicada.</p><Button loading={publish.isPending} onClick={() => publish.mutate(undefined, { onSuccess: () => toast.success('Loja publicada'), onError: toast.error })}>Publicar a loja</Button></div>
      )}
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); save.mutate(undefined, { onSuccess: () => { setPassword(''); toast.success('Visibilidade salva') }, onError: toast.error }) }}>
        <fieldset className="grid gap-2">
          <legend className="sr-only">Visibilidade</legend>
          {(Object.keys(VISIBILITY) as Visibility[]).map((v) => (
            <label key={v} className="flex cursor-pointer gap-3 rounded-2xl border-2 border-transparent bg-row p-4 has-checked:border-ink">
              <input type="radio" name="visibility" className="mt-1 size-4 accent-ink" checked={visibility === v} onChange={() => setVisibility(v)} />
              <span><span className="block font-semibold">{VISIBILITY[v].label}</span><span className="text-sm text-ink-2">{VISIBILITY[v].text}</span></span>
            </label>
          ))}
        </fieldset>
        {visibility === 'password' && <PasswordInput label="Senha da loja" autoComplete="off" value={password} error={fieldErrors(save.error).password} hint={store.hasPassword ? 'Deixe vazio para manter a atual. Trocar a senha desconecta quem já entrou' : 'Pelo menos 4 caracteres'} onChange={(e) => setPassword(e.target.value)} />}
        <Button type="submit" className="justify-self-start" loading={save.isPending} disabled={visibility === store.visibility && !password}>Salvar alterações</Button>
      </form>
    </Card>
  )
}

const AccountTab = () => {
  const { user } = useAdmin()
  const client = useQueryClient()
  const toast = useToast()
  const [name, setName] = useState(user.name)
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' })
  const profile = useMutation({
    mutationFn: () => api.patch<SessionUser>('/auth/me', { name }),
    onSuccess: (next) => { client.setQueryData(sessionKey, next); toast.success('Alterações salvas') },
    onError: toast.error,
  })
  const password = useMutation({
    mutationFn: () => api.post('/auth/me/password', passwords),
    onSuccess: () => { setPasswords({ currentPassword: '', newPassword: '' }); toast.success('Senha alterada'); void client.invalidateQueries({ queryKey: sessionKey }) },
    onError: toast.error,
  })
  const errors = fieldErrors(password.error)
  return (
    <>
      <Card title="Seus dados">
        <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); profile.mutate() }}>
          <Input label="Nome" required value={name} error={fieldErrors(profile.error).name} onChange={(e) => setName(e.target.value)} />
          <Input label="E-mail" value={user.email} readOnly />
          <Button type="submit" className="justify-self-start" loading={profile.isPending} disabled={name === user.name}>Salvar alterações</Button>
        </form>
      </Card>
      <Card title="Senha">
        <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); password.mutate() }}>
          {user.hasPassword && <PasswordInput label="Senha atual" autoComplete="current-password" required value={passwords.currentPassword} error={errors.currentPassword} onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })} />}
          <PasswordInput label="Nova senha" autoComplete="new-password" required minLength={8} value={passwords.newPassword} error={errors.newPassword} hint="Seus outros aparelhos serão desconectados" onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })} />
          <Button type="submit" className="justify-self-start" loading={password.isPending}>Alterar senha</Button>
        </form>
      </Card>
      <PlanSection />
      <DeleteAccount />
    </>
  )
}

const DeleteAccount = () => {
  const client = useQueryClient()
  const navigate = useNavigate()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ password: '', confirmation: '' })
  const preview = useQuery({
    queryKey: ['account-deletion'],
    queryFn: () => api.get<AccountDeletionPreview>('/account/deletion'),
    enabled: open,
    staleTime: 0,
  })
  const remove = useMutation({
    mutationFn: () => api.post('/account/deletion', form),
    onSuccess: () => {
      client.clear()
      navigate('/', { replace: true })
      toast.success('Conta excluída')
    },
  })
  const errors = fieldErrors(remove.error)
  const close = () => { setOpen(false); setForm({ password: '', confirmation: '' }); remove.reset() }
  const data = preview.data
  const confirmed = form.confirmation.trim().toUpperCase() === DELETE_ACCOUNT_WORD

  return (
    <Card title="Excluir conta">
      <p className="text-ink-2">Apaga seu acesso e as lojas em que você é a única proprietária, com produtos, fotos e métricas. Não dá para desfazer.</p>
      <Button variant="danger" className="mt-4" onClick={() => setOpen(true)}>Excluir minha conta</Button>

      <Dialog open={open} onClose={close} title="Excluir sua conta?"
        footer={<>
          <Button variant="secondary" onClick={close}>Cancelar</Button>
          <Button variant="danger" type="submit" form="delete-account" loading={remove.isPending} disabled={!data || !confirmed || (data.requiresPassword && !form.password)}>
            Excluir para sempre
          </Button>
        </>}>
        {!data ? (
          preview.isError ? <p className="text-accent-ink">Não foi possível carregar o que será apagado. Feche e tente de novo.</p> : <p className="text-ink-3">Carregando…</p>
        ) : (
          <form id="delete-account" className="grid gap-4" onSubmit={(e) => { e.preventDefault(); remove.mutate() }}>
            {data.storesDeleted.length > 0 ? (
              <div className="rounded-2xl bg-accent-soft p-4">
                <p className="font-semibold text-accent-ink">{data.storesDeleted.length === 1 ? 'Esta loja sai do ar e é apagada:' : 'Estas lojas saem do ar e são apagadas:'}</p>
                <ul className="mt-2 list-disc pl-5">{data.storesDeleted.map((s) => <li key={s.id}>{s.name} <span className="font-mono text-sm text-ink-3">({s.slug})</span></li>)}</ul>
              </div>
            ) : <p className="text-ink-2">Nenhuma loja será apagada.</p>}
            {data.storesKept.length > 0 && (
              <p className="text-sm text-ink-2">Você sai da equipe de {data.storesKept.map((s) => s.name).join(', ')}, que continua com os outros proprietários.</p>
            )}
            {data.requiresPassword && (
              <PasswordInput label="Sua senha" autoComplete="current-password" required value={form.password} error={errors.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            )}
            <Input label={`Digite ${DELETE_ACCOUNT_WORD} para confirmar`} autoComplete="off" required value={form.confirmation} error={errors.confirmation} onChange={(e) => setForm({ ...form, confirmation: e.target.value })} />
            {remove.error && !errors.password && !errors.confirmation && <p role="alert" className="text-accent-ink">{remove.error.message}</p>}
          </form>
        )}
      </Dialog>
    </Card>
  )
}

const TABS = [
  { value: 'geral', label: 'Geral' }, { value: 'endereco', label: 'Endereço' }, { value: 'contato', label: 'Contato' },
  { value: 'compartilhar', label: 'Google e links' }, { value: 'visibilidade', label: 'Visibilidade' }, { value: 'conta', label: 'Conta e plano' },
] as const

export const SettingsPage = () => {
  useTitle('Configurações | Mostrua')
  const { store } = useAdmin()
  const { data: config } = useAppConfig()
  const [params, setParams] = useSearchParams()
  const [dirtyCards, setDirtyCards] = useState<string[]>([])
  const report = useCallback((card: string, dirty: boolean) => setDirtyCards((list) => (list.includes(card) === dirty ? list : dirty ? [...list, card] : list.filter((c) => c !== card))), [])
  const tab = TABS.find((t) => t.value === params.get('aba'))?.value ?? 'geral'
  return (
    <DirtyContext value={report}>
      <UnsavedGuard when={dirtyCards.length > 0} />
      <PageHeader title="Configurações" />
      <Segmented label="Seção" value={tab} onChange={(aba) => setParams({ aba }, { replace: true })} options={[...TABS]} className="mb-5 w-fit" />
      <div className="grid max-w-3xl gap-4">
        {store.role !== 'owner' && tab !== 'conta' && <p className="rounded-2xl bg-accent-soft p-4 font-medium">Só o proprietário da loja pode salvar mudanças aqui.</p>}
        {tab === 'geral' && (
          <StoreForm title="Informações gerais" keys={['name', 'segment', 'description', 'maxInstallments'] as const}>
            {(f, set, errors) => (
              <>
                <Input label="Nome da loja" required value={f.name} error={errors.name} onChange={(e) => set({ name: e.target.value })} />
                <Input label="Segmento" value={f.segment} onChange={(e) => set({ segment: e.target.value })} />
                <Textarea label="Descrição" maxLength={400} value={f.description} onChange={(e) => set({ description: e.target.value })} />
                <Select label="Parcelamento sem juros" hint="Parcela mínima de R$ 10,00" value={f.maxInstallments} onChange={(e) => set({ maxInstallments: Number(e.target.value) })}>
                  {[1, 2, 3, 4, 5, 6, 8, 10, 12, 18, 24].map((n) => <option key={n} value={n}>{n === 1 ? 'Não mostrar' : `Até ${n}x`}</option>)}
                </Select>
              </>
            )}
          </StoreForm>
        )}
        {tab === 'endereco' && (
          <>
            <StoreForm title="Endereço na plataforma" keys={['slug'] as const}>
              {(f, set, errors) => <Input label="Endereço" required value={f.slug} error={errors.slug} hint={<><span className="font-mono">{f.slug}.{config?.storeRootDomain}</span>. Links antigos param de funcionar se você mudar</>} onChange={(e) => set({ slug: e.target.value.toLowerCase() })} />}
            </StoreForm>
            <DomainCard />
          </>
        )}
        {tab === 'contato' && (
          <>
            <StoreForm title="WhatsApp" keys={['whatsapp', 'whatsappTemplate'] as const}>
              {(f, set, errors) => (
                <>
                  <Input label="Número" type="tel" placeholder="(11) 91234-5678" value={f.whatsapp} error={errors.whatsapp} onChange={(e) => set({ whatsapp: e.target.value })} />
                  <Textarea label="Mensagem" maxLength={400} value={f.whatsappTemplate} error={errors.whatsappTemplate} hint="Você pode usar {produto}, {cor}, {tamanho}, {material}, {preco} e {link}" onChange={(e) => set({ whatsappTemplate: e.target.value })} />
                  <div><p className="mb-2 text-sm font-medium">Como chega para você</p><p className="w-fit max-w-full rounded-2xl rounded-tl-md bg-[#D9F2CF] px-4 py-3 break-words">{buildProductMessage(f.whatsappTemplate, { produto: 'Blazer Ônix', cor: 'Preto', tamanho: 'M', preco: formatCents(68900), link: `${store.slug}.${config?.storeRootDomain}/produto/blazer-onix` })}</p></div>
                </>
              )}
            </StoreForm>
            <StoreForm title="Redes sociais" keys={['social'] as const}>
              {(f, set, errors) => (['instagram', 'facebook', 'tiktok', 'pinterest'] as const).map((k) => (
                <Input key={k} label={{ instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', pinterest: 'Pinterest' }[k]} prefix="@" value={f.social[k]} error={errors[`social.${k}`]} onChange={(e) => set({ social: { ...f.social, [k]: e.target.value } })} />
              ))}
            </StoreForm>
            <StoreForm title="Outros contatos" keys={['email', 'address', 'openingHours'] as const}>
              {(f, set, errors) => (
                <>
                  <Input label="E-mail" type="email" value={f.email} error={errors.email} onChange={(e) => set({ email: e.target.value })} />
                  <Input label="Endereço físico" value={f.address} onChange={(e) => set({ address: e.target.value })} />
                  <Input label="Horário de atendimento" value={f.openingHours} onChange={(e) => set({ openingHours: e.target.value })} />
                </>
              )}
            </StoreForm>
          </>
        )}
        {tab === 'compartilhar' && (
          <StoreForm title="Google e prévia do link" keys={['seoTitle', 'seoDescription', 'ogImageUrl'] as const}>
            {(f, set) => (
              <>
                <div className="max-w-sm overflow-hidden rounded-2xl border border-line">
                  {(f.ogImageUrl ?? store.theme.hero.image) && <img src={(f.ogImageUrl ?? store.theme.hero.image)!} alt="" className="aspect-[1.91/1] w-full object-cover" />}
                  <div className="bg-row p-4"><p className="font-semibold">{f.seoTitle || store.name}</p><p className="line-clamp-2 text-sm text-ink-2">{f.seoDescription || store.description || store.theme.hero.subtitle}</p><p className="mt-1 font-mono text-xs text-ink-3">{store.slug}.{config?.storeRootDomain}</p></div>
                </div>
                <Input label="Título" maxLength={70} placeholder={store.name} hint={`${f.seoTitle.length} de 70`} value={f.seoTitle} onChange={(e) => set({ seoTitle: e.target.value })} />
                <Textarea label="Descrição" maxLength={170} placeholder={store.description} hint={`${f.seoDescription.length} de 170`} value={f.seoDescription} onChange={(e) => set({ seoDescription: e.target.value })} />
                <ImagePicker label="Imagem do link" value={f.ogImageUrl} onChange={(ogImageUrl) => set({ ogImageUrl })} />
              </>
            )}
          </StoreForm>
        )}
        {tab === 'visibilidade' && <VisibilityCard />}
        {tab === 'conta' && <AccountTab />}
      </div>
    </DirtyContext>
  )
}

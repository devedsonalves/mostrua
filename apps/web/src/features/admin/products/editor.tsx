import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Plus, Trash2 } from 'lucide-react'
import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { type ProductData, type ProductDetails, type ProductStatus, htmlToText, productInputSchema, slugify } from '@mostrua/contracts'
import { ApiError, api } from '@/shared/api/client'
import { thumb, useTitle } from '@/shared/lib/utils'
import { Button, IconButton } from '@/shared/ui/button'
import { Card, LoadError, Skeleton } from '@/shared/ui/feedback'
import { Input, MoneyInput, Select, Switch, Textarea } from '@/shared/ui/form'
import { Price } from '@/shared/ui/price'
import { useToast } from '@/shared/ui/toast'
import { UnsavedGuard } from '@/shared/ui/unsaved-guard'
import { storeKey, useAdmin, useAppConfig, useCategories, useInvalidateCatalog, useProduct, useStorePath } from '../api'
import { ImagesField } from './images-field'
import { ChipsInput, VariantsField } from './variants-field'

const RichText = lazy(() => import('./rich-text'))

const EMPTY: ProductData = productInputSchema.parse({ name: 'novo', priceCents: 0 })
EMPTY.name = ''

const toLocalInput = (iso: string | null) => {
  if (!iso) return ''
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}
const fromLocalInput = (value: string) => (value ? new Date(value).toISOString() : null)

const Editor = ({ product }: { product?: ProductDetails }) => {
  const { store } = useAdmin()
  const path = useStorePath()
  const client = useQueryClient()
  const navigate = useNavigate()
  const toast = useToast()
  const invalidate = useInvalidateCatalog()
  const categories = useCategories()
  const { data: config } = useAppConfig()
  const [form, setForm] = useState<ProductData>(() => (product ? productInputSchema.parse(product) : EMPTY))
  const [dirty, setDirty] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [savedId, setSavedId] = useState<string | null>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const set = (changes: Partial<ProductData> | ((f: ProductData) => Partial<ProductData>)) => {
    setDirty(true)
    setForm((f) => ({ ...f, ...(typeof changes === 'function' ? changes(f) : changes) }))
  }
  // Navega só depois que `dirty` já é falso, para o aviso de alterações não disparar.
  useEffect(() => {
    if (savedId && !dirty) navigate(`/painel/produtos/${savedId}`, { replace: true })
  }, [savedId, dirty, navigate])
  useEffect(() => {
    if (Object.keys(errors).length) formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [errors])

  const save = useMutation({
    mutationFn: (data: ProductData) => product ? api.put<ProductDetails>(`${path}/products/${product.id}`, data) : api.post<ProductDetails>(`${path}/products`, data),
    onSuccess: async (saved, data) => {
      client.setQueryData(storeKey(store.id, 'product', saved.id), saved)
      void invalidate()
      toast.success(data.status === 'published' ? 'Produto publicado' : data.status === 'draft' ? 'Rascunho salvo' : 'Produto arquivado')
      setDirty(false)
      setSavedId(saved.id)
    },
    onError: (e) => {
      if (e instanceof ApiError) setErrors(e.fields)
      toast.error(e)
    },
  })
  const submit = (status: ProductStatus) => {
    const data = { ...form, status }
    const result = productInputSchema.safeParse(data)
    if (!result.success) {
      const next: Record<string, string> = {}
      for (const issue of result.error.issues) next[issue.path.join('.')] ??= issue.message
      setErrors(next)
      toast.error(Object.values(next)[0])
      return
    }
    setErrors({})
    save.mutate(data)
  }
  const slug = form.slug ?? (slugify(form.name) || 'produto')
  const seoTitle = form.seoTitle || `${form.name || 'Nome do produto'} | ${store.name}`
  const seoDescription = form.seoDescription || htmlToText(form.descriptionHtml).slice(0, 170) || 'A descrição do produto aparece aqui.'

  return (
    <form ref={formRef} noValidate onSubmit={(e) => { e.preventDefault(); submit(form.status) }}>
      <UnsavedGuard when={dirty} />
      <header className="sticky top-14 z-10 -mx-4 mb-4 flex flex-wrap items-center gap-2 bg-shell/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:top-0">
        <Link to={product ? `/painel/produtos/${product.id}` : '/painel/produtos'} aria-label="Voltar" className="grid size-11 place-items-center rounded-full bg-white"><ArrowLeft size={18} /></Link>
        <h1 className="mr-auto min-w-0 truncate text-xl font-semibold sm:text-[26px]">{product ? product.name : 'Novo produto'}</h1>
        <div className="flex w-full gap-2 sm:w-auto">
          {form.status !== 'published' && <Button variant="secondary" className="flex-1" disabled={uploading || save.isPending} onClick={() => submit('draft')}>Salvar rascunho</Button>}
          <Button className="flex-1" loading={save.isPending} disabled={uploading} onClick={() => submit('published')}>{product?.status === 'published' ? 'Salvar' : 'Publicar'}</Button>
        </div>
      </header>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid min-w-0 gap-4">
          <Card>
            <div className="grid gap-4">
              <Input label="Nome" required maxLength={120} value={form.name} error={errors.name} onChange={(e) => set({ name: e.target.value })} />
              <div>
                <span className="mb-1.5 block text-sm font-medium">Descrição</span>
                <Suspense fallback={<Skeleton className="h-48 rounded-field" />}><RichText value={form.descriptionHtml} onChange={(descriptionHtml) => set({ descriptionHtml })} /></Suspense>
              </div>
            </div>
          </Card>
          <Card title="Fotos"><ImagesField value={form.images} onBusy={setUploading} onChange={(fn) => set((f) => ({ images: fn(f.images) }))} /></Card>
          <Card title="Preço">
            <div className="grid gap-4 sm:grid-cols-2">
              <MoneyInput label="Preço" value={form.priceCents || null} error={errors.priceCents} onChange={(v) => set({ priceCents: v ?? 0 })} />
              <MoneyInput label="Preço promocional" value={form.promoPriceCents} error={errors.promoPriceCents} hint="Deixe vazio se não houver promoção" onChange={(promoPriceCents) => set({ promoPriceCents })} />
              {form.promoPriceCents !== null && (
                <>
                  <Input label="Início da promoção" type="datetime-local" hint="Vazio começa agora" value={toLocalInput(form.promoStartsAt)} onChange={(e) => set({ promoStartsAt: fromLocalInput(e.target.value) })} />
                  <Input label="Fim da promoção" type="datetime-local" hint="Vazio não tem fim" value={toLocalInput(form.promoEndsAt)} error={errors.promoEndsAt} onChange={(e) => set({ promoEndsAt: fromLocalInput(e.target.value) })} />
                </>
              )}
            </div>
          </Card>
          <Card title="Variantes"><VariantsField options={form.options} variants={form.variants} onChange={(options, variants) => set({ options, variants })} /></Card>
          <Card title="Informações adicionais">
            <p className="-mt-2 mb-4 text-sm text-ink-2">Aparecem em blocos que abrem e fecham, como medidas, cuidados e troca.</p>
            <div className="grid gap-4">
              {form.details.map((d, i) => {
                const change = (c: Partial<typeof d>) => set((f) => ({ details: f.details.map((x, j) => (j === i ? { ...x, ...c } : x)) }))
                return (
                  <div key={i} className="grid gap-3 rounded-2xl bg-row p-4">
                    <div className="flex items-end gap-2">
                      <div className="flex-1"><Input label="Título" maxLength={40} value={d.title} error={errors[`details.${i}.title`] && 'Escreva o título'} onChange={(e) => change({ title: e.target.value })} /></div>
                      <IconButton label={`Remover ${d.title || 'bloco'}`} onClick={() => set((f) => ({ details: f.details.filter((_, j) => j !== i) }))}><Trash2 size={17} /></IconButton>
                    </div>
                    <Textarea label="Texto" value={d.body} onChange={(e) => change({ body: e.target.value })} />
                  </div>
                )
              })}
              {form.details.length < 8 && <Button variant="secondary" icon={<Plus size={17} />} className="justify-self-start" onClick={() => set((f) => ({ details: [...f.details, { title: '', body: '' }] }))}>Adicionar bloco</Button>}
            </div>
          </Card>
          <Card title="Resultado no Google">
            <div className="mb-5 rounded-2xl border border-line p-4">
              <p className="truncate font-mono text-xs text-ink-2">{store.slug}.{config?.storeRootDomain}/produto/{slug}</p>
              <p className="mt-1 truncate text-lg text-[#1A0DAB]">{seoTitle}</p>
              <p className="line-clamp-2 text-sm text-ink-2">{seoDescription}</p>
            </div>
            <div className="grid gap-4">
              <Input label="Título" maxLength={70} placeholder={seoTitle} hint={`${form.seoTitle.length} de 70`} value={form.seoTitle} onChange={(e) => set({ seoTitle: e.target.value })} />
              <Textarea label="Descrição curta" maxLength={170} placeholder={seoDescription} hint={`${form.seoDescription.length} de 170`} value={form.seoDescription} onChange={(e) => set({ seoDescription: e.target.value })} />
              <Input label="Endereço da página" value={form.slug ?? ''} placeholder={slug} error={errors.slug} hint="Mudar o endereço quebra links já enviados" onChange={(e) => set({ slug: e.target.value || undefined })} />
            </div>
          </Card>
        </div>

        <div className="grid min-w-0 gap-4 lg:sticky lg:top-24">
          <Card title="Organização">
            <div className="grid gap-4">
              <Select label="Status" value={form.status} onChange={(e) => set({ status: e.target.value as ProductStatus })}>
                <option value="draft">Rascunho</option><option value="published">Publicado</option><option value="archived">Arquivado</option>
              </Select>
              {form.status === 'archived' && <Button variant="secondary" onClick={() => submit('archived')}>Salvar como arquivado</Button>}
              <Select label="Categoria" value={form.categoryId ?? ''} error={errors.categoryId} onChange={(e) => set({ categoryId: e.target.value || null })}>
                <option value="">Sem categoria</option>
                {categories.data?.map((c) => <option key={c.id} value={c.id}>{c.parentId ? `${categories.data.find((p) => p.id === c.parentId)?.name} / ${c.name}` : c.name}</option>)}
              </Select>
              <ChipsInput label="Tags" placeholder="verão, festa" values={form.tags} onChange={(tags) => set({ tags: tags.map((t) => t.toLowerCase()) })} hint="Ajudam na busca e no teste da loja" />
              <Switch label="Destaque" description="Aparece na página inicial" checked={form.featured} onChange={(featured) => set({ featured })} />
            </div>
          </Card>
          <Card title="Prévia do card" className="hidden lg:block">
            <div className="rounded-2xl p-4" style={{ background: store.theme.colors.bg, color: store.theme.colors.ink }}>
              <div className="overflow-hidden bg-black/8" style={{ aspectRatio: store.theme.grid.ratio, borderRadius: store.theme.radius }}>
                {form.images[0] ? <img src={thumb(form.images[0].url)} alt="" className="size-full object-cover" /> : <span className="grid size-full place-items-center text-sm">Sem foto</span>}
              </div>
              <p className="mt-3 font-semibold">{form.name || 'Nome do produto'}</p>
              <Price product={form} className="text-sm" />
            </div>
          </Card>
        </div>
      </div>
    </form>
  )
}

export const ProductEditorPage = () => {
  const { id } = useParams()
  const { data, error, refetch } = useProduct(id)
  useTitle(id ? `Editar ${data?.name ?? 'produto'} | Mostrua` : 'Novo produto | Mostrua')
  if (error) return <LoadError error={error} retry={() => void refetch()} />
  if (id && !data) return <Skeleton className="h-96" />
  return <Editor key={id ?? 'novo'} product={data} />
}

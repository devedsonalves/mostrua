import { useMutation, useQueryClient } from '@tanstack/react-query'
import { EyeOff, Pencil, Plus, Tags, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { Category, CategoryInput } from '@mostrua/contracts'
import { api, fieldErrors } from '@/shared/api/client'
import { moveItem, thumb, useTitle } from '@/shared/lib/utils'
import { Button, IconButton } from '@/shared/ui/button'
import { ConfirmDialog, Dialog } from '@/shared/ui/dialog'
import { EmptyState, LoadError, Skeleton } from '@/shared/ui/feedback'
import { Input, Select, Switch, Textarea } from '@/shared/ui/form'
import { ImagePicker } from '@/shared/ui/image-picker'
import { SortableItem, SortableList } from '@/shared/ui/sortable'
import { useToast } from '@/shared/ui/toast'
import { storeKey, useAdmin, useCategories, useInvalidateCatalog, useStorePath } from '../api'
import { PageHeader } from '../layout/admin-layout'

const CategoryForm = ({ category, all, onClose }: { category: Category | null; all: Category[]; onClose: () => void }) => {
  const path = useStorePath()
  const toast = useToast()
  const invalidate = useInvalidateCatalog()
  const [form, setForm] = useState<CategoryInput>(category ?? { name: '', description: '', coverUrl: null, parentId: null, visible: true })
  const save = useMutation({
    mutationFn: () => (category ? api.put(`${path}/categories/${category.id}`, form) : api.post(`${path}/categories`, form)),
    onSuccess: async () => {
      await invalidate()
      toast.success(category ? 'Categoria salva' : 'Categoria criada')
      onClose()
    },
    onError: toast.error,
  })
  const errors = fieldErrors(save.error)
  const hasChildren = all.some((c) => c.parentId === category?.id)
  return (
    <Dialog open onClose={onClose} side="right" title={category ? 'Editar categoria' : 'Nova categoria'} footer={<><Button variant="secondary" onClick={onClose}>Cancelar</Button><Button type="submit" form="categoria" loading={save.isPending}>{category ? 'Salvar' : 'Criar categoria'}</Button></>}>
      <form id="categoria" className="grid gap-4" onSubmit={(e) => { e.preventDefault(); save.mutate() }}>
        <ImagePicker label="Capa" value={form.coverUrl} onChange={(coverUrl) => setForm((f) => ({ ...f, coverUrl }))} className="h-44" />
        <Input label="Nome" required maxLength={60} value={form.name} error={errors.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <Textarea label="Descrição" maxLength={400} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <Select label="Dentro de" value={form.parentId ?? ''} disabled={hasChildren} error={errors.parentId} hint={hasChildren ? 'Esta categoria tem subcategorias' : undefined} onChange={(e) => setForm({ ...form, parentId: e.target.value || null })}>
          <option value="">Nenhuma, é uma categoria principal</option>
          {all.filter((c) => !c.parentId && c.id !== category?.id).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <Switch label="Visível na loja" checked={form.visible} onChange={(visible) => setForm({ ...form, visible })} />
      </form>
    </Dialog>
  )
}

export const CategoriesPage = () => {
  useTitle('Categorias | Mostrua')
  const { store } = useAdmin()
  const path = useStorePath()
  const client = useQueryClient()
  const toast = useToast()
  const invalidate = useInvalidateCatalog()
  const { data, error, refetch } = useCategories()
  const [editing, setEditing] = useState<Category | 'new' | null>(null)
  const [removing, setRemoving] = useState<Category | null>(null)
  const key = storeKey(store.id, 'categories')

  const reorder = useMutation({
    mutationFn: (list: Category[]) => api.put<Category[]>(`${path}/categories/order`, { ids: list.map((c) => c.id) }),
    onMutate: async (list) => {
      await client.cancelQueries({ queryKey: key })
      const previous = client.getQueryData(key)
      client.setQueryData(key, list)
      return { previous }
    },
    onError: (e, _list, context) => {
      client.setQueryData(key, context?.previous)
      toast.error(e)
    },
    onSuccess: () => toast.success('Ordem salva'),
  })
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`${path}/categories/${id}`),
    onSuccess: async () => {
      await invalidate()
      setRemoving(null)
      toast.success('Categoria excluída')
    },
    onError: toast.error,
  })
  const parentName = (c: Category) => data?.find((p) => p.id === c.parentId)?.name

  return (
    <>
      <PageHeader title="Categorias"><Button icon={<Plus size={18} />} onClick={() => setEditing('new')}>Nova categoria</Button></PageHeader>
      {error ? <LoadError error={error} retry={() => void refetch()} /> : !data ? <Skeleton className="h-80" /> : !data.length ? (
        <EmptyState icon={<Tags />} title="Organize a sua vitrine" action={<Button onClick={() => setEditing('new')}>Nova categoria</Button>}>Com categorias, o cliente encontra o que procura em poucos toques.</EmptyState>
      ) : (
        <SortableList ids={data.map((c) => c.id)} onMove={(from, to) => reorder.mutate(moveItem(data, from, to))}>
          <p className="mb-3 text-ink-2">Arraste para mudar a ordem em que aparecem na loja.</p>
          <ul className="grid grid-cols-1 gap-2 rounded-card bg-white p-3">
            {data.map((c) => (
              <SortableItem key={c.id} id={c.id} label={c.name} className="flex items-center gap-1 rounded-2xl bg-row p-2 sm:gap-3">
                {c.coverUrl ? <img src={thumb(c.coverUrl)} alt="" className="size-14 shrink-0 rounded-xl object-cover" /> : <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-line text-ink-3"><Tags size={18} /></span>}
                <div className="ml-2 min-w-0 flex-1">
                  <p className="truncate font-semibold">{c.name}</p>
                  <p className="truncate text-sm text-ink-3">{parentName(c) && `Em ${parentName(c)}, `}{c.productCount} {c.productCount === 1 ? 'produto' : 'produtos'}</p>
                </div>
                {!c.visible && <span className="hidden items-center gap-1.5 text-sm text-ink-2 sm:flex"><EyeOff size={15} />Oculta</span>}
                <IconButton label={`Editar ${c.name}`} onClick={() => setEditing(c)}><Pencil size={18} /></IconButton>
                <IconButton label={`Excluir ${c.name}`} onClick={() => setRemoving(c)}><Trash2 size={18} /></IconButton>
              </SortableItem>
            ))}
          </ul>
        </SortableList>
      )}
      {editing && <CategoryForm category={editing === 'new' ? null : editing} all={data ?? []} onClose={() => setEditing(null)} />}
      <ConfirmDialog open={Boolean(removing)} title="Excluir esta categoria?" confirmLabel="Excluir categoria" loading={remove.isPending} onClose={() => setRemoving(null)} onConfirm={() => removing && remove.mutate(removing.id)}>
        {removing?.productCount ? `Os ${removing.productCount} produtos de “${removing.name}” continuam cadastrados, mas ficam sem categoria.` : `“${removing?.name}” não tem produtos.`}
      </ConfirmDialog>
    </>
  )
}

import { useMutation } from '@tanstack/react-query'
import { Camera } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import type { ProductDetails, ProductInput } from '@mostrua/contracts'
import { api, fieldErrors } from '@/shared/api/client'
import { Button } from '@/shared/ui/button'
import { Dialog } from '@/shared/ui/dialog'
import { Input, MoneyInput, Select, Switch } from '@/shared/ui/form'
import { useToast } from '@/shared/ui/toast'
import { useCategories, useInvalidateCatalog, useStorePath, useUpload } from '../api'

/** Foto, nome e preço: o mínimo para cadastrar um produto com o celular na mão. */
export const QuickAdd = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const path = useStorePath()
  const upload = useUpload()
  const toast = useToast()
  const invalidate = useInvalidateCatalog()
  const categories = useCategories()
  const [file, setFile] = useState<File | null>(null)
  const [form, setForm] = useState({ name: '', priceCents: null as number | null, categoryId: '', publish: true })
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file])
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])

  const save = useMutation({
    mutationFn: async () => {
      const images = file ? [{ url: await upload(file), alt: form.name }] : []
      const body: ProductInput = { name: form.name, priceCents: form.priceCents ?? 0, categoryId: form.categoryId || null, status: form.publish ? 'published' : 'draft', images }
      return api.post<ProductDetails>(`${path}/products`, body)
    },
    onSuccess: async () => {
      await invalidate()
      toast.success(form.publish ? 'Produto publicado' : 'Rascunho salvo')
      setFile(null)
      setForm({ ...form, name: '', priceCents: null })
      onClose()
    },
    onError: toast.error,
  })
  const errors = fieldErrors(save.error)
  return (
    <Dialog open={open} onClose={onClose} title="Adicionar rápido" side="bottom">
      <form onSubmit={(e) => { e.preventDefault(); save.mutate() }} className="grid gap-4">
        <label className="flex h-52 cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-field border border-dashed border-mute bg-field font-medium focus-within:outline-2">
          {preview ? <img src={preview} alt="Foto escolhida" className="size-full object-contain" /> : <><Camera size={28} />Tirar foto</>}
          <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>
        <Input label="Nome" required value={form.name} error={errors.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <MoneyInput label="Preço" value={form.priceCents} error={errors.priceCents} onChange={(priceCents) => setForm({ ...form, priceCents })} />
        <Select label="Categoria" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
          <option value="">Sem categoria</option>
          {categories.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <Switch label="Publicar agora" checked={form.publish} onChange={(publish) => setForm({ ...form, publish })} />
        <Button type="submit" loading={save.isPending}>{form.publish ? 'Publicar produto' : 'Salvar rascunho'}</Button>
      </form>
    </Dialog>
  )
}

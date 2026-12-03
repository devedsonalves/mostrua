import { ImagePlus, LoaderCircle, Trash2 } from 'lucide-react'
import { useState } from 'react'
import type { ProductImage } from '@mostrua/contracts'
import { errorMessage } from '@/shared/api/client'
import { cx, moveItem, thumb } from '@/shared/lib/utils'
import { IconButton } from '@/shared/ui/button'
import { SortableItem, SortableList } from '@/shared/ui/sortable'
import { useUpload } from '../api'

const MAX = 12
export const ImagesField = ({ value, onChange, onBusy }: { value: ProductImage[]; onChange: (update: (list: ProductImage[]) => ProductImage[]) => void; onBusy: (busy: boolean) => void }) => {
  const upload = useUpload()
  const [pending, setPending] = useState(0)
  const [errors, setErrors] = useState<string[]>([])
  const [dragging, setDragging] = useState(false)

  const add = async (files: File[]) => {
    const accepted = files.slice(0, MAX - value.length)
    setErrors(files.length > accepted.length ? [`São no máximo ${MAX} imagens por produto`] : [])
    if (!accepted.length) return
    setPending(accepted.length)
    onBusy(true)
    const results = await Promise.allSettled(accepted.map(upload))
    const urls = results.flatMap((r) => (r.status === 'fulfilled' ? [{ url: r.value, alt: '' }] : []))
    if (urls.length) onChange((list) => [...list, ...urls])
    setErrors((e) => [...e, ...results.flatMap((r) => (r.status === 'rejected' ? [errorMessage(r.reason)] : []))])
    setPending(0)
    onBusy(false)
  }

  return (
    <div>
      <SortableList grid ids={value.map((i) => i.url)} onMove={(from, to) => onChange((list) => moveItem(list, from, to))}>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {value.map((image, i) => (
            <SortableItem key={image.url} id={image.url} label={`imagem ${i + 1}`} className="relative rounded-2xl bg-row p-2" handleClassName="absolute top-3 left-3 bg-white">
              <img src={thumb(image.url)} alt="" className="aspect-square w-full rounded-xl object-cover" />
              <IconButton label={`Remover imagem ${i + 1}`} className="absolute top-3 right-3 bg-white" onClick={() => onChange((list) => list.filter((x) => x.url !== image.url))}><Trash2 size={16} /></IconButton>
              {i === 0 && <span className="absolute bottom-[60px] left-3 rounded-full bg-ink px-3 py-1 text-xs font-semibold text-white">Capa</span>}
              <input aria-label={`Descrição da imagem ${i + 1}`} placeholder="Descreva a foto" maxLength={200} value={image.alt} className="mt-2 min-h-10 w-full rounded-lg border border-line bg-white px-2 text-sm"
                onChange={(e) => onChange((list) => list.map((x) => (x.url === image.url ? { ...x, alt: e.target.value } : x)))} />
            </SortableItem>
          ))}
          {value.length + pending < MAX && (
            <li className={value.length ? '' : 'col-span-full'}>
              <label onDragOver={(e) => { e.preventDefault(); setDragging(true) }} onDragLeave={() => setDragging(false)}
                onDrop={(e) => { e.preventDefault(); setDragging(false); void add([...e.dataTransfer.files]) }}
                className={cx('flex h-full min-h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed p-4 text-center text-sm font-medium focus-within:outline-2', dragging ? 'border-ink bg-accent-soft' : 'border-mute bg-field')}>
                {pending ? <><LoaderCircle className="animate-spin" />Enviando {pending}</> : <><ImagePlus />Adicionar fotos{!value.length && <span className="font-normal text-ink-3">Arraste ou escolha. JPG, PNG ou WebP, até 10 MB</span>}</>}
                <input type="file" accept="image/*" multiple className="sr-only" disabled={pending > 0} onChange={(e) => { void add([...(e.target.files ?? [])]); e.target.value = '' }} />
              </label>
            </li>
          )}
        </ul>
      </SortableList>
      {errors.map((e) => <p key={e} role="alert" className="mt-3 text-sm font-medium text-accent-ink">{e}</p>)}
    </div>
  )
}

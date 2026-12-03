import { ImagePlus, LoaderCircle, Trash2 } from 'lucide-react'
import { useId, useState } from 'react'
import { useUpload } from '@/features/admin/api'
import { cx, thumb } from '../lib/utils'
import { IconButton } from './button'
import { useToast } from './toast'

export const ImagePicker = ({ label, value, onChange, className, contain }: {
  label: string; value: string | null; onChange: (url: string | null) => void; className?: string; contain?: boolean
}) => {
  const id = useId()
  const upload = useUpload()
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const pick = async (file?: File) => {
    if (!file) return
    setBusy(true)
    try {
      onChange(await upload(file))
    } catch (e) {
      toast.error(e)
    } finally {
      setBusy(false)
    }
  }
  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      <div className="relative">
        <label htmlFor={id} className={cx('flex h-36 cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-field border border-dashed border-mute bg-field text-sm font-medium text-ink-2 focus-within:outline-2', className)}>
          {value ? <img src={thumb(value)} alt="" className={cx('size-full', contain ? 'object-contain p-4' : 'object-cover')} /> : busy ? <LoaderCircle className="animate-spin" /> : <><ImagePlus size={22} />Escolher imagem</>}
          <input id={id} type="file" accept="image/*" className="sr-only" aria-label={label} disabled={busy} onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = '' }} />
        </label>
        {value && <IconButton label={`Remover ${label.toLowerCase()}`} className="absolute top-2 right-2 bg-white" onClick={() => onChange(null)}><Trash2 size={17} /></IconButton>}
      </div>
    </div>
  )
}

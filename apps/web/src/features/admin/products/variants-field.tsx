import { Plus, X } from 'lucide-react'
import { type KeyboardEvent, useState } from 'react'
import { type ProductOptions, type Variant, combineVariants } from '@mostrua/contracts'
import { IconButton } from '@/shared/ui/button'
import { cx } from '@/shared/lib/utils'

export const ChipsInput = ({ label, placeholder, values, onChange, hint }: { label: string; placeholder: string; values: string[]; onChange: (values: string[]) => void; hint?: string }) => {
  const [text, setText] = useState('')
  const add = () => {
    const next = text.split(',').map((s) => s.trim().slice(0, 40)).filter(Boolean)
    if (next.length) onChange([...new Set([...values, ...next])])
    setText('')
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      add()
    } else if (e.key === 'Backspace' && !text && values.length) onChange(values.slice(0, -1))
  }
  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      <div className="flex flex-wrap items-center gap-1.5 rounded-field border border-line bg-field p-1.5 focus-within:outline-2 focus-within:-outline-offset-1">
        {values.map((v) => (
          <span key={v} className="inline-flex items-center rounded-full bg-line-2 pl-3 text-sm font-medium">{v}<button type="button" aria-label={`Remover ${v}`} onClick={() => onChange(values.filter((x) => x !== v))} className="grid size-9 place-items-center"><X size={14} /></button></span>
        ))}
        <input aria-label={label} value={text} placeholder={values.length ? 'Adicionar' : placeholder} onChange={(e) => setText(e.target.value)} onKeyDown={onKey} onBlur={add} className="min-h-9 min-w-24 flex-1 bg-transparent px-2 text-base outline-none placeholder:text-ink-3 md:text-[15px]" />
      </div>
      {hint && <p className="mt-1.5 text-[13px] text-ink-3">{hint}</p>}
    </div>
  )
}

const ColorsInput = ({ values, onChange }: { values: ProductOptions['colors']; onChange: (v: ProductOptions['colors']) => void }) => {
  const [draft, setDraft] = useState({ name: '', hex: '#1B1B1B' })
  const add = () => {
    const name = draft.name.trim()
    if (!name || values.some((c) => c.name === name)) return
    onChange([...values, { ...draft, name }])
    setDraft({ ...draft, name: '' })
  }
  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium">Cores</span>
      {values.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-2">
          {values.map((c) => (
            <span key={c.name} className="inline-flex items-center gap-2 rounded-full bg-line-2 pl-2 text-sm font-medium">
              <span aria-hidden className="size-5 rounded-full border border-black/15" style={{ background: c.hex }} />{c.name}
              <button type="button" aria-label={`Remover cor ${c.name}`} onClick={() => onChange(values.filter((x) => x.name !== c.name))} className="grid size-9 place-items-center"><X size={14} /></button>
            </span>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <input type="color" aria-label="Tom da cor" value={draft.hex} onChange={(e) => setDraft({ ...draft, hex: e.target.value })} className="h-11 w-14 cursor-pointer rounded-field border border-line bg-field p-1.5" />
        <input aria-label="Nome da cor" placeholder="Nome da cor" maxLength={40} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add() } }} className="field" />
        <IconButton label="Adicionar cor" onClick={add} className="bg-line-2"><Plus size={18} /></IconButton>
      </div>
    </div>
  )
}

export const VariantsField = ({ options, variants, onChange }: { options: ProductOptions; variants: Variant[]; onChange: (options: ProductOptions, variants: Variant[]) => void }) => {
  const setOptions = (changes: Partial<ProductOptions>) => {
    const next = { ...options, ...changes }
    onChange(next, combineVariants(next, variants))
  }
  const toggle = (index: number) => onChange(options, variants.map((v, i) => (i === index ? { ...v, available: !v.available } : v)))
  const unavailable = variants.filter((v) => !v.available).length
  return (
    <div className="grid gap-5">
      <ColorsInput values={options.colors} onChange={(colors) => setOptions({ colors })} />
      <ChipsInput label="Tamanhos" placeholder="P, M, G" values={options.sizes} onChange={(sizes) => setOptions({ sizes })} />
      <ChipsInput label="Materiais" placeholder="Algodão, linho" values={options.materials} onChange={(materials) => setOptions({ materials })} />
      {variants.length > 0 && (
        <fieldset>
          <legend className="text-sm font-medium">Disponibilidade</legend>
          <p className="mb-3 text-[13px] text-ink-3">Toque para marcar como indisponível. {unavailable ? `${unavailable} de ${variants.length} indisponíveis.` : 'Todas disponíveis.'}</p>
          <div className="flex max-h-72 flex-wrap gap-2 overflow-y-auto p-0.5">
            {variants.map((v, i) => {
              const name = [v.color, v.size, v.material].filter(Boolean).join(', ')
              return <button key={name} type="button" aria-pressed={v.available} onClick={() => toggle(i)} className={cx('min-h-11 rounded-full border px-4 text-sm font-medium', v.available ? 'border-ink bg-white' : 'border-dashed border-mute bg-row text-ink-3 line-through')}>{name}</button>
            })}
          </div>
        </fieldset>
      )}
    </div>
  )
}

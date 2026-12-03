import { type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes, useEffect, useId, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { formatCents, parseCents } from '@mostrua/contracts'
import { cx } from '../lib/utils'

interface FieldProps {
  label: string
  hint?: ReactNode
  error?: string
  hideLabel?: boolean
}
const Field = ({ id, label, hint, error, hideLabel, children }: FieldProps & { id: string; children: ReactNode }) => (
  <div className="min-w-0">
    <label htmlFor={id} className={hideLabel ? 'sr-only' : 'mb-1.5 block text-sm font-medium'}>{label}</label>
    {children}
    {(error || hint) && (
      <p id={`${id}-help`} role={error ? 'alert' : undefined} className={cx('mt-1.5 text-[13px]', error ? 'font-medium text-accent-ink' : 'text-ink-3')}>
        {error || hint}
      </p>
    )}
  </div>
)
const aria = (id: string, { error, hint }: FieldProps) => ({
  id, 'aria-invalid': error ? true : undefined, 'aria-describedby': error || hint ? `${id}-help` : undefined,
})

export const Input = ({ label, hint, error, hideLabel, className, prefix, ...rest }: FieldProps & Omit<InputHTMLAttributes<HTMLInputElement>, 'prefix'> & { prefix?: string }) => {
  const id = useId()
  const input = <input {...aria(id, { label, hint, error })} className={cx('field', prefix && 'rounded-l-none', className)} {...rest} />
  return (
    <Field {...{ id, label, hint, error, hideLabel }}>
      {prefix ? (
        <div className="flex">
          <span className="inline-flex items-center rounded-l-field border border-r-0 border-line bg-line-2 px-3 text-sm text-ink-2">{prefix}</span>
          {input}
        </div>
      ) : input}
    </Field>
  )
}

export const PasswordInput = (props: FieldProps & InputHTMLAttributes<HTMLInputElement>) => {
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative">
      <Input {...props} type={visible ? 'text' : 'password'} className="pr-12" />
      <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
        className="absolute top-[26px] right-0 grid size-11 place-items-center rounded-full text-ink-3">
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  )
}

export const Textarea = ({ label, hint, error, hideLabel, className, ...rest }: FieldProps & TextareaHTMLAttributes<HTMLTextAreaElement>) => {
  const id = useId()
  return (
    <Field {...{ id, label, hint, error, hideLabel }}>
      <textarea rows={3} {...aria(id, { label, hint, error })} className={cx('field resize-y', className)} {...rest} />
    </Field>
  )
}

export const Select = ({ label, hint, error, hideLabel, className, children, ...rest }: FieldProps & SelectHTMLAttributes<HTMLSelectElement>) => {
  const id = useId()
  return (
    <Field {...{ id, label, hint, error, hideLabel }}>
      <select {...aria(id, { label, hint, error })} className={cx('field', className)} {...rest}>{children}</select>
    </Field>
  )
}

/** Guarda o texto digitado e entrega centavos; só reformata ao sair do campo. */
export const MoneyInput = ({ value, onChange, ...rest }: FieldProps & { value: number | null; onChange: (cents: number | null) => void; placeholder?: string }) => {
  const format = (v: number | null) => (v === null ? '' : formatCents(v).replace(/^R\$\s*/, ''))
  const [text, setText] = useState(format(value))
  useEffect(() => {
    setText((current) => (parseCents(current) === value ? current : format(value)))
  }, [value])
  return (
    <Input {...rest} inputMode="decimal" prefix="R$" value={text}
      onChange={(e) => { setText(e.target.value); onChange(parseCents(e.target.value)) }}
      onBlur={() => setText(format(parseCents(text)))} />
  )
}

export const Switch = ({ label, description, checked, onChange, disabled }: {
  label: string; description?: string; checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean
}) => (
  <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4">
    <span>
      <span className="block text-[15px] font-medium">{label}</span>
      {description && <span className="block text-[13px] text-ink-3">{description}</span>}
    </span>
    <input type="checkbox" role="switch" className="peer sr-only" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
    <span aria-hidden className="relative h-7 w-12 shrink-0 rounded-full bg-mute transition-colors peer-checked:bg-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink peer-disabled:opacity-50 after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-5" />
  </label>
)

export const Segmented = <T extends string | number>({ label, value, options, onChange, className }: {
  label: string; value: T; options: { value: T; label: ReactNode; count?: number }[]; onChange: (value: T) => void; className?: string
}) => (
  <div role="group" aria-label={label} className={cx('flex max-w-full gap-1 overflow-x-auto rounded-full bg-line-2 p-1', className)}>
    {options.map((o) => {
      const active = o.value === value
      return (
        <button key={o.value} type="button" aria-pressed={active} onClick={() => onChange(o.value)}
          className={cx('inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors', active ? 'bg-ink text-white' : 'text-ink-2 hover:text-ink')}>
          {o.label}
          {o.count !== undefined && (
            <span className={cx('rounded-full px-2 py-0.5 text-xs tabular-nums', active ? 'bg-accent text-ink' : 'bg-white text-ink-2')}>{o.count}</span>
          )}
        </button>
      )
    })}
  </div>
)

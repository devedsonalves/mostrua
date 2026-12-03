import { LoaderCircle } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import { cx } from '../lib/utils'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'light'
const variants: Record<Variant, string> = {
  primary: 'bg-ink text-white hover:bg-[#33302c]',
  secondary: 'border border-line bg-white text-ink hover:border-mute',
  ghost: 'text-ink-2 hover:bg-line-2 hover:text-ink',
  danger: 'bg-accent-ink text-white hover:bg-[#933f17]',
  light: 'bg-white text-ink hover:bg-shell',
}
export const buttonClass = (variant: Variant = 'primary', className?: string) =>
  cx(
    'inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full px-5 text-[15px] font-semibold whitespace-nowrap transition-colors disabled:opacity-55',
    variants[variant], className,
  )

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  loading?: boolean
  icon?: ReactNode
}
export const Button = ({ variant, loading, icon, className, children, type = 'button', disabled, ...rest }: Props) => (
  <button type={type} disabled={disabled || loading} aria-busy={loading || undefined} className={buttonClass(variant, className)} {...rest}>
    {loading ? <LoaderCircle size={18} className="animate-spin" /> : icon}
    {children}
  </button>
)
export const ButtonLink = ({ variant, icon, className, children, ...rest }: LinkProps & { variant?: Variant; icon?: ReactNode; className?: string }) => (
  <Link className={buttonClass(variant, className)} {...rest}>{icon}{children}</Link>
)

export const IconButton = ({ label, className, children, type = 'button', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) => (
  <button type={type} aria-label={label} title={label}
    className={cx('inline-grid size-11 shrink-0 place-items-center rounded-full text-ink-2 transition-colors hover:bg-line-2 hover:text-ink disabled:opacity-40', className)} {...rest}>
    {children}
  </button>
)

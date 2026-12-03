import { Cookie } from 'lucide-react'
import { type CSSProperties, useEffect, useId, useRef, useState } from 'react'
import { useAppConfig } from '@/features/admin/api'
import { consent, onOpenCookiePreferences, useConsent } from '../lib/consent'
import { cx } from '../lib/utils'
import { Dialog } from './dialog'

type Tone = 'platform' | 'store'

/** Nas lojas, o aviso usa as cores e o arredondamento do tema (variáveis --sf-*). */
const storeCard: CSSProperties = { background: 'var(--sf-bg)', color: 'var(--sf-ink)', borderRadius: 'min(var(--sf-r), 24px)' }
const storeSolid: CSSProperties = { background: 'var(--sf-ink)', color: 'var(--sf-on-ink)', borderRadius: 'var(--sf-btn-r)' }
const storeOutline: CSSProperties = { borderColor: 'currentColor', borderRadius: 'var(--sf-btn-r)' }

const btnSm = 'inline-flex min-h-10 flex-1 items-center justify-center whitespace-nowrap px-4 text-sm font-semibold transition-opacity hover:opacity-85 md:flex-none'
const btn = 'inline-flex min-h-11 flex-1 items-center justify-center whitespace-nowrap px-4 text-[15px] font-semibold transition-opacity hover:opacity-85'

/** Página da política: nas lojas em domínio próprio, fica no endereço da plataforma. */
const usePolicyUrl = (tone: Tone) => {
  const { data } = useAppConfig()
  return tone === 'store' && data?.appUrl ? `${data.appUrl}/cookies` : '/cookies'
}

export const CookieConsent = ({ tone = 'platform' }: { tone?: Tone }) => {
  const decided = useConsent()
  const [open, setOpen] = useState(false)
  const policy = usePolicyUrl(tone)
  useEffect(() => onOpenCookiePreferences(() => setOpen(true)), [])
  const store = tone === 'store'
  const banner = useRef<HTMLElement>(null)
  const visible = !decided && !open
  // Enquanto o aviso estiver aberto, a página ganha espaço no fim para nada ficar escondido atrás dele.
  useEffect(() => {
    const el = banner.current
    if (!visible || !el) return
    const body = document.body
    const before = body.style.paddingBottom
    const fit = () => { body.style.paddingBottom = `${el.offsetHeight + 24}px` }
    const observer = new ResizeObserver(fit)
    observer.observe(el)
    fit()
    return () => { observer.disconnect(); body.style.paddingBottom = before }
  }, [visible])

  return (
    <>
      {visible && (
        <section ref={banner} aria-label="Aviso de cookies" role="region"
          className={cx('fixed inset-x-3 bottom-3 z-50 flex flex-col gap-3 px-4 py-3 shadow-[0_16px_50px_-15px_rgb(0_0_0/0.35)] md:inset-x-auto md:bottom-4 md:left-1/2 md:w-[min(920px,calc(100%-32px))] md:-translate-x-1/2 md:flex-row md:items-center md:gap-5 md:py-2.5 md:pl-5',
            !store && 'rounded-[20px] bg-white text-ink ring-1 ring-line')}
          style={store ? storeCard : undefined}>
          <p className="flex min-w-0 flex-1 items-start gap-2.5 text-sm leading-snug">
            <Cookie size={18} aria-hidden className="mt-px shrink-0" />
            <span>
              <span className="opacity-85">Usamos cookies necessários e, com a sua permissão, um identificador anônimo para medir visitas nas lojas. </span>
              <a href={policy} className="font-semibold underline underline-offset-2">Saiba mais</a>
            </span>
          </p>
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" onClick={() => setOpen(true)} className="min-h-10 px-2 text-sm font-semibold underline underline-offset-4">Personalizar</button>
            <button type="button" onClick={() => consent.save(false)} className={cx(btnSm, 'border', !store && 'rounded-full border-line')} style={store ? storeOutline : undefined}>Recusar</button>
            <button type="button" onClick={() => consent.save(true)} className={cx(btnSm, !store && 'rounded-full bg-ink text-white')} style={store ? storeSolid : undefined}>Aceitar</button>
          </div>
        </section>
      )}
      <CookiePreferences open={open} onClose={() => setOpen(false)} policy={policy} />
    </>
  )
}

const CookiePreferences = ({ open, onClose, policy }: { open: boolean; onClose: () => void; policy: string }) => {
  const current = useConsent()
  const [measurement, setMeasurement] = useState(current?.measurement ?? false)
  useEffect(() => { if (open) setMeasurement(consent.get()?.measurement ?? false) }, [open])
  const save = (value: boolean) => { consent.save(value); onClose() }

  return (
    <Dialog open={open} onClose={onClose} title="Preferências de cookies" className="text-ink"
      footer={<>
        <button type="button" onClick={() => save(false)} className={cx(btn, 'flex-none rounded-full border border-line')}>Recusar opcionais</button>
        <button type="button" onClick={() => save(measurement)} className={cx(btn, 'flex-none rounded-full bg-ink text-white')}>Salvar preferências</button>
      </>}>
      <p className="text-[15px] leading-relaxed text-ink-2">
        Escolha o que pode ficar guardado neste navegador. A escolha vale para este endereço e pode ser mudada a qualquer momento.{' '}
        <a href={policy} className="font-semibold text-ink underline underline-offset-2">Política de cookies</a>
      </p>
      <ul className="mt-5 space-y-3">
        <Category title="Necessários" locked
          text="Mantêm você conectado ao painel, protegem o login com o Google, liberam lojas com senha e guardam a lista de pedido e esta escolha. Sem eles, o site não funciona." />
        <Category title="Medição de audiência" checked={measurement} onChange={setMeasurement}
          text="Um identificador aleatório que reconhece quando você volta a uma loja, para o lojista saber quantas pessoas diferentes visitaram e clicaram no WhatsApp. Não é usado para anúncios nem compartilhado com terceiros." />
      </ul>
    </Dialog>
  )
}

const Category = ({ title, text, locked, checked, onChange }: { title: string; text: string; locked?: boolean; checked?: boolean; onChange?: (v: boolean) => void }) => {
  const id = useId()
  const on = locked || checked
  return (
    <li className="rounded-2xl bg-row p-4">
      <div className="flex items-center justify-between gap-4">
        <label htmlFor={id} className="font-semibold">{title}</label>
        {locked ? (
          <span className="text-sm font-semibold text-ink-3">Sempre ativos</span>
        ) : (
          <button id={id} type="button" role="switch" aria-checked={on} onClick={() => onChange?.(!checked)}
            className={cx('relative h-7 w-12 shrink-0 rounded-full transition-colors', on ? 'bg-ok' : 'bg-mute')}>
            <span className={cx('absolute top-1 left-1 size-5 rounded-full bg-white shadow transition-transform', on && 'translate-x-5')} />
          </button>
        )}
      </div>
      <p className="mt-1.5 text-sm leading-relaxed text-ink-2">{text}</p>
    </li>
  )
}

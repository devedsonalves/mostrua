import { useState } from 'react'
import { cx, formatNumber } from '../lib/utils'

export interface Bar {
  key: string
  /** Rótulo curto do eixo; vazio esconde (dias em sequência longa). */
  tick: string
  label: string
  value: number
}

const niceMax = (max: number) => {
  if (max <= 4) return 4
  const step = 10 ** Math.floor(Math.log10(max))
  return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].map((m) => m * step).find((m) => m >= max && m % 2 === 0) ?? max
}

/** Uma série por vez: o título do cartão diz o que está sendo medido. A última barra é o período atual. */
export const BarChart = ({ bars, unit, height = 220 }: { bars: Bar[]; unit: string; height?: number }) => {
  const [active, setActive] = useState<number | null>(null)
  const max = niceMax(Math.max(...bars.map((b) => b.value)))
  const shown = active === null ? null : bars[active]
  return (
    <figure className="m-0">
      <div className="flex gap-3" aria-hidden>
        <div className="flex flex-col justify-between text-right text-xs text-ink-3 tabular-nums" style={{ height }}>
          {[max, max / 2, 0].map((v) => <span key={v} className="-my-2">{formatNumber(v)}</span>)}
        </div>
        <div className="relative min-w-0 flex-1" onMouseLeave={() => setActive(null)}>
          <div className="absolute inset-x-0 top-0 flex flex-col justify-between" style={{ height }}>{[0, 1, 2].map((i) => <span key={i} className="border-t border-line-2" />)}</div>
          <div className="relative flex items-end" style={{ height }}>
            {bars.map((b, i) => (
              <div key={b.key} className="flex h-full min-w-0 flex-1 items-end justify-center px-px" onMouseEnter={() => setActive(i)} onTouchStart={() => setActive(i)}>
                <div className={cx('w-full max-w-9 rounded-t-lg transition-colors', active === i || (active === null && i === bars.length - 1) ? 'bg-accent' : 'bg-ink')}
                  style={{ height: `${(b.value / max) * 100}%`, minHeight: b.value ? 3 : 0, width: bars.length > 15 ? '80%' : '64%' }} />
              </div>
            ))}
          </div>
          <div className="mt-2 flex text-xs text-ink-3">{bars.map((b) => <span key={b.key} className="min-w-0 flex-1 text-center whitespace-nowrap">{b.tick}</span>)}</div>
          {shown && active !== null && (
            <div className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-xl bg-night px-3 py-2 text-center text-sm whitespace-nowrap text-white"
              style={{ left: `clamp(60px, ${((active + 0.5) / bars.length) * 100}%, calc(100% - 60px))` }}>
              <span className="block font-semibold tabular-nums">{formatNumber(shown.value)} {unit}</span>
              <span className="text-xs text-white/80">{shown.label}</span>
            </div>
          )}
        </div>
      </div>
      <table className="sr-only">
        <caption>{unit} por período</caption>
        <thead><tr><th scope="col">Período</th><th scope="col">{unit}</th></tr></thead>
        <tbody>{bars.map((b) => <tr key={b.key}><th scope="row">{b.label}</th><td>{b.value}</td></tr>)}</tbody>
      </table>
    </figure>
  )
}

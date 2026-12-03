import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router'
import { openCookiePreferences } from '@/shared/lib/consent'
import { cx, useTitle } from '@/shared/lib/utils'
import { Brand } from '@/shared/ui/brand'

/**
 * Dados da empresa que aparecem nos textos legais.
 * Os valores entre colchetes precisam ser preenchidos antes de publicar.
 */
export const COMPANY = {
  brand: 'Mostrua',
  legalName: '[Razão social]',
  cnpj: '[CNPJ]',
  address: '[Endereço completo]',
  email: '[e-mail de contato]',
  dpoName: '[Nome do encarregado]',
  dpoEmail: '[e-mail do encarregado]',
  forum: '[Cidade/UF]',
  updatedAt: '3 de dezembro de 2026',
}

export interface LegalSection { id: string; title: string; body: ReactNode }

const PAGES = [
  { to: '/termos', label: 'Termos de uso' },
  { to: '/privacidade', label: 'Política de privacidade' },
  { to: '/cookies', label: 'Política de cookies' },
]

export const LegalLayout = ({ title, intro, sections, children }: { title: string; intro: ReactNode; sections: LegalSection[]; children?: ReactNode }) => {
  useTitle(`${title} | Mostrua`)
  return (
    <div className="min-h-dvh bg-white">
      <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <Link to="/" aria-label="Mostrua, início"><Brand /></Link>
        <nav aria-label="Documentos legais" className="flex flex-wrap gap-1 rounded-full bg-shell p-1 text-sm">
          {PAGES.map((p) => (
            <NavLink key={p.to} to={p.to} className={({ isActive }) => cx('rounded-full px-3.5 py-2 font-semibold transition-colors', isActive ? 'bg-ink text-white' : 'text-ink-2 hover:text-ink')}>
              {p.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-5 pt-10 pb-24 sm:px-8 lg:pt-16">
        <div className="max-w-3xl">
          <p className="text-[15px] text-ink-3">Atualizada em {COMPANY.updatedAt}</p>
          <h1 className="mt-3 text-[clamp(2.4rem,6vw,4.2rem)] leading-[1] font-bold tracking-[-0.04em]">{title}</h1>
          <div className="mt-6 text-lg leading-relaxed text-ink-2">{intro}</div>
          {children}
        </div>

        <div className="mt-14 grid gap-12 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-16">
          <nav aria-label="Nesta página" className="hidden lg:block">
            <ol className="sticky top-6 space-y-1 border-l border-line text-sm">
              {sections.map((s, i) => (
                <li key={s.id}><a href={`#${s.id}`} className="-ml-px block border-l border-transparent py-1.5 pl-4 text-ink-3 hover:border-ink hover:text-ink">{i + 1}. {s.title}</a></li>
              ))}
            </ol>
          </nav>
          <div className="max-w-3xl">
            {sections.map((s, i) => (
              <section key={s.id} id={s.id} className="scroll-mt-6 border-t border-line-2 py-8 first:border-t-0 first:pt-0">
                <h2 className="text-2xl font-bold tracking-tight">{i + 1}. {s.title}</h2>
                <div className="mt-4 space-y-4 text-[16px] leading-[1.7] text-ink-2">{s.body}</div>
              </section>
            ))}
          </div>
        </div>
      </main>

      <footer className="border-t border-line-2">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-8 text-sm text-ink-3 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>© {new Date().getFullYear()} {COMPANY.brand}. {COMPANY.legalName}, CNPJ {COMPANY.cnpj}.</p>
          <button type="button" onClick={openCookiePreferences} className="w-fit font-semibold text-ink underline underline-offset-4">Preferências de cookies</button>
        </div>
      </footer>
    </div>
  )
}

/* Pequenos blocos usados nos textos. */
export const List = ({ items }: { items: ReactNode[] }) => (
  <ul className="list-disc space-y-2 pl-5 marker:text-mute">{items.map((item, i) => <li key={i}>{item}</li>)}</ul>
)
export const Strong = ({ children }: { children: ReactNode }) => <strong className="font-semibold text-ink">{children}</strong>

import type { ReactNode } from 'react'
import { Brand } from '@/shared/ui/brand'

/** O lado escuro mostra o resultado do produto: a conversa que chega pronta para o lojista. */
export const AuthLayout = ({ children }: { children: ReactNode }) => (
  <div className="grid min-h-dvh bg-outer p-3 sm:p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)] lg:gap-5">
    <main className="flex min-h-full flex-col rounded-shell bg-shell px-5 py-6 sm:px-10 sm:py-8">
      <Brand />
      <div className="m-auto w-full max-w-md py-10">{children}</div>
    </main>
    <aside className="hidden flex-col justify-between overflow-hidden rounded-shell bg-night p-10 text-white lg:flex">
      <p className="max-w-md text-4xl leading-tight font-semibold tracking-tight">Sua loja com a sua cara. A venda continua no WhatsApp.</p>
      <div aria-hidden className="ml-auto w-full max-w-sm">
        <div className="rounded-3xl rounded-br-md bg-[#D9F2CF] p-3 text-[15px] leading-snug text-ink">
          <div className="mb-2 flex items-center gap-3 rounded-2xl bg-black/6 p-2">
            <svg viewBox="200 250 800 1100" className="h-20 w-16 rounded-xl bg-[#D8D4CB]">
              <path fill="#7A5238" d="M500 290l-22 5c5 130-15 190-55 260 35 110 40 170 15 260-40 180-95 380-135 560 190 60 405 60 594 0-40-180-95-380-135-560-25-90-20-150 15-260-40-70-60-130-55-260l-22-5c-10 110-40 170-100 170S510 400 500 290z" />
            </svg>
            <div><p className="font-semibold">Vestido Coluna</p><p className="text-sm text-ink-2">R$ 579,00</p></div>
          </div>
          <p className="px-1 pb-1">Olá! Tenho interesse em Vestido Coluna (Tabaco, tamanho M)</p>
        </div>
        <div className="mt-3 mr-10 w-fit rounded-3xl rounded-bl-md bg-white p-4 text-[15px] text-ink">Oi! Temos sim. Separo para você?</div>
      </div>
    </aside>
  </div>
)

import { useState } from 'react'
import { effectivePrice } from '@mostrua/contracts'
import { useToast } from '@/shared/ui/toast'
import { useStorefront } from '../lib/context'
import { useShelf } from '../lib/queries'
import { GridSkeleton, ProductGrid } from './product-card'

export const Quiz = () => {
  const { store, addToOrder, openOrder } = useStorefront()
  const toast = useToast()
  const { quiz, whatsapp } = store.theme
  const [answers, setAnswers] = useState<string[]>([])
  const done = answers.length >= quiz.questions.length
  const tags = [...new Set(answers.filter(Boolean))].join(',')
  const result = useShelf({ tags, pageSize: 4 }, done && Boolean(tags))
  const items = result.data?.items ?? []
  const question = quiz.questions[answers.length]
  if (!quiz.questions.length) return null
  return (
    <section className="sf-wrap">
      <div className="px-5 py-12 md:p-16" style={{ background: 'var(--sf-tint)', borderRadius: 'var(--sf-r)' }}>
        {question ? (
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="sf-h text-4xl md:text-5xl">{quiz.title}</h2>
            <p className="mt-3">{quiz.intro}</p>
            <fieldset key={answers.length} className="mt-8">
              <legend className="mx-auto mb-4 text-xl font-semibold">{question.question}</legend>
              <div className="flex flex-wrap justify-center gap-2">{question.options.map((o, i) => <button key={i} type="button" className="sf-chip" aria-pressed={false} onClick={() => setAnswers([...answers, o.tag])}>{o.label}</button>)}</div>
            </fieldset>
            <p className="mt-6 text-sm">Pergunta {answers.length + 1} de {quiz.questions.length}</p>
          </div>
        ) : (
          <div aria-live="polite">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <h2 className="sf-h text-4xl">{items.length || result.isLoading ? 'Sua seleção' : 'Nenhum produto combina com essas respostas'}</h2>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="sf-btn" data-outline onClick={() => setAnswers([])}>Refazer</button>
                {whatsapp.orderList && items.some((p) => !p.soldOut) && (
                  <button type="button" className="sf-btn" onClick={() => {
                    items.filter((p) => !p.soldOut).forEach((p) => addToOrder({ productId: p.id, slug: p.slug, name: p.name, variant: '', priceCents: effectivePrice(p), coverUrl: p.coverUrl }))
                    toast.success('Seleção adicionada à lista de pedido')
                    openOrder()
                  }}>Colocar tudo na lista</button>
                )}
              </div>
            </div>
            {result.isLoading ? <GridSkeleton /> : <ProductGrid products={items} />}
          </div>
        )}
      </div>
    </section>
  )
}

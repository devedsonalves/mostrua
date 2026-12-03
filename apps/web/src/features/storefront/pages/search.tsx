import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useDebounced, useTitle } from '@/shared/lib/utils'
import { GridSkeleton, ProductGrid } from '../components/product-card'
import { WhatsappIcon } from '../components/whatsapp-icon'
import { contactFor } from '../lib/contact'
import { useStorefront } from '../lib/context'
import { useCatalog, usePopularSearches } from '../lib/queries'

export const SearchPage = () => {
  const { store, base, track } = useStorefront()
  useTitle(`Busca | ${store.name}`)
  const [params, setParams] = useSearchParams()
  const [text, setText] = useState(params.get('q') ?? '')
  const term = useDebounced(text.trim(), 350)
  const popular = usePopularSearches()
  const query = useCatalog({ q: term }, term.length >= 2)
  const items = query.data?.pages.flatMap((p) => p.items) ?? []
  const total = query.data?.pages[0]?.total ?? 0
  const ready = term.length >= 2 && !query.isPending && !query.isPlaceholderData
  useEffect(() => setParams(term ? { q: term } : {}, { replace: true, preventScrollReset: true }), [term, setParams])
  useEffect(() => {
    // Espera a pessoa parar de digitar para registrar só o termo final.
    if (!ready || !total) return
    const timer = setTimeout(() => track({ type: 'search', term }), 1500)
    return () => clearTimeout(timer)
  }, [ready, total, term, track])
  const contact = contactFor(store, `Olá! Procurei por “${term}” na vitrine e não encontrei. Vocês têm?`)
  const suggestions = popular.data?.length ? popular.data : []

  return (
    <div className="sf-wrap pt-6">
      <h1 className="sr-only">Busca</h1>
      <label className="relative block border-b-2" style={{ borderColor: 'var(--sf-ink)' }}>
        <span className="sr-only">O que você procura?</span><Search className="absolute top-1/2 left-0 -translate-y-1/2" />
        <input type="search" autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="O que você procura?" className="w-full bg-transparent py-4 pl-10 text-2xl outline-none placeholder:text-current placeholder:opacity-70 md:text-4xl" style={{ fontFamily: 'var(--sf-heading)' }} />
      </label>
      {term.length < 2 ? (
        <section className="mt-8 grid gap-8">
          {suggestions.length > 0 && <div><h2 className="mb-3 font-semibold">Buscas populares</h2><div className="flex flex-wrap gap-2">{suggestions.map((s) => <button key={s} type="button" className="sf-chip" onClick={() => setText(s)}>{s}</button>)}</div></div>}
          {store.categories.length > 0 && <div><h2 className="mb-3 font-semibold">Categorias</h2><div className="flex flex-wrap gap-2">{store.categories.map((c) => <Link key={c.id} to={`${base}/categoria/${c.slug}`} className="sf-chip">{c.name}</Link>)}</div></div>}
        </section>
      ) : (
        <section className="mt-8">
          <p role="status" className="mb-6">{ready ? `${total} ${total === 1 ? 'resultado' : 'resultados'} para “${term}”` : 'Buscando'}</p>
          {query.isPending ? <GridSkeleton /> : items.length ? (
            <><ProductGrid products={items} />{query.hasNextPage && <div className="mt-12 text-center"><button type="button" className="sf-btn" data-outline onClick={() => void query.fetchNextPage()}>Mostrar mais</button></div>}</>
          ) : ready && (
            <div className="py-12 text-center"><p className="sf-h text-3xl md:text-4xl">Não achamos “{term}”</p><p className="mx-auto mt-3 mb-6 max-w-md">Tente uma palavra mais curta ou pergunte direto para a loja. Às vezes a peça existe e ainda não está na vitrine.</p>
              <div className="flex flex-wrap justify-center gap-3">{contact && <a href={contact.href} target="_blank" rel="noreferrer" className="sf-btn" onClick={() => track({ type: 'whatsapp_click' })}>{contact.isWhatsapp && <WhatsappIcon />}Perguntar {contact.label}</a>}<Link to={`${base}/catalogo`} className="sf-btn" data-outline>Ver catálogo</Link></div></div>
          )}
        </section>
      )}
    </div>
  )
}

import { useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router'
import { imageSet } from '@/shared/lib/utils'
import { useStorefront } from '../lib/context'

/** Mede o texto com a fonte real e ajusta para ocupar a largura toda, qualquer que seja o nome da loja. */
const Wordmark = ({ text }: { text: string }) => {
  const ref = useRef<HTMLHeadingElement>(null)
  const { fonts, preset } = useStorefront().store.theme
  useLayoutEffect(() => {
    const title = ref.current
    const box = title?.parentElement
    if (!title || !box) return
    const fit = () => {
      title.style.fontSize = '100px'
      title.style.fontSize = `${Math.min((box.clientWidth / title.offsetWidth) * 100, 420)}px`
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(box)
    document.fonts.addEventListener('loadingdone', fit)
    return () => {
      observer.disconnect()
      document.fonts.removeEventListener('loadingdone', fit)
    }
  }, [text, fonts.heading, preset])
  return <div className="w-full"><h1 ref={ref} className="sf-h inline-block leading-[0.82]! whitespace-nowrap">{text}</h1></div>
}

export const Hero = () => {
  const { store, base } = useStorefront()
  const { hero } = store.theme
  const title = hero.headline || store.name
  const cta = hero.cta && <Link to={`${base}/catalogo`} className="sf-btn">{hero.cta}</Link>
  const image = (className: string, sizes = '100vw') => hero.image && <img {...imageSet(hero.image)} sizes={sizes} alt="" fetchPriority="high" className={className} />

  if (hero.layout === 'wordmark') {
    return (
      <section className="sf-wrap overflow-hidden pt-4">
        <Wordmark text={title} />
        <div className="sf-img relative mt-4 aspect-4/5 sm:aspect-video lg:aspect-[2.2/1]">{image('size-full object-cover')}</div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-5"><p className="max-w-lg text-lg md:text-xl">{hero.subtitle}</p>{cta}</div>
      </section>
    )
  }
  if (hero.layout === 'full' && hero.image) {
    return (
      <section className="relative grid min-h-[78dvh] items-end">
        {image('absolute inset-0 size-full object-cover')}
        {/* Véu com a cor de fundo: garante leitura sobre qualquer foto. */}
        <div aria-hidden className="absolute inset-0" style={{ background: 'linear-gradient(to top, var(--sf-bg) 12%, color-mix(in srgb, var(--sf-bg) 78%, transparent) 45%, transparent)' }} />
        <div className="sf-wrap relative grid gap-5 pt-64 pb-12"><h1 className="sf-h max-w-4xl text-5xl md:text-7xl">{title}</h1><p className="max-w-lg text-lg">{hero.subtitle}</p><div>{cta}</div></div>
      </section>
    )
  }
  if (hero.layout === 'split') {
    return (
      <section className="sf-wrap grid items-center gap-8 pt-4 md:grid-cols-[1fr_1.15fr] md:gap-12">
        <div className="order-2 grid gap-5 md:order-1"><h1 className="sf-h text-[clamp(2.5rem,5.2vw,5rem)]">{title}</h1><p className="max-w-md text-lg">{hero.subtitle}</p><div>{cta}</div></div>
        {hero.image && <div className="sf-img order-1 aspect-square max-h-[70dvh] w-full md:order-2">{image('size-full object-cover', '(min-width: 768px) 55vw, 100vw')}</div>}
      </section>
    )
  }
  return (
    <section className="sf-wrap pt-10 text-center md:pt-16">
      <h1 className="sf-h mx-auto max-w-4xl text-[clamp(2.6rem,6.4vw,5.6rem)]">{title}</h1>
      <p className="mx-auto mt-5 max-w-xl text-lg">{hero.subtitle}</p>
      <div className="mt-7">{cta}</div>
      {hero.image && <div className="sf-img mx-auto mt-10 aspect-4/3 w-full max-w-4xl md:aspect-[2/1]" style={{ borderRadius: 'min(50vw, 480px) min(50vw, 480px) var(--sf-r) var(--sf-r)' }}>{image('size-full object-cover', '(min-width: 900px) 900px, 100vw')}</div>}
    </section>
  )
}

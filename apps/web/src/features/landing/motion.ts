import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import type { RefObject } from 'react'

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText)

/**
 * Animações da landing. Os alvos são marcados com `data-a` no JSX.
 * Tudo fica dentro de `prefers-reduced-motion: no-preference`: sem isso, a página aparece pronta e parada.
 */
export const useLandingMotion = (root: RefObject<HTMLElement | null>) => {
  useGSAP(() => {
    const q = gsap.utils.selector(root)
    const one = (name: string) => q(`[data-a="${name}"]`)[0]
    const mm = gsap.matchMedia()

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      /* ---- Hero: a vitrine acende, depois o texto sobe ---- */
      const title = SplitText.create(one('hero-title')!, { type: 'words', mask: 'words' })
      const intro = gsap.timeline({ defaults: { ease: 'power3.out' } })
      intro
        .fromTo(one('hero-photo')!, { scale: 1.14, filter: 'brightness(0.15) saturate(1.05)' }, {
          scale: 1, duration: 2.2, ease: 'power2.out',
          // Lâmpada que pisca antes de firmar.
          keyframes: { filter: ['brightness(0.15) saturate(1.05)', 'brightness(0.75) saturate(1.05)', 'brightness(0.35) saturate(1.05)', 'brightness(1) saturate(1.05)'] },
        })
        .from(q('[data-a="hero-step"]'), { scale: 0, opacity: 0, stagger: 0.12, duration: 0.5, ease: 'back.out(2)' }, 0.3)
        .from(q('[data-a="hero-step-line"]'), { scaleY: 0, transformOrigin: 'top', stagger: 0.12, duration: 0.5 }, 0.45)
        .from(one('hero-eyebrow')!, { y: 16, opacity: 0, duration: 0.6 }, 0.35)
        .from(title.words, { yPercent: 110, duration: 0.9, stagger: 0.07 }, 0.45)
        .from(q('[data-a="hero-fade"]'), { y: 24, opacity: 0, duration: 0.7, stagger: 0.12 }, 0.95)
        .from(one('hero-card')!, { xPercent: 105, duration: 0.9, ease: 'power4.out' }, 1.1)
        .from(one('hero-bubble')!, { y: 40, scale: 0.85, opacity: 0, rotate: -4, duration: 0.7, ease: 'back.out(1.8)' }, 1.5)

      // A foto desce mais devagar que a página.
      gsap.to(one('hero-photo')!, {
        yPercent: 12, ease: 'none',
        scrollTrigger: { trigger: one('hero')!, start: 'top top', end: 'bottom top', scrub: true },
      })
      gsap.to(one('hero-bubble')!, {
        y: -80, ease: 'none',
        scrollTrigger: { trigger: one('hero')!, start: 'top top', end: 'bottom top', scrub: true },
      })

      /* ---- Faixas: correm sozinhas e aceleram com a rolagem ---- */
      const loops = q('[data-a="marquee"]').map((el) => {
        const reverse = el.dataset.reverse === 'true'
        return gsap.fromTo(el, { xPercent: reverse ? -50 : 0 }, { xPercent: reverse ? 0 : -50, duration: reverse ? 46 : 38, ease: 'none', repeat: -1 })
      })
      ScrollTrigger.create({
        trigger: one('tapes')!, start: 'top bottom', end: 'bottom top',
        onUpdate: (self) => {
          const boost = 1 + Math.min(Math.abs(self.getVelocity()) / 250, 6)
          loops.forEach((loop) => {
            gsap.to(loop, { timeScale: boost, duration: 0.15, overwrite: true })
            gsap.to(loop, { timeScale: 1, duration: 1.2, delay: 0.15, ease: 'power2.out' })
          })
        },
      })
      gsap.from(q('[data-a="tape"]'), {
        scaleX: 0, stagger: 0.15, duration: 1.1, ease: 'power3.inOut',
        scrollTrigger: { trigger: one('tapes')!, start: 'top 95%' },
      })

      /* ---- Segmentos ---- */
      gsap.from(q('[data-a="segment"]'), {
        y: 20, opacity: 0, stagger: 0.04, duration: 0.5, ease: 'power2.out',
        scrollTrigger: { trigger: one('segments')!, start: 'top 90%' },
      })

      /* ---- Sem carrinho / Sem checkout: as linhas se encontram, o cartão gira até o lugar ---- */
      const conv = { trigger: one('conversation')!, start: 'top 85%', end: 'center 45%', scrub: 0.8 }
      gsap.from(one('conv-line-1')!, { xPercent: -30, opacity: 0, ease: 'none', scrollTrigger: conv })
      gsap.from(one('conv-line-2')!, { xPercent: 30, opacity: 0, ease: 'none', scrollTrigger: conv })
      gsap.from(one('conv-card')!, { y: 140, rotate: 14, ease: 'none', scrollTrigger: conv })
      gsap.from(one('conv-message')!, {
        y: 30, scale: 0.8, opacity: 0, rotate: 8, duration: 0.7, ease: 'back.out(2)',
        scrollTrigger: { trigger: one('conv-card')!, start: 'center 60%' },
      })

      /* ---- Etapas ---- */
      gsap.from(q('[data-a="step"]'), {
        y: 60, opacity: 0, stagger: 0.1, duration: 0.8, ease: 'power3.out',
        scrollTrigger: { trigger: one('steps')!, start: 'top 75%' },
      })

      /* ---- Recursos: cada cartão entra com o próprio detalhe ---- */
      ScrollTrigger.batch(q('[data-a="tile"]'), {
        start: 'top 88%', once: true,
        onEnter: (els) => gsap.from(els, { y: 50, opacity: 0, stagger: 0.1, duration: 0.8, ease: 'power3.out' }),
      })
      gsap.from(q('[data-a="bar"]'), {
        scaleY: 0, transformOrigin: 'bottom', stagger: 0.06, duration: 0.7, ease: 'back.out(1.6)',
        scrollTrigger: { trigger: one('bars')!, start: 'top 85%' },
      })
      gsap.from(q('[data-a="preset"]'), {
        y: 30, rotate: (i: number) => (i - 1.5) * 6, opacity: 0, stagger: 0.08, duration: 0.7, ease: 'back.out(1.5)',
        scrollTrigger: { trigger: q('[data-a="preset"]')[0], start: 'top 88%' },
      })
      gsap.from(q('[data-a="order-item"]'), {
        x: 30, opacity: 0, stagger: 0.12, duration: 0.6, ease: 'power3.out',
        scrollTrigger: { trigger: q('[data-a="order-item"]')[0], start: 'top 88%' },
      })

      /* ---- Fechamento ---- */
      const closing = SplitText.create(one('closing-title')!, { type: 'words', mask: 'words' })
      gsap.from(closing.words, {
        yPercent: 110, stagger: 0.06, duration: 0.9, ease: 'power3.out',
        scrollTrigger: { trigger: one('closing-title')!, start: 'top 85%' },
      })
    })
  }, { scope: root })
}

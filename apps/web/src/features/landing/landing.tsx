import { ArrowDown, ArrowUpRight, Camera, Check, LayoutDashboard, Scissors, type LucideIcon, Store, Globe, Link2, Palette, ShoppingBag } from 'lucide-react'
import gsap from 'gsap'
import { type FormEvent, type ReactNode, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { slugify } from '@mostrua/contracts'
import { useAppConfig, useSession } from '@/features/admin/api'
import { WhatsappIcon } from '@/features/storefront/components/whatsapp-icon'
import { openCookiePreferences } from '@/shared/lib/consent'
import { cx, useTitle } from '@/shared/lib/utils'
import { Brand } from '@/shared/ui/brand'
import heroImage from '@/assets/hero-vitrine.webp'
import '@fontsource-variable/archivo/wdth.css'
import '@fontsource-variable/dm-sans'
import '@fontsource-variable/fraunces'
import '@fontsource-variable/manrope'
import arara from '@/assets/landing/arara.webp'
import camiseta from '@/assets/landing/camiseta.webp'
import jaqueta from '@/assets/landing/jaqueta.webp'
import tricos from '@/assets/landing/tricos.webp'
import vestido from '@/assets/landing/vestido.webp'
import './landing.css'
import { useLandingMotion } from './motion'

const SEGMENTS = ['Moda', 'Móveis e decoração', 'Cosméticos', 'Calçados', 'Acessórios', 'Eletrônicos', 'Papelaria', 'Joias', 'Artesanato']

export const LandingPage = () => {
  useTitle('Mostrua: vitrine digital com venda pelo WhatsApp')
  const { data: user } = useSession()
  const primary: Primary = user ? { to: '/painel', label: 'Ir para o painel', Icon: LayoutDashboard } : { to: '/cadastro', label: 'Criar minha loja', Icon: Store }
  const root = useRef<HTMLDivElement>(null)
  useLandingMotion(root)

  return (
    <div ref={root} className="min-h-dvh overflow-x-clip bg-white pb-2.5 sm:pb-4">
      <Hero primary={primary} loggedIn={!!user} />
      <OpeningTapes />
      <Segments />
      <Conversation />
      <Steps />
      <Features />
      <OpenStore loggedIn={!!user} />
      <Closing />
    </div>
  )
}

type Primary = { to: string; label: string; Icon: LucideIcon }

/* ---------- Hero: a vitrine vista da janela, como o cliente vê no trajeto ---------- */

const HERO_STEPS = ['Cadastre os produtos', 'Personalize a vitrine', 'Compartilhe o link']

const Hero = ({ primary, loggedIn }: { primary: Primary; loggedIn: boolean }) => (
  <header className="bg-white p-2.5 sm:p-4">
    <nav className="flex items-center justify-between gap-4 px-3 pt-2 pb-4 sm:px-6 sm:pb-5">
      <Link to="/" aria-label="Mostrua, início"><Brand /></Link>
      <ul className="hidden items-center gap-8 text-[15px] text-ink-2 md:flex">
        {[['#como-funciona', 'Como funciona'], ['#recursos', 'Recursos']].map(([href, label]) => (
          <li key={href}><a href={href} className="transition-colors hover:text-ink">{label}</a></li>
        ))}
      </ul>
      <div className="flex items-center gap-1">
        {!loggedIn && <Link to="/entrar" className="hidden min-h-11 items-center rounded-full px-4 text-[15px] font-semibold text-ink-2 hover:text-ink sm:inline-flex">Entrar</Link>}
        <Link to={primary.to} className="group inline-flex min-h-11 items-center gap-2.5 rounded-full bg-ink py-1 pr-1 pl-5 text-[15px] font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#33302c]">
          {primary.label}
          <span aria-hidden className="grid size-9 place-items-center rounded-full bg-white text-ink transition-transform duration-300 group-hover:rotate-[-8deg] group-hover:scale-105">
            <primary.Icon size={17} strokeWidth={2.2} />
          </span>
        </Link>
      </div>
    </nav>

    <div data-a="hero" className="relative isolate flex min-h-[640px] overflow-hidden rounded-[26px] bg-[#14110f] lg:min-h-[680px]">
      <img data-a="hero-photo" src={heroImage} alt="" width={1198} height={567} fetchPriority="high"
        className="landing-photo absolute inset-0 -z-10 size-full object-cover object-[58%_60%]" />
      <div aria-hidden className="landing-wash absolute inset-0 -z-10" />

      <ol aria-label="Como começar" className="absolute top-14 left-5 hidden flex-col items-center sm:flex lg:top-20 lg:left-8">
        {HERO_STEPS.map((s, i) => (
          <li key={s} className="flex flex-col items-center">
            {i > 0 && <span data-a="hero-step-line" aria-hidden className="h-16 w-px bg-white/30" />}
            <span data-a="hero-step" title={s} className={cx('grid size-9 place-items-center rounded-full text-[13px] font-semibold',
              i === 0 ? 'bg-white text-ink shadow-sm' : 'border border-white/35 text-white/70')}>
              {i + 1}<span className="sr-only">: {s}</span>
            </span>
          </li>
        ))}
      </ol>

      <div className="relative w-full px-6 pt-12 pb-44 sm:pl-24 lg:pt-20 lg:pl-28">
        <p data-a="hero-eyebrow" className="text-[15px] font-medium text-white/70">Vitrine digital para quem vende pelo WhatsApp</p>
        <h1 data-a="hero-title" className="mt-4 max-w-[12ch] text-[clamp(2.9rem,6.2vw,5.2rem)] leading-[0.98] font-bold tracking-[-0.045em] text-white">
          Sua vitrine acesa a noite toda.
        </h1>
        <p data-a="hero-fade" className="mt-6 max-w-sm text-lg leading-relaxed text-white/75">
          A loja física fecha, a digital continua. O cliente abre o link, escolhe o produto e chama você no WhatsApp com a mensagem pronta.
        </p>
        <div data-a="hero-fade" className="mt-9 flex items-center gap-3">
          <Link to={primary.to} className="group inline-flex min-h-13 items-center gap-3 rounded-full bg-accent-ink py-1.5 pr-1.5 pl-6 text-base font-semibold text-white shadow-[0_12px_30px_-12px_rgb(180_80_31/0.8)] transition-colors hover:bg-[#933f17]">
            {primary.label}
            <span aria-hidden className="grid size-10 place-items-center rounded-full bg-white text-ink transition-transform duration-300 group-hover:rotate-[-8deg] group-hover:scale-105">
              <primary.Icon size={19} strokeWidth={2.2} />
            </span>
          </Link>
          <a href="#como-funciona" aria-label="Ver como funciona" title="Ver como funciona"
            className="grid size-13 place-items-center rounded-full bg-white text-ink shadow-sm transition-transform hover:scale-105">
            <ArrowDown size={20} />
          </a>
        </div>
      </div>

      <ChatBubble data-a="hero-bubble" className="absolute top-[8%] right-[5%] hidden w-72 md:block lg:top-[7%] lg:right-[22%]" />

      {/* Recorte no canto, como uma etiqueta presa à vitrine. */}
      <div data-a="hero-card" className="absolute -right-px -bottom-px w-[min(100%,410px)] rounded-tl-[26px] bg-white pt-3 pl-3 sm:pt-4 sm:pl-4">
        <span aria-hidden className="landing-notch absolute -top-[26px] right-0" />
        <span aria-hidden className="landing-notch absolute bottom-0 -left-[26px]" />
        <a href="#recursos" className="group flex items-center gap-4 rounded-[22px] bg-shell p-4 transition-colors hover:bg-line-2">
          <span aria-hidden className="flex shrink-0 -space-x-3">
            {[vestido, jaqueta, tricos].map((src) => (
              <img key={src} src={src} alt="" width={48} height={48} loading="lazy" className="size-12 rounded-full object-cover ring-3 ring-shell" />
            ))}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">Publicou, está na vitrine</span>
            <span className="block text-sm leading-snug text-ink-3">Cada peça nova aparece no link da loja na hora</span>
          </span>
          <ArrowUpRight size={20} className="shrink-0 transition-transform group-hover:rotate-45" />
        </a>
      </div>
    </div>
  </header>
)

const ChatBubble = ({ className, ...rest }: { className?: string; 'data-a'?: string }) => (
  <div {...rest} aria-hidden className={cx('rounded-3xl rounded-bl-md bg-[#D9F2CF] p-2.5 text-[14px] leading-snug text-ink shadow-[0_24px_50px_-20px_rgb(60_30_10/0.55)]', className)}>
    <div className="mb-2 flex items-center gap-2.5 rounded-2xl bg-black/6 p-1.5">
      <img src={vestido} alt="" width={44} height={56} className="h-14 w-11 rounded-xl object-cover" />
      <div><p className="font-semibold">Vestido Folha</p><p className="text-xs text-ink-2">R$ 579,00</p></div>
    </div>
    <p className="px-1">Olá! Tenho interesse em Vestido Folha (Verde, tamanho M)</p>
    <p className="mt-1 px-1 text-right text-[11px] text-ink-3">23:14</p>
  </div>
)

/* ---------- Faixas cruzadas de inauguração ---------- */

const TAPE_A = ['Inauguração', 'Vitrine aberta', 'Loja nova no ar', 'Compre pelo WhatsApp', 'Sem taxa por venda']
const TAPE_B = ['Grande abertura', 'Novidades toda semana', 'Peça pelo link', 'Atendimento no WhatsApp', 'Entre e confira']

const Tape = ({ words, className, reverse }: { words: string[]; className: string; reverse?: boolean }) => (
  <div data-a="tape" className={cx('landing-tape absolute top-1/2 -left-[10%] w-[120%] overflow-hidden py-3 sm:py-4', className)}>
    <div data-a="marquee" data-reverse={reverse ? 'true' : undefined} className="flex w-max">
      {[0, 1].map((copy) => (
        <ul key={copy} className="flex shrink-0 items-center">
          {[...words, ...words].map((w, i) => (
            <li key={i} className="flex items-center gap-6 pr-6 text-[clamp(1.05rem,2.2vw,1.6rem)] font-extrabold tracking-[-0.01em] whitespace-nowrap sm:gap-8 sm:pr-8">
              {w}
              <svg viewBox="0 0 24 24" className="size-4 shrink-0 sm:size-5" fill="currentColor" aria-hidden><path d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z" /></svg>
            </li>
          ))}
        </ul>
      ))}
    </div>
  </div>
)

/** Decorativas: o mesmo convite da página, no clima de loja recém-aberta. */
const OpeningTapes = () => (
  <div data-a="tapes" aria-hidden className="relative h-[190px] overflow-hidden sm:h-[200px]">
    <Tape words={TAPE_B} reverse className="-translate-y-1/2 rotate-[9deg] bg-ink sm:rotate-[3deg] text-white" />
    <Tape words={TAPE_A} className="-translate-y-1/2 -rotate-[9deg] bg-accent-ink sm:-rotate-[3.5deg] text-white shadow-[0_10px_30px_-12px_rgb(120_50_15/0.6)]" />
  </div>
)

/* ---------- Faixa de segmentos ---------- */

const Segments = () => (
  <section data-a="segments" aria-label="Para quem é" className="mx-2.5 flex flex-col gap-4 rounded-shell bg-shell sm:mx-4 px-5 py-6 sm:mt-4 sm:px-8 md:flex-row md:items-center">
    <p className="shrink-0 text-[15px] font-semibold text-ink-2">Para quem vende pelo WhatsApp</p>
    <ul className="flex flex-wrap gap-2">
      {SEGMENTS.map((s) => <li key={s} data-a="segment" className="rounded-full bg-white px-4 py-2 text-[15px] text-ink-2">{s}</li>)}
    </ul>
  </section>
)

/* ---------- A ideia central: o pedido vira conversa ---------- */

const Conversation = () => (
  <section data-a="conversation" className="overflow-hidden bg-white px-5 py-16 sm:px-8 lg:py-24">
    <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-16">
      <div>
        <h2 className="text-[clamp(2.6rem,8vw,6.6rem)] leading-[0.92] font-bold tracking-[-0.05em]">
          <span data-a="conv-line-1" className="block text-[#C9C5BD]">Sem carrinho.</span>
          <span data-a="conv-line-2" className="block">Sem checkout.</span>
        </h2>
        <p className="mt-8 max-w-md text-lg leading-relaxed text-ink-2">
          O cliente escolhe cor e tamanho, toca no botão e a conversa abre com produto, variação e link já escritos. Você responde do jeito que sempre respondeu.
        </p>
      </div>

      <div className="relative mx-auto w-[290px] pb-28 sm:w-[330px]">
        <article data-a="conv-card" aria-hidden className="w-[260px] -rotate-3 rounded-[26px] bg-[#EDEBE6] p-3 shadow-[0_30px_60px_-24px_rgb(22_20_18/0.45)]">
          <img src={vestido} alt="" width={800} height={1067} loading="lazy" className="block aspect-[4/5] w-full rounded-[18px] object-cover" />
          <div className="px-1.5 pt-3">
            <p className="font-semibold">Vestido Folha</p>
            <p className="text-sm text-ink-2">R$ 579,00 ou 6x de R$ 96,50</p>
            <div className="mt-3 flex gap-1.5">
              {['P', 'M', 'G'].map((s) => <span key={s} className={cx('grid size-8 place-items-center rounded-full text-xs font-semibold', s === 'M' ? 'bg-ink text-white' : 'bg-white')}>{s}</span>)}
              <span className="ml-auto size-8 rounded-full ring-2 ring-ink ring-offset-2 ring-offset-[#EDEBE6]" style={{ background: '#1F5E3F' }} />
            </div>
            <p className="mt-3 flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#1F8F4E] text-sm font-semibold text-white"><WhatsappIcon size={17} />Comprar pelo WhatsApp</p>
          </div>
        </article>
        <figure data-a="conv-message" className="absolute right-0 bottom-0 w-[250px] rotate-2 rounded-3xl rounded-tr-md bg-[#D9F2CF] p-4 shadow-xl">
          <figcaption className="text-[12px] font-semibold text-ink-3">Mensagem que chega para você</figcaption>
          <p className="mt-1.5 text-[14px] leading-snug">Olá! Tenho interesse em Vestido Folha (Verde, tamanho M) — <span className="font-mono text-[12px] break-all text-ink-2">verso.mostrua.app/produto/vestido-folha</span></p>
        </figure>
      </div>
    </div>
  </section>
)

/* ---------- Como funciona: o onboarding real, em quatro etapas ---------- */

const STEPS = [
  { title: 'Crie sua conta', text: 'Com e-mail ou com o Google. Não pedimos cartão.' },
  { title: 'Cadastre a loja', text: 'Nome, logo e endereço da vitrine. Depois, os produtos com fotos, preços e variações.' },
  { title: 'Escolha o estilo', text: 'Comece por um tema pronto e ajuste cores, fontes e seções vendo a prévia no celular.' },
  { title: 'Conecte o WhatsApp', text: 'Informe o número, revise a mensagem modelo e compartilhe o link onde quiser.' },
]

const Steps = () => {
  const [active, setActive] = useState(2)
  return (
    <section id="como-funciona" data-a="steps" className="mx-2.5 scroll-mt-4 rounded-shell bg-shell px-5 py-16 sm:mx-4 sm:px-8 lg:py-24">
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
          <h2 className="max-w-xl text-4xl leading-[1.05] font-bold tracking-[-0.035em] sm:text-5xl">Da conta criada ao link compartilhado em uma tarde.</h2>
          <p className="max-w-sm text-ink-2">Sem tema para instalar, sem plugin, sem integração de pagamento.</p>
        </div>
        <ol className="mt-12 flex flex-col gap-3 lg:h-[300px] lg:flex-row">
          {STEPS.map((s, i) => {
            const on = i === active
            return (
              <li key={s.title} data-a="step" className={cx('transition-[flex-grow] duration-500 ease-out lg:basis-0', on ? 'lg:grow-[1.9]' : 'lg:grow')}>
                <button type="button" onClick={() => setActive(i)} onMouseEnter={() => setActive(i)} aria-expanded={on}
                  className={cx('flex h-full w-full flex-col rounded-card p-6 text-left transition-colors',
                    on ? 'bg-ink text-white' : 'bg-white text-ink hover:bg-white/70')}>
                  <span className={cx('grid size-10 place-items-center rounded-full text-[15px] font-bold', on ? 'bg-accent text-white' : 'bg-shell')}>{i + 1}</span>
                  <span className="mt-auto block pt-10 text-xl font-bold tracking-tight">{s.title}</span>
                  <span className={cx('mt-2 block max-w-xs text-[15px] leading-relaxed', on ? 'text-white/70' : 'text-ink-3 lg:hidden')}>{s.text}</span>
                </button>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}

/* ---------- Recursos em grade irregular ---------- */

const ORDER = [
  { name: 'Jaqueta Bomber Caramelo', price: 'R$ 389', src: jaqueta },
  { name: 'Tricô Canelado', price: 'R$ 259', src: tricos },
  { name: 'Camiseta Básica', price: 'R$ 89', src: camiseta },
]

const PRESETS = [
  { name: 'Editorial', bg: '#EDEBE6', ink: '#0E0E0E', font: "'Archivo Variable'", r: 0 },
  { name: 'Suave', bg: '#DDE0D2', ink: '#4A5135', font: "'Manrope Variable'", r: 18 },
  { name: 'Clássico', bg: '#FBF6EF', ink: '#2E1F17', font: "'Fraunces Variable'", r: 12 },
  { name: 'Noir', bg: '#161412', ink: '#F3F2EF', font: "'DM Sans Variable'", r: 8 },
]

const Features = () => (
  <section id="recursos" className="scroll-mt-4 bg-white px-5 py-16 sm:px-8 lg:py-24">
    <div className="mx-auto max-w-6xl">
      <h2 className="max-w-2xl text-4xl leading-[1.05] font-bold tracking-[-0.035em] sm:text-5xl">Tudo o que a vitrine precisa. Nada que você não vá usar.</h2>
      <div className="mt-12 grid gap-3 md:grid-cols-2 lg:grid-cols-4">
        <Tile className="lg:col-span-2" icon={<Palette size={18} />} title="Personalizar com prévia ao vivo" text="Logo, cores com alerta de contraste, fontes, banner e ordem das seções. A loja só muda quando você publica.">
          <div className="mt-6 grid grid-cols-4 gap-2">
            {PRESETS.map((p) => (
              <div key={p.name} data-a="preset" className="flex aspect-[3/4] flex-col justify-between p-3" style={{ background: p.bg, color: p.ink, borderRadius: Math.max(p.r, 6) }}>
                <span className="text-3xl leading-none" style={{ fontFamily: p.font, fontWeight: p.name === 'Editorial' ? 800 : 500 }}>Aa</span>
                <span className="text-[12px] font-semibold">{p.name}</span>
              </div>
            ))}
          </div>
        </Tile>

        <Tile tone="bg-accent-soft" icon={<ArrowUpRight size={18} />} title="Visitas e cliques" text="Veja de onde vem cada visita e quais produtos fazem o cliente chamar você.">
          <div data-a="bars" aria-hidden className="mt-6 flex h-24 items-end gap-2">
            {[30, 45, 38, 62, 54, 80, 100].map((h, i) => <span key={i} data-a="bar" className={cx('flex-1 rounded-full', i === 6 ? 'bg-accent' : 'bg-white')} style={{ height: `${h}%` }} />)}
          </div>
        </Tile>

        <Tile tone="bg-night text-white" className="lg:row-span-2" dark icon={<ShoppingBag size={18} />} title="Lista de pedido" text="O cliente junta vários produtos e envia tudo numa mensagem só.">
          <ul aria-hidden className="mt-6 space-y-2">
            {ORDER.map((p) => (
              <li key={p.name} data-a="order-item" className="flex items-center gap-3 rounded-2xl bg-white/8 p-2">
                <img src={p.src} alt="" width={44} height={44} loading="lazy" className="size-11 rounded-xl object-cover" />
                <span className="flex-1 text-sm">{p.name}</span>
                <span className="pr-1 text-sm text-white/60">{p.price}</span>
              </li>
            ))}
          </ul>
          <p aria-hidden className="mt-4 flex min-h-11 items-center justify-center gap-2 rounded-full bg-white text-sm font-semibold text-ink"><WhatsappIcon size={16} />Enviar pedido</p>
        </Tile>

        <Tile icon={<Globe size={18} />} title="Domínio próprio" text="Use o endereço da sua marca. Mostramos os registros DNS e avisamos quando estiver tudo certo.">
          <p className="mt-6 flex items-center gap-2 rounded-field bg-row px-3 py-2.5 font-mono text-[13px]"><span className="size-2 rounded-full bg-ok" />loja.suamarca.com.br</p>
        </Tile>
        <Tile icon={<Link2 size={18} />} title="Prévia bonita no link" text="Título, descrição e imagem aparecem quando o link é colado no WhatsApp ou no Instagram.">
          <div aria-hidden className="mt-6 flex overflow-hidden rounded-2xl bg-row">
            <img src={arara} alt="" width={80} height={80} loading="lazy" className="w-20 shrink-0 object-cover" />
            <div className="min-w-0 p-3"><p className="truncate text-sm font-semibold">Camisas de linho | VERSO</p><p className="truncate text-xs text-ink-3">verso.com.br</p></div>
          </div>
        </Tile>
        <Tile icon={<Camera size={18} />} title="Cadastro pelo celular" text="Tire a foto, dê nome e preço. O produto entra na vitrine antes do cliente perguntar." />
      </div>
    </div>
  </section>
)

interface TileProps { icon: ReactNode; title: string; text: string; className?: string; tone?: string; dark?: boolean; children?: ReactNode }
const Tile = ({ icon, title, text, className, tone = 'bg-shell', dark, children }: TileProps) => (
  <article data-a="tile" className={cx('flex flex-col rounded-card p-6', tone, className)}>
    <span className={cx('grid size-10 place-items-center rounded-full', dark ? 'bg-white/10' : 'bg-white')}>{icon}</span>
    <h3 className="mt-5 text-lg font-bold tracking-tight">{title}</h3>
    <p className={cx('mt-1.5 text-[15px] leading-relaxed', dark ? 'text-white/65' : 'text-ink-2')}>{text}</p>
    {children && <div className="mt-auto">{children}</div>}
  </article>
)

/* ---------- Fechamento ---------- */

const OpenStore = ({ loggedIn }: { loggedIn: boolean }) => {
  const navigate = useNavigate()
  const domain = useAppConfig().data?.storeRootDomain ?? 'mostrua.app'
  const [name, setName] = useState('')
  const [cutting, setCutting] = useState(false)
  const ribbon = useRef<HTMLDivElement>(null)
  const slug = slugify(name)

  const open = (e: FormEvent) => {
    e.preventDefault()
    const params = new URLSearchParams(loggedIn ? { nova: '' } : {})
    if (name.trim()) params.set('loja', name.trim())
    const go = () => navigate(`/cadastro?${params}`.replace(/\?$/, ''))
    const halves = ribbon.current?.querySelectorAll('[data-half]')
    if (!halves?.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return go()
    // Corta a fita: as duas metades caem para os lados antes de seguir para o cadastro.
    setCutting(true)
    gsap.timeline({ onComplete: go })
      .to(halves, { x: (i: number) => (i === 0 ? -60 : 60), rotate: (i: number) => (i === 0 ? -14 : 14), y: 40, opacity: 0, duration: 0.6, ease: 'power2.in' })
  }

  return (
    <section data-a="cta" aria-labelledby="cta-title" className="relative mx-2.5 mt-2.5 overflow-hidden rounded-shell bg-accent-ink px-5 py-16 text-white sm:mx-4 sm:mt-4 sm:px-8 lg:py-24">
      <div aria-hidden className="landing-cta-glow pointer-events-none absolute inset-0" />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:gap-16">
        <div>
          <h2 id="cta-title" data-a="closing-title" className="text-[clamp(2.6rem,6.5vw,5.4rem)] leading-[0.96] font-bold tracking-[-0.045em]">Corte a fita da sua vitrine.</h2>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-white/80">
            Dê um nome para a loja e veja o endereço que você vai mandar para os clientes. O resto a gente monta com você em quatro passos.
          </p>
          <ul className="mt-8 flex flex-wrap gap-2">
            {['Plano gratuito para começar', 'Sem cartão de crédito', 'Publique quando quiser'].map((t) => (
              <li key={t} className="flex items-center gap-2 rounded-full bg-white/12 py-2 pr-4 pl-2.5 text-[15px]">
                <span className="grid size-5 place-items-center rounded-full bg-white text-accent-ink"><Check size={13} strokeWidth={3} /></span>{t}
              </li>
            ))}
          </ul>
        </div>

        <form data-a="cta-card" onSubmit={open} className="relative rounded-[28px] bg-white p-6 text-ink shadow-[0_40px_80px_-30px_rgb(60_20_5/0.7)] sm:p-8">
          <label htmlFor="cta-store" className="text-[15px] font-semibold">Nome da sua loja</label>
          <input id="cta-store" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="organization"
            placeholder="Ex.: Ateliê Aurora"
            className="mt-2 block w-full border-0 border-b-2 border-line bg-transparent pb-2 text-[clamp(1.6rem,3vw,2.1rem)] font-bold tracking-tight outline-none placeholder:text-mute focus:border-ink" />

          <p className="mt-5 text-sm text-ink-3">O endereço da sua vitrine</p>
          <p aria-live="polite" className="mt-1.5 flex min-w-0 items-center gap-2 rounded-field bg-row px-3 py-3 font-mono text-[14px]">
            <Globe size={16} className="shrink-0 text-ink-3" aria-hidden />
            <span className="truncate"><span className={cx('font-semibold', slug ? 'text-ink' : 'text-mute')}>{slug || 'sua-loja'}</span><span className="text-ink-3">.{domain}</span></span>
          </p>

          {/* A fita: o botão é o laço no meio dela. */}
          <div ref={ribbon} className="relative mt-8 flex items-center justify-center">
            <span aria-hidden data-half className="absolute inset-y-[calc(50%-11px)] -left-6 right-1/2 bg-accent sm:-left-8" />
            <span aria-hidden data-half className="absolute inset-y-[calc(50%-11px)] right-[-24px] left-1/2 bg-accent sm:right-[-32px]" />
            <button type="submit" disabled={cutting}
              className="group relative inline-flex min-h-14 items-center gap-3 rounded-full bg-ink py-1.5 pr-1.5 pl-6 text-base font-semibold whitespace-nowrap text-white shadow-[0_12px_30px_-10px_rgb(22_20_18/0.6)] transition-colors hover:bg-[#33302c]">
              Inaugurar minha loja
              <span aria-hidden className="grid size-11 place-items-center rounded-full bg-white text-ink transition-transform duration-300 group-hover:rotate-[-20deg]">
                <Scissors size={19} strokeWidth={2.2} />
              </span>
            </button>
          </div>
          <p className="mt-6 text-center text-sm text-ink-3">
            {loggedIn ? 'Vai criar mais uma loja na sua conta.' : <>Já tem conta? <Link to="/entrar" className="font-semibold text-ink underline underline-offset-4">Entre</Link></>}
          </p>
        </form>
      </div>
    </section>
  )
}

const Closing = () => (
  <footer className="mx-2.5 mt-2.5 rounded-shell bg-night px-5 py-8 text-white sm:mx-4 sm:mt-4 sm:px-8">
    <div className="mx-auto flex max-w-6xl flex-col gap-4 text-sm text-white/55 sm:flex-row sm:items-center sm:justify-between">
      <span className="[&_span]:text-white [&_span]:text-xl [&_img]:size-8"><Brand /></span>
      <nav aria-label="Documentos legais" className="flex flex-wrap gap-x-5 gap-y-2">
        <Link to="/termos" className="hover:text-white">Termos de uso</Link>
        <Link to="/privacidade" className="hover:text-white">Privacidade</Link>
        <Link to="/cookies" className="hover:text-white">Cookies</Link>
        <button type="button" onClick={openCookiePreferences} className="hover:text-white">Preferências de cookies</button>
      </nav>
      <p>© {new Date().getFullYear()} Mostrua</p>
    </div>
  </footer>
)

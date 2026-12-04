import { ArrowUpRight, Camera, Check, Globe, Heart, LayoutDashboard, Link2, type LucideIcon, Palette, Plus, Search, Shirt, ShoppingBag, Store, Tag } from 'lucide-react'
import { type ReactNode, useRef, useState } from 'react'
import { Link } from 'react-router'
import { type BillingCycle, PLANS, PLAN_IDS, formatCents, planFeatures } from '@mostrua/contracts'
import { useSession } from '@/features/admin/api'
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
import painelProdutos from '@/assets/landing/painel-produtos.webp'
import painelVisaoGeral from '@/assets/landing/painel-visao-geral.webp'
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
      <Panel />
      <Features />
      <Pricing loggedIn={!!user} />
      <Faq />
      <OpenStore primary={primary} loggedIn={!!user} />
      <Closing />
    </div>
  )
}

type Primary = { to: string; label: string; Icon: LucideIcon }

/* ---------- Hero: a loja no celular, ligada a tudo o que leva o cliente até ela ---------- */

const SAND = 'bg-[#E9E5DE]'

const Hero = ({ primary, loggedIn }: { primary: Primary; loggedIn: boolean }) => (
  <header data-a="hero" className={cx('relative isolate overflow-hidden', SAND)}>
    <nav className="relative z-10 mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-5 py-5 sm:px-8">
      <Link to="/" aria-label="Mostrua, início"><Brand /></Link>
      <ul className="hidden items-center gap-8 text-[15px] text-ink-2 md:flex">
        {[['#como-funciona', 'Como funciona'], ['#recursos', 'Recursos'], ['#planos', 'Planos'], ['#perguntas', 'Dúvidas']].map(([href, label]) => (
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

    <Circuit side="left" className="landing-circuit-left absolute top-[300px] left-0 hidden w-[min(36vw,520px)] md:block" />
    <Circuit side="right" className="landing-circuit-right absolute top-[300px] right-0 hidden w-[min(36vw,520px)] md:block" />
    <span data-a="hero-tile" aria-hidden className="absolute top-[330px] right-[13%] hidden size-14 place-items-center rounded-2xl bg-white text-[#1F8F4E] shadow-[0_14px_30px_-12px_rgb(60_45_30/0.45)] ring-1 ring-black/5 lg:grid">
      <WhatsappIcon size={26} />
    </span>

    <div className="relative mx-auto flex max-w-3xl flex-col items-center px-5 pt-8 text-center sm:pt-10">
      <p data-a="hero-badge" className="inline-flex items-center gap-2 rounded-full bg-white/70 py-1.5 pr-4 pl-1.5 text-sm font-medium text-ink-2 ring-1 ring-black/5">
        <span className="grid size-6 place-items-center rounded-full bg-[#1F8F4E] text-white"><WhatsappIcon size={13} /></span>
        Para quem vende pelo WhatsApp
      </p>
      <h1 data-a="hero-title" className="mt-6 text-[clamp(2.8rem,6.6vw,5.4rem)] leading-[0.98] font-semibold tracking-[-0.05em] text-ink">
        Sua vitrine <span className="text-[#A39C90]">acesa</span><br />a noite toda.
      </h1>
      <p data-a="hero-fade" className="mt-6 max-w-md text-lg leading-relaxed text-ink-2">
        O cliente abre o link, escolhe o produto e chama você no WhatsApp com a mensagem pronta.
      </p>
      <div data-a="hero-fade" className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link to={primary.to} className="group inline-flex min-h-13 items-center gap-3 rounded-full bg-accent-ink py-1.5 pr-1.5 pl-6 text-base font-semibold text-white shadow-[0_12px_30px_-12px_rgb(180_80_31/0.8)] transition-colors hover:bg-[#933f17]">
          {primary.label}
          <span aria-hidden className="grid size-10 place-items-center rounded-full bg-white text-ink transition-transform duration-300 group-hover:rotate-[-8deg] group-hover:scale-105">
            <primary.Icon size={19} strokeWidth={2.2} />
          </span>
        </Link>
        <a href="#como-funciona" className="inline-flex min-h-13 items-center rounded-full bg-white px-6 text-base font-semibold text-ink shadow-sm ring-1 ring-black/5 transition-colors hover:bg-white/80">
          Ver como funciona
        </a>
      </div>
    </div>

    {/* O celular sobe da borda de baixo; o resto dele fica para a imaginação. */}
    <div className="relative mx-auto mt-14 h-[340px] w-[270px] sm:h-[400px] sm:w-[300px]">
      <PhoneStore data-a="hero-phone" className="absolute top-0 left-0 w-full -rotate-[4deg]" />
    </div>

    <p data-a="hero-about" className="absolute bottom-10 left-8 hidden max-w-[400px] text-[22px] leading-[1.2] font-medium tracking-[-0.025em] text-ink xl:block">
      A Mostrua monta o catálogo da sua loja com a sua marca, <span className="text-[#A39C90]">e cada peça vira uma conversa no WhatsApp com produto, cor e tamanho já escritos.</span>
    </p>
    <div className="absolute right-6 bottom-0 hidden gap-2.5 lg:flex">
      <StatCard title="Visitas na semana" value="179" change="+12%" kind="bars" />
      <StatCard title="Cliques no WhatsApp" value="50" change="+35%" kind="donut" />
    </div>
  </header>
)

/* Linhas que ligam os canais (fotos, etiquetas, links) à loja, como trilhas de um circuito. */
type Pt = [number, number]
const route = (pts: Pt[], r = 14) => pts.map(([x, y], i) => {
  if (i === 0) return `M${x} ${y}`
  const next = pts[i + 1]
  if (!next) return `L${x} ${y}`
  const [px, py] = pts[i - 1]!
  const k = (a: number, b: number) => Math.sign(b - a) * Math.min(r, Math.abs(b - a) / 2)
  return `L${x - k(px, x)} ${y - k(py, y)} Q${x} ${y} ${x + k(x, next[0])} ${y + k(y, next[1])}`
}).join(' ')

const W = 520
const H = 420
const LINES: Pt[][] = [
  [[0, 40], [150, 40], [150, 170], [W, 170]],
  [[0, 250], [90, 250], [90, 330], [270, 330], [270, H]],
  [[W, 250], [400, 250], [400, H]],
  [[40, H], [40, 380], [0, 380]],
]
const NODES: { at: Pt; left: LucideIcon; right: LucideIcon; vertical?: boolean }[] = [
  { at: [70, 40], left: Camera, right: Heart },
  { at: [330, 170], left: Shirt, right: Search },
  { at: [90, 292], left: Tag, right: ShoppingBag, vertical: true },
  { at: [400, 335], left: Link2, right: Store, vertical: true },
]

const Circuit = ({ side, className }: { side: 'left' | 'right'; className: string }) => {
  const x = (v: number) => (side === 'left' ? v : W - v)
  return (
    <svg aria-hidden viewBox={`0 0 ${W} ${H}`} className={className} fill="none">
      {LINES.map((l, i) => (
        <path key={i} data-a="hero-line" pathLength={1} d={route(l.map(([a, b]) => [x(a), b]))} stroke="#D3CCC0" strokeWidth={1.5} />
      ))}
      {NODES.map(({ at: [a, b], left, right, vertical }, i) => {
        const Icon = side === 'left' ? left : right
        const [w, h] = vertical ? [30, 46] : [46, 30]
        return (
          <g key={i} data-a="hero-node">
            <rect x={x(a) - w / 2} y={b - h / 2} width={w} height={h} rx={9} fill="#E2DDD4" stroke="#D3CCC0" strokeWidth={1.5} />
            <Icon x={x(a) - 7} y={b - 7} width={14} height={14} stroke="#9C958A" strokeWidth={2} />
          </g>
        )
      })}
    </svg>
  )
}

/* Uma loja de verdade, montada com as mesmas fotos do resto da página. */
const PHONE_PRODUCTS = [
  { name: 'Vestido Folha', price: 'R$ 579', src: vestido },
  { name: 'Jaqueta Bomber', price: 'R$ 389', src: jaqueta },
  { name: 'Tricô Canelado', price: 'R$ 259', src: tricos },
  { name: 'Camiseta Básica', price: 'R$ 89', src: camiseta },
]

const PhoneStore = ({ className, ...rest }: { className?: string; 'data-a'?: string }) => (
  <div {...rest} aria-hidden className={cx('rounded-[46px] bg-[#141210] p-2.5 shadow-[0_40px_80px_-30px_rgb(40_30_20/0.6)]', className)}>
    <div className="relative overflow-hidden rounded-[37px] bg-[#FBF9F6] pb-8">
      <div className="flex items-center justify-between px-6 pt-3.5 text-[11px] font-semibold">
        <span>23:14</span>
        <span className="absolute top-2.5 left-1/2 h-6 w-20 -translate-x-1/2 rounded-full bg-[#141210]" />
        <span className="flex gap-1"><span className="h-2.5 w-4 rounded-sm bg-ink" /></span>
      </div>
      <div className="mt-4 flex items-center justify-between px-4">
        <span className="font-serif text-lg font-bold tracking-[0.14em]">VERSO</span>
        <span className="grid size-8 place-items-center rounded-full bg-white ring-1 ring-black/5"><ShoppingBag size={15} /></span>
      </div>
      <div className="relative mx-4 mt-3 overflow-hidden rounded-2xl">
        <img src={arara} alt="" width={400} height={160} className="h-28 w-full object-cover" />
        <span className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent to-60%" />
        <p className="absolute bottom-2.5 left-3 text-sm font-semibold text-white">Coleção de verão</p>
      </div>
      <div className="mt-3 flex gap-1.5 px-4 text-[11px] font-semibold">
        {['Todos', 'Vestidos', 'Jaquetas', 'Tricô'].map((c, i) => (
          <span key={c} className={cx('rounded-full px-2.5 py-1', i === 0 ? 'bg-ink text-white' : 'bg-white ring-1 ring-black/5')}>{c}</span>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2.5 px-4">
        {PHONE_PRODUCTS.map((p) => (
          <div key={p.name}>
            <img src={p.src} alt="" width={160} height={200} className="aspect-[4/5] w-full rounded-xl object-cover" />
            <p className="mt-1.5 truncate text-[12px] font-semibold">{p.name}</p>
            <p className="text-[11px] text-ink-3">{p.price}</p>
          </div>
        ))}
      </div>
    </div>
  </div>
)

const StatCard = ({ title, value, change, kind }: { title: string; value: string; change: string; kind: 'bars' | 'donut' }) => (
  <div data-a="hero-stat" aria-hidden className="w-[236px] rounded-t-[18px] bg-night p-4 pb-5 text-white shadow-[0_-10px_40px_-20px_rgb(20_15_10/0.5)]">
    <p className="text-[13px] font-semibold">{title}</p>
    <p className="text-[11px] text-white/45">Últimos 7 dias</p>
    <p className="mt-3 text-[28px] leading-none font-semibold tracking-tight">{value}</p>
    <p className="mt-2 flex items-center gap-2 text-[11px] text-white/55">
      <span className="rounded-full bg-accent/25 px-2 py-0.5 font-semibold text-[#F2A57C]">{change}</span>
      que na semana anterior
    </p>
    {kind === 'bars' ? (
      <div className="mt-4 flex h-14 items-end gap-1.5">
        {[38, 52, 44, 66, 58, 80, 100].map((h, i) => <span key={i} className={cx('flex-1 rounded-sm', i === 6 ? 'bg-accent' : 'bg-white/20')} style={{ height: `${h}%` }} />)}
      </div>
    ) : (
      <div className="mt-4 flex items-center gap-4">
        <span className="size-14 shrink-0 rounded-full" style={{ background: 'radial-gradient(closest-side, var(--color-night) 62%, transparent 63%), conic-gradient(var(--color-accent) 0 48%, rgb(255 255 255 / 0.75) 0 80%, rgb(255 255 255 / 0.25) 0)' }} />
        <ul className="space-y-1 text-[11px] text-white/65">
          {[['Instagram', 'bg-accent'], ['WhatsApp', 'bg-white/75'], ['Direto', 'bg-white/25']].map(([l, c]) => (
            <li key={l} className="flex items-center gap-1.5"><span className={cx('size-1.5 rounded-full', c)} />{l}</li>
          ))}
        </ul>
      </div>
    )}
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

/* ---------- O painel por dentro ---------- */

const Panel = () => (
  <section data-a="panel" aria-labelledby="panel-title" className="bg-white px-5 pt-16 sm:px-8 lg:pt-24">
    <div className="mx-auto max-w-6xl">
      <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
        <h2 id="panel-title" className="max-w-xl text-4xl leading-[1.05] font-bold tracking-[-0.035em] sm:text-5xl">Um painel que cabe na rotina da loja.</h2>
        <p className="max-w-sm text-ink-2">Produtos, visitas e o link da vitrine no mesmo lugar, no computador ou no tablet.</p>
      </div>
      <div className="mt-12 grid gap-3 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <figure className="flex flex-col overflow-hidden rounded-card bg-shell pt-6 pl-6">
          <figcaption className="pr-6">
            <h3 className="text-lg font-bold tracking-tight">Saiba o que está chamando atenção</h3>
            <p className="mt-1.5 max-w-md text-[15px] leading-relaxed text-ink-2">Visitas da semana, cliques no WhatsApp e os produtos mais vistos logo que você entra.</p>
          </figcaption>
          <img data-a="panel-shot" src={painelVisaoGeral} width={620} height={422} loading="lazy"
            alt="Visão geral do painel: visitas e cliques da semana, gráfico dos últimos 12 meses e produtos mais vistos"
            className="mt-auto ml-auto w-full max-w-[620px] pt-8 pb-6" />
        </figure>
        <figure className="flex flex-col overflow-hidden rounded-card bg-accent-soft pt-6 pl-6">
          <figcaption className="pr-6">
            <h3 className="text-lg font-bold tracking-tight">Catálogo sempre em ordem</h3>
            <p className="mt-1.5 max-w-md text-[15px] leading-relaxed text-ink-2">Filtre por categoria e situação, veja as visitas de cada peça e destaque o que deve aparecer primeiro.</p>
          </figcaption>
          {/* As telas saem pela borda do cartão: o recorte da imagem coincide com ela. */}
          <img data-a="panel-shot" src={painelProdutos} width={612} height={358} loading="lazy"
            alt="Lista de produtos do painel com preço, visitas e situação de cada peça"
            className="mt-auto ml-auto w-full max-w-[612px] pt-8" />
        </figure>
      </div>
    </div>
  </section>
)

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

/* ---------- Planos ---------- */

const Pricing = ({ loggedIn }: { loggedIn: boolean }) => {
  const [cycle, setCycle] = useState<BillingCycle>('monthly')
  const to = loggedIn ? '/painel/configuracoes?aba=conta' : '/cadastro'
  return (
    <section id="planos" aria-labelledby="pricing-title" className="mx-2.5 scroll-mt-4 rounded-shell bg-shell px-5 py-16 sm:mx-4 sm:px-8 lg:py-24">
      <div className="mx-auto max-w-6xl">
        <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <h2 id="pricing-title" className="max-w-xl text-4xl leading-[1.05] font-bold tracking-[-0.035em] sm:text-5xl">Comece de graça. Pague quando a loja crescer.</h2>
            <p className="mt-4 max-w-md text-ink-2">Sem taxa por venda e sem fidelidade. Pix, boleto ou cartão.</p>
          </div>
          <div role="radiogroup" aria-label="Forma de cobrança" className="flex w-fit gap-1 rounded-full bg-white p-1 text-[15px] font-semibold">
            {(['monthly', 'yearly'] as const).map((c) => (
              <button key={c} type="button" role="radio" aria-checked={cycle === c} onClick={() => setCycle(c)}
                className={cx('min-h-10 rounded-full px-4 transition-colors', cycle === c ? 'bg-ink text-white' : 'text-ink-2 hover:text-ink')}>
                {c === 'monthly' ? 'Mensal' : 'Anual · 2 meses grátis'}
              </button>
            ))}
          </div>
        </div>
        <ul className="mt-12 grid gap-3 lg:grid-cols-3">
          {PLAN_IDS.map((id) => {
            const plan = PLANS[id]
            const dark = id === 'marca'
            const price = plan.priceCents[cycle]
            return (
              <li key={id} data-a="tile" className={cx('flex flex-col rounded-card p-7', dark ? 'bg-night text-white' : 'bg-white')}>
                <p className="text-xl font-bold tracking-tight">{plan.name}</p>
                <p className={cx('mt-1 text-[15px]', dark ? 'text-white/65' : 'text-ink-2')}>{plan.tagline}</p>
                <p className="mt-8 flex items-baseline gap-1">
                  <span className="text-5xl font-bold tracking-[-0.04em]">{price ? formatCents(price).replace(',00', '') : 'R$ 0'}</span>
                  <span className={dark ? 'text-white/65' : 'text-ink-2'}>{cycle === 'monthly' ? '/mês' : '/ano'}</span>
                </p>
                <p className={cx('mt-1 min-h-6 text-sm', dark ? 'text-white/55' : 'text-ink-3')}>
                  {price === 0 ? 'Para sempre' : cycle === 'yearly' ? `Equivale a ${formatCents(Math.round(price / 12))} por mês` : `Ou ${formatCents(plan.priceCents.yearly).replace(',00', '')} por ano`}
                </p>
                <ul className="mt-8 mb-10 grid gap-3 text-[15px]">
                  {planFeatures(id).map((f) => (
                    <li key={f} className="flex gap-2.5">
                      <span className={cx('mt-0.5 grid size-5 shrink-0 place-items-center rounded-full', dark ? 'bg-accent text-white' : 'bg-shell text-ink')}><Check size={12} strokeWidth={3} /></span>{f}
                    </li>
                  ))}
                </ul>
                <Link to={to} className={cx('mt-auto inline-flex min-h-12 items-center justify-center rounded-full px-6 text-base font-semibold transition-colors',
                  dark ? 'bg-accent-ink text-white hover:bg-[#933f17]' : 'bg-ink text-white hover:bg-[#33302c]')}>
                  {id === 'free' ? 'Criar minha loja' : `Assinar o ${plan.name}`}
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

/* ---------- Perguntas frequentes ---------- */

const FAQ = [
  { q: 'Preciso pagar para começar?', a: 'Não. Você cria a conta, monta a loja e publica até 30 produtos no plano Grátis, sem informar cartão. Quando a loja crescer, os planos Loja (R$ 29 por mês) e Marca (R$ 59 por mês) liberam mais produtos, tiram o selo da Mostrua e mostram o histórico de 12 meses.' },
  { q: 'A Mostrua fica com uma parte das vendas?', a: 'Não. A venda é combinada no WhatsApp, entre você e o cliente, e nenhum valor passa por nós. Não existe taxa por venda.' },
  { q: 'Como o cliente paga?', a: 'Do jeito que você já recebe: Pix, link de pagamento, maquininha ou dinheiro na entrega. Vocês combinam na conversa. A Mostrua mostra os produtos e leva o cliente até você; o pagamento fica com você.' },
  { q: 'Funciona com o WhatsApp comum ou só com o Business?', a: 'Com os dois. Basta informar o número. O botão abre a conversa com a mensagem pronta: produto, cor, tamanho e o link da peça.' },
  { q: 'Consigo cadastrar tamanhos, cores e peças esgotadas?', a: 'Sim. Cada produto pode ter variações de tamanho, cor ou material, e você marca quais combinações estão disponíveis. O que acabou aparece como indisponível, sem sumir da vitrine.' },
  { q: 'Dá para cuidar da loja só pelo celular?', a: 'Dá. O painel funciona no celular: você tira a foto da peça, coloca nome e preço e ela entra na vitrine na hora.' },
  { q: 'Posso usar um endereço com o nome da minha marca?', a: 'Sim. Toda loja ganha um endereço como sualoja.mostrua.app. No plano Marca, você liga um domínio próprio, como loja.suamarca.com.br: o painel mostra o que configurar e avisa quando estiver funcionando.' },
  { q: 'Vou saber quantas pessoas viram a loja?', a: 'Vai. O painel mostra visitas, produtos mais vistos, cliques no botão do WhatsApp e de onde veio cada acesso: Instagram, WhatsApp, Google ou link direto.' },
  { q: 'Como pago a assinatura? Posso cancelar?', a: 'Por Pix, boleto ou cartão, numa página segura do Asaas, todo mês ou uma vez por ano (o anual sai por 10 mensalidades). Dá para cancelar quando quiser, em Configurações, sem multa: o plano vale até o fim do período pago e depois a loja volta ao Grátis, sem perder nada.' },
  { q: 'E se eu quiser parar de vez?', a: 'Você exclui a conta quando quiser, em Configurações. A assinatura é encerrada, a loja sai do ar e os produtos, as fotos e as métricas são apagados.' },
]

const Faq = () => {
  const [open, setOpen] = useState<ReadonlySet<number>>(() => new Set([0]))
  const toggle = (i: number) => setOpen((prev) => {
    const next = new Set(prev)
    if (!next.delete(i)) next.add(i)
    return next
  })
  return (
    <section id="perguntas" data-a="faq" aria-labelledby="faq-title" className="scroll-mt-4 bg-white px-5 pt-4 pb-16 sm:px-8 lg:pb-24">
      <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] lg:gap-20">
        <div className="lg:sticky lg:top-8 lg:self-start">
          <h2 id="faq-title" className="text-4xl leading-[1.05] font-bold tracking-[-0.035em] sm:text-5xl">Perguntas frequentes</h2>
          <p className="mt-5 max-w-sm text-lg leading-relaxed text-ink-2">O que quem está abrindo a primeira vitrine costuma perguntar antes de começar.</p>
        </div>
        <ul className="border-b border-line">
          {FAQ.map((item, i) => {
            const on = open.has(i)
            const id = `faq-${i}`
            return (
              <li key={item.q} data-a="faq-item" className="border-t border-line">
                <h3>
                  <button type="button" onClick={() => toggle(i)} aria-expanded={on} aria-controls={id}
                    className="group flex w-full items-center justify-between gap-6 py-6 text-left text-lg font-semibold tracking-tight sm:text-xl">
                    {item.q}
                    <span aria-hidden className={cx('grid size-10 shrink-0 place-items-center rounded-full transition-[background-color,color,rotate] duration-300',
                      on ? 'rotate-45 bg-ink text-white' : 'bg-shell text-ink group-hover:bg-line-2')}>
                      <Plus size={18} strokeWidth={2.2} />
                    </span>
                  </button>
                </h3>
                {/* A resposta fica sempre no HTML (boa para busca); fechada, some da tela e do leitor de tela. */}
                <div id={id} inert={!on} className={cx('grid transition-[grid-template-rows] duration-300 ease-out', on ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
                  <p className="overflow-hidden text-[16px] sm:pr-16 leading-relaxed text-ink-2">
                    <span className="block pb-6">{item.a}</span>
                  </p>
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

/* ---------- Fechamento ---------- */

const OpenStore = ({ primary, loggedIn }: { primary: Primary; loggedIn: boolean }) => (
  <section data-a="cta" aria-labelledby="cta-title" className="relative isolate mx-2.5 mt-2.5 flex min-h-[560px] overflow-hidden rounded-shell bg-[#14110f] text-white sm:mx-4 sm:mt-4 lg:min-h-[620px]">
    {/* A mesma vitrine do início da página: ela abriu acesa, fecha acesa. */}
    <img data-a="cta-photo" src={heroImage} alt="" width={1198} height={567} loading="lazy"
      className="absolute inset-0 -z-10 size-full object-cover object-[70%_55%]" />
    <div aria-hidden className="landing-cta-wash absolute inset-0 -z-10" />

    <div className="mx-auto flex w-full max-w-6xl flex-col justify-end px-5 py-14 sm:px-8 lg:py-20">
      <h2 id="cta-title" data-a="closing-title" className="max-w-[11ch] text-[clamp(2.8rem,7vw,5.8rem)] leading-[0.95] font-bold tracking-[-0.045em]">
        Acenda a sua vitrine hoje.
      </h2>
      <p data-a="cta-fade" className="mt-6 max-w-md text-lg leading-relaxed text-white/75">
        Crie a conta, cadastre as primeiras peças e mande o link para os clientes. A loja fica aberta enquanto você dorme.
      </p>
      <div data-a="cta-fade" className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
        <Link to={primary.to} className="group inline-flex min-h-13 items-center gap-3 rounded-full bg-accent-ink py-1.5 pr-1.5 pl-6 text-base font-semibold text-white shadow-[0_12px_30px_-12px_rgb(180_80_31/0.8)] transition-colors hover:bg-[#933f17]">
          {primary.label}
          <span aria-hidden className="grid size-10 place-items-center rounded-full bg-white text-ink transition-transform duration-300 group-hover:rotate-[-8deg] group-hover:scale-105">
            <primary.Icon size={19} strokeWidth={2.2} />
          </span>
        </Link>
        {!loggedIn && <Link to="/entrar" className="text-[15px] font-semibold text-white/80 underline-offset-4 hover:text-white hover:underline">Já tenho conta</Link>}
      </div>
      <ul data-a="cta-fade" className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-[15px] text-white/70">
        {['Plano gratuito para começar', 'Sem cartão de crédito', 'Sem taxa por venda'].map((t) => (
          <li key={t} className="flex items-center gap-2"><Check size={16} strokeWidth={2.6} className="text-accent" aria-hidden />{t}</li>
        ))}
      </ul>
    </div>
  </section>
)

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

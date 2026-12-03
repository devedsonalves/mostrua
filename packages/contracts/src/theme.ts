import { z } from 'zod'
import { hexColorSchema, mediaUrlSchema } from './common.js'

export const PRESETS = ['editorial', 'suave', 'classico', 'noir'] as const
export const FONTS = ['archivo', 'manrope', 'fraunces', 'dm-sans', 'figtree'] as const
export const SECTION_IDS = ['hero', 'categories', 'featured', 'new', 'promo', 'quiz', 'about'] as const

export type Preset = (typeof PRESETS)[number]
export type ThemeFont = (typeof FONTS)[number]
export type SectionId = (typeof SECTION_IDS)[number]

const text = (max: number) => z.string().trim().max(max)

export const quizSchema = z.object({
  title: text(80),
  intro: text(200),
  questions: z
    .array(
      z.object({
        question: text(120).min(1, 'Escreva a pergunta'),
        options: z.array(z.object({ label: text(60).min(1, 'Escreva a resposta'), tag: text(40).toLowerCase() })).min(2).max(6),
      }),
    )
    .max(6),
})

export const themeSchema = z.object({
  preset: z.enum(PRESETS),
  logoUrl: mediaUrlSchema.nullable(),
  colors: z.object({ bg: hexColorSchema, ink: hexColorSchema, accent: hexColorSchema }),
  fonts: z.object({ heading: z.enum(FONTS), body: z.enum(FONTS) }),
  radius: z.number().int().min(0).max(32),
  header: z.object({
    logoPos: z.enum(['left', 'center']),
    announcement: z.object({ enabled: z.boolean(), text: text(120) }),
  }),
  hero: z.object({
    layout: z.enum(['wordmark', 'split', 'full', 'centered']),
    headline: text(120),
    subtitle: text(240),
    cta: text(40),
    image: mediaUrlSchema.nullable(),
  }),
  grid: z.object({ cols: z.number().int().min(2).max(5), ratio: z.enum(['3/4', '4/5', '1/1']) }),
  nav: z.object({ style: z.enum(['capsule', 'tiles', 'chips']) }),
  sections: z
    .array(z.object({ id: z.enum(SECTION_IDS), visible: z.boolean() }))
    .refine((list) => new Set(list.map((s) => s.id)).size === list.length, 'Seção repetida'),
  promo: z.object({ title: text(100), text: text(240), cta: text(40) }),
  about: z.object({ title: text(100), text: text(1200), image: mediaUrlSchema.nullable() }),
  footer: z.object({ text: text(240) }),
  quiz: quizSchema,
  whatsapp: z.object({ floating: z.boolean(), orderList: z.boolean() }),
})
export type Theme = z.infer<typeof themeSchema>

const base = {
  logoUrl: null,
  promo: { title: 'Seleção com preço especial', text: 'Peças escolhidas por tempo limitado.', cta: 'Ver promoções' },
  about: { title: 'Sobre a loja', text: '', image: null },
  footer: { text: '' },
  quiz: { title: 'Encontre o produto certo para você', intro: 'Responda e veja uma seleção feita para o seu caso.', questions: [] },
  whatsapp: { floating: true, orderList: true },
  sections: [
    { id: 'hero', visible: true },
    { id: 'categories', visible: true },
    { id: 'featured', visible: true },
    { id: 'promo', visible: false },
    { id: 'new', visible: true },
    { id: 'quiz', visible: false },
    { id: 'about', visible: true },
  ],
} satisfies Partial<Theme>

const announcement = { enabled: false, text: 'Atendimento pelo WhatsApp' }
const heroCopy = { headline: '', subtitle: 'Escolha com calma e fale com a gente pelo WhatsApp.', cta: 'Ver catálogo', image: null }

export const PRESET_LABELS: Record<Preset, { name: string; description: string }> = {
  editorial: { name: 'Editorial', description: 'Letras grandes, cantos retos e muito contraste' },
  suave: { name: 'Suave', description: 'Cantos arredondados e tons naturais' },
  classico: { name: 'Clássico', description: 'Tipografia com serifa e clima artesanal' },
  noir: { name: 'Noir', description: 'Fundo escuro, com destaque para as fotos' },
}

export const PRESET_THEMES: Record<Preset, Theme> = {
  editorial: {
    ...base,
    preset: 'editorial',
    colors: { bg: '#EDEBE6', ink: '#0E0E0E', accent: '#0E0E0E' },
    fonts: { heading: 'archivo', body: 'archivo' },
    radius: 0,
    header: { logoPos: 'left', announcement },
    hero: { ...heroCopy, layout: 'wordmark' },
    grid: { cols: 4, ratio: '3/4' },
    nav: { style: 'capsule' },
  },
  suave: {
    ...base,
    preset: 'suave',
    colors: { bg: '#DDE0D2', ink: '#262B1B', accent: '#4A5135' },
    fonts: { heading: 'manrope', body: 'manrope' },
    radius: 24,
    header: { logoPos: 'left', announcement },
    hero: { ...heroCopy, layout: 'split' },
    grid: { cols: 3, ratio: '4/5' },
    nav: { style: 'chips' },
  },
  classico: {
    ...base,
    preset: 'classico',
    colors: { bg: '#FBF6EF', ink: '#2E1F17', accent: '#E7B98C' },
    fonts: { heading: 'fraunces', body: 'dm-sans' },
    radius: 16,
    header: { logoPos: 'center', announcement },
    hero: { ...heroCopy, layout: 'centered' },
    grid: { cols: 4, ratio: '4/5' },
    nav: { style: 'tiles' },
  },
  noir: {
    ...base,
    preset: 'noir',
    colors: { bg: '#15171C', ink: '#EEF0F4', accent: '#9DB7E8' },
    fonts: { heading: 'manrope', body: 'dm-sans' },
    radius: 8,
    header: { logoPos: 'center', announcement },
    hero: { ...heroCopy, layout: 'full' },
    grid: { cols: 3, ratio: '1/1' },
    nav: { style: 'tiles' },
  },
}

/** Troca só o visual: textos, imagens e ordem das seções da loja são preservados. */
export const applyPreset = (current: Theme, preset: Preset): Theme => {
  const next = PRESET_THEMES[preset]
  return {
    ...current,
    preset,
    colors: next.colors,
    fonts: next.fonts,
    radius: next.radius,
    grid: next.grid,
    nav: next.nav,
    header: { ...current.header, logoPos: next.header.logoPos },
    hero: { ...current.hero, layout: next.hero.layout },
  }
}

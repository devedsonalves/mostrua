import type { CSSProperties } from 'react'
import { type Theme, type ThemeFont, readableOn } from '@mostrua/contracts'

const FAMILY: Record<ThemeFont, string> = {
  archivo: "'Archivo Variable', sans-serif", manrope: "'Manrope Variable', sans-serif", fraunces: "'Fraunces Variable', serif",
  'dm-sans': "'DM Sans Variable', sans-serif", figtree: "'Figtree Variable', sans-serif",
}
/** Cada loja baixa só as fontes que usa. */
const LOADERS: Record<ThemeFont, () => Promise<unknown>> = {
  archivo: () => import('@fontsource-variable/archivo/wdth.css'),
  manrope: () => import('@fontsource-variable/manrope/index.css'),
  fraunces: () => import('@fontsource-variable/fraunces/index.css'),
  'dm-sans': () => import('@fontsource-variable/dm-sans/index.css'),
  figtree: () => import('@fontsource-variable/figtree/index.css'),
}
export const loadFonts = (theme: Theme) => Promise.all([...new Set([theme.fonts.heading, theme.fonts.body])].map((f) => LOADERS[f]())).catch(() => null)

export const themeVars = ({ colors, fonts, radius, grid }: Pick<Theme, 'colors' | 'fonts' | 'radius' | 'grid'>) => ({
  '--sf-bg': colors.bg, '--sf-ink': colors.ink, '--sf-accent': colors.accent,
  '--sf-on-accent': readableOn(colors.accent, colors.bg, colors.ink),
  '--sf-on-ink': readableOn(colors.ink, colors.bg),
  '--sf-r': `${radius}px`, '--sf-btn-r': radius === 0 ? '0px' : '999px',
  '--sf-heading': FAMILY[fonts.heading], '--sf-body': FAMILY[fonts.body],
  '--sf-cols': grid.cols, '--sf-ratio': grid.ratio,
}) as CSSProperties

import { useEffect, useState } from 'react'

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(' ')

/** Larguras geradas pela API em `media.service.ts`. */
export const imageSet = (url: string) =>
  url.endsWith('-1600.webp') ? { src: url, srcSet: [480, 960, 1600].map((w) => `${url.replace('-1600.webp', `-${w}.webp`)} ${w}w`).join(', ') } : { src: url }
export const thumb = (url: string) => url.replace(/-1600\.webp$/, '-480.webp')

/** Marca a origem do link: é o que permite saber que a visita veio do WhatsApp. */
export const withSource = (url: string, source: 'whatsapp' | 'instagram') => `${url}?utm_source=${source}`
export const whatsappShareUrl = (text: string, url: string) => `https://wa.me/?text=${encodeURIComponent(`${text}: ${withSource(url, 'whatsapp')}`)}`

export const useDebounced = <T>(value: T, ms = 300) => {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return debounced
}

export const useTitle = (title: string | undefined) => {
  useEffect(() => {
    if (title) document.title = title
  }, [title])
}

export const storage = {
  get<T>(key: string, fallback: T): T {
    try {
      return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback
    } catch {
      return fallback
    }
  },
  set(key: string, value: unknown) {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      /* navegação privada ou cota cheia */
    }
  },
}

const number = new Intl.NumberFormat('pt-BR')
export const formatNumber = (n: number) => number.format(n)

const relative = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' })
export const timeAgo = (iso: string) => {
  const minutes = Math.round((new Date(iso).getTime() - Date.now()) / 60_000)
  if (Math.abs(minutes) < 1) return 'agora'
  if (Math.abs(minutes) < 60) return relative.format(minutes, 'minute')
  if (Math.abs(minutes) < 1440) return relative.format(Math.round(minutes / 60), 'hour')
  return relative.format(Math.round(minutes / 1440), 'day')
}

export const moveItem = <T>(list: T[], from: number, to: number) => {
  const next = [...list]
  const [item] = next.splice(from, 1)
  if (item !== undefined) next.splice(to, 0, item)
  return next
}

/**
 * Máscara de telefone brasileiro: (11) 91234-5678 ou (11) 1234-5678.
 * Aceita número já salvo com o 55 na frente. A API guarda só os dígitos (`normalizePhone`).
 */
export const formatPhoneBR = (value: string) => {
  let d = value.replace(/\D/g, '')
  if (d.length > 11 && d.startsWith('55')) d = d.slice(2)
  d = d.slice(0, 11)
  if (!d) return ''
  if (d.length <= 2) return `(${d}`
  const ddd = d.slice(0, 2)
  const rest = d.slice(2)
  if (rest.length <= 4) return `(${ddd}) ${rest}`
  const split = rest.length === 9 ? 5 : 4
  return `(${ddd}) ${rest.slice(0, split)}-${rest.slice(split)}`
}

/** Para o onChange: apagar um caractere da máscara ("-", ")") apaga também o dígito anterior. */
export const nextPhoneValue = (previous: string, typed: string) => {
  const digits = (s: string) => s.replace(/\D/g, '')
  const erasedMask = typed.length < previous.length && digits(typed) === digits(previous)
  return formatPhoneBR(erasedMask ? digits(typed).slice(0, -1) : typed)
}

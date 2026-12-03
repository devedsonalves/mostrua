import { useSyncExternalStore } from 'react'

/**
 * Preferências de cookies do visitante. Só existe uma categoria opcional: a medição de audiência
 * das lojas (identificador do visitante guardado no navegador). O resto é necessário para o site funcionar.
 */
export interface Consent {
  version: number
  measurement: boolean
  decidedAt: string
}

const KEY = 'mostrua:cookies'
/** Aumentar quando as categorias mudarem: a pergunta volta a aparecer. */
export const CONSENT_VERSION = 1

const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

let cached: Consent | null | undefined
const read = (): Consent | null => {
  if (cached !== undefined) return cached
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Consent | null
    cached = value?.version === CONSENT_VERSION ? value : null
  } catch {
    cached = null
  }
  return cached
}

export const consent = {
  get: read,
  allowsMeasurement: () => read()?.measurement === true,
  save(measurement: boolean) {
    cached = { version: CONSENT_VERSION, measurement, decidedAt: new Date().toISOString() }
    try {
      localStorage.setItem(KEY, JSON.stringify(cached))
      // Recusar apaga o identificador já guardado pelas lojas (ver storefront/lib/context.tsx).
      if (!measurement) localStorage.removeItem('mostrua:visitante')
    } catch { /* sem armazenamento: vale só para esta página */ }
    emit()
  },
}

export const useConsent = () =>
  useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, read, () => null)

/* Abrir as preferências a partir de qualquer lugar (rodapé, página de cookies). */
const openers = new Set<() => void>()
export const openCookiePreferences = () => openers.forEach((o) => o())
export const onOpenCookiePreferences = (fn: () => void) => {
  openers.add(fn)
  return () => { openers.delete(fn) }
}

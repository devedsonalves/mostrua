import { ApiError } from '../api/client'

/**
 * Erros do navegador vão para o Sentry. O SDK só é baixado quando há DSN (injetado pela API no HTML),
 * para não pesar nas lojas de quem não usa. Erros que acontecem antes do carregamento ficam na fila.
 *
 * LGPD: sem IP, cookies, cabeçalhos, corpos nem query strings (onde ficam tokens como o de redefinir senha).
 */
type SentryModule = typeof import('./sentry-client')

const meta = (name: string) => document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)?.content || undefined
const dsn = meta('sentry-dsn') ?? (import.meta.env.VITE_SENTRY_DSN as string | undefined)

let sentry: SentryModule | null = null
const queue: { error: unknown; tags?: Record<string, string> }[] = []

const withoutQuery = (url: string | undefined) => url?.split(/[?#]/)[0]

/** Onde o erro aconteceu: ajuda a separar painel, loja e landing sem mandar a URL inteira. */
const area = () => {
  const path = location.pathname
  if (meta('store-slug') || path.startsWith('/s/')) return 'loja'
  if (path.startsWith('/painel')) return 'painel'
  return 'site'
}

/** Erros esperados (validação, sessão expirada, sem internet) não são bugs. */
const isExpected = (error: unknown) => error instanceof ApiError && (error.status < 500 || error.status === 0)

export const reportError = (error: unknown, tags?: Record<string, string>) => {
  if (!dsn || isExpected(error)) return
  if (!sentry) return void queue.push({ error, tags })
  sentry.withScope((scope) => {
    scope.setTag('area', area())
    if (tags) scope.setTags(tags)
    sentry!.captureException(error)
  })
}

export const initMonitoring = () => {
  if (!dsn) return
  void import('./sentry-client').then((S) => {
    S.init({
      dsn,
      environment: meta('sentry-environment') ?? import.meta.env.MODE,
      release: meta('sentry-release'),
      dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false },
      // Ruído conhecido de navegador e de extensões, que não indica bug nosso.
      ignoreErrors: ['ResizeObserver loop', 'Non-Error promise rejection captured'],
      denyUrls: [/^chrome-extension:\/\//, /^moz-extension:\/\//, /^safari-web-extension:\/\//],
      beforeSend(event, hint) {
        if (isExpected(hint.originalException)) return null
        if (event.request) event.request = { url: withoutQuery(event.request.url) }
        delete event.user
        return event
      },
      beforeBreadcrumb(crumb) {
        if (crumb.data?.url) crumb.data.url = withoutQuery(String(crumb.data.url))
        if (crumb.data?.from) crumb.data.from = withoutQuery(String(crumb.data.from))
        if (crumb.data?.to) crumb.data.to = withoutQuery(String(crumb.data.to))
        // O texto digitado não deve sair do navegador.
        if (crumb.category === 'ui.input') return null
        return crumb
      },
    })
    S.setTag('area', area())
    sentry = S
    for (const { error, tags } of queue.splice(0)) reportError(error, tags)
  })
}

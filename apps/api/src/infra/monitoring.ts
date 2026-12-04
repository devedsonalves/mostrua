import * as Sentry from '@sentry/node'
import type { Request } from 'express'
import type { Env } from '../config/env.js'

/**
 * Erros inesperados vão para o Sentry; erros de uso (AppError 4xx) nunca chegam aqui.
 * Sem SENTRY_DSN, tudo vira operação vazia.
 *
 * LGPD: não enviamos IP, cookies, cabeçalhos nem corpo das requisições. Só o ID do usuário,
 * a rota (sem query string) e o ID da loja, que bastam para reproduzir o problema.
 */
let enabled = false

export const initMonitoring = (env: Env) => {
  if (!env.SENTRY_DSN || env.NODE_ENV === 'test') return
  Sentry.init({
    dsn: env.SENTRY_DSN,
    environment: env.SENTRY_ENVIRONMENT ?? env.NODE_ENV,
    release: env.SENTRY_RELEASE,
    // Nada de dados pessoais coletados automaticamente; o contexto útil é montado em captureError.
    dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false, databaseQueryData: false },
    // Só erros: sem rastreamento de desempenho nem instrumentação automática de bibliotecas.
    defaultIntegrations: false,
    integrations: [
      Sentry.onUncaughtExceptionIntegration(),
      Sentry.onUnhandledRejectionIntegration(),
      Sentry.linkedErrorsIntegration(),
      Sentry.dedupeIntegration(),
      Sentry.functionToStringIntegration(),
      Sentry.eventFiltersIntegration(),
      Sentry.contextLinesIntegration(),
      Sentry.nodeContextIntegration(),
    ],
    beforeSend(event) {
      if (event.request) event.request = { method: event.request.method, url: event.request.url?.split('?')[0] }
      if (event.user) event.user = { id: event.user.id }
      delete event.server_name
      return event
    },
  })
  enabled = true
}

/** Reporta um erro inesperado com o contexto da requisição, quando houver. */
export const captureError = (err: unknown, ctx: { req?: Request; task?: string } = {}) => {
  if (!enabled) return
  Sentry.withScope((scope) => {
    const { req, task } = ctx
    if (task) scope.setTag('task', task)
    if (req) {
      // A rota declarada (/stores/:storeId/products/:id) agrupa melhor que a URL com IDs.
      const route = req.route?.path ? `${req.baseUrl}${req.route.path}` : req.path
      scope.setTag('route', `${req.method} ${route}`)
      scope.setContext('request', { method: req.method, path: req.originalUrl.split('?')[0] })
      if (req.params?.storeId) scope.setTag('store_id', String(req.params.storeId))
      if (req.user) scope.setUser({ id: req.user.id })
    }
    Sentry.captureException(err)
  })
}

/** Espera os envios pendentes antes de o processo encerrar. */
export const flushMonitoring = (timeoutMs = 2000) => (enabled ? Sentry.flush(timeoutMs).then(() => undefined) : Promise.resolve())

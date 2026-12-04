import { loadEnv } from './config/env.js'
import { createApp, createContainer } from './app.js'
import { captureError, flushMonitoring, initMonitoring } from './infra/monitoring.js'

const env = loadEnv()
// Antes de tudo, para pegar também falhas na subida.
initMonitoring(env)
const container = createContainer(env)
const server = createApp(container).listen(env.PORT, () => container.logger.info(`API em http://localhost:${env.PORT}`))

/** Rotinas periódicas: sessões vencidas, planos com período pago encerrado e eventos fora do prazo de retenção. Rodar em várias instâncias não faz mal. */
const runCleanup = () => {
  container.auth.deleteExpired().catch((err) => {
    container.logger.error({ err }, 'Falha na limpeza de sessões')
    captureError(err, { task: 'cleanup-sessions' })
  })
  container.billing.expirePlans().catch((err) => {
    container.logger.error({ err }, 'Falha ao revisar os planos vencidos')
    captureError(err, { task: 'expire-plans' })
  })
  container.analytics.purgeOldEvents().catch((err) => {
    container.logger.error({ err }, 'Falha na limpeza de eventos antigos')
    captureError(err, { task: 'purge-events' })
  })
}
const firstCleanup = setTimeout(runCleanup, 60_000)
const cleanup = setInterval(runCleanup, 60 * 60_000)

let closing = false
const shutdown = () => {
  if (closing) return
  closing = true
  clearTimeout(firstCleanup)
  clearInterval(cleanup)
  setTimeout(() => process.exit(1), 10_000).unref()
  server.close(() => void container.close().then(() => flushMonitoring()).then(() => process.exit(0)))
  server.closeIdleConnections()
}
process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)

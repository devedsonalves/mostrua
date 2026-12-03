import { loadEnv } from './config/env.js'
import { createApp, createContainer } from './app.js'

const env = loadEnv()
const container = createContainer(env)
const server = createApp(container).listen(env.PORT, () => container.logger.info(`API em http://localhost:${env.PORT}`))

/** Limpezas periódicas: sessões vencidas e eventos fora do prazo de retenção. Rodar em várias instâncias não faz mal. */
const runCleanup = () => {
  container.auth.deleteExpired().catch((err) => container.logger.error({ err }, 'Falha na limpeza de sessões'))
  container.analytics.purgeOldEvents().catch((err) => container.logger.error({ err }, 'Falha na limpeza de eventos antigos'))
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
  server.close(() => void container.close().then(() => process.exit(0)))
  server.closeIdleConnections()
}
process.on('SIGTERM', shutdown)
process.on('SIGINT', shutdown)

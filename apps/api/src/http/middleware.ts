import type { ErrorRequestHandler, RequestHandler } from 'express'
import { ipKeyGenerator, rateLimit } from 'express-rate-limit'
import { RedisStore } from 'rate-limit-redis'
import { captureError } from '../infra/monitoring.js'
import type { Redis } from 'ioredis'
import type { Logger } from 'pino'
import { MulterError } from 'multer'
import type { Env } from '../config/env.js'
import { AppError, forbidden, unauthorized } from '../core/errors.js'
import type { AuthService } from '../modules/auth/auth.service.js'
import type { StoresService } from '../modules/stores/stores.service.js'
import { idParam, userOf } from './helpers.js'

export const SESSION_COOKIE = 'mostrua_sid'

export const loadUser = (auth: AuthService): RequestHandler => async (req, _res, next) => {
  const token = req.cookies?.[SESSION_COOKIE]
  if (typeof token === 'string') req.user = (await auth.userFromSession(token)) ?? undefined
  next()
}
export const requireAuth: RequestHandler = (req, _res, next) => next(req.user ? undefined : unauthorized())

/** Toda rota em /stores/:storeId passa por aqui: é a fronteira de isolamento entre lojas. */
export const requireMember = (stores: StoresService): RequestHandler => async (req, _res, next) => {
  const storeId = idParam(req, 'storeId')
  const role = await stores.roleOf(userOf(req).id, storeId)
  if (!role) throw forbidden('Você não tem acesso a esta loja')
  req.tenant = { storeId, role }
  next()
}
export const requireOwner: RequestHandler = (req, _res, next) =>
  next(req.tenant?.role === 'owner' ? undefined : forbidden('Só o proprietário da loja pode fazer isso'))

/** Complementa o SameSite=Lax: lojas em subdomínios são same-site com o painel. */
export const verifyOrigin = (env: Env): RequestHandler => (req, _res, next) => {
  const origin = req.get('origin')
  const safe = ['GET', 'HEAD', 'OPTIONS'].includes(req.method)
  next(safe || !origin || origin === env.APP_URL ? undefined : forbidden('Origem não permitida'))
}

export const createLimiter = (redis: Redis | null, enabled: boolean) => (name: string, limit: number, windowMs: number) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skip: () => !enabled,
    passOnStoreError: true,
    keyGenerator: (req) => ipKeyGenerator(req.ip ?? ''),
    store: redis
      ? new RedisStore({ prefix: `rl:${name}:`, sendCommand: (cmd: string, ...args: string[]) => redis.call(cmd, ...args) as Promise<never> })
      : undefined,
    handler: (_req, _res, next) => next(new AppError(429, 'rate_limited', 'Muitas tentativas. Aguarde alguns minutos e tente de novo')),
  })
export type Limiter = ReturnType<typeof createLimiter>

export const errorHandler = (logger: Logger): ErrorRequestHandler => (err, req, res, next) => {
  if (res.headersSent) return next(err)
  let error = err
  if (err instanceof MulterError) {
    error = new AppError(413, 'upload', err.code === 'LIMIT_FILE_SIZE' ? 'A imagem passa de 10 MB' : 'Envie uma imagem por vez')
  } else if (!(err instanceof AppError) && err?.expose && err.status >= 400 && err.status < 500) {
    error = new AppError(err.status, 'bad_request', 'Requisição inválida')
  }
  if (error instanceof AppError) {
    res.status(error.status).json({ error: { code: error.code, message: error.message, fields: error.fields } })
    return
  }
  logger.error({ err }, 'Erro não tratado')
  captureError(err, { req })
  res.status(500).json({ error: { code: 'internal', message: 'Algo deu errado do nosso lado. Tente de novo em instantes' } })
}

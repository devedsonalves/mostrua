import { Router } from 'express'
import { deleteAccountSchema } from '@mostrua/contracts'
import type { Env } from '../../config/env.js'
import { noContent, parse, userOf } from '../../http/helpers.js'
import { SESSION_COOKIE, requireAuth, type Limiter } from '../../http/middleware.js'
import type { AccountService } from './account.service.js'

export const accountRoutes = (account: AccountService, env: Env, limiter: Limiter) => {
  const router = Router()
  router.use(requireAuth)
  router.get('/deletion', async (req, res) => void res.json(await account.preview(userOf(req).id)))
  // Tentativas de senha contam no mesmo limite do login.
  router.post('/deletion', limiter('auth', 20, 15 * 60_000), async (req, res) => {
    const { password } = parse(deleteAccountSchema, req.body)
    await account.deleteAccount(userOf(req).id, password)
    res.clearCookie(SESSION_COOKIE, { httpOnly: true, sameSite: 'lax', secure: env.NODE_ENV === 'production', path: '/' })
    noContent(res)
  })
  return router
}

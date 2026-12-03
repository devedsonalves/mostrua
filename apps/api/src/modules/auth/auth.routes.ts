import { Router, type Response } from 'express'
import { changePasswordSchema, forgotPasswordSchema, loginSchema, registerSchema, resetPasswordSchema, updateAccountSchema } from '@mostrua/contracts'
import type { Env } from '../../config/env.js'
import { randomToken, safeEqual } from '../../core/crypto.js'
import { noContent, parse, userOf } from '../../http/helpers.js'
import { SESSION_COOKIE, requireAuth, type Limiter } from '../../http/middleware.js'
import { type AuthService, type GoogleProfile, SESSION_TTL_MS } from './auth.service.js'

const STATE_COOKIE = 'mostrua_oauth'

export const authRoutes = (auth: AuthService, env: Env, limiter: Limiter) => {
  const router = Router()
  const secure = env.NODE_ENV === 'production'
  const cookie = { httpOnly: true, sameSite: 'lax', secure, path: '/' } as const
  const setSession = (res: Response, token: string) => res.cookie(SESSION_COOKIE, token, { ...cookie, maxAge: SESSION_TTL_MS })
  const strict = limiter('auth', 20, 15 * 60_000)
  const redirectUri = `${env.APP_URL}/api/auth/google/callback`

  router.post('/register', strict, async (req, res) => {
    const { userId, token } = await auth.register(parse(registerSchema, req.body))
    setSession(res, token).status(201).json(await auth.profile(userId))
  })
  router.post('/login', strict, async (req, res) => {
    const { userId, token } = await auth.login(parse(loginSchema, req.body))
    setSession(res, token).json(await auth.profile(userId))
  })
  router.post('/logout', async (req, res) => {
    const token = req.cookies?.[SESSION_COOKIE]
    if (typeof token === 'string') await auth.logout(token)
    res.clearCookie(SESSION_COOKIE, cookie)
    noContent(res)
  })
  router.post('/forgot-password', strict, async (req, res) => {
    // Responde antes de enviar, para não revelar pelo tempo se o e-mail existe.
    const { email } = parse(forgotPasswordSchema, req.body)
    noContent(res)
    await auth.forgotPassword(email).catch((err) => req.log.error({ err }, 'Falha ao enviar recuperação de senha'))
  })
  router.post('/reset-password', strict, async (req, res) => {
    const { token, password } = parse(resetPasswordSchema, req.body)
    await auth.resetPassword(token, password)
    noContent(res)
  })

  router.get('/me', async (req, res) => void res.json(req.user ? await auth.profile(req.user.id) : null))
  router.patch('/me', requireAuth, async (req, res) => {
    await auth.updateAccount(userOf(req).id, parse(updateAccountSchema, req.body).name)
    res.json(await auth.profile(userOf(req).id))
  })
  router.post('/me/password', strict, requireAuth, async (req, res) => {
    const { currentPassword, newPassword } = parse(changePasswordSchema, req.body)
    setSession(res, await auth.changePassword(userOf(req).id, currentPassword, newPassword))
    noContent(res)
  })

  if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
    router.get('/google', (_req, res) => {
      const state = randomToken(16)
      res.cookie(STATE_COOKIE, state, { ...cookie, maxAge: 10 * 60_000 })
      const params = new URLSearchParams({
        client_id: env.GOOGLE_CLIENT_ID!, redirect_uri: redirectUri, response_type: 'code', scope: 'openid email profile', state,
      })
      res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`)
    })
    router.get('/google/callback', strict, async (req, res) => {
      const fail = () => res.redirect('/entrar?erro=google')
      const expected = req.cookies?.[STATE_COOKIE]
      const { state, code } = req.query
      res.clearCookie(STATE_COOKIE, cookie)
      if (typeof expected !== 'string' || typeof state !== 'string' || typeof code !== 'string' || !safeEqual(expected, state)) return fail()
      try {
        const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          body: new URLSearchParams({
            code, client_id: env.GOOGLE_CLIENT_ID!, client_secret: env.GOOGLE_CLIENT_SECRET!, redirect_uri: redirectUri, grant_type: 'authorization_code',
          }),
          signal: AbortSignal.timeout(10_000),
        })
        if (!tokenRes.ok) return fail()
        const { access_token } = (await tokenRes.json()) as { access_token: string }
        const profileRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
          headers: { authorization: `Bearer ${access_token}` },
          signal: AbortSignal.timeout(10_000),
        })
        if (!profileRes.ok) return fail()
        setSession(res, await auth.loginWithGoogle((await profileRes.json()) as GoogleProfile))
        res.redirect('/painel')
      } catch (err) {
        req.log.error({ err }, 'Falha no login com Google')
        fail()
      }
    })
  }
  return router
}

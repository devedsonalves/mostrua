import type { z } from 'zod'
import type { SessionUser, RegisterInput, loginSchema } from '@mostrua/contracts'
import { AppError, badRequest, conflict, isUniqueViolation, unauthorized } from '../../core/errors.js'
import { hashPassword, randomToken, sha256, verifyPassword } from '../../core/crypto.js'
import type { Mailer } from '../../infra/mailer.js'
import type { AuthRepository } from './auth.repository.js'

export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000
const RESET_TTL_MS = 60 * 60 * 1000

export interface GoogleProfile {
  sub: string
  email: string
  email_verified: boolean
  name?: string
}

export const createAuthService = (deps: { repo: AuthRepository; mailer: Mailer; appUrl: string }) => {
  const { repo, mailer, appUrl } = deps
  // Comparado quando a conta não existe, para o tempo de resposta não revelar e-mails cadastrados.
  const dummyHash = hashPassword(randomToken())

  const startSession = async (userId: string) => {
    const token = randomToken()
    await repo.insertSession(sha256(token), userId, new Date(Date.now() + SESSION_TTL_MS))
    return token
  }

  return {
    userFromSession: (token: string) => repo.userBySession(sha256(token)),

    async profile(userId: string): Promise<SessionUser> {
      const [user, stores] = await Promise.all([repo.findById(userId), repo.storesOf(userId)])
      if (!user) throw unauthorized()
      return { id: user.id, name: user.name, email: user.email, hasPassword: Boolean(user.passwordHash), stores }
    },

    async register(input: RegisterInput) {
      const passwordHash = await hashPassword(input.password)
      try {
        const user = await repo.insertUser({ name: input.name, email: input.email, passwordHash })
        return { userId: user.id, token: await startSession(user.id) }
      } catch (e) {
        if (isUniqueViolation(e)) throw conflict('Este e-mail já tem uma conta', { email: 'Este e-mail já tem uma conta. Entre ou recupere a senha' })
        throw e
      }
    },

    async login(input: z.output<typeof loginSchema>) {
      const user = await repo.findByEmail(input.email)
      const ok = await verifyPassword(user?.passwordHash ?? (await dummyHash), input.password)
      if (!user?.passwordHash || !ok) throw new AppError(401, 'invalid_credentials', 'E-mail ou senha incorretos')
      return { userId: user.id, token: await startSession(user.id) }
    },

    async loginWithGoogle(profile: GoogleProfile) {
      if (!profile.email_verified) throw unauthorized('Confirme seu e-mail no Google antes de entrar')
      const email = profile.email.toLowerCase()
      let user = await repo.findByGoogleId(profile.sub)
      if (!user) {
        user = await repo.findByEmail(email)
        if (user) {
          // O e-mail do cadastro por senha nunca foi confirmado; quem provou ser dono dele é o Google.
          // Invalidar a senha antiga impede que um cadastro prévio feito por terceiros continue com acesso.
          await repo.updateUser(user.id, { googleId: profile.sub, passwordHash: null })
          await repo.deleteSessionsOf(user.id)
        } else {
          user = await repo.insertUser({ name: profile.name ?? email.split('@')[0]!, email, googleId: profile.sub })
        }
      }
      return startSession(user.id)
    },

    logout: (token: string) => repo.deleteSession(sha256(token)),

    async forgotPassword(email: string) {
      const user = await repo.findByEmail(email)
      if (!user) return
      const token = randomToken()
      await repo.replaceReset(user.id, sha256(token), new Date(Date.now() + RESET_TTL_MS))
      await mailer.send({
        to: user.email,
        subject: 'Crie uma nova senha na Mostrua',
        text: `Olá, ${user.name}!\n\nPara criar uma nova senha, abra o link abaixo. Ele vale por 1 hora e só funciona uma vez.\n\n${appUrl}/redefinir-senha?token=${token}\n\nSe não foi você, ignore este e-mail.`,
      })
    },

    async resetPassword(token: string, password: string) {
      const reset = await repo.consumeReset(sha256(token))
      if (!reset) throw badRequest('Este link expirou ou já foi usado. Peça um novo')
      await repo.updateUser(reset.userId, { passwordHash: await hashPassword(password) })
      await repo.deleteSessionsOf(reset.userId)
    },

    updateAccount: (userId: string, name: string) => repo.updateUser(userId, { name }),

    /** Encerra as outras sessões e devolve uma nova para quem trocou a senha. */
    async changePassword(userId: string, currentPassword: string, newPassword: string) {
      const user = await repo.findById(userId)
      if (!user) throw unauthorized()
      if (user.passwordHash && !(await verifyPassword(user.passwordHash, currentPassword))) {
        throw badRequest('Senha atual incorreta', { currentPassword: 'Senha atual incorreta' })
      }
      await repo.updateUser(userId, { passwordHash: await hashPassword(newPassword) })
      await repo.deleteSessionsOf(userId)
      return startSession(userId)
    },

    deleteExpired: () => repo.deleteExpired(),
  }
}
export type AuthService = ReturnType<typeof createAuthService>

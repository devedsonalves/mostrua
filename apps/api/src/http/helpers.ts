import type { Request, Response } from 'express'
import type { z } from 'zod'
import { idSchema, type Role } from '@mostrua/contracts'
import { AppError, notFound } from '../core/errors.js'

export interface AuthUser {
  id: string
  name: string
  email: string
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser
      tenant?: { storeId: string; role: Role }
    }
  }
}

export const parse = <S extends z.ZodType>(schema: S, value: unknown): z.output<S> => {
  const result = schema.safeParse(value ?? {})
  if (result.success) return result.data
  const fields: Record<string, string> = {}
  for (const issue of result.error.issues) fields[issue.path.join('.') || '_'] ??= issue.message
  throw new AppError(422, 'validation', 'Confira os campos destacados', fields)
}

export const idParam = (req: Request, name: string) => {
  const result = idSchema.safeParse(req.params[name])
  if (!result.success) throw notFound()
  return result.data
}
export const strParam = (req: Request, name: string) => String(req.params[name] ?? '')

/** Contexto de quem age e em qual loja; só existe depois de `requireAuth` e `requireMember`. */
export interface Actor {
  userId: string
  storeId: string
  role: Role
}
export const actorOf = (req: Request): Actor => {
  if (!req.user || !req.tenant) throw new Error('Rota sem requireAuth/requireMember')
  return { userId: req.user.id, ...req.tenant }
}
export const userOf = (req: Request): AuthUser => {
  if (!req.user) throw new Error('Rota sem requireAuth')
  return req.user
}

export const noContent = (res: Response) => void res.status(204).end()

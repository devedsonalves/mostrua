import { z } from 'zod'
import { slugSchema } from './common.js'
import { PRESETS } from './theme.js'
import { phoneSchema } from './store.js'

const email = z.email('Informe um e-mail válido').max(200).transform((v) => v.toLowerCase())
const password = z.string().min(8, 'Use pelo menos 8 caracteres').max(128)

export const loginSchema = z.object({ email, password: z.string().min(1, 'Informe a senha').max(128) })
export const registerSchema = z.object({ name: z.string().trim().min(2, 'Informe seu nome').max(80), email, password })
export const forgotPasswordSchema = z.object({ email })
export const resetPasswordSchema = z.object({ token: z.string().min(20).max(200), password })
export const updateAccountSchema = z.object({ name: z.string().trim().min(2, 'Informe seu nome').max(80) })
export const changePasswordSchema = z.object({ currentPassword: z.string().max(128), newPassword: password })
/** Palavra que a pessoa digita para confirmar a exclusão da conta. */
export const DELETE_ACCOUNT_WORD = 'EXCLUIR'
export const deleteAccountSchema = z.object({
  /** Obrigatória para contas com senha; contas só do Google confirmam pela palavra. */
  password: z.string().max(128).optional(),
  confirmation: z.string().trim().refine((v) => v.toUpperCase() === DELETE_ACCOUNT_WORD, `Digite ${DELETE_ACCOUNT_WORD} para confirmar`),
})

/** Etapas 2 a 4 do cadastro: loja, estilo base e WhatsApp. */
export const createStoreSchema = z.object({
  name: z.string().trim().min(2, 'Informe o nome da loja').max(60),
  slug: slugSchema,
  segment: z.string().trim().max(60).default(''),
  preset: z.enum(PRESETS),
  whatsapp: phoneSchema.or(z.literal('')),
})

export type RegisterInput = z.infer<typeof registerSchema>
export type CreateStoreInput = z.infer<typeof createStoreSchema>

export type Role = 'owner' | 'staff'
/** O que some junto com a conta: lojas em que a pessoa é a única proprietária. */
export interface AccountDeletionPreview {
  requiresPassword: boolean
  storesDeleted: { id: string; name: string; slug: string }[]
  storesKept: { id: string; name: string; slug: string }[]
}
export interface SessionUser {
  id: string
  name: string
  email: string
  hasPassword: boolean
  stores: { id: string; name: string; slug: string; role: Role }[]
}
export interface AppConfig {
  googleEnabled: boolean
  storeRootDomain: string
  /** Endereço da plataforma; as lojas em domínio próprio apontam para cá as páginas legais. */
  appUrl: string
}

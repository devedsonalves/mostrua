import { z } from 'zod'
import { mediaUrlSchema, slugSchema } from './common.js'
import type { Role } from './auth.js'
import { normalizePhone } from './whatsapp.js'
import type { Theme } from './theme.js'
import type { PlanId } from './billing.js'

export const phoneSchema = z
  .string()
  .max(30)
  .transform(normalizePhone)
  .refine((v) => /^\d{12,15}$/.test(v), 'Informe o número com DDD, por exemplo (11) 91234-5678')

export const VISIBILITIES = ['public', 'password', 'maintenance'] as const
export type Visibility = (typeof VISIBILITIES)[number]

const handle = z.string().trim().max(60).regex(/^@?[\w.-]*$/, 'Informe só o nome de usuário').transform((v) => v.replace(/^@/, ''))

export const socialSchema = z.object({ instagram: handle, facebook: handle, tiktok: handle, pinterest: handle })
export type Social = z.infer<typeof socialSchema>

export const updateStoreSchema = z
  .object({
    name: z.string().trim().min(2, 'Informe o nome da loja').max(60),
    slug: slugSchema,
    segment: z.string().trim().max(60),
    description: z.string().trim().max(400),
    email: z.email('Informe um e-mail válido').or(z.literal('')),
    address: z.string().trim().max(200),
    openingHours: z.string().trim().max(120),
    whatsapp: phoneSchema.or(z.literal('')),
    whatsappTemplate: z.string().trim().min(5, 'Escreva a mensagem').max(400).refine((v) => v.includes('{produto}'), 'Inclua {produto} na mensagem'),
    social: socialSchema,
    maxInstallments: z.number().int().min(1).max(24),
    seoTitle: z.string().trim().max(70),
    seoDescription: z.string().trim().max(170),
    ogImageUrl: mediaUrlSchema.nullable(),
  })
  .partial()
export type UpdateStoreInput = z.infer<typeof updateStoreSchema>

export const updateVisibilitySchema = z
  .object({ visibility: z.enum(VISIBILITIES), password: z.string().min(4, 'Use pelo menos 4 caracteres').max(60).optional() })
export const domainSchema = z.object({
  hostname: z
    .string()
    .trim()
    .toLowerCase()
    .max(253)
    .regex(/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/, 'Informe um domínio como www.sualoja.com.br'),
})

export interface DomainInfo {
  hostname: string
  status: 'pending' | 'verified'
  lastCheckedAt: string | null
  records: { type: 'CNAME' | 'TXT'; name: string; value: string }[]
}

export interface StoreDetails {
  id: string
  name: string
  slug: string
  segment: string
  description: string
  email: string
  address: string
  openingHours: string
  whatsapp: string
  whatsappTemplate: string
  social: Social
  maxInstallments: number
  seoTitle: string
  seoDescription: string
  ogImageUrl: string | null
  visibility: Visibility
  hasPassword: boolean
  publishedAt: string | null
  plan: PlanId
  theme: Theme
  draftTheme: Theme
  domain: DomainInfo | null
  role: Role
}

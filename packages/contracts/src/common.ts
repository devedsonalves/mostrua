import { z } from 'zod'

export const idSchema = z.uuid()

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2, 'Use pelo menos 2 caracteres')
  .max(60, 'Use no máximo 60 caracteres')
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use apenas letras minúsculas, números e hífens')

/** URL de mídia gerada pela própria plataforma (disco local ou S3/CDN). */
export const mediaUrlSchema = z.string().max(500).regex(/^(\/media\/|https?:\/\/)[^\s"'<>\\]+$/, 'Imagem inválida')

export const hexColorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use uma cor no formato #RRGGBB')

export interface Paginated<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}

export interface ApiErrorBody {
  error: { code: string; message: string; fields?: Record<string, string> }
}

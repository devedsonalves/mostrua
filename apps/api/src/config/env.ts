import { z } from 'zod'

const optional = z.string().optional().transform((v) => v || undefined)
const DEV_SECRET = 'dev-secret-dev-secret-dev-secret-dev'

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().default(3333),
    APP_URL: z.url().default('http://localhost:5180').transform((v) => v.replace(/\/$/, '')),
    STORE_ROOT_DOMAIN: z.string().default('mostrua.app'),
    DOMAIN_CNAME_TARGET: z.string().default('lojas.mostrua.app'),
    DATABASE_URL: z.string(),
    REDIS_URL: optional,
    APP_SECRET: z.string().min(32).default(DEV_SECRET),
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),
    STORAGE_DRIVER: z.enum(['local', 's3']).default('local'),
    UPLOAD_DIR: z.string().default('./uploads'),
    S3_BUCKET: optional,
    S3_REGION: z.string().default('auto'),
    S3_ENDPOINT: optional,
    S3_ACCESS_KEY_ID: optional,
    S3_SECRET_ACCESS_KEY: optional,
    S3_PUBLIC_URL: optional,
    SMTP_URL: optional,
    MAIL_FROM: z.string().default('Mostrua <nao-responda@mostrua.app>'),
    GOOGLE_CLIENT_ID: optional,
    GOOGLE_CLIENT_SECRET: optional,
    WEB_DIST: z.string().default('../web/dist'),
  })
  .refine((e) => e.NODE_ENV !== 'production' || e.APP_SECRET !== DEV_SECRET, 'APP_SECRET precisa ser definido em produção')
  .refine(
    (e) => e.STORAGE_DRIVER !== 's3' || (e.S3_BUCKET && e.S3_PUBLIC_URL && e.S3_ACCESS_KEY_ID && e.S3_SECRET_ACCESS_KEY),
    'STORAGE_DRIVER=s3 exige S3_BUCKET, S3_PUBLIC_URL, S3_ACCESS_KEY_ID e S3_SECRET_ACCESS_KEY',
  )

export type Env = z.output<typeof envSchema>

export const loadEnv = (source: NodeJS.ProcessEnv = process.env): Env => {
  const parsed = envSchema.safeParse(source)
  if (!parsed.success) throw new Error(`Variáveis de ambiente inválidas:\n${z.prettifyError(parsed.error)}`)
  return parsed.data
}

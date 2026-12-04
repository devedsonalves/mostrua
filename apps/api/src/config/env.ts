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
    // Monitoramento de erros. Vazio = desligado.
    SENTRY_DSN: optional,
    /** DSN do projeto do navegador (painel e lojas). Pode ser o mesmo da API. */
    SENTRY_WEB_DSN: optional,
    SENTRY_ENVIRONMENT: optional,
    /** Versão publicada (ex.: o SHA do commit), para saber em qual deploy o erro apareceu. */
    SENTRY_RELEASE: optional,
    // Cobrança dos planos. Vazio = planos pagos indisponíveis (o gratuito funciona normalmente).
    /** Chave da API do Asaas. A de testes começa com $aact_hmlg_ e a de produção com $aact_prod_; o endereço da API sai daí. */
    ASAAS_API_KEY: optional,
    /** Token que o Asaas manda no cabeçalho asaas-access-token de cada webhook (32 a 255 caracteres). */
    ASAAS_WEBHOOK_TOKEN: optional,
    /** Só para apontar para outro endereço da API; normalmente fica vazio. */
    ASAAS_API_URL: optional,
  })
  .refine((e) => e.NODE_ENV !== 'production' || e.APP_SECRET !== DEV_SECRET, 'APP_SECRET precisa ser definido em produção')
  .refine(
    (e) => e.STORAGE_DRIVER !== 's3' || (e.S3_BUCKET && e.S3_PUBLIC_URL && e.S3_ACCESS_KEY_ID && e.S3_SECRET_ACCESS_KEY),
    'STORAGE_DRIVER=s3 exige S3_BUCKET, S3_PUBLIC_URL, S3_ACCESS_KEY_ID e S3_SECRET_ACCESS_KEY',
  )

  .refine(
    (e) => !e.ASAAS_API_KEY || (e.ASAAS_WEBHOOK_TOKEN && e.ASAAS_WEBHOOK_TOKEN.length >= 32 && !/\s/.test(e.ASAAS_WEBHOOK_TOKEN)),
    'ASAAS_API_KEY exige ASAAS_WEBHOOK_TOKEN com pelo menos 32 caracteres e sem espaços',
  )
  .refine(
    (e) => e.NODE_ENV !== 'production' || !e.ASAAS_API_KEY || e.ASAAS_API_KEY.startsWith('$aact_prod_') || Boolean(e.ASAAS_API_URL),
    'Em produção, use a chave de produção do Asaas ($aact_prod_...)',
  )

export type Env = z.output<typeof envSchema>

export const loadEnv = (source: NodeJS.ProcessEnv = process.env): Env => {
  const parsed = envSchema.safeParse(source)
  if (!parsed.success) throw new Error(`Variáveis de ambiente inválidas:\n${z.prettifyError(parsed.error)}`)
  return parsed.data
}

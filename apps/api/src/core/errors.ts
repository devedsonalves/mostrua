export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message)
  }
}
export const badRequest = (message: string, fields?: Record<string, string>) => new AppError(400, 'bad_request', message, fields)
export const unauthorized = (message = 'Entre na sua conta para continuar') => new AppError(401, 'unauthorized', message)
export const forbidden = (message = 'Você não tem permissão para fazer isso') => new AppError(403, 'forbidden', message)
export const notFound = (message = 'Não encontrado') => new AppError(404, 'not_found', message)
/** Recurso fora do plano atual. O painel usa o código para oferecer a troca de plano. */
export const planLimit = (message: string) => new AppError(403, 'plan_limit', message)
export const conflict = (message: string, fields?: Record<string, string>) => new AppError(409, 'conflict', message, fields)

/** Drizzle encapsula o erro do driver em `cause`. */
export const isUniqueViolation = (error: unknown): boolean => {
  const e = error as { code?: string; cause?: { code?: string } } | null
  return e?.code === '23505' || e?.cause?.code === '23505'
}

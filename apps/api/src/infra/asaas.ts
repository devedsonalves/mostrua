import { AppError } from '../core/errors.js'

/**
 * O que a cobrança precisa de um gateway. Os testes usam uma implementação em memória;
 * trocar de provedor é escrever outra implementação desta interface.
 */
export interface PaymentGateway {
  createCustomer(input: GatewayPayer & { externalReference: string }): Promise<{ id: string }>
  updateCustomer(id: string, input: GatewayPayer): Promise<void>
  createSubscription(input: {
    customer: string
    /** Em reais, como o Asaas espera. */
    value: number
    cycle: 'MONTHLY' | 'YEARLY'
    /** AAAA-MM-DD, no fuso de Brasília. */
    nextDueDate: string
    description: string
    externalReference: string
  }): Promise<{ id: string }>
  /** Encerra a assinatura e apaga as cobranças ainda não pagas. Já removida não é erro. */
  cancelSubscription(id: string): Promise<void>
  subscriptionPayments(subscriptionId: string): Promise<GatewayPayment[]>
  getPayment(id: string): Promise<GatewayPayment>
}

export interface GatewayPayer {
  name: string
  /** Só dígitos e letras (CNPJ alfanumérico). */
  document: string
  email: string
}

export interface GatewayPayment {
  id: string
  subscription: string | null
  status: string
  value: number
  dueDate: string
  invoiceUrl: string | null
}

const TIMEOUT_MS = 15_000

export const asaasBaseUrl = (apiKey: string, override?: string) =>
  override ?? (apiKey.startsWith('$aact_prod_') ? 'https://api.asaas.com/v3' : 'https://api-sandbox.asaas.com/v3')

export const createAsaasGateway = ({ apiKey, baseUrl }: { apiKey: string; baseUrl: string }): PaymentGateway => {
  const call = async <T>(method: string, path: string, body?: object): Promise<T> => {
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers: { access_token: apiKey, 'Content-Type': 'application/json', 'User-Agent': 'Mostrua/1.0' },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    const text = await res.text()
    const data = text ? JSON.parse(text) : {}
    if (res.ok) return data as T
    const description: string | undefined = data?.errors?.[0]?.description
    // 400 é erro nos dados enviados (ex.: CPF recusado): a mensagem do Asaas é útil para a pessoa.
    if (res.status === 400 && description) throw new AppError(422, 'billing_rejected', description)
    const error = new Error(`Asaas ${method} ${path} respondeu ${res.status}: ${description ?? text.slice(0, 200)}`)
    Object.assign(error, { status: res.status })
    throw error
  }

  const toPayment = (p: Record<string, unknown>): GatewayPayment => ({
    id: String(p.id),
    subscription: typeof p.subscription === 'string' ? p.subscription : null,
    status: String(p.status),
    value: Number(p.value),
    dueDate: String(p.dueDate),
    invoiceUrl: typeof p.invoiceUrl === 'string' ? p.invoiceUrl : null,
  })

  const payer = ({ name, document, email }: GatewayPayer) => ({ name, cpfCnpj: document, email })

  return {
    createCustomer: ({ externalReference, ...input }) =>
      call<{ id: string }>('POST', '/customers', { ...payer(input), externalReference }),
    async updateCustomer(id, input) {
      await call('PUT', `/customers/${encodeURIComponent(id)}`, payer(input))
    },
    createSubscription: (input) => call<{ id: string }>('POST', '/subscriptions', { ...input, billingType: 'UNDEFINED' }),
    async cancelSubscription(id) {
      try {
        await call('DELETE', `/subscriptions/${encodeURIComponent(id)}`)
      } catch (e) {
        if ((e as { status?: number }).status !== 404) throw e
      }
    },
    async subscriptionPayments(id) {
      const res = await call<{ data: Record<string, unknown>[] }>('GET', `/subscriptions/${encodeURIComponent(id)}/payments`)
      return res.data.map(toPayment)
    },
    getPayment: async (id) => toPayment(await call<Record<string, unknown>>('GET', `/payments/${encodeURIComponent(id)}`)),
  }
}

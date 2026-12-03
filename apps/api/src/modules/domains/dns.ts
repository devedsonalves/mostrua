import { resolveCname, resolveTxt } from 'node:dns/promises'

export interface DnsVerifier {
  verify(hostname: string, token: string): Promise<{ txt: boolean; cname: boolean }>
}
export const txtRecordName = (hostname: string) => `_mostrua.${hostname}`

/** O TXT prova a posse do domínio; o CNAME garante que o tráfego chega até nós. */
export const createDnsVerifier = (target: string): DnsVerifier => ({
  async verify(hostname, token) {
    const [txt, cname] = await Promise.all([
      resolveTxt(txtRecordName(hostname)).catch(() => []),
      resolveCname(hostname).catch(() => []),
    ])
    return {
      txt: txt.some((chunks) => chunks.join('') === token),
      cname: cname.some((value) => value.toLowerCase().replace(/\.$/, '') === target),
    }
  },
})

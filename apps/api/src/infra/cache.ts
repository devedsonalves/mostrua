import type { Redis } from 'ioredis'

export interface Cache {
  remember<T>(key: string, ttlSeconds: number, load: () => Promise<T>): Promise<T>
  forget(...keys: string[]): Promise<void>
}

export const createRedisCache = (redis: Redis): Cache => ({
  async remember(key, ttl, load) {
    // Redis fora do ar degrada para o banco, sem derrubar a loja.
    const hit = await redis.get(key).catch(() => null)
    if (hit !== null) return JSON.parse(hit)
    const value = await load()
    if (value !== null && value !== undefined) await redis.set(key, JSON.stringify(value), 'EX', ttl).catch(() => null)
    return value
  },
  async forget(...keys) {
    if (keys.length) await redis.del(...keys).catch(() => null)
  },
})

/** Serve a uma única instância e aos testes. Serializa para ter a mesma semântica do Redis. */
export const createMemoryCache = (): Cache => {
  const entries = new Map<string, { json: string; expires: number }>()
  return {
    async remember(key, ttl, load) {
      const hit = entries.get(key)
      if (hit && hit.expires > Date.now()) return JSON.parse(hit.json)
      const value = await load()
      if (value !== null && value !== undefined) {
        if (entries.size > 2000) entries.clear()
        entries.set(key, { json: JSON.stringify(value), expires: Date.now() + ttl * 1000 })
      }
      return value
    },
    async forget(...keys) {
      for (const key of keys) entries.delete(key)
    },
  }
}

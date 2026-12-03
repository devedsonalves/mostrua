import { storage } from '@/shared/lib/utils'

const KEY = 'mostrua:loja'
export const activeStore = { get: () => storage.get<string | null>(KEY, null), set: (id: string) => storage.set(KEY, id) }

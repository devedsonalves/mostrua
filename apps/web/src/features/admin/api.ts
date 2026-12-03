import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createContext, useContext } from 'react'
import type { AppConfig, Category, Overview, ProductDetails, ProductList, ProductPerformance, SessionUser, StoreDetails } from '@mostrua/contracts'
import { api } from '@/shared/api/client'

export const sessionKey = ['session'] as const
export const useSession = () => useQuery({ queryKey: sessionKey, queryFn: () => api.get<SessionUser | null>('/auth/me'), staleTime: 5 * 60_000 })
export const useAppConfig = () => useQuery({ queryKey: ['config'], queryFn: () => api.get<AppConfig>('/config'), staleTime: Infinity })

export interface AdminContext {
  user: SessionUser
  store: StoreDetails
  selectStore: (id: string) => void
}
export const AdminStoreContext = createContext<AdminContext | null>(null)
export const useAdmin = () => {
  const value = useContext(AdminStoreContext)
  if (!value) throw new Error('useAdmin fora do AdminLayout')
  return value
}

/** Toda chave de cache começa pela loja: trocar de loja nunca mostra dados da outra. */
export const storeKey = (storeId: string, ...rest: unknown[]) => ['store', storeId, ...rest]
export const useStorePath = () => `/stores/${useAdmin().store.id}`

export const useOverview = () => {
  const { store } = useAdmin()
  return useQuery({ queryKey: storeKey(store.id, 'overview'), queryFn: () => api.get<Overview>(`/stores/${store.id}/overview`) })
}
export const useCategories = () => {
  const { store } = useAdmin()
  return useQuery({ queryKey: storeKey(store.id, 'categories'), queryFn: () => api.get<Category[]>(`/stores/${store.id}/categories`) })
}
export const useProducts = (query: string) => {
  const { store } = useAdmin()
  return useQuery({
    queryKey: storeKey(store.id, 'products', query),
    queryFn: () => api.get<ProductList>(`/stores/${store.id}/products${query}`),
    placeholderData: (previous) => previous,
  })
}
export const useProduct = (id: string | undefined) => {
  const { store } = useAdmin()
  return useQuery({
    queryKey: storeKey(store.id, 'product', id),
    queryFn: () => api.get<ProductDetails>(`/stores/${store.id}/products/${id}`),
    enabled: Boolean(id),
  })
}
export const useProductPerformance = (id: string) => {
  const { store } = useAdmin()
  return useQuery({ queryKey: storeKey(store.id, 'performance', id), queryFn: () => api.get<ProductPerformance>(`/stores/${store.id}/products/${id}/performance`) })
}

/** Catálogo, visão geral e contadores dependem uns dos outros. */
export const useInvalidateCatalog = () => {
  const client = useQueryClient()
  const { store } = useAdmin()
  return () =>
    Promise.all(['products', 'product', 'categories', 'overview'].map((k) => client.invalidateQueries({ queryKey: storeKey(store.id, k) })))
}

/** Ações da loja que devolvem a loja atualizada. */
export const useStoreMutation = <V = void>(run: (path: string, vars: V) => Promise<StoreDetails>) => {
  const client = useQueryClient()
  const { store } = useAdmin()
  return useMutation({
    mutationFn: (vars: V) => run(`/stores/${store.id}`, vars),
    onSuccess: (next) => {
      client.setQueryData(storeKey(store.id, 'details'), next)
      void client.invalidateQueries({ queryKey: storeKey(store.id, 'overview') })
      if (next.name !== store.name || next.slug !== store.slug) void client.invalidateQueries({ queryKey: sessionKey })
    },
  })
}

export const useUpload = () => {
  const path = useStorePath()
  return async (file: File) => {
    if (!file.type.startsWith('image/')) throw new Error(`“${file.name}” não é uma imagem`)
    if (file.size > 10 * 1024 * 1024) throw new Error(`“${file.name}” passa de 10 MB`)
    const form = new FormData()
    form.append('file', file)
    return (await api.post<{ url: string }>(`${path}/media`, form)).url
  }
}

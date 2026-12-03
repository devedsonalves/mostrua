import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query'
import type { Facets, Paginated, StorefrontProduct, StorefrontProductDetails } from '@mostrua/contracts'
import { api, toQuery } from '@/shared/api/client'
import { useStorefront } from './context'

type Params = Record<string, string | number | undefined | null>
const usePath = () => `/public/stores/${useStorefront().store.slug}`

export const useCatalog = (params: Params, enabled = true) => {
  const path = usePath()
  return useInfiniteQuery({
    queryKey: [path, 'products', params],
    queryFn: ({ pageParam }) => api.get<Paginated<StorefrontProduct>>(`${path}/products${toQuery({ ...params, page: pageParam })}`),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page * last.pageSize < last.total ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
    enabled,
  })
}
export const useShelf = (params: Params, enabled = true) => {
  const path = usePath()
  return useQuery({ queryKey: [path, 'shelf', params], queryFn: () => api.get<Paginated<StorefrontProduct>>(`${path}/products${toQuery(params)}`), enabled })
}
export const useProductPage = (slug: string | undefined) => {
  const path = usePath()
  return useQuery({ queryKey: [path, 'product', slug], queryFn: () => api.get<StorefrontProductDetails>(`${path}/products/${slug}`), enabled: Boolean(slug) })
}
export const useFacets = () => {
  const path = usePath()
  return useQuery({ queryKey: [path, 'facets'], queryFn: () => api.get<Facets>(`${path}/facets`) })
}
export const usePopularSearches = () => {
  const path = usePath()
  return useQuery({ queryKey: [path, 'popular'], queryFn: () => api.get<string[]>(`${path}/popular-searches`) })
}

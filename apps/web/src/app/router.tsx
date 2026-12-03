import { type RouteObject, createBrowserRouter } from 'react-router'
import { PageLoader } from '@/shared/ui/feedback'
import { ErrorPage } from './error-page'

/** Preenchida pela API quando a página é aberta no subdomínio ou domínio próprio de uma loja. */
const hostStore = document.querySelector<HTMLMetaElement>('meta[name="store-slug"]')?.content || null

const storefront = (slug?: string) => async () => {
  const { StorefrontLayout } = await import('@/features/storefront/layout')
  return { element: <StorefrontLayout hostSlug={slug} /> }
}
const storefrontPages: RouteObject[] = [
  { index: true, lazy: async () => ({ Component: (await import('@/features/storefront/pages/home')).HomePage }) },
  { path: 'catalogo', lazy: async () => ({ Component: (await import('@/features/storefront/pages/catalog')).CatalogPage }) },
  { path: 'categoria/:category', lazy: async () => ({ Component: (await import('@/features/storefront/pages/catalog')).CatalogPage }) },
  { path: 'produto/:product', lazy: async () => ({ Component: (await import('@/features/storefront/pages/product')).ProductPage }) },
  { path: 'busca', lazy: async () => ({ Component: (await import('@/features/storefront/pages/search')).SearchPage }) },
  { path: '*', element: <ErrorPage notFound /> },
]

const platformRoutes: RouteObject[] = [
  { path: 's/:slug', lazy: storefront(), children: storefrontPages },
  {
    lazy: async () => ({ Component: (await import('@/features/admin/fonts')).AdminFonts }),
    children: [
      { index: true, lazy: async () => ({ Component: (await import('@/features/landing/landing')).LandingPage }) },
      { path: 'termos', lazy: async () => ({ Component: (await import('@/features/legal/terms')).TermsPage }) },
      { path: 'privacidade', lazy: async () => ({ Component: (await import('@/features/legal/privacy')).PrivacyPage }) },
      { path: 'cookies', lazy: async () => ({ Component: (await import('@/features/legal/cookies')).CookiesPage }) },
      { path: 'entrar', lazy: async () => ({ Component: (await import('@/features/auth/login')).LoginPage }) },
      { path: 'cadastro', lazy: async () => ({ Component: (await import('@/features/auth/onboarding')).OnboardingPage }) },
      { path: 'recuperar-senha', lazy: async () => ({ Component: (await import('@/features/auth/password')).ForgotPasswordPage }) },
      { path: 'redefinir-senha', lazy: async () => ({ Component: (await import('@/features/auth/password')).ResetPasswordPage }) },
      {
        path: 'painel',
        lazy: async () => ({ Component: (await import('@/features/admin/layout/admin-layout')).AdminLayout }),
        children: [
          { index: true, lazy: async () => ({ Component: (await import('@/features/admin/overview/overview')).OverviewPage }) },
          { path: 'produtos', lazy: async () => ({ Component: (await import('@/features/admin/products/list')).ProductsPage }) },
          { path: 'produtos/novo', lazy: async () => ({ Component: (await import('@/features/admin/products/editor')).ProductEditorPage }) },
          { path: 'produtos/:id', lazy: async () => ({ Component: (await import('@/features/admin/products/details')).ProductDetailsPage }) },
          { path: 'produtos/:id/editar', lazy: async () => ({ Component: (await import('@/features/admin/products/editor')).ProductEditorPage }) },
          { path: 'categorias', lazy: async () => ({ Component: (await import('@/features/admin/categories/categories')).CategoriesPage }) },
          { path: 'personalizar', lazy: async () => ({ Component: (await import('@/features/admin/customizer/customizer')).CustomizerPage }) },
          { path: 'configuracoes', lazy: async () => ({ Component: (await import('@/features/admin/settings/settings')).SettingsPage }) },
        ],
      },
    ],
  },
  { path: '*', element: <ErrorPage notFound /> },
]

export const router = createBrowserRouter([
  {
    errorElement: <ErrorPage />,
    hydrateFallbackElement: <PageLoader />,
    children: hostStore ? [{ path: '/', lazy: storefront(hostStore), children: storefrontPages }] : platformRoutes,
  },
])

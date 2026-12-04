import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import { router } from './app/router'
import { ApiError } from './shared/api/client'
import { initMonitoring, reportError } from './shared/lib/monitoring'
import { ToastProvider } from './shared/ui/toast'
import './index.css'

initMonitoring()

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Erros 4xx não mudam ao repetir.
      retry: (count, error) => !(error instanceof ApiError && error.status < 500 && error.status !== 0) && count < 2,
    },
  },
})

// Erros de renderização que nenhuma fronteira pegou. Os das rotas são reportados pela ErrorPage.
createRoot(document.getElementById('root')!, {
  onUncaughtError: (error) => reportError(error, { origin: 'react' }),
}).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </QueryClientProvider>
  </StrictMode>,
)

import { useEffect } from 'react'
import { Link, isRouteErrorResponse, useRouteError } from 'react-router'
import { reportError } from '@/shared/lib/monitoring'

export const ErrorPage = ({ notFound = false }: { notFound?: boolean }) => {
  const error = useRouteError()
  // Falhas ao carregar ou renderizar uma rota (inclusive pedaços do app que sumiram depois de um deploy).
  useEffect(() => {
    if (error && !(isRouteErrorResponse(error) && error.status < 500)) reportError(error, { origin: 'route' })
  }, [error])
  return <ErrorView notFound={notFound || (isRouteErrorResponse(error) && error.status === 404)} />
}

const ErrorView = ({ notFound }: { notFound: boolean }) => (
  <main className="grid min-h-dvh place-items-center p-6 text-center">
    <div className="max-w-sm">
      <h1 className="text-2xl font-semibold">{notFound ? 'Esta página não existe' : 'A página não carregou'}</h1>
      <p className="mt-2 opacity-75">{notFound ? 'Confira o endereço ou volte ao início.' : 'Recarregue para tentar de novo.'}</p>
      {notFound ? (
        <Link to="/" className="mt-6 inline-flex min-h-11 items-center rounded-full bg-ink px-6 font-medium text-white">Ir para o início</Link>
      ) : (
        <button onClick={() => location.reload()} className="mt-6 min-h-11 rounded-full bg-ink px-6 font-medium text-white">Recarregar</button>
      )}
    </div>
  </main>
)

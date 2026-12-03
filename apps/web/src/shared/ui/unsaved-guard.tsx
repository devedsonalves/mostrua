import { useEffect } from 'react'
import { useBlocker } from 'react-router'
import { ConfirmDialog } from './dialog'

/** Avisa antes de sair com mudanças pendentes, tanto na navegação interna quanto ao fechar a aba. */
export const UnsavedGuard = ({ when }: { when: boolean }) => {
  const blocker = useBlocker(({ currentLocation, nextLocation }) => when && currentLocation.pathname + currentLocation.search !== nextLocation.pathname + nextLocation.search)
  useEffect(() => {
    if (!when) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    addEventListener('beforeunload', warn)
    return () => removeEventListener('beforeunload', warn)
  }, [when])
  return (
    <ConfirmDialog open={blocker.state === 'blocked'} title="Sair sem salvar?" confirmLabel="Descartar alterações" onClose={() => blocker.reset?.()} onConfirm={() => blocker.proceed?.()}>
      As mudanças que você fez nesta página serão perdidas.
    </ConfirmDialog>
  )
}

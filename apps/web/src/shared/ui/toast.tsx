import { CircleCheck, TriangleAlert } from 'lucide-react'
import { type ReactNode, createContext, useCallback, useContext, useMemo, useState } from 'react'
import { errorMessage } from '../api/client'

interface Toast {
  id: number
  text: string
  error: boolean
}
interface ToastApi {
  success: (text: string) => void
  error: (error: unknown) => void
}
const ToastContext = createContext<ToastApi | null>(null)
let nextId = 0

export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const [toasts, setToasts] = useState<Toast[]>([])
  const push = useCallback((text: string, error: boolean) => {
    const id = nextId++
    setToasts((list) => [...list.slice(-2), { id, text, error }])
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), error ? 7000 : 3500)
  }, [])
  const value = useMemo<ToastApi>(() => ({ success: (t) => push(t, false), error: (e) => push(typeof e === 'string' ? e : errorMessage(e), true) }), [push])
  return (
    <ToastContext value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-24 z-50 flex flex-col items-center gap-2 lg:bottom-8">
        {toasts.map((t) => (
          <div key={t.id} className="flex items-center gap-3 rounded-2xl bg-night px-5 py-3 text-[15px] font-medium text-white shadow-lg">
            {t.error ? <TriangleAlert size={18} className="shrink-0 text-[#F2A07A]" /> : <CircleCheck size={18} className="shrink-0 text-[#7BCB95]" />}
            {t.text}
          </div>
        ))}
      </div>
    </ToastContext>
  )
}
export const useToast = () => {
  const value = useContext(ToastContext)
  if (!value) throw new Error('useToast fora do ToastProvider')
  return value
}

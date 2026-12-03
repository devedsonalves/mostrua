import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Monitor, Smartphone } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { type StoreDetails, type Theme, themeSchema } from '@mostrua/contracts'
import { api } from '@/shared/api/client'
import { onPreviewReady, sendTheme } from '@/shared/lib/preview-bridge'
import { cx, useTitle } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { ConfirmDialog } from '@/shared/ui/dialog'
import { Segmented } from '@/shared/ui/form'
import { useToast } from '@/shared/ui/toast'
import { UnsavedGuard } from '@/shared/ui/unsaved-guard'
import { storeKey, useAdmin, useStoreMutation } from '../api'
import { PageHeader, storeUrl } from '../layout/admin-layout'
import { Panels } from './panels'

const SAVE_DELAY = 800
const FRAME_WIDTH = { desktop: 1280, mobile: 390 }
type Device = keyof typeof FRAME_WIDTH
type SaveState = 'saved' | 'pending' | 'invalid' | 'error'
const SAVE_LABEL: Record<SaveState, string> = { saved: 'Rascunho salvo', pending: 'Salvando rascunho', invalid: 'Há campos vazios no teste de produtos', error: 'Sem conexão. O rascunho não foi salvo' }

/** Mostra a loja na largura real do dispositivo, reduzida para caber na tela. */
const Preview = ({ theme, device, slug }: { theme: Theme; device: Device; slug: string }) => {
  const frame = useRef<HTMLIFrameElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const latest = useRef(theme)
  const [size, setSize] = useState({ width: 0, height: 0 })
  useEffect(() => {
    latest.current = theme
    sendTheme(frame.current, theme)
  }, [theme])
  useEffect(() => onPreviewReady(() => frame.current, () => sendTheme(frame.current, latest.current)), [])
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => entry && setSize({ width: entry.contentRect.width, height: entry.contentRect.height }))
    if (box.current) observer.observe(box.current)
    return () => observer.disconnect()
  }, [])
  const width = FRAME_WIDTH[device]
  const scale = Math.min(1, size.width / width) || 1
  return (
    <div ref={box} className="relative h-[70dvh] overflow-hidden rounded-card bg-outer lg:h-full">
      <iframe ref={frame} title="Prévia da loja" src={`${storeUrl(slug)}?preview=1`} className="absolute top-0 origin-top-left border-0 bg-white"
        style={{ width, height: size.height / scale, transform: `scale(${scale})`, left: Math.max(0, (size.width - width * scale) / 2) }} />
    </div>
  )
}

export const CustomizerPage = () => {
  useTitle('Personalizar | Mostrua')
  const { store } = useAdmin()
  const client = useQueryClient()
  const toast = useToast()
  const [theme, setTheme] = useState(store.draftTheme)
  const [saveState, setSaveState] = useState<SaveState>('saved')
  const [device, setDevice] = useState<Device>(() => (matchMedia('(min-width: 1024px)').matches ? 'desktop' : 'mobile'))
  const [pane, setPane] = useState<'edit' | 'preview'>('edit')
  const [discarding, setDiscarding] = useState(false)
  const changed = JSON.stringify(theme) !== JSON.stringify(store.theme)
  const version = useRef(0)

  const change = useCallback((update: (t: Theme) => Theme) => {
    version.current++
    setSaveState('pending')
    setTheme(update)
  }, [])

  const saveDraft = useMutation({
    mutationFn: ({ draft }: { draft: Theme; version: number }) => api.put(`/stores/${store.id}/theme/draft`, draft),
    scope: { id: `draft-${store.id}` },
    onSuccess: (_, vars) => {
      client.setQueryData<StoreDetails>(storeKey(store.id, 'details'), (s) => s && { ...s, draftTheme: vars.draft })
      if (vars.version === version.current) setSaveState('saved')
    },
    onError: () => setSaveState('error'),
  })
  const { mutate } = saveDraft
  useEffect(() => {
    if (!version.current) return
    if (!themeSchema.safeParse(theme).success) return setSaveState('invalid')
    const current = version.current
    const timer = setTimeout(() => mutate({ draft: theme, version: current }), SAVE_DELAY)
    return () => clearTimeout(timer)
  }, [theme, mutate])

  const publish = useStoreMutation<Theme>((path, draft) => api.post(`${path}/theme/publish`, draft))
  const onPublish = () =>
    publish.mutate(theme, {
      onSuccess: (next) => {
        version.current = 0
        setTheme(next.theme)
        setSaveState('saved')
        toast.success('Visual publicado')
      },
      onError: toast.error,
    })

  return (
    <div className="lg:flex lg:h-[calc(100dvh-3.5rem)] lg:flex-col">
      <UnsavedGuard when={saveState !== 'saved'} />
      <PageHeader title="Personalizar">
        <span role="status" className={cx('text-sm', saveState === 'invalid' || saveState === 'error' ? 'font-medium text-accent-ink' : 'text-ink-2')}>{SAVE_LABEL[saveState]}</span>
        {changed && <Button variant="ghost" onClick={() => setDiscarding(true)}>Descartar</Button>}
        <Button loading={publish.isPending} disabled={!changed || saveState === 'invalid'} onClick={onPublish}>Publicar visual</Button>
      </PageHeader>
      <div className="mb-3 lg:hidden"><Segmented label="Modo" value={pane} onChange={setPane} options={[{ value: 'edit', label: 'Editar' }, { value: 'preview', label: 'Ver prévia' }]} /></div>
      <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[360px_minmax(0,1fr)]">
        <div className={cx('min-h-0 lg:block lg:overflow-y-auto lg:rounded-card', pane === 'preview' && 'hidden')}><Panels theme={theme} change={change} /></div>
        <div className={cx('min-h-0 flex-col gap-3 lg:flex', pane === 'edit' ? 'hidden' : 'flex')}>
          <div className="hidden justify-center lg:flex">
            <Segmented label="Dispositivo" value={device} onChange={setDevice} options={[{ value: 'desktop', label: <><Monitor size={17} />Computador</> }, { value: 'mobile', label: <><Smartphone size={17} />Celular</> }]} />
          </div>
          <div className="min-h-0 flex-1"><Preview theme={theme} device={device} slug={store.slug} /></div>
        </div>
      </div>
      <ConfirmDialog open={discarding} title="Descartar o rascunho?" confirmLabel="Descartar rascunho" onClose={() => setDiscarding(false)} onConfirm={() => { change(() => store.theme); setDiscarding(false) }}>
        O visual volta a ser o que está publicado na loja.
      </ConfirmDialog>
    </div>
  )
}

import type { Theme } from '@mostrua/contracts'

/** Protocolo entre o personalizador e a loja aberta no iframe. Só aceita mensagens da mesma origem. */
interface ThemeMessage { type: 'mostrua:theme'; theme: Theme }
interface ReadyMessage { type: 'mostrua:ready' }

export const sendTheme = (frame: HTMLIFrameElement | null, theme: Theme) =>
  frame?.contentWindow?.postMessage({ type: 'mostrua:theme', theme } satisfies ThemeMessage, location.origin)

export const onPreviewReady = (frame: () => HTMLIFrameElement | null, handler: () => void) => {
  const listener = (e: MessageEvent<ReadyMessage>) => {
    if (e.origin === location.origin && e.source === frame()?.contentWindow && e.data?.type === 'mostrua:ready') handler()
  }
  addEventListener('message', listener)
  return () => removeEventListener('message', listener)
}

export const listenTheme = (handler: (theme: Theme) => void) => {
  if (window.parent === window) return () => {}
  const listener = (e: MessageEvent<ThemeMessage>) => {
    if (e.origin === location.origin && e.source === window.parent && e.data?.type === 'mostrua:theme') handler(e.data.theme)
  }
  addEventListener('message', listener)
  window.parent.postMessage({ type: 'mostrua:ready' } satisfies ReadyMessage, location.origin)
  return () => removeEventListener('message', listener)
}

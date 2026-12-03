import '@fontsource-variable/figtree'
import '@fontsource-variable/geist-mono'
import { Outlet } from 'react-router'
import { CookieConsent } from '@/shared/ui/cookie-consent'

/** Mantém as fontes do painel fora do pacote baixado por quem visita uma loja. */
export const AdminFonts = () => (
  <>
    <Outlet />
    <CookieConsent />
  </>
)

import { type StorefrontStore, whatsappUrl } from '@mostrua/contracts'

/** Canal de conversa da loja: WhatsApp e, na falta dele, Instagram ou e-mail. */
export const contactFor = (store: StorefrontStore, message: string): { href: string; label: string; isWhatsapp: boolean } | null => {
  if (store.whatsapp) return { href: whatsappUrl(store.whatsapp, message), label: 'pelo WhatsApp', isWhatsapp: true }
  if (store.social.instagram) return { href: `https://ig.me/m/${store.social.instagram}`, label: 'pelo Instagram', isWhatsapp: false }
  if (store.email) return { href: `mailto:${store.email}?body=${encodeURIComponent(message)}`, label: 'por e-mail', isWhatsapp: false }
  return null
}

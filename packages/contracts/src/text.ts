const stripDiacritics = (value: string) => value.normalize('NFD').replace(/[̀-ͯ]/g, '')

export const slugify = (value: string) =>
  stripDiacritics(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '')

/** Forma usada tanto ao gravar quanto ao consultar, para a busca ignorar acentos e caixa. */
export const normalizeSearch = (value: string) => stripDiacritics(value).toLowerCase().replace(/\s+/g, ' ').trim()

export const htmlToText = (html: string) =>
  html
    .replace(/<\/(p|li|h[1-6])>|<br\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()

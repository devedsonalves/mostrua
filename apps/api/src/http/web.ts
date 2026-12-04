import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import express, { Router } from 'express'
import { type StorefrontResponse, htmlToText } from '@mostrua/contracts'
import type { Env } from '../config/env.js'
import { AppError } from '../core/errors.js'
import type { StorefrontService } from '../modules/storefront/storefront.service.js'
import type { StoresService } from '../modules/stores/stores.service.js'

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const firstImage = (...urls: (string | null | undefined)[]) => urls.find(Boolean) ?? null

interface Meta {
  title: string
  description: string
  image: string | null
  url: string
  noindex?: boolean
  type?: string
  imageAlt?: string
  jsonLd?: object
}

const renderMeta = (m: Meta, slug: string, siteName?: string) => {
  const tag = (attr: string, key: string, value: string) => `<meta ${attr}="${key}" content="${escape(value)}">`
  return [
    `<title>${escape(m.title)}</title>`,
    ...(slug ? [tag('name', 'store-slug', slug)] : []),
    ...(siteName ? [tag('property', 'og:site_name', siteName)] : []),
    tag('name', 'description', m.description),
    tag('property', 'og:type', m.type ?? 'website'),
    tag('property', 'og:title', m.title),
    tag('property', 'og:description', m.description),
    tag('property', 'og:url', m.url),
    tag('property', 'og:locale', 'pt_BR'),
    ...(m.image ? [tag('property', 'og:image', m.image), tag('name', 'twitter:card', 'summary_large_image')] : []),
    ...(m.image && m.imageAlt ? [tag('property', 'og:image:alt', m.imageAlt), tag('property', 'og:image:width', '1200'), tag('property', 'og:image:height', '630')] : []),
    tag('name', 'twitter:title', m.title),
    tag('name', 'twitter:description', m.description),
    m.noindex ? tag('name', 'robots', 'noindex') : `<link rel="canonical" href="${escape(m.url)}">`,
    // `<` escapado: o JSON fica dentro de <script> e não pode fechar a tag.
    ...(m.jsonLd ? [`<script type="application/ld+json">${JSON.stringify(m.jsonLd).replace(/</g, '\\u003c')}</script>`] : []),
  ].join('\n    ')
}

/* ---------- Páginas da plataforma (landing, textos legais e áreas privadas) ---------- */

const PLATFORM_DESCRIPTION =
  'Monte uma vitrine digital com a sua marca em minutos. O cliente escolhe o produto e chama você no WhatsApp com a mensagem pronta. Sem checkout e sem taxa por venda.'

const PLATFORM_PAGES: Record<string, { title: string; description: string }> = {
  '/': { title: 'Mostrua: vitrine digital com venda pelo WhatsApp', description: PLATFORM_DESCRIPTION },
  '/termos': { title: 'Termos de uso | Mostrua', description: 'As regras para usar a Mostrua: o que oferecemos, o que cabe a cada lado e o que não é permitido.' },
  '/privacidade': { title: 'Política de privacidade | Mostrua', description: 'Quais dados a Mostrua trata, por que, por quanto tempo e como exercer seus direitos pela LGPD.' },
  '/cookies': { title: 'Política de cookies | Mostrua', description: 'O que fica guardado no navegador quando você usa a Mostrua e como escolher.' },
}
/** Áreas que não devem aparecer no Google. */
const PRIVATE_PREFIXES = ['/painel', '/entrar', '/cadastro', '/recuperar-senha', '/redefinir-senha']

const platformMeta = (pagePath: string, appUrl: string): Meta => {
  const clean = pagePath.replace(/\/+$/, '') || '/'
  const page = PLATFORM_PAGES[clean]
  const image = `${appUrl}/og.jpg`
  if (!page) {
    return { title: 'Mostrua', description: PLATFORM_DESCRIPTION, image, url: appUrl + clean, noindex: true }
  }
  return {
    ...page, image, url: clean === '/' ? `${appUrl}/` : appUrl + clean,
    imageAlt: 'Vitrine de loja iluminada à noite, com a marca Mostrua',
    jsonLd: clean === '/' ? {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'Organization', '@id': `${appUrl}/#org`, name: 'Mostrua', url: `${appUrl}/`, logo: `${appUrl}/favicon.png` },
        {
          '@type': 'SoftwareApplication', name: 'Mostrua', applicationCategory: 'BusinessApplication', operatingSystem: 'Web',
          description: PLATFORM_DESCRIPTION, url: `${appUrl}/`, publisher: { '@id': `${appUrl}/#org` },
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'BRL', description: 'Plano gratuito' },
        },
      ],
    } : undefined,
  }
}

/**
 * Serve o build da web. Nas lojas, injeta título e Open Graph no HTML, porque o robô do
 * WhatsApp e do Instagram não executa JavaScript ao montar a prévia do link.
 */
export const webRoutes = (deps: { env: Env; stores: StoresService; storefront: StorefrontService }) => {
  const { env, stores, storefront } = deps
  const router = Router()
  const dist = path.resolve(env.WEB_DIST)
  const indexFile = path.join(dist, 'index.html')
  if (!existsSync(indexFile)) return router
  // O DSN do navegador é público por natureza; vai no HTML para a mesma imagem servir qualquer ambiente.
  const sentryMeta = env.SENTRY_WEB_DSN
    ? [
        `<meta name="sentry-dsn" content="${escape(env.SENTRY_WEB_DSN)}">`,
        `<meta name="sentry-environment" content="${escape(env.SENTRY_ENVIRONMENT ?? env.NODE_ENV)}">`,
        ...(env.SENTRY_RELEASE ? [`<meta name="sentry-release" content="${escape(env.SENTRY_RELEASE)}">`] : []),
      ].join('\n    ')
    : ''
  const template = readFileSync(indexFile, 'utf8').replace('</head>', () => (sentryMeta ? `  ${sentryMeta}\n  </head>` : '</head>'))
  const appHost = new URL(env.APP_URL).hostname

  router.use('/assets', express.static(path.join(dist, 'assets'), { immutable: true, maxAge: '1y', fallthrough: false }))
  router.use(express.static(dist, { index: false }))

  const metaFor = async (slug: string, pagePath: string, baseUrl: string): Promise<Meta | null> => {
    const visitor = { preview: false }
    let body: StorefrontResponse
    try {
      body = (await storefront.bundle(slug, visitor)).body
    } catch (e) {
      if (e instanceof AppError && e.status === 404) return null
      throw e
    }
    const origin = new URL(baseUrl).origin
    const absolute = (url: string | null) => (url?.startsWith('/') ? origin + url : url)
    if (body.locked) return { title: body.name, description: '', image: null, url: baseUrl, noindex: true }
    const store = (await stores.findPublic(slug))!
    const description = store.seoDescription || store.description || store.theme.hero.subtitle
    const image = absolute(firstImage(store.ogImageUrl, store.theme.hero.image, store.theme.logoUrl))
    const productSlug = /^\/produto\/([a-z0-9-]+)\/?$/.exec(pagePath)?.[1]
    if (productSlug) {
      const product = await storefront.product(store, productSlug).catch(() => null)
      if (product) {
        return {
          title: product.seoTitle || `${product.name} | ${store.name}`,
          description: product.seoDescription || htmlToText(product.descriptionHtml).slice(0, 170) || description,
          image: absolute(product.images[0]?.url ?? null) ?? image,
          url: `${baseUrl}/produto/${product.slug}`,
          type: 'product',
        }
      }
    }
    const categorySlug = /^\/categoria\/([a-z0-9-]+)\/?$/.exec(pagePath)?.[1]
    const category = categorySlug && body.categories.find((c) => c.slug === categorySlug)
    if (category) {
      return {
        title: `${category.name} | ${store.name}`, description: category.description || description,
        image: absolute(category.coverUrl) ?? image, url: `${baseUrl}/categoria/${category.slug}`,
      }
    }
    return { title: store.seoTitle || store.name, description, image, url: baseUrl + (pagePath === '/' ? '' : pagePath) }
  }

  const isPlatform = (host: string) => host === appHost

  router.get('/robots.txt', async (req, res) => {
    const host = req.hostname.toLowerCase()
    res.type('text/plain').set('Cache-Control', 'public, max-age=3600')
    // Loja em subdomínio ou domínio próprio: pode indexar tudo (lojas fechadas já saem com noindex).
    if (!isPlatform(host) && (await stores.slugFromHost(host))) return void res.send('User-agent: *\nAllow: /\n')
    res.send([
      'User-agent: *',
      'Allow: /',
      ...PRIVATE_PREFIXES.map((p) => `Disallow: ${p}`),
      'Disallow: /api/',
      '',
      `Sitemap: ${env.APP_URL}/sitemap.xml`,
      '',
    ].join('\n'))
  })

  router.get('/sitemap.xml', (req, res, next) => {
    if (!isPlatform(req.hostname.toLowerCase())) return next()
    const urls = Object.keys(PLATFORM_PAGES).map((p) => `  <url><loc>${escape(p === '/' ? `${env.APP_URL}/` : env.APP_URL + p)}</loc></url>`)
    res.type('application/xml').set('Cache-Control', 'public, max-age=3600')
      .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`)
  })

  router.get('/{*path}', async (req, res) => {
    const host = req.hostname.toLowerCase()
    const pathMatch = /^\/s\/([a-z0-9-]+)(\/.*)?$/.exec(req.path)
    const hostSlug = isPlatform(host) ? null : await stores.slugFromHost(host)
    const slug = hostSlug ?? pathMatch?.[1]
    res.set('Cache-Control', 'no-cache').type('html')
    if (!slug) return void res.send(template.replace(/<title>.*?<\/title>/s, () => renderMeta(platformMeta(req.path, env.APP_URL), '', 'Mostrua')))
    const baseUrl = hostSlug ? `${req.protocol}://${req.get('host')}` : `${env.APP_URL}/s/${slug}`
    const meta = await metaFor(slug, hostSlug ? req.path : (pathMatch?.[2] ?? '/'), baseUrl)
    if (!meta) return void res.status(404).send(template)
    const head = renderMeta(meta, hostSlug ?? '')
    res.send(template.replace(/<title>.*?<\/title>/s, () => head))
  })
  return router
}

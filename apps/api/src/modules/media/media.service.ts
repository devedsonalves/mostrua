import { randomUUID } from 'node:crypto'
import sharp from 'sharp'
import { badRequest } from '../../core/errors.js'
import type { Storage } from '../../infra/storage.js'

/** O front monta o srcset trocando o sufixo "-1600.webp" por estas larguras. */
export const IMAGE_WIDTHS = [480, 960, 1600] as const

export const createMediaService = (storage: Storage) => ({
  /** Recodificar tudo em WebP remove metadados (inclusive GPS) e qualquer conteúdo que não seja imagem. */
  async uploadImage(storeId: string, input: Buffer) {
    const source = sharp(input, { limitInputPixels: 60_000_000, failOn: 'error' })
    const meta = await source.metadata().catch(() => null)
    if (!meta || !['jpeg', 'png', 'webp', 'heif', 'gif'].includes(meta.format ?? '')) {
      throw badRequest('Envie uma imagem JPG, PNG ou WebP')
    }
    const id = randomUUID()
    try {
      const urls = await Promise.all(
        IMAGE_WIDTHS.map(async (width) => {
          const body = await source.clone().rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer()
          return storage.put(`${storeId}/${id}-${width}.webp`, body, 'image/webp')
        }),
      )
      return { url: urls.at(-1)! }
    } catch (e) {
      if (e instanceof Error && /unsupported|corrupt|premature|Input/i.test(e.message)) throw badRequest('Não foi possível ler esta imagem. Tente outro arquivo')
      throw e
    }
  },
})
export type MediaService = ReturnType<typeof createMediaService>

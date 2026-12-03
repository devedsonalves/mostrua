import { mkdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { DeleteObjectsCommand, ListObjectsV2Command, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import type { Env } from '../config/env.js'

export interface Storage {
  /** Grava o objeto e devolve a URL pública. */
  put(key: string, body: Buffer, contentType: string): Promise<string>
  /** Apaga todos os objetos cujo nome começa com o prefixo (ex.: as fotos de uma loja, `{storeId}/`). */
  removePrefix(prefix: string): Promise<void>
}

const createLocalStorage = (dir: string): Storage => ({
  async put(key, body) {
    const file = path.resolve(dir, key)
    await mkdir(path.dirname(file), { recursive: true })
    await writeFile(file, body)
    return `/media/${key}`
  },
  async removePrefix(prefix) {
    const target = path.resolve(dir, prefix)
    // Nunca apaga fora da pasta de uploads nem a pasta inteira.
    if (!target.startsWith(path.resolve(dir) + path.sep)) throw new Error(`Prefixo inválido: ${prefix}`)
    await rm(target, { recursive: true, force: true })
  },
})

/** Com S3_ENDPOINT (MinIO, R2 etc.), o endereço usa o caminho (`host/bucket/chave`) em vez de subdomínio. */
export const createS3Client = (env: Env) =>
  new S3Client({
    region: env.S3_REGION,
    endpoint: env.S3_ENDPOINT,
    forcePathStyle: Boolean(env.S3_ENDPOINT),
    credentials: { accessKeyId: env.S3_ACCESS_KEY_ID!, secretAccessKey: env.S3_SECRET_ACCESS_KEY! },
  })

const createS3Storage = (env: Env): Storage => {
  const client = createS3Client(env)
  return {
    async put(key, body, contentType) {
      await client.send(
        new PutObjectCommand({
          Bucket: env.S3_BUCKET, Key: key, Body: body, ContentType: contentType, CacheControl: 'public, max-age=31536000, immutable',
        }),
      )
      return `${env.S3_PUBLIC_URL!.replace(/\/$/, '')}/${key}`
    },
    async removePrefix(prefix) {
      if (!prefix.replace(/\//g, '')) throw new Error('Prefixo vazio')
      let token: string | undefined
      do {
        const page = await client.send(new ListObjectsV2Command({ Bucket: env.S3_BUCKET, Prefix: prefix, ContinuationToken: token }))
        const keys = (page.Contents ?? []).flatMap((o) => (o.Key ? [{ Key: o.Key }] : []))
        if (keys.length) await client.send(new DeleteObjectsCommand({ Bucket: env.S3_BUCKET, Delete: { Objects: keys, Quiet: true } }))
        token = page.IsTruncated ? page.NextContinuationToken : undefined
      } while (token)
    },
  }
}

export const createStorage = (env: Env) => (env.STORAGE_DRIVER === 's3' ? createS3Storage(env) : createLocalStorage(env.UPLOAD_DIR))

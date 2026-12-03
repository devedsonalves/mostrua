/**
 * Prepara o bucket de mídia: cria se não existir e libera a leitura pública das fotos
 * (só GetObject; listar o bucket continua proibido). Pode rodar quantas vezes quiser.
 *
 *   pnpm storage:init                       (desenvolvimento, com o MinIO do docker-compose)
 *   docker run --rm <imagem> node dist/storage-init.js   (produção)
 */
import { CreateBucketCommand, HeadBucketCommand, PutBucketPolicyCommand } from '@aws-sdk/client-s3'
import { loadEnv } from '../config/env.js'
import { createS3Client } from './storage.js'

const env = loadEnv()
if (env.STORAGE_DRIVER !== 's3') {
  console.log('STORAGE_DRIVER não é s3: nada a preparar.')
  process.exit(0)
}

const client = createS3Client(env)
const Bucket = env.S3_BUCKET!

const exists = await client.send(new HeadBucketCommand({ Bucket })).then(() => true, (err: { $metadata?: { httpStatusCode?: number } }) => {
  if (err.$metadata?.httpStatusCode === 404) return false
  throw err
})
if (exists) console.log(`Bucket "${Bucket}" já existe.`)
else {
  await client.send(new CreateBucketCommand({ Bucket }))
  console.log(`Bucket "${Bucket}" criado.`)
}

const policy = {
  Version: '2012-10-17',
  Statement: [{ Sid: 'LeituraPublicaDasFotos', Effect: 'Allow', Principal: { AWS: ['*'] }, Action: ['s3:GetObject'], Resource: [`arn:aws:s3:::${Bucket}/*`] }],
}
try {
  await client.send(new PutBucketPolicyCommand({ Bucket, Policy: JSON.stringify(policy) }))
  console.log('Leitura pública das fotos liberada.')
} catch (err) {
  // Na AWS com "Block Public Access" isso é recusado; aí as fotos devem sair por um CDN (S3_PUBLIC_URL).
  console.warn(`Não foi possível liberar a leitura pública: ${(err as Error).message}`)
  console.warn('Se as fotos forem servidas por um CDN apontado para o bucket, pode ignorar.')
}
client.destroy()

import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import request from 'supertest'
import { createApp, createContainer } from '../src/app.js'
import { loadEnv } from '../src/config/env.js'

export const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL ?? 'postgres://mostrua:mostrua@localhost:5440/mostrua_test'

export const setup = () => {
  const mails: { to: string; text: string }[] = []
  const dnsState = { txt: false, cname: false }
  const env = loadEnv({
    NODE_ENV: 'test', DATABASE_URL: TEST_DATABASE_URL, WEB_DIST: './nao-existe',
    UPLOAD_DIR: mkdtempSync(path.join(tmpdir(), 'mostrua-test-')),
  })
  const container = createContainer(env, {
    mailer: { send: async (mail) => void mails.push(mail) },
    dns: { verify: async () => ({ ...dnsState }) },
  })
  const app = createApp(container)
  let n = 0
  return {
    app, container, mails, dnsState,
    async merchant() {
      const tag = `${Date.now().toString(36)}${n++}`
      const agent = request.agent(app)
      const email = `lojista-${tag}@exemplo.com`
      await agent.post('/api/auth/register').send({ name: 'Lojista', email, password: 'senha-forte-1' }).expect(201)
      const slug = `loja-${tag}`
      const store = await agent.post('/api/stores').send({ name: `Loja ${tag}`, slug, preset: 'suave', whatsapp: '(11) 91234-5678' }).expect(201)
      return { agent, email, slug, storeId: store.body.id as string, base: `/api/stores/${store.body.id}`, store: store.body }
    },
  }
}
export type Merchant = Awaited<ReturnType<ReturnType<typeof setup>['merchant']>>

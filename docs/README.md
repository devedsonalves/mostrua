# Mostrua

Vitrines digitais white-label: cada lojista tem a própria loja e vende pelo WhatsApp. O contexto de produto está em [PROJECT.md](PROJECT.md).

## Rodar localmente

Requer Node 22.12+ (há um `.nvmrc`: rode `nvm use`), pnpm 10 e Docker.

```bash
pnpm install
cp apps/api/.env.example apps/api/.env
pnpm infra:up      # Postgres em 5440, Redis em 6390 e MinIO (S3) em 9010
pnpm storage:init  # cria o bucket "mostrua" e libera a leitura pública das fotos
pnpm db:migrate
pnpm db:seed       # lojas VERSO, Oca Casa e Âmbar Botânica, sem métricas (recria as três)
pnpm dev           # painel em http://localhost:5180, API em 3333
```

Para encher os gráficos com um ano de visitas fictícias, use `pnpm db:seed --metrics`.

Acesso de demonstração: `demo@mostrua.app` / `mostrua123`. Lojas em `/s/verso`, `/s/oca-casa` e `/s/ambar-botanica`.

O MinIO é compilado a partir do código oficial na primeira vez (`infra/minio.Dockerfile`), porque a MinIO não publica mais imagens prontas. Leva alguns minutos. O console fica em http://localhost:9011 (`mostrua` / `mostrua-minio`). Para guardar as fotos numa pasta local em vez do MinIO, use `STORAGE_DRIVER=local`.

`pnpm test` usa um banco separado (`mostrua_test`), recriado a cada execução. `pnpm typecheck` e `pnpm build` cobrem os três pacotes.

## Estrutura

```
packages/contracts   Schemas Zod, tipos e regras puras (preço, mensagem, tema), usados pela API e pela web
apps/api             Express: monólito modular
  src/app.ts           Composition root: monta dependências e rotas
  src/modules/*        auth, stores, catalog, media, analytics, storefront, domains
                       rotas (HTTP) → serviço (regras) → repositório (SQL)
  src/infra            Portas com drivers trocáveis: cache, storage, e-mail
  src/http/web.ts      Serve a web e injeta Open Graph nas páginas das lojas
apps/web             React + Vite + Tailwind
  src/features/admin       Painel
  src/features/storefront  Loja pública, com tema por variáveis CSS
  src/shared               Cliente HTTP e componentes
```

## Decisões

- **Isolamento entre lojas:** toda rota do painel passa por `requireMember` e todo repositório recebe `storeId`.
- **API sem estado:** sessões no Postgres, rate limit e cache no Redis, mídia em S3. Dá para subir várias instâncias.
- **Tema com rascunho:** o personalizador salva em `draft_theme`; a loja só muda ao publicar.
- **Eventos em lote:** visitas e cliques ficam em memória por até 2 s e viram um único INSERT.
- **Cache da loja:** respostas iguais para todos saem com `s-maxage=30`; loja fechada e prévia saem com `no-store`.

## Produção

Um único serviço Node entrega API, painel e lojas (`Dockerfile`). Além das variáveis de `.env.example`:

- `APP_SECRET`, `APP_URL` e `TRUST_PROXY` (número de proxies à frente) são obrigatórios na prática.
- `REDIS_URL` e `STORAGE_DRIVER=s3` são necessários com mais de uma instância.
- Fotos com S3: preencha as variáveis `S3_*` e rode uma vez `node dist/storage-init.js`. Serve para AWS S3, Cloudflare R2 ou um MinIO próprio. No MinIO, `S3_ENDPOINT` é o endereço interno e `S3_PUBLIC_URL` o público (de preferência com HTTPS, atrás de um proxy ou CDN).
- `SENTRY_DSN` e `SENTRY_WEB_DSN` ligam o monitoramento de erros da API e do navegador. Use `SENTRY_RELEASE` com o SHA do commit para saber em qual deploy cada erro surgiu. Não saem IP, cookies, cabeçalhos, corpos nem query strings.
- **Cobrança (Asaas):** `ASAAS_API_KEY` e `ASAAS_WEBHOOK_TOKEN` ligam os planos pagos. No painel do Asaas, em Integrações → Webhooks, crie um webhook para `{APP_URL}/api/webhooks/asaas` com o mesmo token de autenticação, a fila síncrona e os eventos de cobrança (`PAYMENT_*`) e de assinatura (`SUBSCRIPTION_*`). Teste antes no sandbox (chave `$aact_hmlg_...`). Planos, preços e limites ficam em `packages/contracts/src/billing.ts`.
- `SMTP_URL` envia a recuperação de senha; `GOOGLE_CLIENT_ID` e `GOOGLE_CLIENT_SECRET` ligam o login com Google (callback em `{APP_URL}/api/auth/google/callback`).
- O proxy de borda precisa de DNS curinga `*.STORE_ROOT_DOMAIN` e de emissão de TLS para os domínios próprios. A aplicação verifica o DNS, mas não emite certificados.

FROM node:22-slim AS build
WORKDIR /repo
RUN corepack enable
COPY . .
RUN pnpm install --frozen-lockfile && pnpm build
RUN pnpm --filter @mostrua/api deploy --prod --legacy /out \
  && cp -r apps/api/dist apps/api/drizzle /out/ && cp -r apps/web/dist /out/web

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production WEB_DIST=./web
COPY --from=build --chown=node:node /out .

# Só é usada com STORAGE_DRIVER=local; monte um volume aqui para as fotos sobreviverem a um novo deploy.
RUN mkdir -p uploads && chown node:node uploads
VOLUME /app/uploads
USER node
EXPOSE 3333

# Migrações: docker run --rm <imagem> node dist/migrate.js
CMD ["node", "dist/server.js"]

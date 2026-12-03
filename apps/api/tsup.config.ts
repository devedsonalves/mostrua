import { defineConfig } from 'tsup'
export default defineConfig({
  entry: { server: 'src/server.ts', migrate: 'src/db/migrate.ts', 'storage-init': 'src/infra/storage-init.ts' },
  format: 'esm',
  target: 'node22',
  clean: true,
  sourcemap: true,
  noExternal: ['@mostrua/contracts'],
})

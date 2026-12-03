import path from 'node:path'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { loadEnv } from '../config/env.js'
import { createDb } from './client.js'

const { db, pool } = createDb(loadEnv().DATABASE_URL)
// Executado sempre a partir de apps/api (src em dev, dist em produção).
await migrate(db, { migrationsFolder: path.resolve('drizzle') })
await pool.end()
console.log('Migrações aplicadas')

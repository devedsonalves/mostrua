import { drizzle } from 'drizzle-orm/node-postgres'
import pg from 'pg'
import * as schema from './schema.js'

export const createDb = (url: string) => {
  const pool = new pg.Pool({ connectionString: url, max: 15 })
  return { db: drizzle(pool, { schema }), pool }
}
export type Db = ReturnType<typeof createDb>['db']
export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0]
/** Repositórios aceitam tanto a conexão quanto uma transação em andamento. */
export type Executor = Db | Tx

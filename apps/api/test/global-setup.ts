import { migrate } from 'drizzle-orm/node-postgres/migrator'
import pg from 'pg'
import { createDb } from '../src/db/client.js'
import { TEST_DATABASE_URL } from './helpers.js'

/** Recria um banco exclusivo de testes; nunca toca no banco de desenvolvimento. */
export default async () => {
  const url = new URL(TEST_DATABASE_URL)
  const name = url.pathname.slice(1)
  if (!name.endsWith('_test')) throw new Error('O banco de testes precisa terminar em _test')
  url.pathname = '/postgres'
  const admin = new pg.Client({ connectionString: url.toString() })
  await admin.connect()
  await admin.query(`drop database if exists "${name}" with (force)`)
  await admin.query(`create database "${name}"`)
  await admin.end()
  const { db, pool } = createDb(TEST_DATABASE_URL)
  await migrate(db, { migrationsFolder: 'drizzle' })
  await pool.end()
}

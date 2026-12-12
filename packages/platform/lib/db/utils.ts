import type { Kysely, SelectQueryBuilder } from 'kysely'

import { logger } from '../logger'

import type { DB } from '.'

const transactionLogger = logger.scoped('db:transaction')

const pendingInvalidations = new WeakMap<Kysely<DB>, Map<string, () => void>>()

export function invalidateAfterCommit(trx: Kysely<DB>, table: string, invalidate: () => void) {
  const pending = pendingInvalidations.get(trx)
  if (pending) pending.set(table, invalidate)
  else invalidate()
}

export const withTransition = async <T>(
  handler: (trx: Kysely<DB>) => Promise<T>,
  trx?: Kysely<DB>,
) => {
  if (trx) return await handler(trx)
  else {
    const { db } = await import('.')
    transactionLogger.trace('database transaction started')
    try {
      const pending = new Map<string, () => void>()
      const result = await db
        .transaction()
        .setAccessMode('read write')
        .setIsolationLevel('read committed')
        .execute(async transaction => {
          pendingInvalidations.set(transaction, pending)
          try {
            return await handler(transaction)
          } finally {
            pendingInvalidations.delete(transaction)
          }
        })
      for (const invalidate of pending.values()) invalidate()
      transactionLogger.trace('database transaction committed')
      return result
    } catch (error) {
      transactionLogger.error('database transaction failed', error)
      throw error
    }
  }
}

export async function countDb<TB extends keyof DB, O extends object>(
  sql: SelectQueryBuilder<DB, TB, O>,
) {
  const v = await sql.select(db => db.fn.countAll<number>().as('count')).executeTakeFirstOrThrow()
  return v.count
}

export enum CommonQueryKey {
  common = 'db',
}
import { useMutation, useQueryCache, useQuery, type EntryKey } from '@pinia/colada'
import type { Kysely } from 'kysely'
import { toValue, type MaybeRefOrGetter } from 'vue'

import { CommonQueryKey, invalidateAfterCommit, withTransition } from './utils'

import type { DB } from '.'

export const createTableQuery =
  <Builder>(select: (database: Kysely<DB>) => Builder, key: string) =>
  <T>(
    query: (builder: Builder) => Promise<T>,
    otherKeys: MaybeRefOrGetter<EntryKey>,
    initialData?: () => T,
  ) =>
    useQuery({
      query: async () => {
        const { db } = await import('.')
        return query(select(db))
      },
      key: () => [CommonQueryKey.common, key, ...toValue(otherKeys)],
      staleTime: 15000,
      refetchOnMount: 'always',
      initialData,
      initialDataUpdatedAt: 0,
    })

export function useTableMutation<Input extends { trx?: Kysely<DB> }, Output>(
  key: string[],
  write: (input: Input, trx: Kysely<DB>) => Promise<Output>,
) {
  const queryCache = useQueryCache()
  return useMutation({
    key,
    mutation: (input: Input) =>
      withTransition(async trx => {
        const result = await write(input, trx)
        invalidateAfterCommit(trx, JSON.stringify(key), () => {
          void queryCache.invalidateQueries({ key })
        })
        return result
      }, input.trx),
  })
}
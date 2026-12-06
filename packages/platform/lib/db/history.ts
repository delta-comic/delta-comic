import { defineMutation, useMutation, useQueryCache } from '@pinia/colada'
import type { Kysely, Selectable } from 'kysely'

import type { HistoryTable } from './generated/history.table'
import * as ItemStoreDB from './itemStore'
import { createTableQuery } from './tableQuery'
import { CommonQueryKey, withTransition } from './utils'

import type { DB } from '.'

export type Table = HistoryTable

export type Item = Selectable<Table>

export enum QueryKey {
  item = 'db:history:',
}

export const useUpsert = defineMutation(() => {
  const queryCache = useQueryCache()
  const { key: iKey, upsert } = ItemStoreDB.useUpsert()
  const key = [CommonQueryKey.common, QueryKey.item, ...iKey]
  const { mutateAsync, ...mutation } = useMutation({
    mutation: async ({ item, trx }: { item: ItemStoreDB.StorableItem; trx?: Kysely<DB> }) =>
      withTransition(async trx => {
        const itemKey = await upsert({ item, trx })
        await trx
          .replaceInto('history')
          .values({ itemKey, timestamp: Date.now(), ep: JSON.stringify(item.thisEp) })
          .execute()
      }, trx),
    onSettled: () => {
      void queryCache.invalidateQueries({ key })
    },
    key,
  })
  return { ...mutation, upsert: mutateAsync, key }
})

export const useRemove = defineMutation(() => {
  const queryCache = useQueryCache()
  const key = [CommonQueryKey.common, QueryKey.item]
  const { mutateAsync, ...mutation } = useMutation({
    mutation: ({ keys, trx }: { keys: Item['timestamp'][]; trx?: Kysely<DB> }) =>
      withTransition(async trx => {
        await trx.deleteFrom('history').where('history.timestamp', 'is', keys).execute()
      }, trx),
    onSettled: () => {
      void queryCache.invalidateQueries({ key })
    },
    key,
  })
  return { ...mutation, remove: mutateAsync, key }
})

export const useQuery = createTableQuery(db => db.selectFrom('history'), QueryKey.item)
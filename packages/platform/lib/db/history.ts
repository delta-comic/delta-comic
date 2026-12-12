import { defineMutation } from '@pinia/colada'
import type { Kysely, Selectable } from 'kysely'

import type { HistoryTable } from './generated/history.table'
import * as ItemStoreDB from './itemStore'
import { createTableQuery, useTableMutation } from './tableQuery'
import { CommonQueryKey } from './utils'

import type { DB } from '.'

export type Table = HistoryTable

export type Item = Selectable<Table>

export enum QueryKey {
  item = 'db:history:',
}

export const useUpsert = defineMutation(() => {
  const { key: iKey, upsert } = ItemStoreDB.useUpsert()
  const key = [CommonQueryKey.common, QueryKey.item, ...iKey]
  const { mutateAsync, ...mutation } = useTableMutation(
    key,
    async ({ item }: { item: ItemStoreDB.StorableItem; trx?: Kysely<DB> }, trx) => {
      const itemKey = await upsert({ item, trx })
      await trx
        .replaceInto('history')
        .values({ itemKey, timestamp: Date.now(), ep: JSON.stringify(item.thisEp) })
        .execute()
    },
  )
  return { ...mutation, upsert: mutateAsync, key }
})

export const useRemove = defineMutation(() => {
  const key = [CommonQueryKey.common, QueryKey.item]
  const { mutateAsync, ...mutation } = useTableMutation(
    key,
    async ({ keys }: { keys: Item['timestamp'][]; trx?: Kysely<DB> }, trx) => {
      if (!keys.length) return
      await trx.deleteFrom('history').where('history.timestamp', 'in', keys).execute()
    },
  )
  return { ...mutation, remove: mutateAsync, key }
})

export const useQuery = createTableQuery(db => db.selectFrom('history'), QueryKey.item)
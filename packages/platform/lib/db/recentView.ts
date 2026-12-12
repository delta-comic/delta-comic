import { defineMutation } from '@pinia/colada'
import type { Kysely, Selectable } from 'kysely'

import type { RecentViewTable } from './generated/recent_view.table'
import * as ItemStoreDB from './itemStore'
import { createTableQuery, useTableMutation } from './tableQuery'
import { CommonQueryKey } from './utils'

import type { DB } from '.'

export type Table = RecentViewTable
export type Item = Selectable<Table>

export enum QueryKey {
  item = 'db:recentView:',
}

export const useUpsert = defineMutation(() => {
  const { key: iKey, upsert } = ItemStoreDB.useUpsert()
  const key = [CommonQueryKey.common, QueryKey.item, ...iKey]
  const { mutateAsync, ...mutation } = useTableMutation(
    key,
    async ({ item }: { item: ItemStoreDB.StorableItem; trx?: Kysely<DB> }, trx) => {
      const itemKey = await upsert({ item, trx })
      await trx
        .replaceInto('recentView')
        .values({ isViewed: false, itemKey, timestamp: Date.now() })
        .execute()
    },
  )
  return { ...mutation, upsert: mutateAsync, key }
})

export const useRemove = defineMutation(() => {
  const key = [CommonQueryKey.common, QueryKey.item]
  const { mutateAsync, ...mutation } = useTableMutation(
    key,
    async ({ items }: { items: Item['timestamp'][]; trx?: Kysely<DB> }, trx) => {
      if (!items.length) return
      await trx.deleteFrom('recentView').where('recentView.timestamp', 'in', items).execute()
    },
  )
  return { ...mutation, remove: mutateAsync, key }
})

export const useQuery = createTableQuery(db => db.selectFrom('recentView'), QueryKey.item)
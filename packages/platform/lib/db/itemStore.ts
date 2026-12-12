import { defineMutation } from '@pinia/colada'
import type { Kysely, Selectable } from 'kysely'

import { contentKey, SourcedValue, type UniItem, type UniItemRaw } from '../model'

import type { ItemStoreTable } from './generated/item_store.table'
import { useTableMutation } from './tableQuery'
import { CommonQueryKey } from './utils'

import type { DB } from '.'

export type Table = ItemStoreTable
export type StorableItem = UniItem | UniItemRaw
export type StoredItem = Selectable<Table>
export const itemKey = new SourcedValue('*')

export enum QueryKey {
  item = 'db:itemStore:',
}

export const useUpsert = defineMutation(() => {
  const key = [CommonQueryKey.common, QueryKey.item]
  const { mutateAsync, ...mutation } = useTableMutation(
    key,
    async ({ item }: { item: StorableItem; trx?: Kysely<DB> }, trx) => {
      const k = itemKey.toString([contentKey.toString(item.contentType), item.id])
      const snapshot = JSON.stringify(item)
      await trx
        .insertInto('itemStore')
        .values({ item: snapshot, key: k })
        .onConflict(conflict => conflict.column('key').doUpdateSet({ item: snapshot }))
        .execute()
      return k
    },
  )
  return { ...mutation, upsert: mutateAsync, key }
})
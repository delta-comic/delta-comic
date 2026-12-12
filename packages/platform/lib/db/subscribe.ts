import { defineMutation } from '@pinia/colada'
import type { Kysely, Selectable } from 'kysely'

import { SourcedValue, type SourcedKeyType } from '../model'

import type { SubscribeTable } from './generated/subscribe.table'
import { createTableQuery, useTableMutation } from './tableQuery'
import { CommonQueryKey } from './utils'

import type { DB } from '.'

export const key = new SourcedValue<[plugin: string, label: string]>()
export type Key_ = SourcedKeyType<typeof key>
export type Key = Exclude<Key_, string>

export type AuthorTable = Omit<SubscribeTable, 'itemKey' | 'author' | 'type'> & {
  author: Selectable<SubscribeTable>['author']
  itemKey: null
  type: 'author'
}
export type AuthorItem = AuthorTable

export type EpTable = Omit<SubscribeTable, 'itemKey' | 'author' | 'type'> & {
  author: null
  itemKey: string // not f key
  type: 'ep'
}
export type EpItem = EpTable

export type Table = SubscribeTable
export type Item = AuthorItem | EpItem

export enum QueryKey {
  item = 'db:subscribe:',
}

export const useUpsert = defineMutation(() => {
  const key = [CommonQueryKey.common, QueryKey.item]
  const { mutateAsync, ...mutation } = useTableMutation(
    key,
    async ({ items }: { items: Item[]; trx?: Kysely<DB> }, trx) => {
      await trx
        .replaceInto('subscribe')
        .values(items.map(item => ({ ...item, author: JSON.stringify(item.author) })))
        .execute()
    },
  )
  return { ...mutation, upsert: mutateAsync, key }
})

export const useRemove = defineMutation(() => {
  const key = [CommonQueryKey.common, QueryKey.item]
  const { mutateAsync, ...mutation } = useTableMutation(
    key,
    async ({ keys }: { keys: Item['key'][]; trx?: Kysely<DB> }, trx) => {
      if (!keys.length) return
      await trx.deleteFrom('subscribe').where('subscribe.key', 'in', keys).execute()
    },
  )
  return { ...mutation, remove: mutateAsync, key }
})

export const useQuery = createTableQuery(db => db.selectFrom('subscribe'), QueryKey.item)
import { defineMutation } from '@pinia/colada'
import type { Kysely, Selectable } from 'kysely'

import type { FavouriteCardTable } from './generated/favourite_card.table'
import type { FavouriteItemTable as GeneratedFavouriteItemTable } from './generated/favourite_item.table'
import * as ItemStoreDB from './itemStore'
import { createTableQuery, useTableMutation } from './tableQuery'
import { CommonQueryKey } from './utils'

import type { DB } from '.'

export type CardTable = FavouriteCardTable

export type Card = Selectable<CardTable>

export type ItemTable = GeneratedFavouriteItemTable

export type Item = Selectable<ItemTable>

export enum QueryKey {
  item = 'db:favouriteItem:',
  card = 'db:favouriteCard:',
}

export const useUpsertItem = defineMutation(() => {
  const { upsert } = ItemStoreDB.useUpsert()
  const key = [CommonQueryKey.common, QueryKey.item]
  const { mutateAsync, ...mutation } = useTableMutation(
    key,
    async (
      {
        item,
        belongTos,
      }: { item: ItemStoreDB.StorableItem; belongTos: Item['belongTo'][]; trx?: Kysely<DB> },
      trx,
    ) => {
      const itemKey = await upsert({ item, trx })
      await trx
        .replaceInto('favouriteItem')
        .values(belongTos.map(belongTo => ({ addTime: Date.now(), itemKey, belongTo })))
        .execute()
    },
  )
  return { ...mutation, upsert: mutateAsync, key }
})

type EditItems = { itemKeys: string[]; from: number; trx?: Kysely<DB> } & (
  | { action: 'delete' }
  | { action: 'move' | 'copy'; aims: number[] }
)

export const useEditItems = defineMutation(() => {
  const key = [CommonQueryKey.common, QueryKey.item]
  const { mutateAsync, ...mutation } = useTableMutation(key, async (input: EditItems, trx) => {
    const { itemKeys, from } = input
    if (!itemKeys.length) return
    if (input.action !== 'delete') {
      if (!input.aims.length) return
      for (const itemKey of itemKeys) {
        await trx
          .replaceInto('favouriteItem')
          .values(input.aims.map(belongTo => ({ addTime: Date.now(), itemKey, belongTo })))
          .execute()
      }
      if (input.action === 'copy' || input.aims.includes(from)) return
    }
    await trx
      .deleteFrom('favouriteItem')
      .where('belongTo', '=', from)
      .where('itemKey', 'in', itemKeys)
      .execute()
  })
  return { ...mutation, edit: mutateAsync, key }
})

// Negative IDs keep sync folders separate from the default (0) and user timestamps.
export async function syncCardId(trx: Kysely<DB>, plugin: string) {
  const namespace = 'delta-comic:favourite-sync'
  const mappings = await trx
    .selectFrom('nativeStore')
    .select(['key', 'value'])
    .where('namespace', '=', namespace)
    .execute()
  const mapping = mappings.find(row => row.key === plugin)
  if (mapping) {
    const id = Number(mapping.value)
    if (!Number.isSafeInteger(id) || id >= 0) throw new Error('Invalid sync folder id')
    return id
  }
  const next = mappings.reduce((min, row) => Math.min(min, Number(row.value) || 0), 0) - 1
  await trx
    .insertInto('nativeStore')
    .values({ namespace, key: plugin, value: String(next) })
    .execute()
  return next
}

export const useCreateCard = defineMutation(() => {
  const key = [CommonQueryKey.common, QueryKey.card]
  const { mutateAsync, ...mutation } = useTableMutation(
    key,
    async ({ card }: { card: Card; trx?: Kysely<DB> }, trx) => {
      await trx.insertInto('favouriteCard').values(card).execute()
    },
  )
  return { ...mutation, createCard: mutateAsync, key }
})

export const useQueryItem = createTableQuery(db => db.selectFrom('favouriteItem'), QueryKey.item)
export const useQueryCard = createTableQuery(db => db.selectFrom('favouriteCard'), QueryKey.card)
import { defineMutation, useMutation, useQueryCache } from '@pinia/colada'
import type { Kysely, Selectable } from 'kysely'

import type { PluginManifest } from '../model'

import type { PluginTable } from './generated/plugin.table'
import { createTableQuery } from './tableQuery'
import { CommonQueryKey, withTransition } from './utils'

import type { DB } from '.'

export type Meta = PluginManifest

export type Table = Omit<PluginTable, 'meta' | 'enable'> & {
  meta: Selectable<PluginTable>['meta']
  enable: boolean
}

export type Archive = Selectable<Table>

export enum QueryKey {
  item = 'db:plugin:',
}

export const removeByNames = async (keys: Archive['pluginName'][], trx: Kysely<DB>) => {
  if (keys.length === 0) return
  await trx.deleteFrom('plugin').where('plugin.pluginName', 'in', keys).execute()
}

export const useUpsert = defineMutation(() => {
  const queryCache = useQueryCache()
  const key = [CommonQueryKey.common, QueryKey.item]
  const { mutateAsync, ...mutation } = useMutation({
    mutation: async ({ archives, trx }: { archives: Archive[]; trx?: Kysely<DB> }) =>
      withTransition(async trx => {
        await trx
          .replaceInto('plugin')
          .values(
            archives.map(a => ({
              ...a,
              meta: JSON.stringify(a.meta),
              config: JSON.stringify(a.config ?? {}),
            })),
          )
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
    mutation: async ({ keys, trx }: { keys: Archive['pluginName'][]; trx?: Kysely<DB> }) =>
      withTransition(async trx => {
        await removeByNames(keys, trx)
      }, trx),
    onSettled: () => {
      void queryCache.invalidateQueries({ key })
    },
    key,
  })
  return { ...mutation, remove: mutateAsync, key }
})

export const useToggleEnable = defineMutation(() => {
  const queryCache = useQueryCache()
  const key = [CommonQueryKey.common, QueryKey.item]
  const { mutateAsync, ...mutation } = useMutation({
    mutation: async ({ keys, trx }: { keys: Archive['pluginName'][]; trx?: Kysely<DB> }) =>
      withTransition(async trx => {
        for (const key of keys) {
          const isEnable = await trx
            .selectFrom('plugin')
            .where('pluginName', '=', key)
            .select('enable')
            .executeTakeFirstOrThrow()
          return trx
            .updateTable('plugin')
            .where('pluginName', '=', key)
            .set({ enable: !isEnable.enable })
            .execute()
        }
      }, trx),
    onSettled: () => {
      void queryCache.invalidateQueries({ key })
    },
    key,
  })
  return { ...mutation, toggle: mutateAsync, key }
})

export const useQuery = createTableQuery(db => db.selectFrom('plugin'), QueryKey.item)
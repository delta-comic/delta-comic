import { defineMutation } from '@pinia/colada'
import type { Kysely, Selectable } from 'kysely'

import type { PluginManifest } from '../model'

import type { PluginTable } from './generated/plugin.table'
import { createTableQuery, useTableMutation } from './tableQuery'
import { CommonQueryKey } from './utils'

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

export const removeByIds = async (keys: Archive['pluginId'][], trx: Kysely<DB>) => {
  if (keys.length === 0) return
  await trx.deleteFrom('plugin').where('plugin.pluginId', 'in', keys).execute()
}

export const useUpsert = defineMutation(() => {
  const key = [CommonQueryKey.common, QueryKey.item]
  const { mutateAsync, ...mutation } = useTableMutation(
    key,
    async ({ archives }: { archives: Archive[]; trx?: Kysely<DB> }, trx) => {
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
    },
  )
  return { ...mutation, upsert: mutateAsync, key }
})

export const useRemove = defineMutation(() => {
  const key = [CommonQueryKey.common, QueryKey.item]
  const { mutateAsync, ...mutation } = useTableMutation(
    key,
    async ({ keys }: { keys: Archive['pluginId'][]; trx?: Kysely<DB> }, trx) => {
      await removeByIds(keys, trx)
    },
  )
  return { ...mutation, remove: mutateAsync, key }
})

export const useToggleEnable = defineMutation(() => {
  const key = [CommonQueryKey.common, QueryKey.item]
  const { mutateAsync, ...mutation } = useTableMutation(
    key,
    async ({ keys }: { keys: Archive['pluginId'][]; trx?: Kysely<DB> }, trx) => {
      for (const key of keys) {
        const isEnable = await trx
          .selectFrom('plugin')
          .where('pluginId', '=', key)
          .select('enable')
          .executeTakeFirstOrThrow()
        return trx
          .updateTable('plugin')
          .where('pluginId', '=', key)
          .set({ enable: !isEnable.enable })
          .execute()
      }
    },
  )
  return { ...mutation, toggle: mutateAsync, key }
})

export const useQuery = createTableQuery(db => db.selectFrom('plugin'), QueryKey.item)
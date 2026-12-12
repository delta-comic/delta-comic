/// <reference types="node" />

import { readFileSync } from 'node:fs'
import { DatabaseSync, type SQLInputValue } from 'node:sqlite'

import { CamelCasePlugin, Kysely, SqliteDialect } from 'kysely'
import { SerializePlugin } from 'kysely-plugin-serialize'
import { afterEach, expect, it, vi } from 'vite-plus/test'

import type { DB } from '../../../lib/db'
import * as Favourite from '../../../lib/db/favourite'
import * as History from '../../../lib/db/history'
import type { StorableItem } from '../../../lib/db/itemStore'
import * as Plugin from '../../../lib/db/plugin'
import * as Recent from '../../../lib/db/recentView'
import * as Subscribe from '../../../lib/db/subscribe'
import { withTransition } from '../../../lib/db/utils'
import { WriteValidationPlugin } from '../../../lib/db/writeValidation'

const invalidateQueries = vi.fn()
vi.mock('../../../lib/db', () => ({
  get db() {
    return trx
  },
}))
vi.mock('@pinia/colada', () => ({
  defineMutation: (setup: unknown) => setup,
  useQueryCache: () => ({ invalidateQueries }),
  useMutation: ({ mutation }: { mutation: unknown }) => ({ mutateAsync: mutation }),
}))

function database() {
  const sqlite = new DatabaseSync(':memory:')
  const migration = readFileSync(
    new URL('../../../../../crates/db/src/migrations.rs', import.meta.url),
    'utf8',
  )
  sqlite.exec(
    'PRAGMA foreign_keys = ON;' + migration.split('const INITIAL: &str = r#"')[1].split('"#;')[0],
  )
  sqlite.exec(
    'ALTER TABLE plugin ADD COLUMN config JSON; ALTER TABLE plugin ADD COLUMN revision TEXT;',
  )
  return new Kysely<DB>({
    plugins: [new WriteValidationPlugin(), new CamelCasePlugin(), new SerializePlugin()],
    dialect: new SqliteDialect({
      database: {
        close: () => sqlite.close(),
        prepare(sql) {
          const stmt = sqlite.prepare(sql)
          return {
            reader: stmt.columns().length > 0,
            all: args => stmt.all(...(args as SQLInputValue[])),
            run: args => stmt.run(...(args as SQLInputValue[])),
            iterate: args => stmt.iterate(...(args as SQLInputValue[])),
          }
        },
      },
    }),
  })
}

let trx: Kysely<DB>
afterEach(async () => {
  await trx?.destroy()
})

const item = { id: '123', contentType: ['plugin', 'model'], thisEp: { id: '1' } } as StorableItem

it('preserves local favourites when refreshing history and allocating sync folders', async () => {
  trx = database()
  await Favourite.useUpsertItem().upsert({ item, belongTos: [0], trx })
  await History.useUpsert().upsert({ item, trx })
  const a = await Favourite.syncCardId(trx, 'a')
  const b = await Favourite.syncCardId(trx, 'b')
  expect(a).toBeLessThan(0)
  expect(b).not.toBe(a)
  expect(await Favourite.syncCardId(trx, 'b')).toBe(b)
  expect(await Favourite.syncCardId(trx, 'a')).toBe(a)
  expect(await trx.selectFrom('favouriteItem').select(['belongTo', 'itemKey']).execute()).toEqual([
    { belongTo: 0, itemKey: 'plugin:model*123' },
  ])
})

it('deletes only the selected rows in batches', async () => {
  trx = database()
  for (const timestamp of [1, 2, 3]) {
    const key = String(timestamp)
    await trx.insertInto('itemStore').values({ key, item: '{}' }).execute()
    await trx.insertInto('history').values({ timestamp, itemKey: key, ep: '{}' }).execute()
    await trx
      .insertInto('recentView')
      .values({ timestamp, itemKey: key, isViewed: false })
      .execute()
    await trx
      .insertInto('subscribe')
      .values({ key, plugin: 'plugin', itemKey: key, type: 'ep', author: null })
      .execute()
  }
  await History.useRemove().remove({ keys: [1, 3], trx })
  await Recent.useRemove().remove({ items: [1, 3], trx })
  await Subscribe.useRemove().remove({ keys: ['1', '3'], trx })
  for (const table of ['history', 'recentView', 'subscribe'] as const) {
    expect(await trx.selectFrom(table).select('itemKey').execute()).toEqual([{ itemKey: '2' }])
  }
})

it('copies, moves and deletes favourites using full keys within the selected folders', async () => {
  trx = database()
  const { edit } = Favourite.useEditItems()
  const itemKeys = ['plugin:model*123', 'other:model*123']
  for (const createAt of [1, 2]) {
    await Favourite.useCreateCard().createCard({
      card: { createAt, private: true, title: 'folder', description: '' },
      trx,
    })
  }
  for (const key of itemKeys)
    await trx.insertInto('itemStore').values({ key, item: '{}' }).execute()
  await trx
    .insertInto('favouriteItem')
    .values(itemKeys.map(itemKey => ({ itemKey, addTime: 1, belongTo: 0 })))
    .execute()
  const folders = () =>
    trx.selectFrom('favouriteItem').select(['itemKey', 'belongTo']).orderBy('belongTo').execute()
  await edit({ action: 'copy', from: 0, aims: [1], itemKeys, trx })
  expect(await folders()).toHaveLength(4)
  await edit({ action: 'move', from: 0, aims: [2], itemKeys, trx })
  expect((await folders()).map(row => row.belongTo)).toEqual([1, 1, 2, 2])
  await edit({ action: 'delete', from: 2, itemKeys, trx })
  expect((await folders()).map(row => row.belongTo)).toEqual([1, 1])
})
it('invalidates folder queries once after commit and never on rollback', async () => {
  trx = database()
  const { createCard } = Favourite.useCreateCard()
  const card = { private: true, title: 'x', description: '', createAt: 1 }
  invalidateQueries.mockClear()
  await withTransition(async tx => {
    await createCard({ card, trx: tx })
    await createCard({ card: { ...card, createAt: 2 }, trx: tx })
    expect(invalidateQueries).not.toHaveBeenCalled()
  })
  expect(invalidateQueries).toHaveBeenCalledExactlyOnceWith({
    key: ['db', Favourite.QueryKey.card],
  })
  invalidateQueries.mockClear()
  await expect(
    withTransition(async tx => {
      await createCard({ card: { ...card, createAt: 3 }, trx: tx })
      await createCard({ card, trx: tx })
    }),
  ).rejects.toThrow()
  expect(invalidateQueries).not.toHaveBeenCalled()
  expect(await trx.selectFrom('favouriteCard').select('createAt').execute()).toHaveLength(3)
})

it('toggles every selected plugin independently', async () => {
  trx = database()
  for (const pluginId of ['a', 'b', 'c']) {
    await trx
      .insertInto('plugin')
      .values({
        pluginId,
        enable: pluginId === 'a',
        installerId: 'test',
        loaderId: 'test',
        installInput: '',
        meta: '{}',
        config: '{}',
        revision: null,
        displayName: null,
      })
      .execute()
  }
  await Plugin.useToggleEnable().toggle({ keys: ['a', 'b'], trx })
  const rows = await trx.selectFrom('plugin').select('enable').orderBy('pluginId').execute()
  expect(rows.map(row => row.enable)).toEqual([false, true, false])
})
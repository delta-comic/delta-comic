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
import * as Recent from '../../../lib/db/recentView'
import * as Subscribe from '../../../lib/db/subscribe'
import { WriteValidationPlugin } from '../../../lib/db/writeValidation'

vi.mock('@pinia/colada', () => ({
  defineMutation: (setup: unknown) => setup,
  useQueryCache: () => ({ invalidateQueries: vi.fn() }),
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
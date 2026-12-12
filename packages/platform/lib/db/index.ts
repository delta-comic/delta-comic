import { isTauri } from '@tauri-apps/api/core'
import { CamelCasePlugin, type Dialect, Kysely } from 'kysely'
import { SerializePlugin } from 'kysely-plugin-serialize'

import { logger } from '../logger'

import type * as FavouriteDB from './favourite'
export * as PluginArchiveDB from './plugin'
import type * as HistoryDB from './history'
export * as FavouriteDB from './favourite'
import type * as ConfigDB from './config'
import type { PluginTable } from './generated/plugin.table'
import type * as ItemStoreDB from './itemStore'
import type * as NativeStoreDB from './nativeStore'
import type * as PluginDiagnosticLogDB from './pluginDiagnosticLog'
export type { PluginTable } from './generated/plugin.table'
export * as HistoryDB from './history'
export * as ItemStoreDB from './itemStore'
import type * as RecentDB from './recentView'
export * as SubscribeDB from './subscribe'
import type * as SubscribeDB from './subscribe'
export * as RecentDB from './recentView'
export * as ConfigDB from './config'
export * as PluginDiagnosticLogDB from './pluginDiagnosticLog'
import { WriteValidationPlugin } from './writeValidation'
export { WriteValidationPlugin } from './writeValidation'
export * from './validation'

/** 宿主数据库的 Kysely 表名与行类型映射。 */
export interface DB {
  /** 作品快照，供历史、收藏等记录引用。 */
  itemStore: ItemStoreDB.Table
  /** 收藏夹本身的记录。 */
  favouriteCard: FavouriteDB.CardTable
  /** 收藏夹与所收录作品的关联。 */
  favouriteItem: FavouriteDB.ItemTable
  /** 阅读历史及进度记录。 */
  history: HistoryDB.Table
  /** 加入稍后再看列表的作品。 */
  recentView: RecentDB.Table
  /** 已订阅作者的记录。 */
  subscribe: SubscribeDB.Table
  /** 已安装插件的清单、配置和启用状态。 */
  plugin: PluginTable
  /** 宿主提供的持久化键值存储。 */
  nativeStore: NativeStoreDB.Table
  /** 应用配置记录。 */
  config: ConfigDB.Table
  /** 按插件保存的诊断事件。 */
  pluginDiagnosticLog: PluginDiagnosticLogDB.Table
}

const databaseLogger = logger.scoped('db:lifecycle')

databaseLogger.info('database initialization started')

export const isTauriRuntime = isTauri

const createDialect = async (): Promise<Dialect> => {
  if (isTauriRuntime()) {
    const [{ default: Database }, { TauriSqliteDialect }] = await Promise.all([
      import('@tauri-apps/plugin-sql'),
      import('kysely-dialect-tauri'),
    ])
    // The native SQL plugin opens and migrates app.db before the webview starts.
    const database = Database.get('sqlite:app.db')
    databaseLogger.info('native sqlite dialect initialized')
    return new TauriSqliteDialect({ database })
  }

  const { createWebDialect } = await import('./web')
  databaseLogger.info('web sqlite dialect initialized')
  return createWebDialect()
}

export const db = new Kysely<DB>({
  dialect: await createDialect(),
  plugins: [new WriteValidationPlugin(), new CamelCasePlugin(), new SerializePlugin()],
})

export * as DBUtils from './utils'

export type { InsertObject, Kysely } from 'kysely'

export * from './nativeStore'
export { useConfig } from './config'
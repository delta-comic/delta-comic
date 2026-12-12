import type { TSchema } from 'typebox'

function row<const P extends Record<string, TSchema>, const K extends readonly (keyof P)[]>(
  properties: P,
  required: K,
) {
  return { type: 'object', properties, required, additionalProperties: false } as const
}

export const itemStoreRowSchema = row({ key: { type: 'string' }, item: { type: 'string' } }, [
  'key',
  'item',
])

export const favouriteCardRowSchema = row(
  {
    create_at: { type: 'integer' },
    title: { type: 'string' },
    private: { type: 'integer' },
    description: { type: 'string' },
  },
  ['create_at', 'title', 'private', 'description'],
)

export const favouriteItemRowSchema = row(
  { add_time: { type: 'integer' }, belong_to: { type: 'integer' }, item_key: { type: 'string' } },
  ['add_time', 'belong_to', 'item_key'],
)

export const historyRowSchema = row(
  { ep: { type: 'string' }, timestamp: { type: 'integer' }, item_key: { type: 'string' } },
  ['ep', 'timestamp', 'item_key'],
)

export const recentViewRowSchema = row(
  { timestamp: { type: 'integer' }, item_key: { type: 'string' }, is_viewed: { type: 'integer' } },
  ['timestamp', 'item_key', 'is_viewed'],
)

export const subscribeRowSchema = row(
  {
    item_key: { anyOf: [{ type: 'string' }, { type: 'null' }] },
    author: { anyOf: [{ type: 'string' }, { type: 'null' }] },
    type: { type: 'string' },
    key: { type: 'string' },
    plugin: { type: 'string' },
  },
  ['item_key', 'author', 'type', 'key', 'plugin'],
)

export const pluginRowSchema = row(
  {
    installer_id: { type: 'string' },
    loader_id: { type: 'string' },
    revision: { anyOf: [{ type: 'string' }, { type: 'null' }] },
    plugin_id: { type: 'string' },
    meta: { type: 'string' },
    config: { anyOf: [{ type: 'string' }, { type: 'null' }] },
    enable: { type: 'integer' },
    install_input: { type: 'string' },
    display_name: { anyOf: [{ type: 'string' }, { type: 'null' }] },
  },
  [
    'installer_id',
    'loader_id',
    'revision',
    'plugin_id',
    'meta',
    'config',
    'enable',
    'install_input',
    'display_name',
  ],
)

export const nativeStoreRowSchema = row(
  { namespace: { type: 'string' }, key: { type: 'string' }, value: { type: 'string' } },
  ['namespace', 'key', 'value'],
)

export const configRowSchema = row(
  { belong_to: { type: 'string' }, form: { type: 'string' }, data: { type: 'string' } },
  ['belong_to', 'form', 'data'],
)

export const pluginDiagnosticLogRowSchema = row(
  {
    id: { type: 'string' },
    plugin_id: { type: 'string' },
    timestamp: { type: 'integer' },
    level: {
      anyOf: [
        { type: 'string', const: 'trace' },
        { type: 'string', const: 'debug' },
        { type: 'string', const: 'info' },
        { type: 'string', const: 'warn' },
        { type: 'string', const: 'error' },
        { type: 'string', const: 'fatal' },
      ],
    },
    source: { type: 'string' },
    message: { type: 'string' },
    details: { anyOf: [{ type: 'string' }, { type: 'null' }] },
    fiber_id: { anyOf: [{ type: 'string' }, { type: 'null' }] },
    event_id: { anyOf: [{ type: 'string' }, { type: 'null' }] },
  },
  ['id', 'plugin_id', 'timestamp', 'level', 'source', 'message', 'details', 'fiber_id', 'event_id'],
)

export const clientRowSchemas = {
  item_store: itemStoreRowSchema,
  favourite_card: favouriteCardRowSchema,
  favourite_item: favouriteItemRowSchema,
  history: historyRowSchema,
  recent_view: recentViewRowSchema,
  subscribe: subscribeRowSchema,
  plugin: pluginRowSchema,
  native_store: nativeStoreRowSchema,
  config: configRowSchema,
  plugin_diagnostic_log: pluginDiagnosticLogRowSchema,
} satisfies Record<string, TSchema>

export const itemStoreCamelRowSchema = row(
  { key: { type: 'string' }, item: { anyOf: [{ type: 'object' }, { type: 'string' }] } },
  ['key', 'item'],
)

export const favouriteCardCamelRowSchema = row(
  {
    createAt: { type: 'integer' },
    title: { type: 'string' },
    private: { anyOf: [{ type: 'boolean' }, { const: 0 }, { const: 1 }] },
    description: { type: 'string' },
  },
  ['createAt', 'title', 'private', 'description'],
)

export const favouriteItemCamelRowSchema = row(
  { addTime: { type: 'integer' }, belongTo: { type: 'integer' }, itemKey: { type: 'string' } },
  ['addTime', 'belongTo', 'itemKey'],
)

export const historyCamelRowSchema = row(
  {
    ep: { anyOf: [{ type: 'object' }, { type: 'string' }] },
    timestamp: { type: 'integer' },
    itemKey: { type: 'string' },
  },
  ['ep', 'timestamp', 'itemKey'],
)

export const recentViewCamelRowSchema = row(
  {
    timestamp: { type: 'integer' },
    itemKey: { type: 'string' },
    isViewed: { anyOf: [{ type: 'boolean' }, { const: 0 }, { const: 1 }] },
  },
  ['timestamp', 'itemKey', 'isViewed'],
)

export const subscribeCamelRowSchema = row(
  {
    itemKey: { anyOf: [{ type: 'string' }, { type: 'null' }] },
    author: { anyOf: [{ type: 'object' }, { type: 'string' }, { type: 'null' }] },
    type: { type: 'string' },
    key: { type: 'string' },
    plugin: { type: 'string' },
  },
  ['itemKey', 'author', 'type', 'key', 'plugin'],
)

export const pluginCamelRowSchema = row(
  {
    installerId: { type: 'string' },
    loaderId: { type: 'string' },
    revision: { anyOf: [{ type: 'string' }, { type: 'null' }] },
    pluginId: { type: 'string' },
    meta: { anyOf: [{ type: 'object' }, { type: 'string' }] },
    config: { anyOf: [{ type: 'object' }, { type: 'string' }, { type: 'null' }] },
    enable: { anyOf: [{ type: 'boolean' }, { const: 0 }, { const: 1 }] },
    installInput: { type: 'string' },
    displayName: { anyOf: [{ type: 'string' }, { type: 'null' }] },
  },
  [
    'installerId',
    'loaderId',
    'revision',
    'pluginId',
    'meta',
    'config',
    'enable',
    'installInput',
    'displayName',
  ],
)

export const nativeStoreCamelRowSchema = row(
  { namespace: { type: 'string' }, key: { type: 'string' }, value: { type: 'string' } },
  ['namespace', 'key', 'value'],
)

export const configCamelRowSchema = row(
  { belongTo: { type: 'string' }, form: { type: 'string' }, data: { type: 'string' } },
  ['belongTo', 'form', 'data'],
)

export const pluginDiagnosticLogCamelRowSchema = row(
  {
    id: { type: 'string' },
    pluginId: { type: 'string' },
    timestamp: { type: 'integer' },
    level: {
      anyOf: [
        { type: 'string', const: 'trace' },
        { type: 'string', const: 'debug' },
        { type: 'string', const: 'info' },
        { type: 'string', const: 'warn' },
        { type: 'string', const: 'error' },
        { type: 'string', const: 'fatal' },
      ],
    },
    source: { type: 'string' },
    message: { type: 'string' },
    details: { anyOf: [{ type: 'string' }, { type: 'null' }] },
    fiberId: { anyOf: [{ type: 'string' }, { type: 'null' }] },
    eventId: { anyOf: [{ type: 'string' }, { type: 'null' }] },
  },
  ['id', 'pluginId', 'timestamp', 'level', 'source', 'message', 'details', 'fiberId', 'eventId'],
)

export const clientCamelRowSchemas = {
  itemStore: itemStoreCamelRowSchema,
  favouriteCard: favouriteCardCamelRowSchema,
  favouriteItem: favouriteItemCamelRowSchema,
  history: historyCamelRowSchema,
  recentView: recentViewCamelRowSchema,
  subscribe: subscribeCamelRowSchema,
  plugin: pluginCamelRowSchema,
  nativeStore: nativeStoreCamelRowSchema,
  config: configCamelRowSchema,
  pluginDiagnosticLog: pluginDiagnosticLogCamelRowSchema,
} satisfies Record<string, TSchema>
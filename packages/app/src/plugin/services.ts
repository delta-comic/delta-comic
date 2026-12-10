import type {
  ClientCollection,
  ClientConfig,
  ClientContent,
  ClientI18n,
  ClientRemote,
  ClientUi,
  ClientUiRegistrars,
  ClientRouteRegistration,
  ClientUser,
  Content,
  Remote,
  Social,
  User,
  PluginLocaleMessages,
} from '@delta-comic/client'
import {
  contentKey,
  SourcedKeyMap,
  type ResourceEndpoints,
  type UniContentType_,
  type UniContentPage,
  type UniItem,
  type UniItemRaw,
  type UniResourceProcessor,
  type UniUser,
} from '@delta-comic/platform/model'
import type { EnvironmentRegistration } from '@delta-comic/ui'
import { Service, type Context } from 'cordis'
import { shallowReactive } from 'vue'

import { selectFastestEndpoint } from './adapters/endpointProbe'
import { PluginI18nRegistry } from './adapters/i18n'

export interface PluginAuthGateway {
  authenticate(plugin: string, auth: User.Auth, signal: AbortSignal): Promise<void>
}

export type PluginOwner = (ctx: Context) => string

class CollectionService<T> extends Service implements ClientCollection<T> {
  public readonly entries = shallowReactive(new Map<string, T>())

  public constructor(
    ctx: Context,
    name: string,
    protected readonly owner: PluginOwner,
  ) {
    super(ctx, name)
  }

  public register(value: T) {
    const owner = this.owner(this.ctx)
    return this.ctx.effect(() => {
      if (this.entries.has(owner)) throw new Error(`duplicate ${this.name} registration: ${owner}`)
      this.entries.set(owner, value)
      return async () => {
        this.entries.delete(owner)
      }
    })
  }
}

interface ModelRegistry<Key, Value> {
  has(key: Key): boolean
  set(key: Key, value: Value): unknown
  delete(key: Key): boolean
}

const bind = <Key, Value>(
  ctx: Context,
  registry: ModelRegistry<Key, Value>,
  key: Key,
  value: Value,
) => {
  return ctx.effect(() => {
    if (registry.has(key)) throw new Error(`duplicate model registration: ${String(key)}`)
    registry.set(key, value)
    return async () => {
      registry.delete(key)
    }
  })
}

export class ContentService
  extends CollectionService<Content.ContentModel>
  implements ClientContent
{
  public constructor(ctx: Context, owner: PluginOwner) {
    super(ctx, 'content', owner)
  }

  private readonly pages = new Map<string, Map<string, UniContentPage>>()

  public openPage(type: UniContentType_, id: string, ep: string, preload?: UniItem) {
    const model = this.model(type)
    if (!model?.ContentPage) return
    const modelKey = contentKey.toString(type)
    let cache = this.pages.get(modelKey)
    if (!cache) {
      cache = new Map()
      this.pages.set(modelKey, cache)
    }
    const key = JSON.stringify([id, ep])
    const cached = cache.get(key)
    if (cached) return cached
    const page = new model.ContentPage(preload, id, ep)
    cache.set(key, page)
    return page
  }

  public override register(value: Content.ContentModel) {
    const ids = new Set<string>()
    for (const model of value.models ?? []) {
      if (!model.id || ids.has(model.id)) throw new Error(`invalid content model id: ${model.id}`)
      ids.add(model.id)
    }
    const owner = this.owner(this.ctx)
    const dispose = super.register(value)
    return this.ctx.effect(() => async () => {
      for (const id of ids) this.pages.delete(contentKey.toString([owner, id]))
      await dispose()
    })
  }

  public model(key: UniContentType_) {
    const [plugin, id] = contentKey.toJSON(key)
    return this.entries.get(plugin)?.models?.find(model => model.id === id)
  }

  public createItem(raw: UniItemRaw) {
    const translate = this.model(raw.contentType)?.ItemTranslator
    if (!translate)
      throw new Error(`missing item translator: ${contentKey.toString(raw.contentType)}`)
    return translate(raw)
  }

  public onHotCategoryClick(category: Content.HotCategory) {
    this.ctx.emit('content/hot-category', this.owner(this.ctx), category)
  }

  public onHotTopButtonClick(button: Content.HotTopButton) {
    this.ctx.emit('content/hot-button', this.owner(this.ctx), button)
  }
}

export class UserService extends CollectionService<User.UserModel> implements ClientUser {
  public constructor(
    ctx: Context,
    owner: PluginOwner,
    private readonly auth: () => PluginAuthGateway | undefined = () => undefined,
  ) {
    super(ctx, 'user', owner)
  }

  public readonly accounts = shallowReactive(new Map<string, UniUser>())

  public registerAccount(user: UniUser) {
    return bind(this.ctx, this.accounts, this.owner(this.ctx), user)
  }

  public async authenticate(signal: AbortSignal) {
    const owner = this.owner(this.ctx)
    const user = this.entries.get(owner)
    if (!user) throw new Error(`user model is unavailable: ${owner}`)
    await this.auth()?.authenticate(owner, user.auth, signal)
  }
}

export class ShareService extends CollectionService<Social.SocialModel> {
  public constructor(ctx: Context, owner: PluginOwner) {
    super(ctx, 'share', owner)
  }
}

export class RemoteService extends Service implements ClientRemote {
  public readonly entries = shallowReactive(new Map<string, Remote.RemoteModel>())

  public constructor(
    ctx: Context,
    private readonly owner: PluginOwner,
  ) {
    super(ctx, 'remote')
  }

  public readonly groups = new SourcedKeyMap<[string, string], ResourceEndpoints>()
  private readonly processors = new SourcedKeyMap<[string, string], UniResourceProcessor>()

  public endpoints(plugin: string, type: string) {
    return this.groups.get([plugin, type])
  }
  public processor(plugin: string, id: string) {
    return this.processors.get([plugin, id])
  }
  public select(plugin: string, type: string, url: string) {
    const group = this.endpoints(plugin, type)
    if (!group?.endpoints.some(endpoint => endpoint.url === url))
      throw new Error(`unknown endpoint: ${url}`)
    group.selected = url
  }

  public async register(value: Remote.RemoteModel) {
    const owner = this.owner(this.ctx)
    const controller = new AbortController()
    return await this.ctx.effect(
      async function* (this: RemoteService) {
        yield () => controller.abort()
        for (const group of value) {
          const sources = typeof group.remotes === 'function' ? [group.remotes] : group.remotes
          const remotes = (
            await Promise.all(
              sources.map(source =>
                typeof source === 'function' ? source(controller.signal) : source,
              ),
            )
          ).flat()
          const selected = await selectFastestEndpoint(
            remotes.map(remote => ({
              test: remote.test ?? group.test,
              url: remote.url,
              value: remote,
            })),
            controller.signal,
          )
          controller.signal.throwIfAborted()
          if (!selected && !group.allowNoConnected) {
            throw new Error(`no reachable endpoint: ${owner}/${group.id}`)
          }
          if (group.type !== 'resource') continue
          const key: [string, string] = [owner, group.id]
          yield bind(
            this.ctx,
            this.groups,
            key,
            shallowReactive({ name: group.name, endpoints: remotes, selected: selected?.url }),
          )
          for (const processor of group.processors ?? []) {
            yield bind(this.ctx, this.processors, [owner, processor.id], processor)
          }
        }
        if (this.entries.has(owner)) throw new Error(`duplicate remote registration: ${owner}`)
        this.entries.set(owner, value)
        yield () => {
          this.entries.delete(owner)
        }
      }.bind(this),
    )
  }
}

export class I18nService extends Service implements ClientI18n {
  private readonly registry = new PluginI18nRegistry()
  public install(...args: Parameters<PluginI18nRegistry['install']>) {
    this.registry.install(...args)
  }
  public constructor(
    ctx: Context,
    private readonly owner: PluginOwner,
  ) {
    super(ctx, 'i18n')
  }

  public register(messages: PluginLocaleMessages) {
    const owner = Symbol(this.owner(this.ctx))
    return this.ctx.effect(() => {
      this.registry.register(owner, messages)
      return async () => this.registry.remove(owner)
    })
  }

  public translate(key: string, params?: Record<string, string | number>) {
    return this.registry.translate(key, params)
  }

  public translateText(value: string) {
    return this.registry.translateText(value)
  }
}

declare module 'cordis' {
  interface Context {
    environments: EnvironmentService
  }
}

export class EnvironmentService extends Service {
  private readonly entries = shallowReactive(new Set<EnvironmentRegistration>())

  public constructor(ctx: Context) {
    super(ctx, 'environments')
  }

  public register(
    key: string,
    component: EnvironmentRegistration['component'],
    condition: EnvironmentRegistration['condition'] = () => true,
  ) {
    return this.ctx.effect(() => {
      const entry = { key, component, condition, id: Symbol(key) }
      this.entries.add(entry)
      return () => {
        this.entries.delete(entry)
      }
    })
  }

  public forKey(key: string) {
    return Array.from(this.entries).filter(entry => entry.key === key)
  }
}

const pluginPath = (owner: string, path: string) => {
  const normalized = path.startsWith('/') ? path : `/${path}`
  const prefix = `/plugins/${owner}`
  return normalized === prefix || normalized.startsWith(`${prefix}/`)
    ? normalized
    : prefix + normalized
}

export class UiService extends Service implements ClientUi {
  public constructor(
    ctx: Context,
    private readonly owner: PluginOwner,
    private readonly registrars: ClientUiRegistrars,
  ) {
    super(ctx, 'ui')
  }

  public readonly navigation = shallowReactive<
    Array<{ item: ClientRouteRegistration; owner: string }>
  >([])
  private readonly commands = new Map<string, () => void | Promise<void>>()

  public registerRoute(route: ClientRouteRegistration) {
    const owner = this.owner(this.ctx)
    return this.ctx.effect(
      () =>
        this.registrars.route?.({ ...route, path: pluginPath(owner, route.path) }, owner) ??
        (() => {}),
    )
  }
  public registerNavItem(item: ClientRouteRegistration) {
    const owner = this.owner(this.ctx)
    return this.ctx.effect(() => {
      const entry = { owner, item: { ...item, path: pluginPath(owner, item.path) } }
      this.navigation.push(entry)
      return () => {
        this.navigation.splice(this.navigation.indexOf(entry), 1)
      }
    })
  }
  public registerCommand(id: string, handler: () => void | Promise<void>) {
    return bind(this.ctx, this.commands, id, handler)
  }
  public async invokeCommand(id: string) {
    const handler = this.commands.get(id)
    if (!handler) throw new Error(`unknown command: ${id}`)
    await handler()
  }

  public registerEnvironment(...args: Parameters<ClientUi['registerEnvironment']>) {
    return this.ctx.environments.register(...args)
  }
}

export class ConfigService extends Service implements ClientConfig {
  public constructor(
    ctx: Context,
    private readonly config: ClientConfig,
  ) {
    super(ctx, 'config')
  }

  public get(plugin: string) {
    return this.config.get(plugin)
  }

  public set(plugin: string, value: Record<string, unknown>) {
    return this.config.set(plugin, value)
  }
}
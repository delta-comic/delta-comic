import type { DB } from '@delta-comic/platform/db'
import type { Downloader } from '@delta-comic/platform/downloader'
import type {
  ResourceResolver,
  ResourceEndpoints,
  UniContentType_,
  UniContentPage,
  UniItem,
  UniItemRaw,
  UniUser,
} from '@delta-comic/platform/model'

import type { DiagnosticRecorder } from './diagnostic.js'
import type { ClientDatabase, ClientUi } from './host.js'
import type { Model } from './model/content.js'
import type { ContentModel } from './model/content.js'
import type { RemoteModel } from './model/remote.js'
import type { SocialModel } from './model/social.js'
import type { UserModel } from './model/user.js'
import type { ClientNetwork } from './network.js'

export * as Content from './model/content.js'
export * as User from './model/user.js'
export * as Remote from './model/remote.js'
export * as Social from './model/social.js'
export * as Expose from './model/expose.js'
export * as Special from './model/special.js'
export type * from './model/content.js'
export type * from './model/user.js'
export type * from './model/remote.js'
export type * from './model/social.js'
export type * from './model/expose.js'
export type * from './model/special.js'

/** 按插件安装 ID 管理注册项的集合。组件卸载时自动清理其注册。 */
export interface ClientCollection<T> {
  /** 当前注册项的只读视图，键为所有者插件的安装 ID。 */
  readonly entries: ReadonlyMap<string, T>
  /**
   * 以当前插件身份提交一份配置，返回可提前释放该注册的异步函数。
   * @param value 当前插件要登记的完整能力配置。
   */
  register(value: T): () => Promise<void>
}

/** 宿主的内容注册和读取服务，通过 `ctx.content` 使用。 */
export interface ClientContent extends ClientCollection<ContentModel> {
  /**
   * 按二元组或字符串内容键查找模型，插件或模型未注册时返回 `undefined`。
   * @param key 插件和模型的二元组或其字符串形式，例如 `reader:chapter`。
   */
  model(key: UniContentType_): Model | undefined
  /**
   * 查找或首次构造指定章节的页面，未提供页面类时返回 `undefined`。
   * @param type 插件与模型组成的内容类型。
   * @param id 作品 ID。
   * @param ep 章节 ID。
   * @param preload 首次构造时可用的条目，不会覆盖缓存中已有的页面。
   */
  openPage(
    type: UniContentType_,
    id: string,
    ep: string,
    preload?: UniItem,
  ): UniContentPage | undefined
  /**
   * 根据 `raw.contentType` 调用对应模型的 `ItemTranslator`，找不到转换器时抛出错误。
   * @param raw 包含内容类型的原始条目，可来自历史或收藏快照。
   */
  createItem(raw: UniItemRaw): UniItem
  /**
   * 发出 `content/hot-category` 事件，携带当前插件 ID 和被点击的分类。
   * @param category 被点击的热门分类，使用注册时的分类配置。
   */
  onHotCategoryClick(category: import('./model/content.js').HotCategory): void
  /**
   * 发出 `content/hot-button` 事件，携带当前插件 ID 和按钮配置。
   * @param button 被点击的顶部按钮，可通过其 ID 区分操作。
   */
  onHotTopButtonClick(button: import('./model/content.js').HotTopButton): void
}

/** 管理各插件的用户模型、已登录账户和鉴权入口。 */
export interface ClientUser extends ClientCollection<UserModel> {
  /** 以插件安装 ID 为键的当前账户视图。 */
  readonly accounts: ReadonlyMap<string, UniUser>
  /**
   * 为当前插件登记账户；退出登录时可调用返回的释放函数。
   * @param user 当前插件登录成功后得到的用户实例。
   */
  registerAccount(user: UniUser): () => Promise<void>
  /**
   * 使用当前插件注册的鉴权策略启动登录，传入取消信号以终止等待。
   * @param signal 调用方不再等待鉴权结果时触发的取消信号。
   */
  authenticate(signal: AbortSignal): Promise<void>
}

/** 宿主的线路注册与资源解析服务，异步注册完成后方可查询所选线路。 */
export interface ClientRemote extends ResourceResolver {
  /** 按插件 ID 和资源组 ID 组合的键保存线路与选择结果。 */
  readonly groups: ReadonlyMap<string, ResourceEndpoints>
  /**
   * 切换到指定资源组中的一个已有 URL，未登记的地址会被拒绝。
   * @param plugin 提供线路的插件安装 ID。
   * @param type 资源组 ID，不是传输协议。
   * @param url 该分组已登记的基础地址，不含具体文件路径。
   */
  select(plugin: string, type: string, url: string): void
  /** 各插件提交的原始线路组定义，键为插件安装 ID。 */
  readonly entries: ReadonlyMap<string, RemoteModel>
  /**
   * 展开动态线路列表并探测可达性，返回可释放整组注册的异步函数。
   * @param value 当前插件的线路探测组与资源组列表。
   */
  register(value: RemoteModel): Promise<() => Promise<void>>
}

/** 一种语言的嵌套消息树，叶子节点为可展示的字符串。 */
export interface PluginLocaleMessage {
  [key: string]: PluginLocaleMessage | string
}

/** 按语言标识组织的消息树集合，例如以 `zh-CN` 为键。 */
export type PluginLocaleMessages = Record<string, PluginLocaleMessage>

/** 注册插件翻译并解析界面文本，接口位于 `ctx.i18n`。 */
export interface ClientI18n {
  /**
   * 注册一组多语言消息，返回释放本次注册的函数。
   * @param messages 以语言标识为键的消息树集合。
   */
  register(messages: PluginLocaleMessages): () => Promise<void>
  /**
   * 按键翻译消息并传入具名参数；没有可用适配器时返回原键。
   * @param key 消息树中待解析的翻译键。
   * @param params 插入消息模板的具名字符串或数值。
   */
  translate(key: string, params?: Record<string, string | number>): string
  /**
   * 只翻译已注册的键，未命中时原样返回普通文本。
   * @param value 可能是翻译键的文本，也可以是已经可供展示的文字。
   */
  translateText(value: string): string
}

/** 访问插件安装记录中的配置对象。 */
export interface ClientConfig {
  /**
   * 按安装 ID 读取只读配置，插件没有配置时返回空对象。
   * @param plugin 目标插件的安装 ID，不是包名。
   */
  get(plugin: string): Readonly<Record<string, unknown>>
  /**
   * 将完整配置写回指定插件；只更新个别键时先保留原有字段。
   * @param plugin 配置所属的插件安装 ID。
   * @param value 写入的完整配置对象，而非增量补丁。
   */
  set(plugin: string, value: Record<string, unknown>): Promise<void>
}

declare module 'cordis' {
  interface Context {
    /** 读取或保存插件的用户配置，按安装 ID 区分。 */
    config: ClientConfig
    /** 注册语言包并将翻译键解析为展示文字。 */
    i18n: ClientI18n
    /** 注册页面、导航入口、命令和环境组件。 */
    ui: ClientUi
    /** 注册内容模型，按作品和章节创建或复用内容页。 */
    content: ClientContent
    /** 注册插件账户和登录方式，发起鉴权。 */
    user: ClientUser
    /** 注册、探测和选择资源线路，也可传给资源实例的 `getUrl`。 */
    remote: ClientRemote
    /** 注册分享入口、口令处理和作者订阅能力。 */
    share: ClientCollection<SocialModel>
    /** 使用宿主提供的 Fetch 封装并记录请求诊断信息。 */
    network: ClientNetwork
    /** 提交和管理原生下载任务；内容插件可通过模型的 `DownloadProvider` 提供下载计划。 */
    downloader: Downloader
    /** 通过 Kysely 访问宿主的类型化数据表。 */
    database: ClientDatabase<DB>
    /** 记录运行事件和查询诊断快照，避免写入凭据和个人数据。 */
    diagnostics: DiagnosticRecorder
  }

  interface Events {
    'content/hot-category'(plugin: string, category: import('./model/content.js').HotCategory): void
    'content/hot-button'(plugin: string, button: import('./model/content.js').HotTopButton): void
  }
}
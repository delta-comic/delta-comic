import { createTauRPCProxy } from './bindings'
import type {
  AttentionEvent as RpcAttentionEvent,
  Checksum as RpcChecksum,
  ContentRefreshContext as RpcContentRefreshContext,
  DownloadAsset as RpcDownloadAsset,
  DownloadCollection as RpcDownloadCollection,
  DownloadSource as RpcDownloadSource,
  DownloadTask as RpcDownloadTask,
  DownloadTaskDetail as RpcDownloadTaskDetail,
  HttpMirror as RpcHttpMirror,
  TaskRemovedEvent as RpcTaskRemovedEvent,
  TaskUpsertEvent as RpcTaskUpsertEvent,
} from './bindings'
import type {
  Checksum,
  ContentRefreshContext,
  Destination,
  DownloadCollection,
  DownloadEphemeralOptions,
  DownloadAsset,
  DownloaderCapabilities,
  DownloaderEventHandlers,
  DownloaderSettings,
  DownloadSource,
  DownloadTask,
  DownloadTaskDetail,
  EnqueuePlanInput,
  EnqueueUrlInput,
  HttpMirror,
  TaskAttention,
  TaskRemovedEvent,
  TaskUpsertEvent,
} from './types'

/** 原生下载器的底层 RPC 通道，普通调用优先使用 `Downloader`。 */
export type DownloaderRpc = ReturnType<typeof createTauRPCProxy>['downloader']

/** 取消事件订阅的函数，可重复调用；不会停止下载任务。 */
export type DownloaderUnlisten = () => void

const toRpcChecksum = (checksum: Checksum | undefined): RpcChecksum | null =>
  checksum ? { algorithm: checksum.algorithm, value: checksum.value } : null

const toRpcMirror = (mirror: HttpMirror): RpcHttpMirror => ({
  url: mirror.url,
  priority: mirror.priority,
  headers: mirror.headers
    ? Object.fromEntries(
        Object.entries(mirror.headers).map(([key, value]) => [
          key,
          value.type === 'secretRef' ? { type: 'secretRef', secret_ref: value.secretRef } : value,
        ]),
      )
    : undefined,
})

const toRpcSource = (source: DownloadSource): RpcDownloadSource => ({
  type: 'http',
  mirrors: source.mirrors.map(toRpcMirror),
  expectedSize: source.expectedSize ?? null,
  etag: source.etag ?? null,
  lastModified: source.lastModified ?? null,
  expiresAt: source.expiresAt ?? null,
})

const toRpcRefreshContext = (
  context: ContentRefreshContext | undefined,
): RpcContentRefreshContext | null =>
  context
    ? {
        plugin: context.plugin,
        contentType: context.contentType,
        contentId: context.contentId,
        episodeId: context.episodeId,
        contentPageFingerprint: context.contentPageFingerprint ?? null,
        providerFingerprint: context.providerFingerprint,
        pluginVersion: context.pluginVersion ?? null,
        pluginIntegrity: context.pluginIntegrity ?? null,
      }
    : null

const toRpcAsset = (asset: DownloadAsset): RpcDownloadAsset => ({
  key: asset.key,
  relativePath: asset.relativePath,
  size: asset.size ?? null,
  checksum: toRpcChecksum(asset.checksum),
  source: toRpcSource(asset.source),
})

const toClientTaskUpsert = (event: RpcTaskUpsertEvent): TaskUpsertEvent => ({
  task: toClientTask(event.task),
  revision: event.revision,
})

const toClientTaskRemoved = (event: RpcTaskRemovedEvent): TaskRemovedEvent => ({
  taskId: event.taskId,
  revision: event.revision,
})

const toClientAttention = (event: RpcAttentionEvent): TaskAttention => ({
  taskId: event.taskId,
  code: event.code,
  message: event.message,
  revision: event.revision,
})

const toClientSource = (source: RpcDownloadSource): DownloadSource => ({
  type: 'http',
  mirrors: source.mirrors.map(mirror => ({
    url: mirror.url,
    priority: mirror.priority,
    headers: mirror.headers
      ? Object.fromEntries(
          Object.entries(mirror.headers).map(([key, value]) => [
            key,
            value.type === 'secretRef' ? { type: 'secretRef', secretRef: value.secret_ref } : value,
          ]),
        )
      : undefined,
  })),
  expectedSize: source.expectedSize ?? undefined,
  etag: source.etag ?? undefined,
  lastModified: source.lastModified ?? undefined,
  expiresAt: source.expiresAt ?? undefined,
})

const toClientTask = (task: RpcDownloadTask): DownloadTask => ({
  id: task.id,
  collectionKey: task.collectionKey ?? undefined,
  assetKey: task.assetKey ?? undefined,
  kind: task.kind,
  title: task.title,
  source: toClientSource(task.source),
  destinationId: task.destinationId,
  relativePath: task.relativePath,
  status: task.status,
  priority: task.priority,
  queuePosition: task.queuePosition,
  totalBytes: task.totalBytes ?? undefined,
  downloadedBytes: task.downloadedBytes,
  speedBytesPerSecond: task.speedBytesPerSecond,
  errorCode: task.errorCode ?? undefined,
  errorMessage: task.errorMessage ?? undefined,
  checksum: task.checksum ?? undefined,
  etag: task.etag ?? undefined,
  lastModified: task.lastModified ?? undefined,
  finalPath: task.finalPath ?? undefined,
  retryCount: task.retryCount,
  createdAt: task.createdAt,
  updatedAt: task.updatedAt,
  revision: task.revision,
})

const toClientRefreshContext = (context: RpcContentRefreshContext): ContentRefreshContext => ({
  plugin: context.plugin,
  contentType: context.contentType,
  contentId: context.contentId,
  episodeId: context.episodeId,
  contentPageFingerprint: context.contentPageFingerprint ?? undefined,
  providerFingerprint: context.providerFingerprint,
  pluginVersion: context.pluginVersion ?? undefined,
  pluginIntegrity: context.pluginIntegrity ?? undefined,
})

const toClientCollection = (collection: RpcDownloadCollection): DownloadCollection => ({
  ...collection,
  refreshContext: collection.refreshContext
    ? toClientRefreshContext(collection.refreshContext)
    : undefined,
  totalBytes: collection.totalBytes ?? undefined,
})

const toClientTaskDetail = (detail: RpcDownloadTaskDetail): DownloadTaskDetail => ({
  task: toClientTask(detail.task),
  completedRanges: detail.completedRanges,
})

/** 原生下载器客户端。按需连接原生服务，离开使用场景时调用 `dispose()` 释放本实例的事件订阅。 */
export class Downloader {
  readonly #subscriptions = new Set<DownloaderUnlisten>()
  #rpc: DownloaderRpc | undefined
  #disposed = false

  #getRpc(): DownloaderRpc {
    this.#assertActive()
    return (this.#rpc ??= createTauRPCProxy().downloader)
  }

  /** 解除所有订阅并停止接受新的原生调用；不会取消后台任务。 */
  dispose(): void {
    if (this.#disposed) return
    this.#disposed = true
    const subscriptions = [...this.#subscriptions]
    this.#subscriptions.clear()

    for (const unlisten of subscriptions) unlisten()
  }

  /**
   * 获取短期资源的字节数组，不创建托管任务或任务事件。原生端会在成功、取消或失败时清理临时状态。
   * @param url 短期资源的 HTTP(S) 地址。
   * @param options 请求头、凭据引用和允许返回的最大字节数。
   */
  async downloadEphemeral(
    url: string,
    options: DownloadEphemeralOptions = {},
  ): Promise<Uint8Array<ArrayBuffer>> {
    const bytes = await this.#getRpc().download_ephemeral(
      url,
      options.headers ?? null,
      options.secretRef ?? null,
      options.maxBytes ?? null,
    )
    return Uint8Array.from(bytes)
  }

  /**
   * 将请求头值、Cookie 或令牌存入系统凭据库，返回可在来源中使用的 `secretRef`。
   * @param value 交由系统凭据库保存的完整请求头值。
   */
  async storeSecret(value: string): Promise<string> {
    return await this.#getRpc().store_secret(value)
  }

  /**
   * 按引用删除系统凭据。重复删除同一个引用是安全的。
   * @param secretRef `storeSecret` 返回的引用，不是凭据明文。
   */
  async deleteSecret(secretRef: string): Promise<void> {
    await this.#getRpc().delete_secret(secretRef)
  }

  /** 获取下载任务快照列表，后续变化可用 `onTaskUpsert` 和 `onTaskRemoved` 跟踪。 */
  async listTasks(): Promise<DownloadTask[]> {
    return (await this.#getRpc().list_tasks()).map(toClientTask)
  }

  /**
   * 按任务 ID 查询状态及已完成的字节区间。
   * @param id 原生任务的 `id`，不是计划键或插件提供的文件键。
   */
  async getTaskDetail(id: string): Promise<DownloadTaskDetail> {
    return toClientTaskDetail(await this.#getRpc().get_task_detail(id))
  }

  /** 查询各下载计划对应的任务集合及汇总进度。 */
  async getCollections(): Promise<DownloadCollection[]> {
    return (await this.#getRpc().get_collections()).map(toClientCollection)
  }

  /** 列出已登记的保存位置，入队时使用所选位置的 `id`。 */
  async listDestinations(): Promise<Destination[]> {
    return await this.#getRpc().list_destinations()
  }

  /** 读取当前下载器设置及其修订号。 */
  async getSettings(): Promise<DownloaderSettings> {
    return await this.#getRpc().get_settings()
  }

  /** 查询当前平台允许的任务数和连接预算上限。 */
  async getCapabilities(): Promise<DownloaderCapabilities> {
    return await this.#getRpc().get_capabilities()
  }

  /**
   * 将传入字段与现有设置合并，保存并返回更新后的完整设置。
   * @param patch 仅需传入待更改的字段，保留其余设置。
   */
  async updateSettings(
    patch: Partial<Omit<DownloaderSettings, 'revision'>>,
  ): Promise<DownloaderSettings> {
    const settings = { ...(await this.getSettings()), ...patch }
    return await this.#getRpc().update_settings(settings)
  }

  /**
   * 通过 HTTP(S) 地址创建独立任务，返回入队后的任务快照。
   * @param input 主地址及可选的镜像、校验和保存设置。
   */
  async enqueueUrl(input: EnqueueUrlInput): Promise<DownloadTask> {
    return toClientTask(
      await this.#getRpc().enqueue_url({
        url: input.url,
        mirrors: input.mirrors?.map(toRpcMirror),
        title: input.title ?? null,
        relativePath: input.relativePath ?? null,
        destinationId: input.destinationId ?? null,
        priority: input.priority ?? null,
        checksum: toRpcChecksum(input.checksum),
      }),
    )
  }

  /**
   * 将计划中的文件作为同一集合入队，返回各文件对应的任务。
   * @param input 含稳定键、标题和非空文件列表的计划，可指定保存位置。
   */
  async enqueuePlan(input: EnqueuePlanInput): Promise<DownloadTask[]> {
    const tasks = await this.#getRpc().enqueue_plan({
      key: input.key,
      title: input.title,
      assets: input.assets.map(toRpcAsset),
      destinationId: input.destinationId ?? null,
      priority: input.priority ?? null,
      refreshContext: toRpcRefreshContext(input.refreshContext),
    })
    return tasks.map(toClientTask)
  }

  /**
   * 暂停指定任务，保留进度供后续恢复。
   * @param id 原生任务的 `id`，不是计划键或插件提供的文件键。
   */
  async pauseTask(id: string): Promise<DownloadTask> {
    return toClientTask(await this.#getRpc().pause_task(id))
  }

  /**
   * 恢复已暂停的任务，返回更新后的状态。
   * @param id 原生任务的 `id`，不是计划键或插件提供的文件键。
   */
  async resumeTask(id: string): Promise<DownloadTask> {
    return toClientTask(await this.#getRpc().resume_task(id))
  }

  /**
   * 请求重新尝试指定任务，返回更新后的任务快照。
   * @param id 原生任务的 `id`，不是计划键或插件提供的文件键。
   */
  async retryTask(id: string): Promise<DownloadTask> {
    return toClientTask(await this.#getRpc().retry_task(id))
  }

  /**
   * 取消任务并返回其状态。若要移除列表记录，另用 `forgetTask`。
   * @param id 原生任务的 `id`，不是计划键或插件提供的文件键。
   */
  async cancelTask(id: string): Promise<DownloadTask> {
    return toClientTask(await this.#getRpc().cancel_task(id))
  }

  /**
   * 移除任务记录，保留已下载的文件。先暂停仍在运行的任务。
   * @param id 原生任务的 `id`，不是计划键或插件提供的文件键。
   */
  async forgetTask(id: string): Promise<void> {
    await this.#getRpc().forget_task(id)
  }

  /**
   * 删除任务关联的文件并重置进度，保留任务记录。先暂停仍在运行的任务。
   * @param id 原生任务的 `id`，不是计划键或插件提供的文件键。
   */
  async deleteTaskFiles(id: string): Promise<void> {
    await this.#getRpc().delete_task_files(id)
  }

  /**
   * 修改任务调度优先级。传入 1 至 10 的整数，越大越优先。
   * @param id 要调整的任务 ID。
   * @param priority 调度优先级，独立于每个来源中的镜像优先级。
   */
  async setPriority(id: string, priority: number): Promise<DownloadTask> {
    return toClientTask(await this.#getRpc().set_priority(id, priority))
  }

  /**
   * 将任务移到 `beforeTaskId` 指向的任务之前；省略或传 `null` 则移至队尾。
   * @param id 要移动的任务 ID。
   * @param beforeTaskId 将作为新位置后继的任务 ID。
   */
  async moveQueue(id: string, beforeTaskId?: string | null): Promise<DownloadTask> {
    return toClientTask(await this.#getRpc().move_queue(id, beforeTaskId ?? null))
  }

  /** 打开系统目录选择器并登记用户授权的位置；用户取消时返回 `null`。 */
  async pickDestination(): Promise<Destination | null> {
    return await this.#getRpc().pick_destination()
  }

  /**
   * 用新的镜像和验证信息替换任务来源，例如在签名地址过期后恢复下载。
   * @param id 需要更换来源的任务 ID。
   * @param source 同一文件的新来源，不要替换成内容不同的文件。
   */
  async updateSource(id: string, source: DownloadSource): Promise<DownloadTask> {
    return toClientTask(await this.#getRpc().update_source(id, toRpcSource(source)))
  }

  /**
   * 订阅任务新增与更新事件，返回用于取消此次订阅的函数。
   * @param handler 接收完整任务快照与修订号的回调。
   */
  async onTaskUpsert(handler: (event: TaskUpsertEvent) => void): Promise<DownloaderUnlisten> {
    return await this.#subscribe(
      listener => this.#getRpc().task_upsert.on(event => listener(toClientTaskUpsert(event))),
      handler,
    )
  }

  /**
   * 订阅任务记录移除事件，返回用于取消此次订阅的函数。
   * @param handler 处理任务 ID 和移除事件修订号的回调。
   */
  async onTaskRemoved(handler: (event: TaskRemovedEvent) => void): Promise<DownloaderUnlisten> {
    return await this.#subscribe(
      listener => this.#getRpc().task_removed.on(event => listener(toClientTaskRemoved(event))),
      handler,
    )
  }

  /**
   * 订阅需要额外处理的任务通知，返回取消订阅的函数。
   * @param handler 接收任务 ID、原因代码和说明文字的回调。
   */
  async onAttention(handler: (event: TaskAttention) => void): Promise<DownloaderUnlisten> {
    return await this.#subscribe(
      listener => this.#getRpc().attention.on(event => listener(toClientAttention(event))),
      handler,
    )
  }

  /**
   * 一次订阅多类事件并返回统一的取消函数。部分订阅失败时会撤销本次已建立的订阅。
   * @param handlers 按需要提供任务更新、移除或待处理通知的回调。
   */
  async listen(handlers: DownloaderEventHandlers): Promise<DownloaderUnlisten> {
    const subscriptions: DownloaderUnlisten[] = []
    try {
      if (handlers.upsert) subscriptions.push(await this.onTaskUpsert(handlers.upsert))
      if (handlers.removed) subscriptions.push(await this.onTaskRemoved(handlers.removed))
      if (handlers.attention) subscriptions.push(await this.onAttention(handlers.attention))
    } catch (error) {
      for (const unlisten of subscriptions) unlisten()
      throw error
    }
    let active = true
    return () => {
      if (!active) return
      active = false
      for (const unlisten of subscriptions) unlisten()
    }
  }

  async #subscribe<T>(
    subscribe: (handler: (event: T) => void) => Promise<DownloaderUnlisten>,
    handler: (event: T) => void,
  ): Promise<DownloaderUnlisten> {
    this.#assertActive()
    const nativeUnlisten = await subscribe(handler)
    if (this.#disposed) {
      nativeUnlisten()
      throw new Error('downloader instance is disposed')
    }
    let active = true
    const unlisten = () => {
      if (!active) return
      active = false
      this.#subscriptions.delete(unlisten)
      nativeUnlisten()
    }
    this.#subscriptions.add(unlisten)
    return unlisten
  }

  #assertActive(): void {
    if (this.#disposed) throw new Error('downloader instance is disposed')
  }
}
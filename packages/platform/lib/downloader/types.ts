/** 原生下载任务使用的传输协议类别。 */
export type TaskKind = 'http'

/** 任务生命周期状态。`waitingForNetwork` 等待网络恢复，`waitingForSource` 需要更新下载来源，`verifying` 表示正在校验文件。 */
export type TaskStatus =
  | 'queued'
  | 'probing'
  | 'downloading'
  | 'waitingForNetwork'
  | 'waitingForSource'
  | 'paused'
  | 'verifying'
  | 'completed'
  | 'failed'
  | 'cancelled'

/** 下载完成后校验整个文件所需的算法和预期摘要。 */
export type Checksum = {
  /** 生成预期摘要时使用的算法，支持 SHA-256 和 MD5。 */
  algorithm: 'sha256' | 'md5'
  /** 文件内容的十六进制摘要，不包含算法前缀。 */
  value: string
}

/** 同一文件的一个 HTTP(S) 下载地址及其专属请求头。 */
export type HttpMirror = {
  /** 可直接返回文件内容的 HTTP 或 HTTPS 地址。 */
  url: string
  /** 值越大越先尝试；相同优先级按声明顺序尝试。这不是任务优先级。 */
  priority?: number
  /** 仅发往该镜像的请求头。用 `secretRef` 引用凭据，避免将令牌写入计划。 */
  headers?: Record<
    string,
    { type: 'value'; value: string } | { type: 'secretRef'; secretRef: string }
  >
}

/** 一组提供同一文件的镜像及可用于续传、刷新地址的元数据。 */
export type HttpSource = {
  /** 固定为 `http`，同时支持 HTTP 与 HTTPS。 */
  type: 'http'
  /** 至少提供一个地址；各镜像应返回相同的文件内容。 */
  mirrors: HttpMirror[]
  /** 来源预计返回的完整文件字节数，未知时省略。 */
  expectedSize?: number
  /** 已知的 HTTP ETag，用于判断续传时文件是否发生变化。 */
  etag?: string
  /** 已知的 `Last-Modified` 响应头原文，不是数字时间戳。 */
  lastModified?: string
  /** 地址失效时间，使用 Unix 毫秒时间戳；过期后需要刷新来源。 */
  expiresAt?: number
}

/** 可持久化的文件来源；当前支持包含多个镜像的 HTTP 来源。 */
export type DownloadSource = HttpSource

/** 原生下载器返回的任务快照。用 `id` 关联事件，用 `revision` 区分新旧状态。 */
export type DownloadTask = {
  /** 原生下载器分配的任务 ID，暂停、恢复和查询详情时使用。 */
  id: string
  /** 所属下载计划的键，单独通过 URL 入队时可为空。 */
  collectionKey?: string
  /** 所属计划内的文件键，与插件返回的 `asset.key` 对应。 */
  assetKey?: string
  /** 任务的传输类型，目前为 HTTP 下载。 */
  kind: TaskKind
  /** 任务列表中显示的名称，不一定等于本地文件名。 */
  title: string
  /** 当前下载来源。返回给界面的地址与请求头可能已脱敏。 */
  source: DownloadSource
  /** 已登记的保存位置 ID，不是本机目录路径。 */
  destinationId: string
  /** 文件在保存位置下的相对路径，计划任务包含集合目录。 */
  relativePath: string
  /** 当前生命周期状态，决定适用的任务操作。 */
  status: TaskStatus
  /** 调度优先级，范围为 1 至 10，越大越优先。 */
  priority: number
  /** 同优先级任务的队列位置，数值较小的排在前面。 */
  queuePosition: number
  /** 完整文件的字节数，尚未探测到大小时可为空。 */
  totalBytes?: number
  /** 已下载的字节数，不能直接用作分段续传的偏移量。 */
  downloadedBytes: number
  /** 当前下载速率，单位为字节每秒。 */
  speedBytesPerSecond: number
  /** 可供程序判断的错误码；正常状态下可为空。 */
  errorCode?: string
  /** 最近错误的说明，供界面展示或诊断。 */
  errorMessage?: string
  /** 下载结束后用于校验文件内容的预期摘要。 */
  checksum?: Checksum
  /** 下载器记录的 ETag，用于校验续传内容的一致性。 */
  etag?: string
  /** 下载器记录的 HTTP 最后修改时间。 */
  lastModified?: string
  /** 文件交付到保存位置后的路径，尚未完成时可为空。 */
  finalPath?: string
  /** 此任务记录的重试次数。 */
  retryCount: number
  /** 创建时间，使用 Unix 毫秒时间戳。 */
  createdAt: number
  /** 最近一次更新的 Unix 毫秒时间戳。 */
  updatedAt: number
  /** 任务快照的修订号，用于识别滞后的更新。 */
  revision: number
}

/** 同一下载计划生成的任务集合及汇总进度。 */
export type DownloadCollection = {
  /** 计划入队时的稳定标识，与任务的 `collectionKey` 对应。 */
  key: string
  /** 创建集合时的计划名称。 */
  title: string
  /** 已登记的保存位置 ID，不是本机目录路径。 */
  destinationId: string
  /** 来源失效时，宿主用来定位原插件和内容页的信息。 */
  refreshContext?: ContentRefreshContext
  /** 集合中的任务总数。 */
  taskCount: number
  /** 已完成的任务数，不是已下载的字节数。 */
  completedTasks: number
  /** 集合的总字节数，未确定时可为空。 */
  totalBytes?: number
  /** 集合中各任务已下载的字节数之和。 */
  downloadedBytes: number
  /** 创建时间，使用 Unix 毫秒时间戳。 */
  createdAt: number
}

/** 宿主为下载集合保存的上下文，用于确认刷新请求仍交给原来的内容提供方。 */
export type ContentRefreshContext = {
  /** 提供内容的插件安装 ID。 */
  plugin: string
  /** 由插件 ID 和模型 ID 组成的内容类型。 */
  contentType: [string, string]
  /** 用于重建内容页的作品 ID。 */
  contentId: string
  /** 发起下载时内容页对应的章节 ID。 */
  episodeId: string
  /** 检查重建的内容页是否与原上下文匹配的指纹。 */
  contentPageFingerprint?: string
  /** 刷新前用来核对下载提供器身份的指纹。 */
  providerFingerprint: string
  /** 创建计划时记录的插件版本。 */
  pluginVersion?: string
  /** 创建计划时记录的插件完整性摘要，区别于下载文件自身的校验值。 */
  pluginIntegrity?: string
}

/** 以字节为单位的左闭右开区间，长度为 `end - start`。 */
export type ByteRange = {
  /** 包含在区间内的起始字节偏移。 */
  start: number
  /** 不包含在区间内的结束字节偏移。 */
  end: number
}

/** 任务状态及已完成的字节区间，用于查看分段下载进度。 */
export type DownloadTaskDetail = {
  /** 查询时的任务快照。 */
  task: DownloadTask
  /** 已写入的字节区间。分段下载时这些区间可能不连续。 */
  completedRanges: ByteRange[]
}

/** 计划中一个文件的标识、相对路径、校验信息及来源。 */
export type DownloadAsset = {
  /** 计划内非空且唯一的文件标识，重试和刷新地址时保持不变。 */
  key: string
  /** 相对计划目录的文件路径，例如 `chapter-1/001.jpg`。规范化后不能与其他文件重名。 */
  relativePath: string
  /** 已知的完整文件大小，单位为字节；未知时省略。 */
  size?: number
  /** 下载结束后用于校验文件内容的预期摘要。 */
  checksum?: Checksum
  /** 下载此文件所需的镜像和验证信息。 */
  source: DownloadSource
}

/** 在插件下载计划上补充保存位置、调度优先级和来源刷新上下文。 */
export type EnqueuePlanInput = {
  /** 识别同一组内容的稳定非空标识，不要使用可能过期的下载地址。 */
  key: string
  /** 显示名称。下载器还会用清理后的标题创建集合目录。 */
  title: string
  /** 本次要下载的文件，至少一项；每项会生成一个任务。 */
  assets: DownloadAsset[]
  /** 使用已登记的保存位置 ID，省略时使用默认位置。 */
  destinationId?: string
  /** 初始调度优先级，取 1 至 10，默认 5，越大越优先。 */
  priority?: number
  /** 来源失效时，宿主用来定位原插件和内容页的信息。 */
  refreshContext?: ContentRefreshContext
}

/** 不经过内容插件，直接创建单文件 HTTP 下载任务。 */
export type EnqueueUrlInput = {
  /** 文件的主 HTTP(S) 地址，自动作为高优先级镜像加入来源。 */
  url: string
  /** 列表中的显示名称，默认从 URL 的文件名推导。 */
  title?: string
  /** 相对保存位置的文件路径。省略时使用 URL 中的文件名或 `download`。 */
  relativePath?: string
  /** 使用已登记的保存位置 ID，省略时使用默认位置。 */
  destinationId?: string
  /** 初始调度优先级，取 1 至 10，默认 5，越大越优先。 */
  priority?: number
  /** 下载结束后用于校验文件内容的预期摘要。 */
  checksum?: Checksum
  /** 除主 URL 外，能提供相同文件的其他地址。 */
  mirrors?: HttpMirror[]
}

/** 原生下载器的并发与网络配置；修改上限前可先查询 `getCapabilities()`。 */
export type DownloaderSettings = {
  /** 同时运行的任务数上限，允许 1 至 20。 */
  maxActiveTasks: number
  /** 所有任务共享的连接数上限，至少为 1，不能超过平台限制。 */
  connectionBudget: number
  /** 单个任务的连接数上限，必须为正且不超过全局连接预算。 */
  perTaskConnections: number
  /** 是否允许使用按流量计费的网络下载。 */
  allowMetered: boolean
  /** 已保存设置的修订号，调用 `updateSettings` 时无需手动传入。 */
  revision: number
}

/** 当前平台允许设置的并发上限，不代表正在运行的任务数。 */
export type DownloaderCapabilities = {
  /** 全局连接预算可设置的最大值。 */
  connectionBudgetMax: number
  /** 同时运行的任务数量可设置的最大值。 */
  maxActiveTasks: number
}

/** 已向原生下载器登记的保存位置。入队只传 `id`，不传本地绝对路径。 */
export type Destination = {
  /** 在任务及入队参数中作为 `destinationId` 使用的标识。 */
  id: string
  /** 供用户区分保存位置的显示名称。 */
  label: string
  /** 区分应用管理目录、桌面目录与通过 Android 存储访问框架授权的位置。 */
  kind: 'managed' | 'desktopDirectory' | 'androidSaf'
  /** 是否为默认保存位置。 */
  isDefault: boolean
}

/** 新建或更新任务时发送的完整任务快照。 */
export type TaskUpsertEvent = {
  /** 可按 `id` 插入或替换本地列表中的任务。 */
  task: DownloadTask
  /** 此事件携带的修订号，用来判断更新顺序。 */
  revision: number
}
/** 任务记录被移除时发出的通知，不代表文件也已删除。 */
export type TaskRemovedEvent = {
  /** 需要从本地列表移除的任务 ID。 */
  taskId: string
  /** 此事件携带的修订号，用来判断更新顺序。 */
  revision: number
}
/** 任务需要额外处理时发送的通知，例如需要更新失效的来源。 */
export type TaskAttention = {
  /** 需要处理的任务 ID，可用于进一步查询状态。 */
  taskId: string
  /** 用于区分处理原因的机器可读代码。 */
  code: string
  /** 供用户或诊断界面阅读的原因说明。 */
  message: string
  /** 此事件携带的修订号，用来判断更新顺序。 */
  revision: number
}

/** 用于 `listen` 的可选回调集合，只订阅已提供的事件。 */
export type DownloaderEventHandlers = {
  /**
   * 收到新任务或已有任务的更新时调用。
   * @param event 新任务或更新后的完整快照及修订号。
   */
  upsert?: (event: TaskUpsertEvent) => void
  /**
   * 任务记录被移除时调用，按事件中的 ID 清理本地数据。
   * @param event 被移除的任务 ID 和修订号。
   */
  removed?: (event: TaskRemovedEvent) => void
  /**
   * 任务需要额外处理时调用，通过事件的 `code` 区分原因。
   * @param event 待处理的任务 ID 和原因代码等信息。
   */
  attention?: (event: TaskAttention) => void
}

/** 临时下载的请求选项。结果直接返回内存，不进入持久化任务队列。 */
export type DownloadEphemeralOptions = {
  /** 本次请求使用的 HTTP 头；指定 `secretRef` 时不能再设置 `Authorization`。 */
  headers?: Record<string, string>
  /** 原生凭据引用，解析后作为完整的 `Authorization` 请求头值。 */
  secretRef?: string
  /** 允许返回的最大字节数，默认 64 MiB，最小 1 字节，上限 128 MiB。 */
  maxBytes?: number
}
import type { UniContentPage } from './content'
import type { Metadata, Metadatable } from './struct'

/** 文件校验支持的摘要算法。 */
export type UniDownloadChecksumAlgorithm = 'sha256' | 'md5'

/** 下载完成后校验整个文件所需的算法和预期摘要。 */
export interface UniDownloadChecksum {
  /** 生成预期摘要时使用的算法，支持 SHA-256 和 MD5。 */
  algorithm: UniDownloadChecksumAlgorithm
  /** 文件内容的十六进制摘要，不包含算法前缀。 */
  value: string
}

/** 可序列化的 HTTP 请求头值。敏感内容使用原生凭据引用，不要写入明文。 */
export type UniDownloadHttpHeaderValue =
  | { type: 'value'; value: string }
  | { type: 'secretRef'; secretRef: string }

/** 同一文件的一个 HTTP(S) 下载地址及其专属请求头。 */
export interface UniDownloadHttpMirror {
  /** 可直接返回文件内容的 HTTP 或 HTTPS 地址。 */
  url: string
  /** 值越大越先尝试；相同优先级按声明顺序尝试。这不是任务优先级。 */
  priority?: number
  /** 仅发往该镜像的请求头。用 `secretRef` 引用凭据，避免将令牌写入计划。 */
  headers?: Record<string, UniDownloadHttpHeaderValue>
}

/** 一组提供同一文件的镜像及可用于续传、刷新地址的元数据。 */
export interface UniDownloadHttpSource {
  /** 固定为 `http`，同时支持 HTTP 与 HTTPS。 */
  type: 'http'
  /** 至少提供一个地址；各镜像应返回相同的文件内容。 */
  mirrors: UniDownloadHttpMirror[]
  /** 已知的 HTTP ETag，用于判断续传时文件是否发生变化。 */
  etag?: string
  /** 已知的 `Last-Modified` 响应头原文，不是数字时间戳。 */
  lastModified?: string
  /** 来源预计返回的完整文件字节数，未知时省略。 */
  expectedSize?: number
  /** 地址失效时间，使用 Unix 毫秒时间戳；过期后需要刷新来源。 */
  expiresAt?: number
}

/** 可持久化的文件来源；当前支持包含多个镜像的 HTTP 来源。 */
export type UniDownloadSource = UniDownloadHttpSource

/** 内容插件生成的单个下载文件，所有字段都需支持 JSON 序列化。 */
export interface UniDownloadAsset {
  /** 计划内非空且唯一的文件标识，重试和刷新地址时保持不变。 */
  key: string
  /** 相对计划目录的文件路径，例如 `chapter-1/001.jpg`。规范化后不能与其他文件重名。 */
  relativePath: string
  /** 已知的完整文件大小，单位为字节；未知时省略。 */
  size?: number
  /** 下载结束后用于校验文件内容的预期摘要。 */
  checksum?: UniDownloadChecksum
  /** 下载此文件所需的镜像和验证信息。 */
  source: UniDownloadSource
}

/** 一起入队的文件集合。计划需要能够完整地序列化为 JSON。 */
export interface UniDownloadPlan {
  /** 识别同一组内容的稳定非空标识，不要使用可能过期的下载地址。 */
  key: string
  /** 显示名称。下载器还会用清理后的标题创建集合目录。 */
  title: string
  /** 本次要下载的文件，至少一项；每项会生成一个任务。 */
  assets: UniDownloadAsset[]
}

/** 下载当前章节、指定章节或全部章节。选择 `episodes` 时，`episodeIds` 填写章节 ID 而非目录下标。 */
export type UniContentDownloadSelection =
  | { type: 'currentEpisode' }
  | { type: 'episodes'; episodeIds: string[] }
  | { type: 'allEpisodes' }

/** 创建下载计划时的阅读上下文和章节选择。 */
export interface UniDownloadResolveInput {
  /** 提供作品 ID、章节 ID 和查询能力的内容页实例。 */
  page: UniContentPage
  /** 读者本次选择的章节范围，可能不止当前页。 */
  selection: UniContentDownloadSelection
}

/** 触发来源刷新的原因：地址过期、未授权或访问被拒绝。 */
export type UniDownloadRefreshSourceReason = 'expired' | 'unauthorized' | 'forbidden'

/** 定位计划内需要刷新地址的单个文件，并提供触发原因。 */
export interface UniDownloadRefreshSourceInput {
  /** 提供作品 ID、章节 ID 和查询能力的内容页实例。 */
  page: UniContentPage
  /** 初次解析时返回的计划 `key`。 */
  planKey: string
  /** 计划中待刷新文件的 `key`。 */
  assetKey: string
  /** 当前失效的来源。应按稳定标识重新解析，不依赖旧地址仍然可用。 */
  source: UniDownloadSource
  /** 区分过期、未授权与访问被拒绝，便于决定是否重新获取凭据。 */
  reason: UniDownloadRefreshSourceReason
}

/**
 * 将读者选择的章节解析成可持久化的下载计划。
 *
 * 提供器只存在于运行时，不会被序列化。返回的计划和来源必须能经 JSON 往返，
 * 原生下载器才能在 WebView 关闭后保存并恢复任务。
 */
export interface UniContentDownloadProvider {
  /**
   * 按章节选择生成下载计划。只返回可序列化的数据，不在此处自行下载文件。
   * @param input 内容页及读者选择的章节范围。
   * @param signal 取消解析时中止目录与来源请求。
   */
  resolve(input: UniDownloadResolveInput, signal: AbortSignal): Promise<UniDownloadPlan>
  /**
   * 为同一文件重新获取可用来源，不改变计划键、文件键或目的路径。
   * @param input 原计划键、文件键、失效来源和刷新原因等上下文。
   * @param signal 取消刷新时中止尚未完成的请求。
   */
  refreshSource?(
    input: UniDownloadRefreshSourceInput,
    signal: AbortSignal,
  ): Promise<UniDownloadSource>
}

/**
 * 旧版插件自行管理的下载控制器。
 *
 * @deprecated 请在模型上注册 {@link UniContentDownloadProvider}，将任务状态、持久化和生命周期交给原生下载器。此类仅为兼容旧插件而保留。
 */
export abstract class UniDownloader implements Metadatable {
  /** 旧版下载控制器的标识。 */
  public abstract id: string
  /** 旧版下载控制器的显示名称。 */
  public abstract name: string
  /** 数据来源的插件安装 ID，不是 npm 包名。 */
  public abstract $$plugin: string
  /** 由来源插件解释的扩展数据；需要持久化时只放可序列化的值。 */
  public abstract $$meta?: Metadata

  /** 启动插件管理的下载流程。 */
  public abstract begin: () => void
  /** 继续先前暂停的下载。 */
  public abstract resume: () => void
  /** 暂停当前下载，保留可恢复的进度。 */
  public abstract pause: () => void
}

/** @deprecated 请改用 {@link UniContentDownloadProvider}。 */
export type UniLegacyDownloader = UniDownloader
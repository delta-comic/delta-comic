/** 一条诊断事件。结构化详情与可展示的简短消息分开保存。 */
export interface DiagnosticRecord {
  /** 记录生成时分配的 UUID，用于区分同时发生的事件。 */
  id: string
  /** 事件写入时的 Unix 毫秒时间戳。 */
  timestamp: number
  /** 日志级别，从跟踪信息到致命错误。 */
  level: 'trace' | 'debug' | 'info' | 'warn' | 'error' | 'fatal'
  /** 诊断来源标识，例如宿主运行环境或插件子系统名称。 */
  source: string
  /** 描述事件的简短文本。消息不做自动脱敏，不要包含凭据。 */
  message: string
  /** 额外上下文。默认仅对匹配敏感关键字的顶层键值脱敏，不会递归清洗。 */
  details?: Record<string, unknown>
  /** 产生记录的插件安装 ID；非插件事件可以省略。 */
  pluginId?: string
}

/** 采集某个时刻的诊断记录及其来源。 */
export interface DiagnosticSnapshot {
  /** 生成快照时的 Unix 毫秒时间戳，不是第一条事件的发生时间。 */
  capturedAt: number
  /** 当前记录器的 `source` 值，用来区分运行环境。 */
  runtime: string
  /** 采集时缓冲区中保留的记录，按写入顺序排列。 */
  records: readonly DiagnosticRecord[]
}

/** 配置记录来源、容量以及每次写入后的通知方式。 */
export interface DiagnosticRecorderOptions {
  /** 诊断来源标识，例如宿主运行环境或插件子系统名称。 */
  source: string
  /**
   * 内存中保留的最大记录数，超出时先丢弃最早的记录。
   * @default 200
   */
  capacity?: number
  /** 产生记录的插件安装 ID；非插件事件可以省略。 */
  pluginId?: string
  /**
   * 写入并裁剪缓冲区后调用，接收新生成的记录。
   * @param record 已添加时间、来源和记录 ID 的新事件。
   */
  onRecord?: (record: DiagnosticRecord) => unknown
}

const describeError = (error: unknown) => (error instanceof Error ? error.message : String(error))

const sensitiveKey = /(?:password|passwd|secret|token|authorization|cookie|payload|body|content)/i

const redact = (details: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(details).map(([key, value]) => [
      key,
      sensitiveKey.test(key) ? '[redacted]' : value,
    ]),
  )

/** 有容量上限的内存诊断记录器，可导出当前记录的快照。 */
export class DiagnosticRecorder {
  readonly #records: DiagnosticRecord[] = []

  /**
   * 创建空记录器。来源和可选的插件 ID 会写入后续每一条记录。
   * @param options 记录来源、容量和可选的写入回调。
   */
  public constructor(private readonly options: DiagnosticRecorderOptions) {}

  /**
   * 写入一条事件并返回生成的记录；不要依赖字段名过滤来清理嵌套数据。
   * @param level 用于过滤事件的日志级别。
   * @param message 不含凭据的简短消息。
   * @param details 可选的结构化上下文，例如耗时和操作名称。
   */
  public record(
    level: DiagnosticRecord['level'],
    message: string,
    details?: Record<string, unknown>,
  ): DiagnosticRecord {
    const record: DiagnosticRecord = {
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      level,
      source: this.options.source,
      message,
      details: details && redact(details),
      pluginId: this.options.pluginId,
    }
    this.#records.push(record)
    const overflow = this.#records.length - (this.options.capacity ?? 200)
    if (overflow > 0) this.#records.splice(0, overflow)
    this.options.onRecord?.(record)
    return record
  }

  /** 返回当前记录列表的浅拷贝，不会清空缓冲区。 */
  public list(): readonly DiagnosticRecord[] {
    return this.#records.slice()
  }

  /** 按当前时间采集记录列表和来源，不会暂停后续写入。 */
  public snapshot(): DiagnosticSnapshot {
    return { capturedAt: Date.now(), runtime: this.options.source, records: this.list() }
  }
}

/** 为同步或异步操作记录耗时，失败时写入错误事件并重新抛出原错误。 */
export const withDiagnostic = async <T>(
  diagnostics: DiagnosticRecorder,
  event: string,
  operation: () => T | Promise<T>,
  details?: Record<string, unknown>,
): Promise<T> => {
  const startedAt = Date.now()
  try {
    const result = await operation()
    diagnostics.record('debug', `${event} completed`, {
      ...details,
      durationMs: Date.now() - startedAt,
    })
    return result
  } catch (error) {
    diagnostics.record('error', `${event} failed`, {
      ...details,
      durationMs: Date.now() - startedAt,
      error: describeError(error),
    })
    throw error
  }
}
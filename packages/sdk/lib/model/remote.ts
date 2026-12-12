import type { UniResourceProcessor } from '@delta-comic/platform/model'

/** 插件提交的一组线路定义，可同时包含连接探测和资源分组。 */
export type RemoteModel = TestGroup[]

/**
 * 对候选地址执行可取消的探测。成功时正常返回，不可用时应抛出错误。
 * @param url 本轮待探测的候选基础地址。
 * @param signal 探测结束或被取消时停止仍在进行的请求。
 */
export type TestFunction = (url: string, signal: AbortSignal) => Promise<void>

/**
 * 根据当前环境异步取得候选线路，响应传入的取消信号。
 * @param signal 用于取消获取动态线路列表的请求。
 */
export type RemoteListProvider = (signal: AbortSignal) => Promise<Definition[]>

/** 一条静态线路，或一次动态返回多条线路的提供函数。 */
export type RemoteSource = Definition | RemoteListProvider

/** 一条候选线路，可单独指定探测逻辑。 */
export interface Definition {
  /** 线路选择器中的展示名称。 */
  name: string
  /** 线路的基础地址；用于相对资源时，不要让基础地址和路径重复携带分隔斜杠。 */
  url: string
  /**
   * 仅用于本条线路的探测函数；提供后替代分组默认的 `test`。
   * @param url 本轮待探测的候选基础地址。
   * @param signal 探测结束或被取消时停止仍在进行的请求。
   */
  test?: TestFunction
}

/** 同一用途的一组候选线路和默认探测策略。 */
export interface TestGroupBase {
  /** 插件内的分组标识。资源分组用此值匹配资源的 `type`。 */
  id: string
  /** 可传静态与动态来源组成的数组，也可直接传返回整组线路的函数。 */
  remotes: RemoteSource[] | RemoteListProvider
  /**
   * 未提供单独探测函数的线路共用此方法。宿主并行探测，选中首条成功的线路。
   * @param url 本轮待探测的候选基础地址。
   * @param signal 探测结束或被取消时停止仍在进行的请求。
   */
  test: TestFunction
  /** 全部探测失败时是否仍允许注册。允许时，使用相对路径前应检查是否已有选中地址。 */
  allowNoConnected?: boolean
}

/** 只参与连通性探测的分组，不会注册为图片等资源的解析线路。 */
export interface TestRemoteGroup extends TestGroupBase {
  /** 值为 `remote`，表示普通连通性探测。 */
  type: 'remote'
}

/** 用于资源寻址的线路组，可附加路径处理器。 */
export interface TestResourceGroup extends TestGroupBase {
  /** 值为 `resource`，表示提供资源基础地址和路径处理能力。 */
  type: 'resource'
  /** 资源分组的展示名称，例如“封面线路”。 */
  name: string
  /** 要登记的路径处理器，同一插件下应避免跨分组重用处理器 ID。 */
  processors?: UniResourceProcessor[]
}

/** 用 `type` 区分普通探测和资源线路的分组定义。 */
export type TestGroup = TestRemoteGroup | TestResourceGroup

/** 已展开动态来源的分组，保留原分组的探测策略。 */
export interface ResolvedTestGroupBase extends Omit<TestGroupBase, 'remotes'> {
  /** 展开动态列表后的具体候选线路，不再包含提供函数。 */
  remotes: Definition[]
}

/** 已取得全部候选地址的普通探测分组。 */
export interface ResolvedTestRemoteGroup extends ResolvedTestGroupBase {
  /** 值为 `remote`，表示普通连通性探测。 */
  type: 'remote'
}

/** 已取得具体地址、可用于资源解析的线路组。 */
export interface ResolvedTestResourceGroup extends ResolvedTestGroupBase {
  /** 值为 `resource`，表示提供资源基础地址和路径处理能力。 */
  type: 'resource'
  /** 资源分组的展示名称，例如“封面线路”。 */
  name: string
  /** 要登记的路径处理器，同一插件下应避免跨分组重用处理器 ID。 */
  processors?: UniResourceProcessor[]
}

/** 动态来源展开后的线路组，按 `type` 判断是否有资源处理器。 */
export type ResolvedTestGroup = ResolvedTestRemoteGroup | ResolvedTestResourceGroup
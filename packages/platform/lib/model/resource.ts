import { isEmpty, isString } from 'es-toolkit/compat'
import { shallowReactive } from 'vue'

import { logger } from '../logger'

import { MetaStruct, type Metadatable } from './struct'

const resourceLogger = logger.scoped('model:resource')

/** 对资源路径执行一步转换的处理器。 */
export interface UniResourceProcessor {
  /** 处理器在来源插件内的标识，供 `processSteps` 引用。 */
  id: string
  /**
   * 接收上一步的路径和资源对象，返回新路径及是否提前结束处理链。
   * @param nowPath 初次调用为原始路径，后续为上一步返回的路径。
   * @param resource 当前资源实例，可读取来源插件 ID 和元数据。
   */
  call: (nowPath: string, resource: UniResource) => Promise<[path: string, exit: boolean]>
}
/** 一次资源处理调用及其退出策略。 */
export interface UniResourceProcessStep {
  /** 在原始资源所属插件中查找处理器的 ID。 */
  processorId: string
  /** 为真时即使当前处理器请求退出，也继续执行后续步骤。 */
  ignoreExit?: boolean
}
/** 可传完整步骤或处理器 ID 字符串；简写形式遵守处理器的退出标志。 */
export type UniResourceProcessStep_ = UniResourceProcessStep | string
/** 可持久化的资源定位信息，由来源插件和资源组共同确定访问线路。 */
export interface UniResourceRaw extends Metadatable {
  /** 处理链的初始路径。转换结果为绝对 URL 时不会再拼接线路前缀。 */
  pathname: string
  /** 资源组 ID，应与插件注册的 `resource` 分组对应。 */
  type: string
  /** 依次执行的路径处理步骤，例如先改写尺寸再选择格式。 */
  processSteps?: UniResourceProcessStep_[]
}
/** 同一类资源可使用的候选线路和当前选择。 */
export interface ResourceEndpoints {
  /** 分组展示名称，例如“作品封面”。 */
  name: string
  /** 可选线路列表，分别记录显示名称和基础地址。 */
  endpoints: { name: string; url: string }[]
  /** 当前选中的基础 URL；允许离线注册时可能没有可用值。 */
  selected?: string
}
/** 按插件 ID 查找资源线路和路径处理器的最小接口。 */
export interface ResourceResolver {
  /**
   * 返回指定插件和资源组的线路配置；组未注册时返回 `undefined`。
   * @param plugin 注册线路的插件安装 ID。
   * @param type 资源组 ID，对应 `UniResourceRaw.type`。
   */
  endpoints(plugin: string, type: string): ResourceEndpoints | undefined
  /**
   * 返回指定插件注册的路径处理器；找不到时返回 `undefined`。
   * @param plugin 注册处理器的插件安装 ID。
   * @param id 处理步骤中指定的 `processorId`。
   */
  processor(plugin: string, id: string): UniResourceProcessor | undefined
}

/** 解析处理步骤和可用线路后的资源访问入口。 */
export class UniResource extends MetaStruct<UniResourceRaw> implements UniResourceRaw {
  /**
   * 判断是否为当前资源类的实例，不接受原始对象作为实例。
   * @param value 待判断的值。普通 JSON 记录即使字段相同也不是类实例。
   */
  public static is(value: unknown): value is UniResource {
    return value instanceof this
  }
  /**
   * 从资源描述构造实例，此时不会发起网络请求。
   * @param v 原始资源记录，包括插件 ID、资源组和初始路径。
   */
  public static create(v: UniResourceRaw): UniResource {
    return new this(v)
  }
  /** 资源组 ID，应与插件注册的 `resource` 分组对应。 */
  type = this.$$raw.type
  /** 处理链的初始路径。转换结果为绝对 URL 时不会再拼接线路前缀。 */
  pathname = this.$$raw.pathname
  /** 展开简写后的处理步骤，按数组顺序调用。 */
  processSteps = (this.$$raw.processSteps ?? []).map<UniResourceProcessStep>(step =>
    isString(step) ? { processorId: step, ignoreExit: false } : step,
  )
  /**
   * 顺序执行路径处理器，再为相对路径拼接可用线路；绝对地址直接返回。
   * @param remote 提供处理器与候选线路的解析服务，通常传入 `ctx.remote`。
   */
  public async getUrl(remote: ResourceResolver): Promise<string> {
    let resultPath = this.pathname
    for (const option of this.processSteps) {
      // preflight
      const instance = remote.processor(this.$$plugin, option.processorId)
      if (!instance) {
        resourceLogger.warn('resource process not found', {
          plugin: this.$$plugin,
          processorId: option.processorId,
        })
        continue
      }

      // call
      const result = await instance.call(resultPath, this)
      resultPath = result[0]
      if (option.ignoreExit || !result[1]) continue
      break
    }
    if (!URL.canParse(resultPath)) return `${this.getThisFork(remote)}/${resultPath}`
    return resultPath
  }
  /** 当前资源实例已排除的线路地址，不改变其他资源的全局选择。 */
  public omittedForks = shallowReactive(new Set<string>())
  /**
   * 未排除线路时取当前选择，否则取首条未排除的线路。找不到时抛出错误。
   * @param remote 提供处理器与候选线路的解析服务，通常传入 `ctx.remote`。
   */
  public getThisFork(remote: ResourceResolver) {
    const all = new Set(
      remote.endpoints(this.$$plugin, this.type)?.endpoints.map(endpoint => endpoint.url) ?? [],
    )
    let fork: string | undefined
    if (isEmpty(this.omittedForks)) {
      fork = remote.endpoints(this.$$plugin, this.type)?.selected
    } else {
      const diff = Array.from(all.difference(this.omittedForks).values())
      fork = diff[0]
    }
    if (!fork)
      throw new Error(
        `[UniResource.getThisFork] fork not found, type: [${this.$$plugin}, ${this.type}]`,
      )
    return fork
  }
  /**
   * 排除本次使用的线路。全部尝试完后清空排除列表并返回 `true`。
   * @param remote 提供处理器与候选线路的解析服务，通常传入 `ctx.remote`。
   */
  public localChangeFork(remote: ResourceResolver) {
    const all = new Set(
      remote.endpoints(this.$$plugin, this.type)?.endpoints.map(endpoint => endpoint.url) ?? [],
    )
    this.omittedForks.add(this.getThisFork(remote))
    const isChangedFail = isEmpty(all.difference(this.omittedForks))
    if (isChangedFail) this.omittedForks.clear()
    return isChangedFail
  }
}
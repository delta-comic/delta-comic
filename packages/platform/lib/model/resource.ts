import { isEmpty, isString } from 'es-toolkit/compat'
import { shallowReactive } from 'vue'

import { logger } from '../logger'

import { MetaStruct, type Metadatable } from './struct'

const resourceLogger = logger.scoped('model:resource')

export interface UniResourceProcessor {
  id: string
  call: (nowPath: string, resource: UniResource) => Promise<[path: string, exit: boolean]>
}
export interface UniResourceProcessStep {
  processorId: string
  ignoreExit?: boolean
}
export type UniResourceProcessStep_ = UniResourceProcessStep | string
export interface UniResourceRaw extends Metadatable {
  pathname: string
  type: string
  processSteps?: UniResourceProcessStep_[]
}
export interface ResourceEndpoints {
  name: string
  endpoints: { name: string; url: string }[]
  selected?: string
}
export interface ResourceResolver {
  endpoints(plugin: string, type: string): ResourceEndpoints | undefined
  processor(plugin: string, id: string): UniResourceProcessor | undefined
}

export class UniResource extends MetaStruct<UniResourceRaw> implements UniResourceRaw {
  public static is(value: unknown): value is UniResource {
    return value instanceof this
  }
  public static create(v: UniResourceRaw): UniResource {
    return new this(v)
  }
  type = this.$$raw.type
  pathname = this.$$raw.pathname
  processSteps = (this.$$raw.processSteps ?? []).map<UniResourceProcessStep>(step =>
    isString(step) ? { processorId: step, ignoreExit: false } : step,
  )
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
  public omittedForks = shallowReactive(new Set<string>())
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
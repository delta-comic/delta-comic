import { UniResource, type UniResourceRaw, type UniResourceProcessStep_ } from './resource'
import type { Metadatable } from './struct'

/** 图片专用的原始路径描述，可由 `UniImage.create` 转换为通用资源格式。 */
export interface UniImageRaw extends Metadatable {
  /** 图片的初始路径，转换后对应资源的 `pathname`。 */
  path: string
  /** 图片所属的线路组 ID，转换后对应资源的 `type`。 */
  forkNamespace: string
  /** 获取图片地址前依次执行的处理器或步骤配置。 */
  processSteps?: UniResourceProcessStep_[]
}

/** 带有可选宽高信息的图片资源，沿用通用资源的线路与路径解析规则。 */
export class UniImage extends UniResource {
  /**
   * 判断给定值是否已是图片资源实例。
   * @param value 待判断的值。普通 JSON 记录即使字段相同也不是类实例。
   */
  public static override is(value: unknown): value is UniImage {
    return value instanceof this
  }
  /**
   * 从图片描述或通用资源描述创建实例；图片描述还可以附带已知尺寸。
   * @param v 具有 `forkNamespace` 的图片描述或通用资源描述。
   * @param aspect 仅在传入图片描述时写入元数据；通用资源沿用原有元数据。
   */
  public static override create(
    v: UniResourceRaw | UniImageRaw,
    aspect?: UniImageAspect,
  ): UniImage {
    return new this(v, aspect)
  }
  /**
   * 将图片路径和线路命名空间转换为通用资源字段。
   * @param v 具有 `forkNamespace` 的图片描述或通用资源描述。
   * @param aspect 仅在传入图片描述时写入元数据；通用资源沿用原有元数据。
   */
  protected constructor(v: UniResourceRaw | UniImageRaw, aspect?: UniImageAspect) {
    if ('forkNamespace' in v)
      super({
        $$plugin: v.$$plugin,
        $$meta: { ...v.$$meta, aspect },
        pathname: v.path,
        type: v.forkNamespace,
        processSteps: v.processSteps,
      })
    else super(v)
  }
  /** 图片元数据中的尺寸信息。赋值会同时更新宽、高，缺失的维度会变为 `undefined`。 */
  public get aspect() {
    return this.$$meta!.aspect as Partial<UniImageAspect> | undefined
  }
  /**
   * 更新元数据中的图片尺寸。
   * @param v 新的尺寸信息。省略宽或高会清除对应维度；传入 `undefined` 则不更新。
   */
  public set aspect(v) {
    if (!v) return
    this.$$meta ??= {}
    const aspect = (this.$$meta.aspect ??= {}) as Partial<UniImageAspect>
    aspect.width = v.width
    aspect.height = v.height
    this.$$meta.aspect = aspect
  }
}
/** 图片尺寸，可用于在资源加载前估算布局。 */
export interface UniImageAspect {
  /** 图片宽度，应与高度使用相同单位。 */
  width: number
  /** 图片高度，应与宽度使用相同单位。 */
  height: number
}
/** 图片地址字符串或可解析线路的图片实例。 */
export type UniImage_ = string | UniImage
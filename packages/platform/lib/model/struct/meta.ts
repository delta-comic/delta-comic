import { Struct } from './struct'

/** 带有来源插件标识和可选扩展数据的记录。 */
export interface Metadatable {
  /** 由来源插件解释的扩展数据；需要持久化时只放可序列化的值。 */
  $$meta?: Metadata
  /** 数据来源的插件安装 ID，不是 npm 包名。 */
  $$plugin: string
}
/** 以字符串或数字为键的插件自定义元数据。 */
export type Metadata = Record<string | number, unknown>

/**
 * 带来源元数据（`Metadatable`）的结构化基类，`$$plugin`/`$$meta`从原始数据初始化
 */
export abstract class MetaStruct<TRaw extends Metadatable & object> extends Struct<TRaw> {
  /** 数据来源的插件安装 ID，不是 npm 包名。 */
  $$plugin = this.$$raw.$$plugin
  /** 由来源插件解释的扩展数据；需要持久化时只放可序列化的值。 */
  $$meta = this.$$raw.$$meta
}

/** 分页位置，可以是数字页码，也可以是服务端返回的字符串游标。 */
export type PageKey = string | number
/** 把首个分页位置和查询函数封装在一起，供目录、搜索、订阅等列表按需加载。 */
export class StreamQuery<TResult, TData extends object = {}> {
  /**
   * 创建分页查询，不会在构造时发起请求。
   * @param query 接收业务参数、分页位置和可选的取消信号，返回当前页数据。
   * @param initPage 首次调用使用的页码或游标。
   */
  constructor(
    /**
     * 查询一页。将返回的 `nextPage` 传给下次查询；末页省略它，不能只依赖 `lastPage`。
     * @param data 本次查询的业务参数；没有额外参数时传空对象。
     * @param page 首次使用 `initPage`，后续使用上一页返回的游标。
     * @param signal 页面切换或筛选条件改变时中止旧请求。
     */
    public query: (
      data: TData,
      page: PageKey,
      signal?: AbortSignal,
    ) => Promise<{ data: TResult[]; lastPage?: PageKey; nextPage?: PageKey }>,
    /** 首次请求使用的页码或游标，由数据源决定从哪里开始。 */
    public initPage: PageKey,
  ) {}
}
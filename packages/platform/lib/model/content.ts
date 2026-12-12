import { type Component } from 'vue'

import * as comment from './comment'
import * as ep from './ep'
import * as item from './item'
import { SourcedValue, type StreamQuery } from './struct'

/** 内容页构造函数。宿主按预载条目、作品 ID、章节 ID 的顺序传参。 */
export type UniContentPageLike = new (
  preload: item.UniItem | undefined,
  id: string,
  ep: string,
) => UniContentPage

/** 内容类型，依次为插件安装 ID 和插件内的模型 ID，例如 `['reader', 'chapter']`。 */
export type UniContentType = [plugin: string, modelId: string]
/** 同时接受内容类型二元组及其路由写法，例如 `reader:chapter`。 */
export type UniContentType_ = UniContentType | string
/** 在内容类型二元组和路由字符串之间转换。 */
export const contentKey = new SourcedValue<UniContentType>()

/** 阅读正文组件。宿主传入页面实例，并将布局插槽传来的条目作为可选的 `union`。 */
export type UniContentViewComponent = Component<{ page: UniContentPage; union?: item.UniItem }>
/** 阅读布局组件。调用 `view({ item })` 插槽决定正文的位置和所用条目。 */
export type UniContentLayoutComponent = Component<
  { page: UniContentPage },
  {},
  {},
  {},
  {},
  {},
  { view(args: { item?: item.UniItem }): unknown }
>

/** 一部作品中某一章的阅读上下文。宿主会按内容类型、作品 ID 和章节 ID 复用实例。 */
export abstract class UniContentPage {
  /**
   * 首次打开时由宿主构造；插件可以直接沿用这个构造函数。
   * @param preload 从卡片跳转时携带的条目，直接打开地址时可能为空。
   * @param id 作品 ID，在同一部作品内换章时保持不变。
   * @param ep 当前章节的字符串 ID。
   */
  constructor(
    /** 首次构造时传入的条目。直接打开地址时可能为空，不能作为详情的唯一来源。 */
    public preload: item.UniItem | undefined,
    /** 当前作品的 ID，切换章节时保持不变。 */
    public id: string,
    /** 当前章节的 ID；它是字符串，不一定是连续的章节序号。 */
    public ep: string,
  ) {}
  /** 提供本页的插件安装 ID，与内容类型的第一项一致。 */
  public abstract plugin: string
  /** 当前页面对应的插件 ID 和模型 ID，供宿主查找布局和下载提供器。 */
  public abstract contentType: UniContentType

  /**
   * 获取适合显示或分享的作品短标识，没有短标识时可返回作品 ID。
   * @param signal 页面切换时用于停止不再需要的短标识查询。
   */
  public abstract fetchShortId(signal?: AbortSignal): Promise<string>

  /**
   * 读取当前章节对应的作品条目。宿主将结果序列化后写入阅读历史。
   * @param signal 页面切换时用于中止已失效的请求。
   */
  public abstract fetchDetail(signal?: AbortSignal): Promise<item.UniItem>

  /** 分页读取与当前作品相关的推荐条目。 */
  public abstract fetchRecommends: StreamQuery<item.UniItem>

  /** 分页读取评论。没有评论时返回空的 `data` 数组。 */
  public abstract fetchComments: StreamQuery<comment.UniComment>

  /** 查询作品目录。返回完整的章节 ID，并在末页省略 `nextPage`。 */
  public abstract fetchEps: StreamQuery<ep.UniEp>

  /** 正文组件，由宿主在布局的 `view` 插槽中渲染。 */
  public abstract ViewComponent: UniContentViewComponent
}
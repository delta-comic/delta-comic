import type {
  UniContentPage,
  UniImage,
  StreamQuery,
  UniItem,
  UniItemAuthor,
} from '@delta-comic/platform/model'
import type { Component } from 'vue'

/** 通过 `ctx.share` 注册的分享和订阅能力。 */
export interface SocialModel {
  /** 当前插件提供的分享入口和口令识别规则。 */
  share?: Share
  /** 作者订阅更新检查和作品列表查询。 */
  subscribe?: Subscribe
}

// share
/** 内容分享的发起与接收方式。 */
export interface Share {
  /** 从阅读页主动发起的分享操作。 */
  initiative?: InitiativeItem[]
  /** 识别剪贴板文本并生成确认弹窗的口令处理器。 */
  tokenListen?: ShareToken[]
}

/** 一种分享口令的识别和展示规则。 */
export interface ShareToken {
  /** 区分不同口令处理器的稳定标识。 */
  id: string
  /**
   * 判断给定的剪贴板文本是否符合当前规则。
   * @param chipboard 剪贴板中的待识别文本。字段名沿用接口的 `chipboard` 拼写。
   */
  isMatched(chipboard: string): boolean
  /**
   * 解析已匹配的文本并生成弹窗配置，确认后的跳转放在 `onPositive` 中。
   * @param chipboard 剪贴板中的待识别文本。字段名沿用接口的 `chipboard` 拼写。
   */
  show(chipboard: string): Promise<SharePopupConfig>
}

/** 识别分享口令后交由宿主展示的确认信息。 */
export interface SharePopupConfig {
  /** 标识口令来源或分享内容的简短标题。 */
  title: string
  /** 在用户决定是否查看之前显示的内容摘要。 */
  detail: string
  /** 用户选择查看时执行，例如打开分享的章节。 */
  onPositive(): void
  /** 用户取消查看时执行，可用来清理本次临时状态。 */
  onNegative(): void
}

/** 阅读页可主动触发的一种分享操作。 */
export interface InitiativeItem {
  /** 标识这一种分享方式的操作 ID。 */
  id: string
  /** 分享菜单中的操作名。 */
  name: string
  /** 展示在分享入口上的组件或图片资源。 */
  icon: Component | UniImage
  /** 可选的入口背景颜色。 */
  bgColor?: string
  /**
   * 对当前阅读页执行分享，可返回生成的口令，也可自行完成交互。
   * @param page 当前阅读的章节，可从中取得作品与章节 ID。
   */
  call(page: UniContentPage): Promise<{ token?: string } | void>
  /**
   * 判断该分享方式是否适用于传入的阅读页。
   * @param page 当前阅读的章节，可从中取得作品与章节 ID。
   */
  filter(page: UniContentPage): boolean
}

// subscribe
/** 面向作者的订阅能力，按作者加载作品并检查更新。 */
export interface Subscribe {
  /** 根据已知作者和旧作品列表判断哪些作者有更新。 */
  getUpdateList: SubscribeListProvider
  /** 查询指定作者的作品。业务参数为 `{ author }`，以 `nextPage` 继续翻页。 */
  fetchAuthorContent: StreamQuery<UniItem, { author: UniItemAuthor }>
}

/**
 * 接收作者及其已有作品列表，返回是否有更新和更新涉及的作者。
 * @param olds 按作者分组的已知作品列表，供插件比较更新。
 * @param signal 检查被取消时停止发起后续查询。
 */
export type SubscribeListProvider = (
  olds: { author: UniItemAuthor; list: UniItem[] }[],
  signal: AbortSignal,
) => Promise<{ isUpdated: boolean; whichUpdated: UniItemAuthor[] }>
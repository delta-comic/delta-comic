import { type Component } from 'vue'
import type { StyleValue } from 'vue'
import type { ClassValue } from 'vue'

import { contentKey, type UniContentType_ } from './content'
import { UniEp, type UniEpRaw } from './ep'
import * as image from './image'
import type { UniResourceRaw } from './resource'
import { MetaStruct, type Metadatable } from './struct'

/** 作品所属的分类或标签，以及点击后要使用的搜索条件。 */
export interface UniItemCategory extends Metadatable {
  /** 来源插件内的分类标识，和展示名称分开保存。 */
  id: string
  /** 显示在分类标签上的文字。 */
  name: string
  /** 归属的分类组，例如题材或地区。 */
  group: string
  /** 按此分类查找作品时使用的关键词、搜索来源和排序标识。 */
  search: { keyword: string; source: string; sort: string }
}

/** 作品的作者、创作团队或其他署名信息。 */
export interface UniItemAuthor extends Metadatable {
  /** 显示在作者卡片上的署名。 */
  label: string
  /** 作者图标的资源描述或插件登记的图标标识。 */
  icon: UniResourceRaw | image.UniImageRaw | string
  /** 作者简介或署名补充信息。 */
  description: string
  /** 作者的订阅类型标识；留空表示不提供订阅。 */
  subscribe?: string
  /** 适用于该作者的操作 ID，和插件提供的 `UserAction.id` 对应。 */
  actions?: string[]
}

/** 可保存到历史或收藏的作品记录。用模型的 `ItemTranslator` 恢复成可交互的条目。 */
export interface UniItemRaw extends Metadatable {
  /** 封面资源描述。显示时可用条目的 `$cover` 转成图片对象。 */
  cover: UniResourceRaw | image.UniImageRaw
  /** 作品名称，章节名另存于 `thisEp.name`。 */
  title: string
  /** 作品在该内容类型下的稳定标识。不同章节沿用同一作品 ID。 */
  id: string
  /**
   * 作品的分类或标签，未提供时使用空数组。
   * @alias tags
   */
  categories: UniItemCategory[]
  /** 作品署名列表。没有可用作者信息时使用空数组。 */
  author: UniItemAuthor[]
  /** 来源站点提供的浏览量，缺失不代表零次浏览。 */
  viewNumber?: number
  /** 来源站点统计的点赞数。 */
  likeNumber?: number
  /** 作品的评论数，未获取时可省略。 */
  commentNumber?: number
  /** 当前账户是否已点赞，未查询该状态时可省略。 */
  isLiked?: boolean
  /** 来源站点提供的作品更新时间，区别于本地阅读时间。 */
  updateTime?: number
  /** 插件明确标记的 AI 作品。为假或未提供时，`$isAi` 仍会检查标题和署名。 */
  customIsAI?: boolean
  /** 指向作品模型的二元组或字符串键，例如 `reader:chapter`。 */
  contentType: UniContentType_
  /** 作品总体长度的展示文本，具体单位由内容类型决定。 */
  length: string
  /** 章节长度的展示文本，不能用作翻页游标。 */
  epLength: string
  /** 作品简介，可使用纯文本或显式标注内容格式。 */
  description?: UniItemDescription
  /** 此条目指向的章节。写入阅读历史前应与当前页的 `ep` 对应。 */
  thisEp: UniEpRaw
  /** 当前作品是否允许发送评论；只读来源应设为 `false`。 */
  commentSendable: boolean
  /** 由数据源给出的内容安全标记，未提供表示未知。 */
  customIsSafe?: boolean
}

/** 列表中的作品卡片组件，接收条目和展示模式，可提供封面、顶部信息及默认插槽。 */
export type UniItemCardComponent = Component<
  {
    item: UniItem
    freeHeight?: boolean
    disabled?: boolean
    type?: 'default' | 'big' | 'small'
    style?: StyleValue
    class?: ClassValue
  },
  {},
  {},
  {},
  {},
  { click: [] },
  { default(): void; smallTopInfo(): void; cover(): void }
>

/**
 * 从可序列化的原始记录还原具体条目类，供宿主重新打开历史与收藏。
 * @param raw 从收藏或历史等处读取的原始作品记录。
 */
export type UniItemTranslator = (raw: UniItemRaw) => UniItem

/** 作品简介。普通字符串之外，也可显式区分文本和 HTML；渲染外部 HTML 前应做安全处理。 */
export type UniItemDescription =
  | string
  | { type: 'html'; content: string }
  | { type: 'text'; content: string }

/** 包含作品信息和交互方法的条目。创建快照时序列化其原始记录。 */
export abstract class UniItem extends MetaStruct<UniItemRaw> implements UniItemRaw {
  /** 执行来源站点的作品点赞操作。 */
  public abstract like(): Promise<unknown>
  /** 向来源站点举报这部作品。 */
  public abstract report(): Promise<unknown>
  /**
   * 向本作品发送评论。
   * @param text 读者提交的评论正文。
   */
  public abstract sendComment(text: string): Promise<unknown>

  /**
   * 判断值是否为当前条目类或其子类的实例；原始 JSON 不满足条件。
   * @param value 待判断的值。普通 JSON 记录即使字段相同也不是类实例。
   */
  public static is(value: unknown): value is UniItem {
    return value instanceof this
  }
  /** 封面资源描述。显示时可用条目的 `$cover` 转成图片对象。 */
  cover = this.$$raw.cover
  /** 将当前封面包装成 `UniImage`，供资源解析和图片展示使用。 */
  public get $cover() {
    return image.UniImage.create(this.cover)
  }
  /** 作品名称，章节名另存于 `thisEp.name`。 */
  title = this.$$raw.title
  /** 作品在该内容类型下的稳定标识。不同章节沿用同一作品 ID。 */
  id = this.$$raw.id
  /** 作品的分类或标签，未提供时使用空数组。 */
  categories = this.$$raw.categories
  /** 作品署名列表。没有可用作者信息时使用空数组。 */
  author = this.$$raw.author
  /** 来源站点提供的浏览量，缺失不代表零次浏览。 */
  viewNumber = this.$$raw.viewNumber
  /** 来源站点统计的点赞数。 */
  likeNumber = this.$$raw.likeNumber
  /** 作品的评论数，未获取时可省略。 */
  commentNumber = this.$$raw.commentNumber
  /** 当前账户是否已点赞，未查询该状态时可省略。 */
  isLiked = this.$$raw.isLiked
  /** 作品简介，可使用纯文本或显式标注内容格式。 */
  description = this.$$raw.description
  /** 来源站点提供的作品更新时间，区别于本地阅读时间。 */
  updateTime = this.$$raw.updateTime
  /** 归一化后的插件 ID 与模型 ID，供宿主选择卡片、布局和条目转换器。 */
  contentType = contentKey.toJSON(this.$$raw.contentType)
  /** 作品总体长度的展示文本，具体单位由内容类型决定。 */
  length = this.$$raw.length
  /** 章节长度的展示文本，不能用作翻页游标。 */
  epLength = this.$$raw.epLength
  /** 此条目指向的章节。写入阅读历史前应与当前页的 `ep` 对应。 */
  thisEp = this.$$raw.thisEp
  /** 由数据源给出的内容安全标记，未提供表示未知。 */
  customIsSafe = this.$$raw.customIsSafe
  /** 将当前章节记录包装成 `UniEp`。 */
  public get $thisEp() {
    return new UniEp(this.thisEp)
  }
  /** 当前作品是否允许发送评论；只读来源应设为 `false`。 */
  commentSendable = this.$$raw.commentSendable
  /** 插件明确标记的 AI 作品。为假或未提供时，`$isAi` 仍会检查标题和署名。 */
  customIsAI = this.$$raw.customIsAI
  /** 优先采用插件给出的肯定标记，否则在标题、作者署名和描述中匹配 AI 标识。 */
  public get $isAi() {
    const check = (str: string) => /(^|[(（[\s【])ai[】)）\]\s]?/gi.test(str)
    return (
      this.customIsAI ||
      check(this.title) ||
      this.author.some(author => check(`${author.label}\u1145${author.description}`))
    )
  }
}
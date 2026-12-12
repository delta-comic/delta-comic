import { type Component } from 'vue'

import type { UniItem } from './item'
import { MetaStruct, type Metadatable, type StreamQuery } from './struct'
import type { UniUser } from './user'

/** 单条评论的正文、作者信息和交互状态。 */
export interface UniCommentRaw extends Metadatable {
  /** 发布评论的用户，供评论行渲染头像和署名。 */
  sender: UniUser
  /** 正文及其格式。根据 `type` 区分普通字符串和 HTML，并谨慎处理外部标记。 */
  content: { type: 'string' | 'html'; text: string }
  /** 来源站点记录的评论发布时间。 */
  time: number
  /** 来源站点分配的评论 ID，用于定位回复和互动目标。 */
  id: string
  /** 这条评论的回复数，不等于当前已经加载的条数。 */
  childrenCount: number
  /** 这条评论收到的点赞数。 */
  likeCount: number
  /** 当前账户是否已给这条评论点赞。 */
  isLiked: boolean
  /** 当前评论是否已被举报。 */
  reported: boolean
  /** 当前评论是否置顶。 */
  isTop: boolean
}

/** 评论行组件，接收所属作品、当前评论以及可选的父评论。 */
export type UniCommentRow = Component<{
  comment: UniComment
  item: UniItem
  parentComment?: UniComment
}>

/** 带有回复、点赞及子评论查询能力的评论对象。 */
export abstract class UniComment extends MetaStruct<UniCommentRaw> implements UniCommentRaw {
  /** 发布评论的用户，供评论行渲染头像和署名。 */
  public abstract sender: UniUser
  /** 正文及其格式。根据 `type` 区分普通字符串和 HTML，并谨慎处理外部标记。 */
  content = this.$$raw.content
  /** 来源站点记录的评论发布时间。 */
  time = this.$$raw.time
  /** 来源站点分配的评论 ID，用于定位回复和互动目标。 */
  id = this.$$raw.id
  /** 这条评论的回复数，不等于当前已经加载的条数。 */
  childrenCount = this.$$raw.childrenCount
  /** 这条评论收到的点赞数。 */
  likeCount = this.$$raw.likeCount
  /** 当前评论是否置顶。 */
  isTop = this.$$raw.isTop
  /** 当前账户是否已给这条评论点赞。 */
  isLiked = this.$$raw.isLiked
  /** 当前评论是否已被举报。 */
  reported = this.$$raw.reported
  /**
   * 请求对本条评论点赞，返回值由来源插件解释。
   * @param signal 用于中止本次评论操作的取消信号。
   */
  public abstract like(signal?: AbortSignal): Promise<boolean>
  /**
   * 向来源站点举报当前评论。
   * @param signal 用于中止本次评论操作的取消信号。
   */
  public abstract report(signal?: AbortSignal): Promise<unknown>
  /**
   * 在本条评论下发送回复。
   * @param text 回复正文。
   * @param signal 用于中止发送请求的信号。
   */
  public abstract sendComment(text: string, signal?: AbortSignal): Promise<unknown>
  /** 逐页读取本条评论的回复。 */
  public abstract fetchChildren: StreamQuery<UniComment>
}
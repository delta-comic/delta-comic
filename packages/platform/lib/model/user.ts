import { type Component } from 'vue'

import { UniImage } from './image'
import type { UniResourceRaw } from './resource'
import { MetaStruct, type Metadatable } from './struct'

/** 由来源插件提供的用户基本信息。 */
export interface UniUserRaw extends Metadatable {
  /** 可选的头像资源描述，缺失时由界面决定占位样式。 */
  avatar?: UniResourceRaw
  /** 用于界面展示的用户名称。 */
  name: string
  /** 来源插件内的用户 ID，不使用可修改的昵称作为标识。 */
  id: string
}

/** 可在账户、评论或用户卡片中展示的用户实例。 */
export abstract class UniUser extends MetaStruct<UniUserRaw> {
  /** 从原始头像资源创建的图片对象，没有头像时为 `undefined`。 */
  avatar = this.$$raw.avatar && UniImage.create(this.$$raw.avatar)
  /** 用于界面展示的用户名称。 */
  name = this.$$raw.name
  /** 来源插件内的用户 ID，不使用可修改的昵称作为标识。 */
  id = this.$$raw.id
  /** 由具体插件维护的站点用户数据，通用界面只应依赖公共字段。 */
  public abstract customUser: object
}

/** 用户信息卡片。可通过 `isSmall` 请求紧凑布局。 */
export type UniUserCardComponent = Component<{ user: UniUser; isSmall?: boolean }>
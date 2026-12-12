import type { Component, InjectionKey } from 'vue'

import type { ResourceResolver } from './resource'

/** 模型展示组件通过 Vue 注入取得的资源和图标查询接口。 */
export interface ModelViewServices {
  /** 为图片和其他资源解析线路、查找处理器。 */
  remote: ResourceResolver
  /**
   * 按插件和图标标识查询作者图标组件；不存在时返回 `undefined`。
   * @param plugin 注册作者图标的插件安装 ID。
   * @param iconId 插件在 `authorIcons` 中定义的键。
   */
  authorIcon(plugin: string, iconId: string): Component | undefined
}
/** 供 Vue 组件注入模型展示服务的键。 */
export const modelViewKey: InjectionKey<ModelViewServices> = Symbol('modelView')
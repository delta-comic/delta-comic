import type { UniContentType_, UniItem } from '@delta-comic/platform/model'

/** 通过宿主路由打开内容或搜索页，无需自行拼接 URL。 */
export interface ClientNavigation {
  /**
   * 打开阅读页并在需要时创建页面实例。
   * @param contentType 由插件 ID 和模型 ID 组成的内容键。
   * @param id 作品 ID。
   * @param ep 章节 ID。
   * @param preload 可选的条目快照，供首次打开页面使用。
   */
  routeToContent(
    contentType: UniContentType_,
    id: string,
    ep: string,
    preload?: UniItem,
  ): Promise<unknown>
  /**
   * 进入搜索结果页。
   * @param input 未编码的搜索文本。
   * @param source 插件安装 ID 和搜索方法 ID，不是内容模型键。
   * @param sort 排序项的 ID，而非展示文字。
   */
  routeToSearch(
    input: string,
    source?: [plugin: string, method: string],
    sort?: string,
  ): Promise<unknown>
}

declare module 'cordis' {
  interface Context {
    /** 使用宿主路由打开阅读页或搜索结果，不必自行拼接路径。 */
    navigation: ClientNavigation
  }
}
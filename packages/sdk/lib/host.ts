import type { Kysely } from 'kysely'
import type { Component } from 'vue'

/** 对宿主数据库的类型化访问接口。 */
export interface ClientDatabase<DB extends object> {
  /** 供查询构造器使用的 Kysely 数据库实例。 */
  readonly db: Kysely<DB>
  /**
   * 以可识别的操作名称执行异步查询，返回回调的执行结果。
   * @param name 用于诊断记录的操作名称，不要包含用户数据。
   * @param operation 接收 Kysely 实例并返回查询结果的异步函数。
   */
  query<Result>(name: string, operation: (db: Kysely<DB>) => Promise<Result>): Promise<Result>
}

/** 插件页面或导航项的展示配置。注册页面和添加导航入口是独立操作。 */
export interface ClientRouteRegistration {
  /** 插件内的路径。宿主在路径前补上 `/plugins/<插件 ID>`，避免与其他插件冲突。 */
  path: string
  /** 页面或导航项的标题。 */
  title: string
  /** 标记该页面是否希望作为导航入口展示，具体行为取决于宿主适配器。 */
  navigation?: boolean
  /** 进入路由时展示的 Vue 页面组件。 */
  component?: Component
  /** 在导航入口旁展示的可选图标组件。 */
  icon?: Component
}

/** 管理插件的页面、导航项、命令和环境组件。 */
export interface ClientUi {
  /** 已登记的导航项和各自所属的插件 ID。 */
  readonly navigation: readonly { item: ClientRouteRegistration; owner: string }[]
  /**
   * 按 ID 执行已注册命令，找不到命令时抛出错误。
   * @param id 注册命令时使用的完整标识。
   */
  invokeCommand(id: string): Promise<void>
  /**
   * 向宿主路由适配器登记页面，返回注销函数。
   * @param route 插件内的路径和页面组件，无需重复拼接插件前缀。
   */
  registerRoute(route: ClientRouteRegistration): () => void
  /**
   * 将入口加入导航列表，返回移除此入口的函数。
   * @param item 导航标题、目标路径以及可选图标。
   */
  registerNavItem(item: ClientRouteRegistration): () => void
  /**
   * 登记可按 ID 调用的操作。命令共用同一张表，建议给 ID 加上插件前缀。
   * @param id 插件自行分配的命令 ID，例如 `reader:next`。
   * @param handler 执行命令时调用，可返回异步操作。
   */
  registerCommand(id: string, handler: () => void | Promise<void>): () => void
  /**
   * 在指定环境键下注册组件，可附带按上下文判断是否显示的条件。
   * @param key 宿主用于查找扩展组件的环境键。
   * @param component 要挂载的 Vue 组件。
   * @param condition 根据调用时传入的上下文决定是否显示，可异步判断。
   */
  registerEnvironment(
    key: string,
    component: Component,
    condition?: (args: Record<string, unknown>) => boolean | Promise<boolean>,
  ): () => void
}

/** 宿主提供的界面注册适配器，插件通常只使用 `ctx.ui`。 */
export interface ClientUiRegistrars {
  /**
   * 接收已补全路径的页面配置和插件 ID，并返回移除该路由的方法。
   * @param route 已加上插件路径前缀的页面定义。
   * @param owner 注册页面的插件安装 ID。
   */
  readonly route?: (route: ClientRouteRegistration, owner: string) => () => void
}
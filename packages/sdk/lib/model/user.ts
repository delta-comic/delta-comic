import type { FormConfigure, FormSingleResult } from '@delta-comic/platform/model'
import type {
  UniItem,
  UniItemAuthor,
  UniItemRaw,
  UniUserCardComponent,
} from '@delta-comic/platform/model'
import type { Component, MaybeRefOrGetter } from 'vue'

/** 插件的登录方式、用户界面扩展和收藏同步能力。 */
export interface UserModel {
  /** 指定可用的身份验证方式以及如何选择默认方式。 */
  auth: Auth
  /** 编辑站点用户信息的可选组件。 */
  edit?: Component
  /** 展示当前插件用户资料的卡片组件。 */
  card?: UniUserCardComponent
  /** 在用户页历史记录等入口下方展示的自定义卡片分组。 */
  userActionPages?: UserActionPage[]
  /** 对作品作者可执行的操作，可由作者的 `actions` 引用对应 ID。 */
  userActions?: UserAction[]

  /** 在站点账户和本地之间传输收藏条目的接口。 */
  favourites: Favourites
}

// auth
/** 登录策略。宿主先询问默认选择，再决定是否展示方式列表。 */
export interface Auth {
  /** 可用的鉴权方式。默认策略返回的字符串必须与其中一个 ID 匹配。 */
  selections: Selection[]
  /**
   * 决定本次是否进入登录流程。
   * @returns 字符串指定方式 ID，`false` 让用户选择，`true` 表示无需继续鉴权。
   */
  default: () => Promise<string | boolean>
}

/** 一种可供用户选择的登录方式。 */
export interface Selection {
  /** 鉴权方式的展示名称，例如“网页登录”。 */
  name: string
  /** 当前插件内的方式 ID，供默认策略或选择器返回。 */
  id: string
  /**
   * 使用宿主传入的表单或网页交互能力完成鉴权。
   * @param by 宿主提供的表单和网页鉴权接口。
   */
  call: (by: Method) => Promise<void>
}

/** 宿主向鉴权回调提供的交互接口，支持表单和网页两种方式。 */
export type Method = {
  /**
   * 根据字段定义展示表单，返回按同名键组织、与各控件类型匹配的结果。
   * @param form 以结果字段名为键的控件配置表。
   */
  form<T extends FormConfigure>(
    form: T,
  ): Promise<{
    [x in keyof T]: FormSingleResult<T[x]>
  }>
  /**
   * 打开鉴权页面并等待回调。返回值可能包含敏感会话信息，不应记录到日志。
   * @param url 由插件指定的可信鉴权页面地址。
   * @param injectCode 页面脚本可调用 `callback(value)` 完成鉴权，值保存至 `callbackValue`。
   */
  website<T>(url: string, injectCode: InjectCode): Promise<CallbackResult<T>>
}

/** 鉴权页面使用的脚本和样式配置。 */
export interface InjectCode {
  /** 页面内运行的脚本，完成交互后可通过约定的回调返回结果。 */
  js: string
  /** 只用于调整鉴权页面展示的样式文本。 */
  css: string
}

/** 网页鉴权完成时的回调结果及页面状态，按需读取并妥善处理敏感数据。 */
export interface CallbackResult<T> {
  /** 页面调用 `callback` 时传入的业务值，具体结构由插件约定。 */
  callbackValue: T
  /** 回调时页面可读的 Cookie 字符串，不应写入诊断内容。 */
  cookie: string
  /** 当前站点在本地存储中的键值快照。 */
  localStorage: Record<string, string>
  /** 当前会话在会话存储中的键值快照。 */
  sessionStorage: Record<string, string>
  /** 发生回调时的页面地址，可能不同于初始鉴权地址。 */
  href: string
  /** 回调时页面显示的标题。 */
  title: string
}

// user

/** 由插件提供、作用于作品作者的操作。 */
export interface UserAction {
  /**
   * 对传入的作者执行操作，返回值由具体插件决定。
   * @param author 用户选中的作品作者及其来源信息。
   */
  call(author: UniItemAuthor): unknown
  /** 操作按钮的展示名称。 */
  name: string
  /** 在插件内定位该操作的标识。 */
  id: string
  /** 操作入口旁的可选图标。 */
  icon?: Component
}

/** 用户页上的一组快捷入口或统计数据。 */
export interface UserActionPage {
  /** 显示在分组上方的可选标题。 */
  title?: string
  /** 按展示顺序排列的按钮或统计项。 */
  items: ActionPageItem[]

  /** 点击分组入口时要展示的页面组件。 */
  clickPage?: Component
  /** 分组跳转入口使用的提示文字。 */
  clickText?: string
}
/** 用户页卡片内容。按钮项提供页面组件，统计项提供可直接读取或响应式更新的值。 */
export type ActionPageItem =
  | {
      name: string
      id: string
      type: 'button'
      icon: Component

      page: Component
    }
  | {
      name: string
      id: string
      type: 'statistic'
      icon?: Component

      value: MaybeRefOrGetter<string | number>
    }

/** 插件账户的收藏同步接口。下载返回可交互的条目，上传使用可序列化的原始记录。 */
export interface Favourites {
  /**
   * 获取账户的收藏条目；收到取消信号后应停止继续读取。
   * @param signal 用于中止远端收藏列表请求的取消信号。
   */
  download: (signal: AbortSignal) => Promise<UniItem[]>
  /**
   * 将原始作品记录上传到站点收藏，按传入信号取消请求。
   * @param items 本次要同步的作品记录。
   * @param signal 取消同步时停止上传。
   */
  upload: (items: UniItemRaw[], signal: AbortSignal) => Promise<void>
}
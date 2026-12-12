import type {
  StreamQuery,
  UniCommentRow,
  UniContentDownloadProvider,
  UniContentLayoutComponent,
  UniContentPageLike,
  UniItem,
  UniItemCardComponent,
  UniItemTranslator,
} from '@delta-comic/platform/model'
import type { Component } from 'vue'

/** 插件一次性注册的内容能力。多个阅读模型、搜索源和推荐入口放在同一次注册中。 */
export interface ContentModel {
  /** 以图标 ID 为键的组件表，用于显示插件自定义的作者图标。 */
  authorIcons?: Record<string, Component>
  /** 插件提供的内容模型列表。每个模型的 ID 必须非空且在该插件内唯一。 */
  models?: Model[]
  /** 搜索方法、热搜与特殊输入识别配置。省略时不提供搜索源。 */
  search?: Search
  /** 向首页和热门页提供的推荐内容与导航入口。 */
  promotes?: Promotes
}

// model
/** 同一内容类型的页面、组件和数据转换约定。 */
export interface Model {
  /** 插件内稳定的模型 ID，与插件安装 ID 组成内容类型，例如 `reader:chapter`。 */
  id: string
  /** 用于搜索结果、收藏和历史等列表的作品卡片。按每个条目的内容类型查找。 */
  ItemCard?: UniItemCardComponent
  /** 渲染单条评论的组件，回复还可接收父评论。 */
  CommentRow?: UniCommentRow
  /** 阅读页的外层组件，接收 `page` 并通过 `view` 插槽放置正文。 */
  Layout?: UniContentLayoutComponent
  /** 页面构造函数。没有该字段时 `openPage` 无法为此模型创建阅读页。 */
  ContentPage?: UniContentPageLike
  /** 将读者选择的章节解析成下载计划；注册后宿主可显示下载入口。 */
  DownloadProvider?: UniContentDownloadProvider
  /**
   * 将已保存的原始作品还原为条目实例；缺失时 `createItem` 会报错。
   * @param raw 从收藏或历史等处读取的原始作品记录。
   */
  ItemTranslator?: UniItemTranslator
}

// search
/** 一个插件提供的搜索入口集合。每种搜索方法独立定义排序和翻页规则。 */
export interface Search {
  /** 可供读者选择的搜索方法，按各自的 `id` 区分。 */
  methods: SearchMethod[]
  /** 对特定输入格式的识别规则，例如识别作品编号并显示跳转提示。 */
  barcode?: Barcode[]
  /** 获取该插件提供的热门搜索目标。没有建议时返回空数组。 */
  getHotSearch: HotSearchProvider
}

/**
 * 接收取消信号，异步返回可直接用于搜索的热门词及其搜索方法。
 * @param signal 离开搜索页时用于取消热搜请求。
 */
export type HotSearchProvider = (signal: AbortSignal) => Promise<SearchAim[]>

/** 一种可独立选择的搜索方式，例如按标题或作者查询。 */
export interface SearchMethod {
  /** 搜索源选择器中显示的名称，可以使用已注册的翻译键。 */
  name: string
  /** 插件内的搜索方法 ID，对应 `SearchAim.search.method`；不要填内容模型 ID。 */
  id: string
  /** 可选排序方式及默认排序 ID。默认值应对应其中一个选项的 `id`。 */
  sorts: { options: { name: string; id: string }[]; default: string }

  /** 以 `{ aim }`、页码或游标和取消信号查询作品。末页省略 `nextPage`。 */
  fetchSearchResult: StreamQuery<UniItem, { aim: SearchAim }>
  /** 输入变化时返回候选搜索目标或自定义展示组件，响应取消以免使用过期结果。 */
  getAutoComplete: AutoCompleteProvider
}

/**
 * 接收当前输入和取消信号，可返回搜索建议数组，也可直接返回 Vue 组件。
 * @param input 搜索框的当前文本。
 * @param signal 输入改变时可用来取消旧的联想请求。
 */
export type AutoCompleteProvider = (
  input: string,
  signal: AbortSignal,
) => Promise<SearchAim[] | Component>

/** 一次搜索的输入和执行方式，常用于热搜、自动补全和分类跳转。 */
export interface SearchAim {
  /** 交给搜索方法的关键词或待识别的输入文本。 */
  input: string
  /** 插件内的方法 ID 及可选排序 ID，分别对应 `methods[].id` 与排序选项 ID。 */
  search: { method: string; sort?: string }
}

/** 为特定格式的搜索输入生成识别提示的规则。 */
export interface Barcode {
  /** 识别规则的展示名称。 */
  name: string
  /** 插件内区分不同输入规则的稳定标识。 */
  id: string
  /**
   * 根据匹配到的搜索目标生成提示文案。
   * @param aim 输入文本及当前搜索方式和排序条件。
   */
  getTipText: (aim: SearchAim) => string
  /**
   * 判断当前输入及搜索方式是否符合本规则。
   * @param aim 输入文本及当前搜索方式和排序条件。
   */
  isMatch: (aim: SearchAim) => boolean
}

// promotes
/** 插件在首页、分类页和热门区域提供的内容。 */
export interface Promotes {
  /** 附加到首页的标签页配置。 */
  tabbar?: Tabbar[]
  /** 可触发指定搜索的分类入口，按 `group` 分组。 */
  categories?: Category[]
  /** 热门页的榜单、顶部按钮和分类。 */
  hotPageContent?: HotPageContent

  /** 随机推荐源。宿主可从多个已注册的提供方中选择一个，请求一批作品。 */
  fetchRandomItems?: ItemProvider
}

/**
 * 接收取消信号并返回一批可交给对应模型卡片展示的作品。
 * @param signal 切换栏目时用于取消本次列表请求。
 */
export type ItemProvider = (signal: AbortSignal) => Promise<UniItem[]>

/** 将展示分类与实际搜索目标关联起来。 */
export interface Category {
  /** 插件内的分类标识，用于区分同名或多语言分类。 */
  id: string
  /** 向读者展示的分类名。 */
  name: string
  /** 由组 ID 和组名组成的归属信息，便于把同类入口排在一起。 */
  group: { id: string; name: string }
  /** 选中分类后使用的搜索关键词、方法及排序。 */
  search: SearchAim
}

/** 插件提供的首页标签和对应视图。 */
export interface Tabbar {
  /** 标签上展示的标题。 */
  name: string
  /** 插件内的标签 ID，供宿主按路由定位页面。 */
  id: string
  /** 渲染标签内容的组件，接收激活状态 `isActive` 和当前标签配置 `tabbar`。 */
  comp: Component<{ isActive: boolean; tabbar: Tabbar }>
}

// promotes - hotPageContent

/** 热门页可组合的三类内容入口。 */
export interface HotPageContent {
  /** 榜单列表，每个榜单单独加载作品。 */
  levelboard?: HotLevelboard[]
  /** 热门页顶部的快捷操作按钮。 */
  topButton?: HotTopButton[]
  /** 按主题组织的热门作品分组。 */
  categories?: HotCategory[]
}

/** 提供一组排行作品的榜单。 */
export interface HotLevelboard {
  /** 榜单标题，例如“本周热门”。 */
  name: string
  /** 插件内定位该榜单的标识。 */
  id: string
  /**
   * 加载本榜单的作品列表，由提供方决定排列顺序。
   * @param signal 切换栏目时用于取消本次列表请求。
   */
  content: ItemProvider
}
/** 热门页中的一个作品分类。 */
export interface HotCategory {
  /** 插件内区分热门分类的标识。 */
  id: string
  /** 展示在热门页的分类标题。 */
  name: string
  /**
   * 加载属于该热门分类的一批作品。
   * @param signal 切换栏目时用于取消本次列表请求。
   */
  content: ItemProvider
}
/** 热门页顶部的快捷操作，点击后可通过宿主的内容事件处理。 */
export interface HotTopButton {
  /** 处理点击事件时用于区分操作的按钮 ID。 */
  id: string
  /** 显示在按钮上的操作名称。 */
  name: string
  /** 按钮中的 Vue 图标组件。 */
  icon: Component
  /** 按钮背景使用的 CSS 颜色值。 */
  bgColor: string
}
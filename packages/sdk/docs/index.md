# Delta Comic 插件 SDK

一个阅读插件至少要回答两个问题：**点开的是哪部作品的哪一章？这一章该怎样显示？** 在 Delta Comic 中，插件提供内容模型和 Vue 组件，宿主负责装载插件、切换页面、保存阅读历史，以及把下载任务交给原生下载器。

[从零写一个两章的阅读器 →](./getting-started.md)

## 先选一条路径

| 我想做什么 | 从哪里开始 | 可以验证的结果 |
| --- | --- | --- |
| 第一次写插件 | [快速入门](./getting-started.md) | 不接外部站点，也能在两章之间切换 |
| 让作品可被搜索 | [进阶教程](./getting-deeper.md) | 从搜索结果的卡片打开同一个阅读页 |
| 接入图片线路或离线阅读 | [资源与下载](./resources-and-downloads.md) | 从章节选择得到可持久化的文件列表 |
| 让多个插件共用解析逻辑 | [跨插件共享模块](./sharing.md) | 只替换解析器，阅读器就能使用新实现 |
| 安装失败、页面空白、更新无效 | [调试与交付](./troubleshooting.md) | 判断问题发生在构建、安装、激活还是渲染阶段 |

## 从地址看懂一个插件

以本教程的 `#/content/reader:chapter/book-1/2` 为例：

| 地址中的值 | 来自哪里 | 作用 |
| --- | --- | --- |
| `reader` | 构建选项 `id` | 找到安装记录和插件注册的服务 |
| `chapter` | `models[].id` | 找到页面类、布局、卡片和条目转换器 |
| `book-1` | `UniItem.id` | 标识作品，换章时保持不变 |
| `2` | `UniEp.id` | 标识该作品里的具体章节，类型为字符串 |

前两段合起来就是内容类型。写代码时用二元组 `['reader', 'chapter']`，路由中使用 `reader:chapter`。不要把它和 npm 包名 `@acme/reader` 混用，后者用于跨插件导入。

当读者点开这条地址，宿主按顺序完成以下工作：

1. **找到模型。** 插件激活时通过 `ctx.content.register` 提交模型。宿主按内容类型取出对应的 [Model](./api/index-module/interfaces/Model.md)。
2. **取得页面。** [openPage](./api/index-module/interfaces/ClientContent.md) 用作品 ID 和章节 ID 查找页面，首次打开才构造 `ContentPage`。从卡片跳转可以附带 `preload`，直接打开地址时则可能没有。
3. **渲染正文。** 宿主把 `page` 交给 `Layout`。布局决定在哪里调用 `view` 插槽，宿主在该位置渲染 `page.ViewComponent`。
4. **保存历史。** 宿主调用 `page.fetchDetail(signal)`，把返回条目的 `toJSON()` 结果写入历史。重新读取记录时，`ItemTranslator` 把纯数据恢复成有方法的条目。

这也解释了为什么“能从列表打开”和“能从历史重新打开”要分别测试。只在点击时传递正文，冷启动后就没有数据可读。

## 按导入入口查 API

| 入口 | 使用位置 | 常用能力 |
| --- | --- | --- |
| [`@delta-comic/client/vite`](./api/vite/index.md) | `vite.config.mts` | `deltaComic(options)` 组合开发服务和打包插件，配置见 [ModulePluginOptions](./api/vite/interfaces/ModulePluginOptions.md) |
| [`@delta-comic/client`](./api/index-module/index.md) | 插件运行时代码 | `Context`、[UniItem](./api/index-module/classes/UniItem.md)、[UniContentPage](./api/index-module/classes/UniContentPage.md)、[StreamQuery](./api/index-module/classes/StreamQuery.md) |
| `@delta-comic/client/ui` | Vue 组件 | 按名称导入 `DcLoading`、`DcCell` 等宿主组件，属性和插槽见 SDK 随包提供的 `dist/ui.d.mts` |

[完整 API 索引](./api/index.md)从 SDK 类型声明生成。查看参数时用索引；需要知道某个方法何时调用、由谁调用时，跟着教程走一遍。

::: tip 在仓库里预览文档
使用仓库的 `.node-version` 和 `package.json` 指定的 Node.js、pnpm 版本。确认终端能直接运行 Vite+ CLI（`vp --version`），然后在仓库根目录执行：

```sh
pnpm install --frozen-lockfile
vp run client#docs:dev
```

静态构建使用 `vp run client#docs:build`，结果在 `packages/sdk/.vitepress/dist/`。部署到子路径时，在运行构建前设置 `VITEPRESS_BASE`，例如 `/delta-comic/`。手写页面位于 `packages/sdk/docs/`，不要直接修改生成的 `docs/api/`。
:::

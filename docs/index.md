# Delta Comic 插件 SDK

插件通过 Cordis 的 `Context` 向 Delta Comic 注册内容模型、阅读布局和路由。第一次写插件，可以跟随[阅读器教程](./guide.md)，从一个本地章节开始，构建并安装自己的插件包。

## 按导入路径查找 API

| 导入路径 | 使用时机 |
| --- | --- |
| [`@delta-comic/client`](./api/index/index.md) | 编写插件入口、声明宿主服务依赖，或实现作品、章节和资源模型 |
| [`@delta-comic/client/vite`](./api/vite/index.md) | 在构建配置中调用 `deltaComic()`，声明插件标识、入口和对外导出的模块 |
| [`@delta-comic/client/ui`](./api/ui/index.md) | 在插件界面使用宿主提供的 Vue 组件，例如 `DcCell` 和 `DcForm`。SDK 发布组件类型，宿主负责提供运行时实现 |

## 在阅读列表中打开章节

下面的函数可在插件的阅读列表中渲染一个宿主组件。插件入口需要声明 `inject: ['navigation']`，并已注册内容类型 `['reader', 'chapter']`。点击单元格后，宿主会打开对应章节。

```ts
import type { Context } from '@delta-comic/client'
import { DcCell } from '@delta-comic/client/ui'
import { h } from 'vue'

export function chapterRow(ctx: Context, id: string, ep: string) {
  return h(DcCell, {
    title: `第 ${ep} 章`,
    isLink: true,
    onClick: () => ctx.navigation.routeToContent(['reader', 'chapter'], id, ep),
  })
}
```

[浏览完整 API 参考](./api/index.md)，查看导出符号、参数和返回类型。

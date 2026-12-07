# Delta Comic 插件开发最佳实践

`@delta-comic/client` 提供宿主服务的类型和运行时 API。`@delta-comic/client/vite` 提供构建插件。下面从一个可安装的阅读页开始，再把标题解析拆给独立发布的插件。

## 写一个可安装的阅读页

在插件项目的 `package.json` 中设置 `"name": "@acme/reader"`、`"version": "1.0.0"` 和 `"type": "module"`。在开发环境安装与宿主兼容的 `@delta-comic/client`、`vue`、`vite-plus` 和 `typescript`。在项目根目录创建两个文件。

**vite.config.mts**

```ts
import { deltaComic } from '@delta-comic/client/vite'
import { defineConfig } from 'vite-plus'

export default defineConfig({
  plugins: [deltaComic({ id: 'reader', name: '示例阅读器', entry: './src/main.ts' })],
})
```

**src/main.ts**

```ts
import type { Context } from '@delta-comic/client'
import { DcCell } from '@delta-comic/client/ui'
import { defineComponent, h } from 'vue'

const ReadingPage = defineComponent({
  setup: () => () => h(DcCell, { title: '第一章' }),
})

function reader(ctx: Context) {
  ctx.ui.registerRoute({ path: '/read', title: '阅读', component: ReadingPage })
}

export default [Object.assign(reader, { inject: ['ui'] })]
```

宿主用安装 ID 隔离路由，这个页面的路径是 `/plugins/reader/read`。入口默认导出 Cordis 组件函数数组，在 `inject` 里声明组件要使用的服务。使用 Vue 单文件组件时，在构建配置中同时启用 Vue SFC 编译插件。

运行 `vp dev --port 6173 --strictPort`，在同机 Delta Comic 的插件安装页输入 `dev:6173`。修改页面后查看已打开的阅读页。准备交付时运行 `vp build`，用宿主安装 `dist/plugin.zip` 验证正式产物。ZIP 中的清单记录了脚本和资源摘要，修改源码后应重新构建整包。

## 选择稳定的标识

| 字段 | 谁使用 | 发布约定 |
| --- | --- | --- |
| 构建选项 `id` | 宿主用它查找安装记录和配置 | 使用小写 ID，升级时保留 |
| 构建选项 `name` | 用户在插件列表中看到的名称 | 可以本地化或调整显示文字 |
| npm 包的 `name` | 其他插件用它导入公开模块 | 首次发布时与安装 ID 确定配对 |
| npm 包的 `version` | 消费方用它判断 peer 兼容性 | 删除导出或改变公共接口时调整主版本 |
| 构建选项 `supportCoreVersion` | 宿主检查自身版本是否兼容 | 使用经过验证的 semver 范围 |

旧版插件迁移时，把版本移到 `package.json`，在 `entry` 指定原来的 Cordis 入口，并用新版 SDK 重建 ZIP。保留原安装 ID 可沿用已有配置。

## 把模块开放给其他插件

假设标题解析器的 npm 包名是 `@acme/comic-parser`，版本是 `2.0.0`。在其 `src/text.ts` 导出一个有明确返回类型的函数：

```ts
export function parseTitle(source: string): { title: string } {
  return { title: source.trim() }
}
```

在解析器的 Vite 配置中使用下面的构建选项。纯代码插件可以省略 `entry`。

```ts
deltaComic({
  id: 'parser',
  name: '标题解析器',
  exports: { './text': './src/text.ts' },
})
```

构建后，将下面两个字段并入解析器的 `package.json`。把生成的声明随同名 npm 包发布，供消费方编辑器和类型检查器解析。

```json
{
  "files": ["dist/**/*.d.ts"],
  "exports": {
    "./text": { "types": "./dist/text.d.ts" }
  }
}
```

在阅读器项目中完成三处配置：

1. 在 `deltaComic({ ... })` 中加入 `pluginPeers: ['@acme/comic-parser']`，让构建器保留跨插件请求。
2. 在阅读器的 `package.json` 中加入 `"peerDependencies": { "@acme/comic-parser": "^2.0.0" }`，并在开发环境安装或链接提供声明的包。
3. 在宿主安装并启用解析器 ZIP，再安装阅读器 ZIP。开发时链接的 npm 包提供类型，运行中的解析实现来自已启用的插件。

现在可以在阅读页代码中写 `import { parseTitle } from '@acme/comic-parser/text'`，用 `parseTitle(source).title` 渲染标题。只使用类型时写 `import type`。延迟读取可写 `await import('@acme/comic-parser/text')`，保持模块名为字面量，使构建器能将完整子路径写入清单。依赖关系保持单向，宿主预检也会检查延迟依赖形成的环。

普通 npm 实现依赖随插件打包。共享库使用宿主支持的精确入口：`vue`、`cordis`、`pinia`、`@pinia/colada`、`vue-router`、`vue-router/experimental`、`naive-ui`、`@delta-comic/client` 和 `@delta-comic/client/ui`。插件可从 `@delta-comic/client/ui` 按名称导入全部 `Dc` 组件。SDK 随包提供组件声明，插件 ZIP 将此入口记录为外部依赖。运行时组件使用宿主的样式、环境注册表和主题上下文。

## 使用宿主模型服务

在组件的 `inject` 中声明用到的服务。用 `ctx.content.register({ models, authorIcons })` 注册内容，用 `ctx.content.model([插件 ID, 模型名称])` 查询页面、布局和下载提供器。还原已保存的条目用 `ctx.content.createItem(raw)`。页面跳转使用 `ctx.navigation.routeToContent(...)` 或 `ctx.navigation.routeToSearch(...)`。

用户登录后调用 `ctx.user.registerAccount(user)`，注销时调用返回的释放函数。资源处理器和线路通过 `ctx.remote.register(groups)` 注册，解析地址使用 `resource.getUrl(ctx.remote)`。这些注册会随组件卸载释放。旧版 ZIP 需要使用更新后的 SDK 重新构建。

## 为重载设计状态和清理

当阅读器已读取解析器的导出，更新解析器会重新执行阅读器的模块工厂和激活函数。把纯函数、组件定义和可丢弃缓存放在模块顶层，把用户书签、偏好设置和需要恢复的进度存入持久配置或存储。

在激活函数中调用 `ctx.ui.registerRoute` 等宿主服务，宿主会随组件卸载清理注册。自行订阅浏览器事件时，把注册与释放放在同一个 `ctx.effect` 中：

```ts
ctx.effect(() => {
  const onResize = () => updateLayout()
  window.addEventListener('resize', onResize)
  return () => window.removeEventListener('resize', onResize)
})
```

这里的 `updateLayout` 由阅读器实现。定时器和进行中的异步任务也采用同样的所有权关系，在清理函数中清除定时器或调用 `AbortController.abort()`。避免在模块求值时发送不可重复的网络写入，宿主恢复旧修订时无法撤销这类外部操作。

## 发布前在宿主验证

- **类型与依赖**　在消费方运行类型检查，确认公开子路径及返回值有具体类型。出现 peer 错误时，核对完整请求名、声明的版本范围，以及宿主实际启用的提供方版本。
- **升级**　打开阅读页，仅更新解析器，确认新标题出现且当前路由只注册一次。另开一个独立插件，确认它的编辑状态保留。尚未调用的延迟导入应在首次调用时读到新实现。
- **恢复与冷启动**　在开发环境让候选插件激活失败，确认旧页面恢复、样式与订阅各保留一份。最后用正式 ZIP 安装，关闭插件开发服务器，重启宿主重新打开阅读页。

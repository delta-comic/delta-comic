# 跨插件共享模块

假设两个阅读器都在解析站点返回的标题，修复一个空格问题却要同时发布两份 ZIP。如果这段逻辑需要独立升级，可以让一个插件公开模块，另一个插件通过包名导入。只想复用几行不常变的代码时，使用普通 npm 依赖随插件打包更简单。

## 提供方：公开一个子路径

新建与 `reader` 平级的 `parser` 目录。先创建下面的 `package.json`，再按照[快速入门](./getting-started.md)的方式安装 SDK 和构建工具。

**`parser/package.json`**

```json
{
  "name": "@acme/comic-parser",
  "version": "2.0.0",
  "type": "module",
  "files": ["dist/**/*.d.ts"],
  "exports": {
    "./text": { "types": "./dist/text.d.ts" }
  }
}
```

**`parser/tsconfig.json`**

提供方公开了模块，构建器会调用 TypeScript 生成声明。确保配置包含要公开的源文件。本例可用官方包 `typescript@7.0.2` 配合 `rolldown-plugin-dts@0.31.0` 构建。若提示 `The selected TypeScript version does not support tsgo`，检查生成器实际解析到的 TypeScript；工作区里的 `typescript-native-bridge` 不能直接替代该版本。此时在独立插件项目中安装正式 SDK 和兼容的 TypeScript，避免链接到使用该别名的工作区。

```json
{
  "compilerOptions": {
    "target": "ESNext",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "skipLibCheck": true
  },
  "include": ["src/**/*.ts"]
}
```

**`parser/src/text.ts`**

```ts
export function parseTitle(source: string): { title: string } {
  return { title: source.trim() }
}
```

**`parser/vite.config.mts`**

```ts
import { deltaComic } from '@delta-comic/client/vite'
import { defineConfig } from 'vite-plus'

export default defineConfig({
  plugins: [
    deltaComic({
      id: 'parser',
      name: '标题解析器',
      exports: { './text': './src/text.ts' },
    }),
  ],
})
```

在 `parser` 运行 `pnpm exec vp build`。本例没有激活时要注册的服务，因此可以省略 `entry`。检查两个输出：

| 文件 | 读者 | 用途 |
| --- | --- | --- |
| `dist/text.d.ts` | 编辑器、类型检查器 | 告诉消费方 `parseTitle` 的签名 |
| `dist/plugin.zip` | Delta Comic 宿主 | 提供函数的运行时实现，内含清单和注册脚本 |

两个 `exports` 各有用途。`package.json` 中的字段让 TypeScript 找到声明，`deltaComic` 中的字段让宿主知道 ZIP 公开了哪些模块。把实现文件放进 `src` 并不等于公开了它。

## 消费方：声明依赖并导入

回到 `reader`，先把下面两个字段合并进现有 `package.json`。保留已有的开发依赖，再运行 `pnpm install`。这里的本地链接只用于开发；如果提供方已发布同名的声明包，也可以改用该包的版本号。

```json
{
  "peerDependencies": { "@acme/comic-parser": "^2.0.0" },
  "devDependencies": { "@acme/comic-parser": "link:../parser" }
}
```

在 `reader/vite.config.mts` 的构建选项里声明该包由另一个插件提供：

```diff
       entry: './src/main.ts',
+      pluginPeers: ['@acme/comic-parser'],
```

让 `reader/src/story.ts` 在创建条目时用解析器处理带空格的原始标题：

```diff
+import { parseTitle } from '@acme/comic-parser/text'

-    title: '山下书店',
+    title: parseTitle('  山下书店  ').title,
```

重新构建阅读器。打开 `reader/dist/manifest.json`，`pluginPeers` 应包含包名 `@acme/comic-parser` 和范围 `^2.0.0`，`externals` 应包含完整请求 `@acme/comic-parser/text`。先在宿主安装并启用解析器，再安装阅读器。用[搜索页](./getting-deeper.md)新建结果，检查卡片标题首尾的空格是否消失。

::: tip 区分三种名称
安装和启用时看 `parser`；设置 `pluginPeers` 时写 `@acme/comic-parser`；实际导入时写 `@acme/comic-parser/text`。这个示例没有公开 `.`，因此直接导入包根并不能得到 `parseTitle`。
:::

## 延迟导入和依赖检查

如果只有点击特定按钮才需要解析器，可在异步处理函数中使用字面量导入：

```ts
export async function previewTitle(input: string) {
  const { parseTitle } = await import('@acme/comic-parser/text')
  return parseTitle(input).title
}
```

延迟导入只推迟读取实现。宿主仍会在激活前检查提供方是否可用、版本是否匹配、子路径是否公开、依赖图是否有环。避免用变量拼接模块名；只在类型位置使用的声明用 `import type`。

当两个插件都想导入对方时，把双方共享的纯函数提到第三个包里。依赖关系变成 `reader → parser` 和 `catalog → parser`，解析器本身不需要知道调用者。

## 共享 Vue 和宿主组件

运行时代码应使用宿主提供的精确入口：`vue`、`cordis`、`pinia`、`@pinia/colada`、`vue-router`、`vue-router/experimental`、`naive-ui`、`@delta-comic/client` 和 `@delta-comic/client/ui`。不要从仓库内部的 `@delta-comic/ui` 或 `@vue/*` 导入实现。

例如，在插件组件里显示加载状态：

```ts
import { DcLoading } from '@delta-comic/client/ui'
import { h } from 'vue'

export const Loading = () => h(DcLoading, { spinning: true })
```

这个入口在 SDK 中提供类型，真正的组件由运行中的宿主提供。普通 Node.js 脚本没有宿主模块解析器，不能用直接运行该脚本的方式验证 UI。

## 验证独立升级

将解析器返回的标题临时改为 `'新版：' + source.trim()`，版本升到 `2.0.1`。只更新解析器 ZIP，不重建阅读器。重新执行搜索以生成新条目，确认卡片上出现「新版：」。再从历史打开旧条目，注意旧数据可能仍保留原来保存的标题。

如果解析器变成 `3.0.0`，消费方的 `^2.0.0` 不再匹配。先核对公共接口、更新声明和版本范围并重建消费方，再交付两份兼容的 ZIP。故障排查见[依赖与激活](./troubleshooting.md#activation)。

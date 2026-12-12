# 快速入门：写一个两章的阅读器

本节把一篇小故事装进 Delta Comic。你会得到一个可以安装的 `plugin.zip`，读者从第 1 章点到第 2 章，也能关掉开发服务器后从历史重新打开。示例用 TypeScript 和 Vue 的 `h` 函数，不用配置单文件组件编译器，也不需要内容服务器。

## 1. 准备项目

先安装 Vite+ CLI，运行 `vp --version` 确认命令可用。新建空目录 `reader`，进入目录并创建 `src`。下面四个文件均相对于该目录：

```text
reader/
├── package.json
├── vite.config.mts
└── src/
    ├── story.ts
    └── main.ts
```

**`package.json`**

```json
{
  "name": "@acme/reader",
  "version": "1.0.0",
  "private": true,
  "type": "module"
}
```

构建器从这里读取插件包名和版本。`private` 用来避免误发 npm 包，不影响生成 ZIP。

SDK 从 GitHub Packages 获取。先为 `@delta-comic` 配置包源，并确认当前账户有读取该包的权限。把认证信息放在用户级配置或环境变量中，不要写入仓库。

```ini
# .npmrc
@delta-comic:registry=https://npm.pkg.github.com/
```

下面以宿主 `3.0.0-next.40` 对应的 SDK 版本为例。使用其他版本时，先确认宿主支持本教程使用的格式 2 插件，再替换为匹配的 SDK、Vue 和 Vite+ 版本。

```sh
pnpm add -D @delta-comic/client@3.0.0-next.40 vue@3.6.0-rc.19 vite-plus@1.10.0 typescript
```

::: tip 开发中的 SDK 还没有发包？
在 Delta Comic 仓库根目录先按[文档首页](./index.md)安装依赖，再运行 `vp run client#code:build`。回到插件目录，把上面安装命令中的 `@delta-comic/client@3.0.0-next.40` 换成 `@delta-comic/client@link:../delta-comic/packages/sdk`，按实际目录调整相对路径。这样可以直接使用本地构建的声明和 Vite 插件。
:::

## 2. 配置构建器

**`vite.config.mts`**

```ts
import { deltaComic } from '@delta-comic/client/vite'
import { defineConfig } from 'vite-plus'

export default defineConfig({
  plugins: [
    deltaComic({
      id: 'reader',
      name: '山下书店',
      entry: './src/main.ts',
    }),
  ],
})
```

- `id` 是安装标识。发布后不要因为改名而改它，已有配置和阅读记录都用得上。
- `name` 是插件列表中的显示名称，可以和包名不同。
- `entry` 指向默认导出 **Cordis 函数数组** 的文件。这里不需要 `index.html` 或 `createApp()`，Vue 应用由宿主创建。

## 3. 定义作品和章节

**`src/story.ts`**

```ts
import {
  StreamQuery,
  UniContentPage,
  UniEp,
  UniItem,
  type UniComment,
  type UniContentType,
} from '@delta-comic/client'
import { h, type FunctionalComponent } from 'vue'

export const contentType: UniContentType = ['reader', 'chapter']
export const chapters = [
  { id: '1', name: '开门', text: '雨停时，山脚下的小书店刚刚开门。' },
  { id: '2', name: '还书', text: '门口的伞架上，多了一本十年前借走的书。' },
]

export class Story extends UniItem {
  async like() { throw new Error('示例作品不支持点赞') }
  async report() { throw new Error('示例作品不支持举报') }
  async sendComment() { throw new Error('示例作品不支持评论') }
}

export function story(ep: string) {
  const chapter = chapters.find(row => row.id === ep)
  if (!chapter) throw new Error('找不到章节：' + ep)
  const plugin = contentType[0]
  return new Story({
    $$plugin: plugin,
    contentType,
    id: 'book-1',
    title: '山下书店',
    thisEp: { $$plugin: plugin, id: chapter.id, name: chapter.name },
    cover: {
      $$plugin: plugin,
      type: 'cover',
      pathname: 'data:image/svg+xml,' + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="160">' +
        '<rect width="120" height="160" fill="#326354"/></svg>',
      ),
    },
    categories: [],
    author: [],
    length: String(chapters.length),
    epLength: '1',
    commentSendable: false,
  })
}

const ChapterView: FunctionalComponent<{ page: UniContentPage; union?: UniItem }> =
  ({ page, union }) => {
    const chapter = chapters.find(row => row.id === page.ep)
    if (page.id !== 'book-1' || !chapter) return h('p', '作品或章节不存在')
    return h('article', [
      h('h1', union?.title ?? '山下书店'),
      h('h2', '第 ' + page.ep + ' 章 · ' + chapter.name),
      h('p', chapter.text),
    ])
  }

export class ChapterPage extends UniContentPage {
  plugin = contentType[0]
  contentType = contentType
  ViewComponent = ChapterView

  async fetchShortId() { return this.id }

  async fetchDetail(signal?: AbortSignal) {
    signal?.throwIfAborted()
    if (this.id !== 'book-1') throw new Error('找不到作品：' + this.id)
    if (this.preload?.id === this.id && this.preload.thisEp.id === this.ep) {
      return this.preload
    }
    return story(this.ep)
  }

  fetchEps = new StreamQuery<UniEp>(async () => ({
    data: chapters.map(({ id, name }) => new UniEp({ $$plugin: this.plugin, id, name })),
  }), 1)
  fetchRecommends = new StreamQuery<UniItem>(async () => ({ data: [] }), 1)
  fetchComments = new StreamQuery<UniComment>(async () => ({ data: [] }), 1)
}
```

[UniItem](./api/index-module/classes/UniItem.md) 描述“这部作品”，[UniContentPage](./api/index-module/classes/UniContentPage.md) 描述“这次打开的章节”。切换章节时，`id` 仍是 `book-1`，变化的是 `ep` 和历史记录里的 `thisEp`。因此不能把第 1 章的 `preload` 原样返回给第 2 章。

`fetchEps`、`fetchRecommends`、`fetchComments` 都是查询对象。最后一个参数 `1` 是第一次请求的页码。这里所有章节只有一页，返回值省略 `nextPage`；暂时不提供推荐和评论就返回空数组。

## 4. 注册模型，接通换章按钮

**`src/main.ts`**

```ts
import type { Context, UniContentPage, UniItemCardComponent } from '@delta-comic/client'
import { h, type FunctionalComponent } from 'vue'
import { ChapterPage, Story, chapters, contentType } from './story'

function reader(ctx: Context) {
  const Layout: FunctionalComponent<{ page: UniContentPage }> = ({ page }, { slots }) =>
    h('main', { style: { padding: '24px' } }, [
      slots.view?.({ item: page.preload }),
      h('nav', chapters.map(chapter =>
        h('button', {
          type: 'button',
          disabled: chapter.id === page.ep,
          onClick: () => ctx.navigation.routeToContent(contentType, page.id, chapter.id),
        }, chapter.name),
      )),
    ])

  const ItemCard: UniItemCardComponent =
    ({ item, disabled }) => h('button', {
      type: 'button',
      disabled,
      onClick: () => ctx.navigation.routeToContent(
        item.contentType, item.id, item.thisEp.id, item,
      ),
    }, item.title + ' · ' + item.thisEp.name)

  ctx.content.register({
    models: [{
      id: contentType[1],
      ContentPage: ChapterPage,
      Layout,
      ItemCard,
      ItemTranslator: raw => new Story(raw),
    }],
  })
}

reader.inject = ['content', 'navigation']
export default [reader]
```

`reader.inject` 声明激活时要用的宿主服务。布局中的 `slots.view?.({ item })` 是正文的渲染位置：宿主把 `item` 改名为 `union` 交给 `ChapterView`，且始终传入 `page`。直接打开地址时 `union` 可以为空。

阅读历史需要 `ItemTranslator` 从原始记录恢复 `Story`，还需要 `ItemCard` 显示可点击的卡片。点击卡片时，第四个参数 `item` 是首次构造页面时可用的预载数据。

## 5. 在宿主里打开第一章

在插件目录启动开发服务：

```sh
vp dev --port 6173 --strictPort
```

1. 打开 `http://localhost:6173/manifest.json`。首次构建完成后应看到 `"formatVersion": 2`、`"id": "reader"` 和 `"package": "@acme/reader"`。
2. 在**同一台设备**的 Delta Comic 插件安装页输入 `dev:6173`，确认安装，并在管理页检查插件已启用。
3. 在 Web 版**宿主主页面**打开 `#/content/reader:chapter/book-1/1`。例如主页面为 `main.html`，就在它后面附上该片段。若应用嵌套在 iframe 中，修改主页面而非外层页面的地址。插件服务的 `6173` 端口只提供插件文件，不是阅读器页面。
4. 第一章应显示「雨停时，山脚下的小书店刚刚开门。」点击「还书」，确认地址末尾变成 `/2`；再从历史打开，检查卡片和正文都指向「还书」。

想验证热更新，可以把「十年前」改成「九年前」并保存，等待构建成功后重新打开该章。若没有变化，按[修订检查步骤](./troubleshooting.md#revision)判断是哪一步没有更新。

## 6. 交付一个独立的 ZIP

```sh
vp build
```

保留 `dist/plugin.zip` 和同一次构建的 `dist/manifest.json`。停止开发服务，改用正式 ZIP 安装，重启宿主后直接打开第 2 章。能看到正文且能切回「开门」，说明阅读器不依赖开发服务或首次点击传入的条目。

现在读者还需要知道入口地址。下一步用[进阶教程](./getting-deeper.md)把这本书接入搜索页。

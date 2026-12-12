# 进阶教程：从搜索结果打开章节

沿用[快速入门](./getting-started.md)的阅读器。我们把两章做成两条搜索结果：搜「书店」得到两章，搜「还书」只得到第 2 章，搜「车站」则没有结果。点开任意卡片，仍由同一个 `ChapterPage` 渲染。

## 定义搜索方法

新建 **`src/search.ts`**。为了在两条数据上也能观察翻页，示例每页只返回一条。

```ts
import { StreamQuery, type Search, type SearchAim, type UniItem } from '@delta-comic/client'
import { chapters, story } from './story'

function aim(input: string): SearchAim {
  return { input, search: { method: 'title', sort: 'order' } }
}

export const search: Search = {
  async getHotSearch(signal) {
    signal.throwIfAborted()
    return [aim('山下书店')]
  },
  methods: [{
    id: 'title',
    name: '书名或章名',
    sorts: {
      default: 'order',
      options: [
        { id: 'order', name: '正序' },
        { id: 'reverse', name: '倒序' },
      ],
    },
    async getAutoComplete(input, signal) {
      signal.throwIfAborted()
      return ['山下书店', ...chapters.map(row => row.name)]
        .filter(title => title.includes(input.trim()))
        .map(aim)
    },
    fetchSearchResult: new StreamQuery<UniItem, { aim: SearchAim }>(
      async ({ aim }, page, signal) => {
        signal?.throwIfAborted()
        const rows = chapters.filter(row =>
          ('山下书店 ' + row.name).includes(aim.input.trim()),
        )
        if (aim.search.sort === 'reverse') rows.reverse()
        const offset = Number(page) - 1
        const data = rows.slice(offset, offset + 1).map(row => story(row.id))
        return { data, nextPage: offset + 1 < rows.length ? offset + 2 : undefined }
      },
      1,
    ),
  }],
}
```

[SearchAim](./api/index-module/interfaces/SearchAim.md) 中的 `method` 是当前插件内的搜索方法 ID。`order` 和 `reverse` 是排序 ID，按钮上显示的「正序」「倒序」可以翻译，ID 则应保持稳定。

## 把搜索和模型放在同一次注册里

在 `src/main.ts` 顶部导入 `search`，给原来的 `ctx.content.register` 增加一个同名字段。以下是对原文件的修改，不是第二次注册：

```diff
 import { ChapterPage, Story, chapters, contentType } from './story'
+import { search } from './search'

   ctx.content.register({
+    search,
     models: [{
```

宿主以插件 ID 为单位保存一份 [ContentModel](./api/index-module/interfaces/ContentModel.md)。想继续添加首页推荐 `promotes`、作者图标 `authorIcons` 或其他内容模型，也在这一次调用里提交。再次调用会收到 `duplicate content registration`。

为了不依赖宿主默认选中的搜索源，在 `Layout` 的 `slots.view` 下方加一个按钮：

```ts
h('button', {
  type: 'button',
  onClick: () => ctx.navigation.routeToSearch('书店', ['reader', 'title'], 'order'),
}, '搜索全书'),
```

注意这里是 `['reader', 'title']`，指定的是**搜索方法**；点开结果时才用 `['reader', 'chapter']` 指定**内容模型**。搜索结果里的每个 `UniItem` 都要携带正确的 `contentType`，宿主据此选择 `ItemCard`。有结果但看到空白区域时，先查卡片是否注册在对应模型上。

## 看懂一次分页

[StreamQuery](./api/index-module/classes/StreamQuery.md) 把“从哪里开始”和“怎样取下一页”分开。搜索页从 `initPage` 开始，把上一次返回的 `nextPage` 原样传给下一次查询。以下代码可在插件项目的测试中直接调用，不必操作滚动条：

```ts
import { search } from './search'

const query = search.methods[0]!.fetchSearchResult
const params = { aim: { input: '书店', search: { method: 'title', sort: 'order' } } }
const first = await query.query(params, query.initPage)
console.log(first.data[0]?.thisEp.name, first.nextPage) // 开门 2
if (first.nextPage != null) {
  const second = await query.query(params, first.nextPage)
  console.log(second.data[0]?.thisEp.name, second.nextPage) // 还书 undefined
}
```

- **页码接口**：用数字维护页码。最后一页不返回 `nextPage`，只填写 `lastPage` 不能驱动宿主继续请求。
- **游标接口**：保留服务端的字符串游标，不要把它转成数字。判断有没有下一页时用 `nextPage != null`，避免误伤数值 `0`。
- **查询隔离**：每次用传入的关键词、排序和页码计算结果。不要用模块顶层的 `let page = 1` 累加，切换关键词或同时打开两个页面时它们会互相影响。

## 从本地数据换成网络数据

真实站点可以把请求封装成函数，在激活时传入 `ctx`，并在 `reader.inject` 加上 `'network'`。以下适配器假设接口返回 `{ ids: ["1", "2"] }`，只负责读取和校验章节 ID；调用方用 `ids.map(story)` 还原示例条目，换站点时改成自己的数据映射。

```ts
import type { Context } from '@delta-comic/client'

export async function fetchIds(ctx: Context, url: URL, signal?: AbortSignal) {
  const response = await ctx.network.get(url, { signal })
  if (!response.ok) throw new Error('章节查询失败：HTTP ' + response.status)
  const result: unknown = await response.json()
  signal?.throwIfAborted()
  if (!result || typeof result !== 'object' || !('ids' in result) ||
      !Array.isArray(result.ids) || !result.ids.every(id => typeof id === 'string')) {
    throw new Error('章节接口缺少字符串数组 ids')
  }
  return result.ids as string[]
}
```

把 `query`、`getAutoComplete` 或 `fetchDetail` 收到的同一个 `signal` 传给请求。让取消向上传播，别把它转成空结果写进缓存。网络异常、非成功状态码、数据格式错误和确实没有匹配项，也应分别处理。

[ClientNetwork](./api/index-module/interfaces/ClientNetwork.md) 返回标准 `Response`。默认诊断会记录请求地址，不要把密钥拼进查询字符串，也别把原始响应、用户输入或认证头写入日志。

## 每次进入页面都重新取数据吗？

同一模型、作品和章节组合的 `openPage` 会复用页面实例。第二次打开同一章时传入新 `preload`，不会自动替换旧实例的字段。如果正文会更新，应显式刷新数据，或在请求层管理缓存有效期。

历史记录走的是另一条路径。可在 `reader` 完成注册之后验证一次往返：

```ts
const page = ctx.content.openPage(['reader', 'chapter'], 'book-1', '2')
if (page) {
  const raw = (await page.fetchDetail()).toJSON()
  const restored = ctx.content.createItem(raw)
  console.log(restored instanceof Story, restored.thisEp.id) // true 2
}
```

这段包含 `await`，放入异步函数中运行。`toJSON()` 序列化的是构造时传入的原始数据；只改实例上的展示字段，不会自动改写那份数据。需要恢复的章节、封面和业务标识放进原始记录，临时请求、组件和事件处理器留在运行时。

接下来可以给阅读页加上[资源线路和下载入口](./resources-and-downloads.md)，或把公共解析逻辑[拆到另一个插件](./sharing.md)。

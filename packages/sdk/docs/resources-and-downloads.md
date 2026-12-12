# 资源线路与章节下载

[阅读器示例](./getting-started.md)的封面是一张内嵌图片。真实站点往往给你一个相对路径，还可能提供多条线路。这里先解决如何显示封面，再把两章正文交给原生下载器。两部分可以独立使用。

## 把封面路径解析为地址

假设接口返回 `covers/book-1.webp`。如果把选中的域名直接写进历史，用户换线路后，老记录可能仍访问失效的地址。更合适的做法是保存资源类型和路径，在显示时再解析。

**`src/covers.ts`**

```ts
import { UniResource, type Context } from '@delta-comic/client'

export async function registerCovers(ctx: Context, origin: string) {
  await ctx.remote.register([{
    id: 'cover',
    name: '作品封面',
    type: 'resource',
    remotes: [{ name: '主站', url: origin }],
    async test(url, signal) {
      const response = await ctx.network.get(url + '/health', { signal })
      if (!response.ok) throw new Error('封面服务不可用：' + response.status)
    },
  }])
}

export function coverUrl(ctx: Context) {
  const cover = UniResource.create({
    $$plugin: 'reader',
    type: 'cover',
    pathname: 'covers/book-1.webp',
  })
  return cover.getUrl(ctx.remote)
}
```

将 `reader` 改为异步函数，在 `reader.inject` 加上 `'remote'` 和 `'network'`，再在激活函数中 `await registerCovers(ctx, origin)`。这里的 `origin` 必须替换为你可访问的站点地址，不带末尾斜杠；把 `/health` 换成实际可用、开销小的探测路径。**不要把示例探测放进离线版的必经路径。**

[ClientRemote](./api/index-module/interfaces/ClientRemote.md) 按插件 ID 和分组 ID 管理线路。`cover.type` 要和资源组的 `id` 对应。配置多条线路时，宿主并行探测并选择第一个成功的端点。主动切换用 `ctx.remote.select('reader', 'cover', url)`，其中 `url` 必须来自该组。

[UniResource.getUrl](./api/index-module/classes/UniResource.md) 的几个边界条件：

- 有 `processSteps` 时先按顺序调用处理器。处理器返回 `[新路径, 是否停止]`；设置 `ignoreExit` 可忽略本步的停止标志。
- 处理后的路径已经是绝对 URL，就直接返回。否则拼接选中线路、一个 `/` 和相对路径，注意不要重复斜杠。
- `allowNoConnected: true` 允许探测全部失败时继续注册，不会凭空产生可用线路。需要给相对路径的解析失败提供占位图或重试入口。

## 把“下载哪几章”转换成计划

内容模型注册 [DownloadProvider](./api/index-module/interfaces/UniContentDownloadProvider.md) 后，宿主会在阅读页提供下载入口。插件负责选出文件，宿主负责目标目录、任务入队、暂停和恢复。无需为每一章实现一套下载状态机。

| `selection.type` | 要解析的内容 |
| --- | --- |
| `currentEpisode` | 当前页面的 `page.ep` |
| `episodes` | 读者勾选的 `selection.episodeIds` |
| `allEpisodes` | 作品的完整目录，不只是当前可见的第一页 |

下面假设每章对应一个 UTF-8 文本文件，路径分别为 `book-1/1.txt` 和 `book-1/2.txt`。实际漫画可以把每章拆成多个图片资源，资源键中再加入稳定的页 ID。

**`src/download.ts`**

```ts
import type { UniContentDownloadProvider } from '@delta-comic/client'
import { chapters } from './story'

export function makeDownloads(origin: string): UniContentDownloadProvider {
  return {
    async resolve({ page, selection }, signal) {
      signal.throwIfAborted()
      if (page.id !== 'book-1') throw new Error('未知作品')
      const ids = selection.type === 'currentEpisode'
        ? [page.ep]
        : selection.type === 'episodes'
          ? selection.episodeIds
          : chapters.map(row => row.id)
      const wanted = new Set(ids)
      const rows = chapters.filter(row => wanted.has(row.id))
      if (!rows.length || rows.length !== wanted.size) throw new Error('章节不存在或未选择')
      return {
        key: 'reader:chapter:' + page.id,
        title: '山下书店',
        assets: rows.map(row => ({
          key: 'chapter:' + row.id,
          relativePath: row.id + '.txt',
          source: {
            type: 'http',
            mirrors: [{ url: new URL('/book-1/' + row.id + '.txt', origin).href }],
          },
        })),
      }
    },
  }
}
```

在 `src/main.ts` 导入 `makeDownloads`，增加一个模型字段。以下使用**本机测试地址**，需要在运行下载器的同一台设备上提供文件。

```diff
+import { makeDownloads } from './download'

       ContentPage: ChapterPage,
+      DownloadProvider: makeDownloads('http://127.0.0.1:8080'),
       Layout,
```

### 用两个小文件验收

在 macOS 或 Linux 的空目录运行以下命令，只把这个测试目录提供给本机访问。开发服务继续使用原来的 `6173` 端口。

```sh
mkdir -p book-1
printf '%s\n' '雨停时，山脚下的小书店刚刚开门。' > book-1/1.txt
printf '%s\n' '门口的伞架上，多了一本十年前借走的书。' > book-1/2.txt
python3 -m http.server 8080 --bind 127.0.0.1
```

在支持原生下载的桌面宿主中打开第 2 章，选择「当前章节」，应只入队 `2.txt`。换一个干净的目标目录再选择「全部章节」，应得到 `山下书店/1.txt` 和 `山下书店/2.txt`。若只想验证计划，不必启动文件服务：在测试里调用 `resolve` 后检查 `assets` 即可。

## 让计划经得起重试

- **稳定的标识。** [计划](./api/index-module/interfaces/UniDownloadPlan.md)的 `key` 表示作品，文件的 `key` 在计划内唯一。不要用临时签名 URL、当前时间或排序下标当文件 ID。
- **独立的路径。** `relativePath` 相对于作品目录。不要再拼一次作品名、使用绝对路径或 `..`。两个文件清理后落到同一路径，整份计划会被拒绝。
- **可持久化的数据。** 返回值要能经过 JSON 往返。不要把 `Response`、函数、页面实例或 `AbortSignal` 塞进计划。敏感请求头用宿主可识别的 `secretRef` 引用，不能把明文令牌当引用。
- **过期与镜像。** [HTTP 来源](./api/index-module/interfaces/UniDownloadHttpSource.md)的 `expiresAt` 是毫秒时间戳；镜像按 `priority` 从高到低尝试。同一文件换地址时保持资源键不变。实现 `refreshSource` 时，根据 `planKey`、`assetKey` 和刷新原因返回新来源，不要重复创建整份任务。

当「选择章节」中目录不全，先检查 `fetchEps`。宿主从 `initPage` 开始沿 `nextPage` 取数，按章节 ID 去重；重复游标会报错。选择「全部章节」时则由提供器自己解析完整目录。两条路径都应覆盖末页，并及时响应取消。

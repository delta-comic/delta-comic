# 调试与交付

先确定最早出现异常的阶段。拿不到开发清单时不必调试 Vue 组件；安装已成功却没有正文时，重新打 ZIP 也不一定有用。

## 开发服务与热更新 {#revision}

在插件目录运行 `pnpm exec vp dev --port 6173 --strictPort`。另开终端检查两个端点：

```sh
curl -fsS http://localhost:6173/manifest.json
curl -N http://localhost:6173/events
```

第一条命令应输出清单。第二条命令会保持连接，按 Ctrl+C 退出。保存一次会改变正文的修改，观察 `data:` 行里的 `id`、`session`、`sequence` 和 `revision`。

| 现象 | 下一步 |
| --- | --- |
| 连接被拒绝 | 确认开发服务没退出，安装页填写的端口与终端一致。`dev:6173` 总是连接宿主设备自己的 `localhost` |
| 清单返回 404 | 等待首次构建结束，检查终端中最早一条构建错误。配置里使用完整的 `deltaComic(...)`，单独使用 `modulePlugin` 不会提供开发端点 |
| 有事件但修订没变 | 开发服务以清单的 SHA-256 标识修订。只改注释而产物没变时，不会产生新修订 |
| 修订已变，宿主仍显示旧内容 | 确认安装来源是开发服务、插件处于启用状态、事件中的 `id` 与安装 ID 一致。检查这次修订的资源请求和激活错误，再用新条目重试 |

宿主根据事件里的修订去取 `/revisions/<revision>/manifest.json` 和同一修订的资源。排查时不要把上一份清单和当前的 `register.js` 混用。

## 构建和安装

| 错误或现象 | 检查方法 |
| --- | --- |
| `expected a file inside the plugin` | `entry`、公开模块和本地图标使用插件根目录内的相对路径，检查符号链接实际指向 |
| `reserved package or installation id` | 避开 `core` 和宿主模块保留名。安装 ID 最多 64 个字符，以小写字母或数字开头，其余字符只允许小写字母、数字、点、下划线和连字符 |
| `invalid version or host range` | `package.json` 的 `version` 必须是有效版本，`supportCoreVersion` 必须是有效的 semver 范围 |
| `使用新版 SDK 重新构建` | 使用支持格式 2 的 SDK 重建整个插件，不要给旧清单手填 `formatVersion` |
| `plugin archive does not contain manifest.json` | 应直接使用 `dist/plugin.zip`。手工压缩整个 `dist` 可能令清单位于多一层的目录里 |
| `integrity mismatch` | 找出报错的资源路径，重新生成并替换同一批文件。清单中的摘要对应最终字节，构建后改脚本或 CSS 会使校验失败 |

默认 `supportCoreVersion` 是 `*`。对外发布时按实际测试过的宿主版本收紧范围。安装前仍然要确认插件来源可信：摘要只能说明文件与清单一致，不能证明作者身份。

## 依赖与激活 {#activation}

按[跨插件共享模块](./sharing.md)中的两个示例，假如阅读器依赖解析器，依次检查消费方清单、提供方清单、宿主安装记录：

| 错误片段 | 要核对的内容 |
| --- | --- |
| `missing peerDependencies range` | `pluginPeers` 列出的每个包都要在消费方的 `peerDependencies` 中有范围 |
| `expected …, found missing` | 提供方 ZIP 是否已安装并启用？本地 `node_modules` 中有声明不代表宿主中有实现 |
| `missing export` | 请求 `@acme/comic-parser/text` 时，提供方清单的 `exports` 应有 `./text` |
| `plugin cycle` | 顺着错误列出的包名检查依赖环。把静态导入改成动态导入不会消除已声明的依赖 |
| `invalid components` | `entry` 默认导出的必须是函数数组，例如 `export default [reader]` |
| 插件一直等待激活 | 检查 `inject` 里的服务名、提供方状态及激活函数中未结束的异步操作 |

## 已启用，阅读页却没有内容

1. **查内容类型。** 确认地址中的 `reader:chapter` 对应构建选项 `id: 'reader'` 和 `models[].id: 'chapter'`。在激活函数完成注册后调用 `ctx.content.model(['reader', 'chapter'])`，结果不应为 `undefined`。
2. **查布局。** 页面类和 `Layout` 都要注册。如果能看见换章按钮却没有正文，检查布局是否调用了 `slots.view?.({ item: page.preload })`，页面是否提供了 `ViewComponent`。
3. **查历史。** 直接打开新章时，`preload` 可能为空。`fetchDetail` 要能独立构造条目；遇到 `missing item translator`，检查保存的 `contentType` 和该模型的 `ItemTranslator`。
4. **查列表。** 搜索已有数据时，宿主根据每一项的 `contentType` 寻找 `ItemCard`。检查搜索返回的是 `UniItem` 实例，而非直接返回接口 JSON。

## 重载后一次操作触发两次

宿主负责释放 `ctx.content.register` 等服务注册。自己加的监听器和计时器也要有明确的释放位置。例如在 `reader(ctx)` 中监听窗口变化，在 `reader.inject` 加上 `'diagnostics'`：

```ts
ctx.effect(() => {
  const onResize = () => ctx.diagnostics.record('debug', '阅读区尺寸变化', {
    width: window.innerWidth,
  })
  window.addEventListener('resize', onResize)
  return () => window.removeEventListener('resize', onResize)
})
```

多次禁用、启用后，每次派发一个 `resize` 事件应只增加一条记录。定时器同样要清理，自己启动的请求可在释放时调用 `AbortController.abort()`。不要在模块顶层执行不可重复的写操作，回退到旧修订并不会撤销已发送的请求。

## 选择交付方式

| 安装来源 | 准备什么 |
| --- | --- |
| 本地文件 | 在支持文件安装的入口选择原始 `plugin.zip` |
| HTTP(S) | 提供直接返回 ZIP 文件的下载地址，而非 HTML 详情页 |
| `gh:owner/repo` | 在同一个 GitHub Release 附上同一次构建的 `manifest.json` 和 `plugin.zip`，保留这两个文件名 |

GitHub 安装器会跳过草稿，按宿主设置决定是否包含预发布版，再读取外部清单检查核心版本范围。只有 ZIP 而没有独立清单时，使用 `gh:` 找不到这一版。若直接下载 ZIP 可以安装而 `gh:` 不行，优先检查这几项。

**发布前最后一轮：** 在开发服务关闭时从正式包冷启动，检查直接打开、切换章节、搜索和历史恢复。使用共享模块时单独升级一次提供方；支持下载时分别验证当前章、勾选章节和全部章节。记录宿主版本、插件版本和最短复现路径，分享诊断前移除个人信息与凭据。

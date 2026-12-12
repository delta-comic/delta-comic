# Delta Comic 缺陷审查

审查基线为 `develop` 的 `ce5556a4`。重点检查了近期变动涉及的数据库、应用页面、SDK 构建和发布流程。以下问题在该版本存在，未逐项追溯首次引入的提交。

## 优先处理数据丢失

### 1. 更新作品快照会删除关联记录

[阅读页](../packages/app/src/pages/content/[contentType]/[id]/[ep]/index.vue#L46)写入[历史](../packages/platform/lib/db/history.ts#L25)时会先调用 [itemStore.ts](../packages/platform/lib/db/itemStore.ts#L28) 的 `REPLACE INTO`。同一个键已存在时，SQLite 先删除旧行。[表结构](../crates/db/src/migrations.rs#L10)将关联记录设为级联删除，[Web 连接](../packages/platform/lib/db/web.ts#L99)明确启用了外键。

内存复现中，先给同一个作品添加收藏、稍后再看和章节订阅各一条，再用原键更新作品。三类记录均从一条变成零条。建议改为按主键冲突更新快照字段，回归测试应覆盖重新阅读、复制收藏和更新稍后再看。

### 2. 云同步会覆盖默认收藏夹

[同步逻辑](../packages/app/src/components/user/favourite/FavouriteOverview.vue#L57)用插件遍历序号作为收藏夹主键。第一项支持收藏同步时，序号 0 与[默认收藏夹](../crates/db/src/migrations.rs#L33)冲突。[创建收藏夹](../packages/platform/lib/db/favourite.ts#L85)使用替换写入，在计算上传差集之前就可能丢失本地独有的收藏。

内存复现中，在默认夹放入一条收藏，再用主键 0 写入同步夹，原收藏数变成零。即使远端列表为空也会发生。建议为每个插件持久化独立的收藏夹标识，保留默认夹，在合并前读取本地差集。验证时还应交换插件加载顺序。

## 隐私与构建

3. **关闭历史记录仍会写入。** [历史页开关](../packages/app/src/pages/user/history/index.vue#L66)修改 `recordHistory`，[阅读页](../packages/app/src/pages/content/[contentType]/[id]/[ep]/index.vue#L36)仅检查请求是否中止。静态检查未找到写入前读取此配置的路径。应在开始请求及提交记录前检查设置，覆盖请求途中关闭开关的情况。
4. **插件导出类型时构建失败。** [插件打包器](../packages/sdk/lib/vite-modules.ts#L197)指定 `tsgo`，与[工作区 TypeScript 桥接版本](../pnpm-workspace.yaml#L66)不兼容。全量测试和构建后单独重跑 [SDK 测试](../packages/sdk/test/lib/vite-modules.test.ts#L43)均在构建 parser 时失败。应使插件声明生成器与实际安装的编译器兼容，并验证带导出的插件及其消费者。
5. **Pages 上传目录错误，会阻断发布。** 本地执行 `vpr client#docs:build` 后首页位于 `packages/sdk/.vitepress/dist/index.html`，[上传步骤](../.github/workflows/release.yaml#L95)却从仓库根目录读取不存在的 `sdk/.vitepress/dist`。[发布任务](../.github/workflows/release.yaml#L315)依赖 Pages 成功。应修正上传目录并检查首页存在。未触发远端发布。

## 收藏、订阅和批量操作

6. **计数和列表共用缓存。** [表查询](../packages/platform/lib/db/tableQuery.ts#L20)将查询函数放进键中。[个人页订阅数](../packages/app/src/pages/main/user/index.vue#L29)和[订阅页列表](../packages/app/src/pages/main/subscribe/index.vue#L12)的键在当前 Pinia Colada 均序列化为 `["db","db:subscribe:",null]`。本地验证两个请求复用同一条目，列表可读到数字。收藏夹查询传入的计算属性也未取值。应为计数、列表、详情分配不同的键，并传入实际筛选值。
7. **创建收藏夹后列表可能不刷新。** [创建操作](../packages/platform/lib/db/favourite.ts#L81)将两个表名拼成一个失效条件，[列表键](../packages/platform/lib/db/favourite.ts#L117)第二项却是查询函数。实测当前缓存中有一个收藏夹列表，创建操作的条件匹配零个条目。应在事务提交后分别按表前缀失效。
8. **批量删除两条以上记录时报错。** [历史](../packages/platform/lib/db/history.ts#L40)、[稍后再看](../packages/platform/lib/db/recentView.ts#L39)和[订阅](../packages/platform/lib/db/subscribe.ts#L56)把数组传给 `IS`。Kysely 生成 `IS (?, ?)`，SQLite 返回 `row value misused`。单个元素能执行。应使用集合条件并处理空数组。
9. **收藏批量操作丢失 Promise 的调用上下文。** [收藏详情](../packages/app/src/pages/user/favourite/[id]/index.vue#L55)将 `Promise.all` 提取为独立函数，移动、复制、删除均调用它。单独执行同样的调用会抛出 `TypeError: Promise.all called on non-object`，此时数组内的操作可能已经启动。应直接调用 `Promise.all(...)` 并等待事务完成再清除选择。
10. **收藏移动使用错误的作品键。** [写入快照](../packages/platform/lib/db/itemStore.ts#L26)使用完整来源键，[移动操作](../packages/platform/lib/db/favourite.ts#L68)仅使用 `item.id`。内存测试中用 `123` 移动键为 `plugin:model*123` 的作品，源夹删除零行，目标夹插入违反外键。应直接传入查询结果的 `itemKey`。
11. **批量切换插件只处理第一项。** [插件表操作](../packages/platform/lib/db/plugin.ts#L66)在循环内直接返回第一条更新。静态检查未找到应用内批量调用点。应等待全部更新完成后再返回，并验证两个初始状态不同的插件。

## 本地验证范围

- `vp run typecheck` 的 16 个任务全部成功，部分命中缓存。
- `vp test run` 共 124 项，通过 123 项。失败项对应第 4 条，单独重跑仍失败。
- 数据库复现使用仓库迁移中的初始表结构、开启外键的 SQLite 内存库及当前 Kysely 编译的 SQL。缓存复现使用工作区安装的 Pinia Colada。未读写实际用户数据库。
- 未在设备上执行端到端操作，未运行 Rust 或 Android 测试，也未验证远端 CI。

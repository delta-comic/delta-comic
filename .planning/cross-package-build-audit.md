# 跨包引入与构建清单

依据工作区源码、包导出及构建配置静态核对，按包和导入入口汇总。

## JavaScript 和 TypeScript

| 引用方 | 被引用方 | 构建行为 |
| --- | --- | --- |
| App | Client（`packages/sdk`） | `@delta-comic/client` 在 `delta-comic-workspace` 条件下解析到 `lib/index.ts`，由 App 构建处理。App 将其注册为宿主模块。 |
| App | Platform | 引用 `db`、`downloader`、`http`、`logger`、`manifest`、`manifest/dev`、`model`、`utils`。Platform 的运行时导出指向 `lib` 源码，类型导出指向 `dist`。 |
| App | UI | 通过根入口、`components`、`download` 及 `tailwind.css` 引入源码和样式。宿主将 `components` 注册为 `@delta-comic/client/ui`。 |
| App | Runtime | `@delta-comic/runtime` 从 `dist/modules.mjs` 加载，类型来自 `dist/modules.d.mts`。Web 构建依赖 Runtime 的 `build`，Web 开发依赖 `build:dev`。 |
| Client | Platform | 使用 `db`、`downloader`、`manifest`、`manifest/dev`、`model`、`utils`。SDK 的 `alwaysBundle` 将实际引入的内部依赖纳入打包，声明配置覆盖内部包名及 `/packages/` 路径。 |
| Client | UI | SDK 构建复制 UI 的 `dist/ui.d.mts`，发布为 `@delta-comic/client/ui` 的类型入口。 |
| UI | Platform | 组件引用 `logger`、`model`、`utils`。UI 自身只生成组件声明，声明配置外置依赖，并将输出中的 `@delta-comic/platform/model` 改写到 `@delta-comic/client`。 |
| 根工作区 | Release CLI | `release.config.ts` 导入 Release CLI。发布及分支任务先构建 `script/manager`，再运行 `dr`。 |
| 根工作区 | Codegen CLI | 代码生成和检查先构建 `script/codegen`，再运行 `dcg`。生成和检查涉及 Platform 的 `lib/db/generated`。 |

配置入口见 [App](../packages/app/vite.config.mts)、[Client](../packages/sdk/vite.config.mts)、[UI](../packages/ui/vite.config.mts)、[Platform 导出](../packages/platform/package.json)、[Runtime 导出](../packages/runtime/package.json)、[根任务](../vite.config.ts)、[代码生成检查](../script/codegen/src/check.ts)。

- 构建前置关系包括 Client 的构建和类型检查依赖其内部依赖的构建，UI 的构建和类型检查依赖 Platform 构建，App 类型检查依赖工作区依赖的构建。根类型检查先运行 `build:packages`，然后执行各包类型检查。根 Node TypeScript 项目还引用 App 的 Node 项目。
- 第三方插件构建将宿主模块入口及声明的 `pluginPeers` 标为 external。Client 与 Client UI 由 App 宿主提供。插件构建拒绝直接引用内部 UI 包。见 [SDK 插件构建](../packages/sdk/lib/vite-modules.ts#L48) 和 [App 宿主注册](../packages/app/src/plugin/seed.ts#L12)。
- App 测试通过 `import.meta.glob` 直接访问 UI 组件源码。见 [seed.test.ts](../packages/app/test/src/plugin/seed.test.ts#L11)。

## Rust 与前端资源

- Tauri App 通过 Cargo 工作区路径依赖编译 `http`、`db`、`downloader`、`logger`、`plugin`、`utils` 六个本地 crate。Downloader 性能基准工具依赖 Downloader crate。见 [工作区 Cargo 配置](../Cargo.toml#L60)、[Tauri App Cargo 配置](../packages/app/src-tauri/Cargo.toml#L23) 和 [性能基准 Cargo 配置](../crates/downloader/tools/performance-baseline/Cargo.toml#L13)。
- DB crate 用 `include_str!` 直接嵌入 Platform 的 `lib/db/generated/plugin_diagnostic_log.sql`。这是扫描中发现的生产编译直接跨目录读取。见 [migrations.rs](../crates/db/src/migrations.rs#L116)。
- Rust 绑定导出测试跨目录写入 TypeScript。DB、Downloader、HTTP、Logger、Utils 分别写入 Platform 对应目录的 `bindings.ts`，Plugin 写入 App 的 `src/plugin/bindings.ts`。
- Tauri 的 `beforeBuildCommand` 和 `beforeDevCommand` 分别触发 App 的 Web 构建和开发任务，iOS 配置使用移动端入口。见 [Tauri 配置](../packages/app/src-tauri/tauri.conf.json#L9) 和 [iOS 配置](../packages/app/src-tauri/tauri.ios.conf.json#L4)。

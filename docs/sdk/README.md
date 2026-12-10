# SDK 文档站

这个 pnpm monorepo 包含两个私有包。`packages/reference` 用 TypeDoc 读取 `@delta-comic/client` 在 `package.json#exports` 中声明的类型入口，`packages/site` 用 VitePress 将生成的参考页和中文开发指南构建为静态站点。教程直接引用 SDK 自带的 README。

在仓库根目录使用项目指定的 Node.js 和 Vite+ 安装依赖，再启动开发服务：

```sh
vp install --frozen-lockfile
pnpm -C docs/sdk install --frozen-lockfile
pnpm -C docs/sdk dev
```

修改 SDK 后，运行 `pnpm -C docs/sdk api` 刷新参考页。开发服务和生产构建启动时也会自动构建 SDK 并重新生成参考页。

```sh
pnpm -C docs/sdk build
pnpm -C docs/sdk preview
```

生产构建输出到 `docs/sdk/packages/site/.vitepress/dist/`。

在仓库 Settings → Pages → Build and deployment 中选择 GitHub Actions。推送到 `main` 或 `next`，或手动在这两个分支之一运行「构建和发布」时，工作流会按 Pages 提供的站点路径构建并部署文档。仅更新文档的提交也会触发部署。

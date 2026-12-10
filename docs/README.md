# SDK 文档站

`@delta-comic/docs` 是根 monorepo 的文档工作区包。VitePress 提供中文教程和全文搜索，TypeDoc 从 SDK 发布类型声明生成 API 参考。依赖安装使用根目录的锁文件。

在仓库根目录运行：

```sh
vp install --frozen-lockfile
vp run @delta-comic/docs#dev
```

修改 SDK 后运行 `vp run @delta-comic/docs#api` 刷新参考页。开发服务和生产构建启动时也会重新构建 SDK 并生成参考页。

```sh
vp run @delta-comic/docs#build
vp run @delta-comic/docs#preview
```

静态产物位于 `docs/.vitepress/dist/`。GitHub Pages 工作流在 `main` 和 `next` 分支构建并部署该目录。

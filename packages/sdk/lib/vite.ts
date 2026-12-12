import { createDevPlugin } from './vite-dev'
import { modulePlugin, type ModulePluginOptions } from './vite-modules'
export { modulePlugin, type ModulePluginOptions }
/** 同时注册本地调试和生产构建插件，供 Vite 配置的 `plugins` 使用。 */
export const deltaComic = (options: ModulePluginOptions) => [
  modulePlugin(options),
  createDevPlugin(options),
]
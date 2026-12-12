import semver from 'semver'

import { parseModuleManifest, type ModuleManifest } from './modules'
export * from './modules'
/** 宿主安装和加载插件时使用的格式 2 清单，字段定义见 `ModuleManifest`。 */
export type PluginManifest = ModuleManifest
/** 按配置键存储的插件用户选项；使用前按插件约定校验各项的值。 */
export type PluginUserConfig = Record<string, unknown>
/** 校验插件清单，行为与 `parseModuleManifest` 相同。 */
export const parsePluginManifest = parseModuleManifest
/**
 * 对未知数据执行完整清单校验，失败时返回 `false` 而非抛出异常。
 * @param value 待校验的清单数据，传入已解析的对象而非 JSON 字符串。
 */
export function isPluginManifest(value: unknown): value is PluginManifest {
  try {
    parsePluginManifest(value)
    return true
  } catch {
    return false
  }
}
/**
 * 检查宿主版本是否满足清单中的 `supportCoreVersion`，包含预发布版本；不兼容时抛错。
 * @param manifest 至少包含宿主版本范围的清单。
 * @param version 待验证的宿主实际版本，不是插件版本。
 */
export function assertPluginManifestCompatible(
  manifest: Pick<PluginManifest, 'supportCoreVersion'>,
  version: string,
) {
  if (!semver.satisfies(version, manifest.supportCoreVersion, { includePrerelease: true }))
    throw new Error(`plugin core range ${manifest.supportCoreVersion} does not support ${version}`)
}
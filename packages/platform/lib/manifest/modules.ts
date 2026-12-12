import semver from 'semver'
import { Type, type Static } from 'typebox'
import { Value } from 'typebox/value'

/** 由宿主共享的精确模块标识列表；不自动包含未列出的包子路径。 */
export const hostModuleIds = [
  'vue',
  'cordis',
  'pinia',
  '@pinia/colada',
  'vue-router',
  'vue-router/experimental',
  'naive-ui',
  '@delta-comic/client',
  '@delta-comic/client/ui',
] as const

/** 提取导入标识的 npm 包名，保留作用域并去掉子路径。 */
export const modulePackage = (id: string) =>
  id
    .split('/')
    .slice(0, id.startsWith('@') ? 2 : 1)
    .join('/')

const packagePattern = '^(@[a-z0-9][a-z0-9._-]*/)?[a-z0-9][a-z0-9._-]*$'
const range = Type.String({ minLength: 1 })
const paths = Type.Array(Type.String({ minLength: 1 }), { uniqueItems: true })

/** 格式 2 清单的结构约束；版本范围、导出与资源引用还需通过 `parseModuleManifest` 检查。 */
export const PluginManifestSchema = Type.Object(
  {
    formatVersion: Type.Literal(2),
    id: Type.String({ maxLength: 64, pattern: '^[a-z0-9][a-z0-9._-]*$' }),
    name: Type.String({ minLength: 1 }),
    package: Type.String({ pattern: packagePattern }),
    version: Type.String(),
    supportCoreVersion: range,
    author: Type.Optional(Type.String()),
    description: Type.Optional(Type.String()),
    icon: Type.Optional(Type.String()),
    script: Type.String(),
    exports: paths,
    externals: paths,
    pluginPeers: Type.Record(Type.String(), range),
    resources: Type.Array(
      Type.Object(
        {
          path: Type.String(),
          mimeType: Type.String({ minLength: 1 }),
          integrity: Type.String({ pattern: '^sha256-[A-Za-z0-9+/]{43}=$' }),
        },
        { additionalProperties: false },
      ),
    ),
  },
  { additionalProperties: false },
)

/**
 * 格式 2 插件清单。`id` 用于安装和配置，`package` 用于模块解析，`version` 是插件版本，`supportCoreVersion` 约束宿主版本。
 * `exports` 列出可导入的子路径，`externals` 列出实际外部请求，`pluginPeers` 指定提供方包名和版本范围。
 * `script` 指向注册脚本；每个 `resources` 条目记录相对路径、MIME 类型及 SHA-256 完整性摘要。
 */
export type ModuleManifest = Static<typeof PluginManifestSchema>

/**
 * 判断是否为包根 `.` 或以 `./` 起始的合法公开子路径；拒绝空段和目录回退。
 * @param path 待检查的导出键，如 `.` 或 `./text`，不要传本地源文件路径。
 */
export function isPublicSubpath(path: string) {
  return (
    path === '.' ||
    (path.startsWith('./') &&
      path
        .slice(2)
        .split('/')
        .every(part => /^[a-zA-Z0-9_-][a-zA-Z0-9._-]*$/.test(part)))
  )
}

/**
 * 校验并返回原清单对象。旧格式、保留名称、非法版本、未声明的依赖和缺失的注册脚本均会抛错。
 * @param input 已解析的清单对象，不是 JSON 字符串。
 */
export function parseModuleManifest(input: unknown): ModuleManifest {
  if (input && typeof input === 'object' && !('formatVersion' in input))
    throw new Error('使用新版 SDK 重新构建')
  if (!Value.Check(PluginManifestSchema, input))
    throw new TypeError('invalid format 2 plugin manifest')
  const fail = (message: string): never => {
    throw new TypeError(`${input.id}: ${message}`)
  }
  const reserved = new Set(['core', ...hostModuleIds.map(modulePackage)])
  if (reserved.has(input.package) || reserved.has(input.id))
    fail('reserved package or installation id')
  if (!semver.valid(input.version) || !semver.validRange(input.supportCoreVersion))
    fail('invalid version or host range')
  for (const path of input.exports) if (!isPublicSubpath(path)) fail(`invalid export: ${path}`)
  for (const [peer, expected] of Object.entries(input.pluginPeers)) {
    if (
      !new RegExp(packagePattern).test(peer) ||
      peer === input.package ||
      reserved.has(peer) ||
      !semver.validRange(expected)
    )
      fail(`invalid peer: ${peer} ${expected}`)
  }
  const hosts = new Set<string>(hostModuleIds)
  for (const request of input.externals) {
    if (hosts.has(request)) continue
    const peer = modulePackage(request)
    if (
      !Object.hasOwn(input.pluginPeers, peer) ||
      !isPublicSubpath('.' + request.slice(peer.length))
    )
      fail(`undeclared external: ${request}`)
  }
  const resources = new Set<string>()
  for (const { path } of input.resources) {
    if (
      !isPublicSubpath('./' + path) ||
      resources.has(path) ||
      ['manifest.json', 'plugin.zip'].includes(path)
    )
      fail(`invalid or duplicate resource: ${path}`)
    resources.add(path)
  }
  if (!resources.has(input.script)) fail(`missing registration script: ${input.script}`)
  return input
}
/**
 * 按依赖在前的顺序返回插件包名。只检查指定根可达的插件；循环依赖、版本不符或缺少导出时抛错。
 * @param manifests 以 npm 包名为键的清单映射。
 * @param roots 需要加载的根插件包名。
 * @param coreVersion 当前宿主版本。
 */
export function dependencyOrder(
  manifests: ReadonlyMap<string, ModuleManifest>,
  roots: Iterable<string>,
  coreVersion: string,
) {
  const ordered = new Set<string>()
  const visiting: string[] = []
  function visit(name: string) {
    if (ordered.has(name)) return
    if (visiting.includes(name)) throw new Error(`plugin cycle: ${[...visiting, name].join(' → ')}`)
    const manifest = manifests.get(name)
    if (!manifest) throw new Error(`missing plugin: ${name}`)
    visiting.push(name)
    if (!semver.satisfies(coreVersion, manifest.supportCoreVersion, { includePrerelease: true }))
      throw new Error(`${name}: expected host ${manifest.supportCoreVersion}, found ${coreVersion}`)
    for (const [peer, range] of Object.entries(manifest.pluginPeers)) {
      const provider = manifests.get(peer)
      const requests = manifest.externals.filter(request => modulePackage(request) === peer)
      const diagnostic = `${visiting.join(' → ')} → ${requests.join(', ') || peer}: expected ${range}, found ${provider?.version ?? 'missing'}`
      if (!provider || !semver.satisfies(provider.version, range)) throw new Error(diagnostic)
      for (const request of requests) {
        if (!provider.exports.includes('.' + request.slice(peer.length)))
          throw new Error(`${diagnostic}: missing export ${request}`)
      }
      visit(peer)
    }
    visiting.pop()
    ordered.add(name)
  }
  for (const root of roots) visit(root)
  return [...ordered]
}
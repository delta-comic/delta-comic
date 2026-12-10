import { readFileSync } from 'node:fs'
import { posix, resolve } from 'node:path'

const sdk = '../packages/sdk'
const manifest = JSON.parse(readFileSync(resolve(import.meta.dirname, sdk, 'package.json'), 'utf8'))

export default {
  name: manifest.name,
  entryPoints: Object.values(manifest.exports).map(entry => posix.join(sdk, entry.types)),
  tsconfig: './tsconfig.json',
  plugin: ['typedoc-plugin-markdown'],
  out: './api',
  readme: 'none',
  entryFileName: 'index',
  useCodeBlocks: true,
  disableSources: true,
  hideGenerator: true,
}
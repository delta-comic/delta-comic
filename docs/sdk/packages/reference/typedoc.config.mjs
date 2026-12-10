import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const sdk = resolve(import.meta.dirname, '../../../../packages/sdk')
const manifest = JSON.parse(readFileSync(resolve(sdk, 'package.json'), 'utf8'))

export default {
  name: manifest.name,
  entryPoints: Object.values(manifest.exports).map(entry => resolve(sdk, entry.types)),
  tsconfig: './tsconfig.json',
  plugin: ['typedoc-plugin-markdown'],
  out: '../site/api',
  readme: 'none',
  entryFileName: 'index',
  useCodeBlocks: true,
  disableSources: true,
  hideGenerator: true,
}
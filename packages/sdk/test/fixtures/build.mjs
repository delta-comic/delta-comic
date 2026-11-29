import assert from 'node:assert/strict'
import { realpath } from 'node:fs/promises'
import { isAbsolute, relative } from 'node:path'

import { modulePlugin } from '@delta-comic/client/vite'
import { vize } from '@vizejs/vite-plugin'
import { build } from 'vite-plus'

const root = await realpath(process.argv[2])
const parser = root.endsWith('/parser')
await build({
  configFile: false,
  root,
  plugins: [
    vize(),
    {
      name: 'fixture:verify-bundled-modules',
      generateBundle(_, bundle) {
        for (const file of Object.values(bundle)) {
          if (file.type !== 'chunk') continue
          for (const id of Object.keys(file.modules).filter(isAbsolute)) {
            const path = relative(root, id).replaceAll('\\', '/')
            assert(!path.startsWith('../') && !path.startsWith('node_modules/'), id)
          }
        }
      },
    },
    modulePlugin(
      parser
        ? {
            id: 'parser',
            name: 'Parser',
            exports: { './text': './text.ts', './lazy': './lazy.ts' },
          }
        : {
            id: 'catalog',
            name: 'Catalog',
            entry: './main.ts',
            exports: { '.': './catalog.ts' },
            pluginPeers: ['@fixture/parser'],
          },
    ),
  ],
})
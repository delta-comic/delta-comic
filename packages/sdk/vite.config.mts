import { fileURLToPath } from 'node:url'

import { defineConfig } from 'vite-plus'

export default defineConfig({
  pack: {
    copy: [fileURLToPath(import.meta.resolve('@delta-comic/ui/declarations'))],
    entry: ['./lib/index.ts', './lib/vite.ts'],
    sourcemap: true,
    dts: {
      generator: 'tsrs',
      tsconfig: './tsconfig.json',
      resolver: 'oxc',
      compilerOptions: { stripInternal: true },
      tsrs: { runExternalCode: true },
    },
    deps: {
      alwaysBundle: [/^@delta-comic\//],
      dts: { alwaysBundle: id => id.startsWith('@delta-comic/') || id.includes('/packages/') },
    },
  },
  run: {
    tasks: {
      'build': { command: [], dependsOn: ['code:build', 'docs:build'] },
      'code:build': {
        command: 'vp pack',
        dependsOn: [{ task: 'build', from: ['dependencies', 'devDependencies'] }],
        cache: { output: ['dist/**'] },
      },
      'typecheck': {
        command: ['tsrs --fast --runExternalCode -p tsconfig.json --noEmit'],
        dependsOn: [{ task: 'build', from: ['dependencies', 'devDependencies'] }],
        cache: { output: [] },
      },
      'docs:dev': { command: 'vitepress dev', dependsOn: ['code:build'], cache: false },
      'docs:build': {
        command: `VITEPRESS_BASE="${process.env.VITEPRESS_BASE}" vitepress build`,
        dependsOn: ['code:build'],
        cache: { output: ['./.vitepress/dist/**'] },
      },
    },
  },
  test: { environment: 'node', include: ['test/**/*.test.ts'] },
})
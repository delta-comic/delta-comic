import { fileURLToPath } from 'node:url'

import { defineConfig } from 'vite-plus'

export default defineConfig({
  pack: {
    copy: [fileURLToPath(import.meta.resolve('@delta-comic/ui/declarations'))],
    entry: ['./lib/index.ts', './lib/vite.ts'],
    sourcemap: true,
    dts: {
      generator: 'tsgo',
      tsconfig: './tsconfig.json',
      resolver: 'oxc',
      compilerOptions: { stripInternal: true },
      tsrs: { runExternalCode: true },
      tsgo: { runExternalCode: true },
    },
    deps: {
      alwaysBundle: [/^@delta-comic\//],
      dts: { alwaysBundle: id => id.startsWith('@delta-comic/') || id.includes('/packages/') },
    },
  },
  run: {
    tasks: {
      build: {
        command: 'vp pack',
        dependsOn: [{ task: 'build', from: ['dependencies', 'devDependencies'] }],
        cache: { output: ['dist/**'] },
      },
      typecheck: {
        command: ['tsrs --fast --runExternalCode -p tsconfig.json --noEmit'],
        dependsOn: [{ task: 'build', from: ['dependencies', 'devDependencies'] }],
        cache: { output: [] },
      },
    },
  },
  test: { environment: 'node', include: ['test/**/*.test.ts'] },
})
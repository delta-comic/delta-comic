import { defineConfig } from 'vite-plus'

export default defineConfig({
  pack: {
    entry: { ui: './src/components.ts' },
    dts: {
      dtsOnly: true,
      tsconfig: './tsconfig.json',
      resolver: 'oxc',
      tsgo: { runExternalCode: true },
      tsrs: { runExternalCode: true },
    },
    deps: { dts: { neverBundle: true } },
    outputOptions: { paths: { '@delta-comic/platform/model': '@delta-comic/client' } },
  },
  run: {
    tasks: {
      typecheck: {
        command: 'tsrs --fast --runExternalCode --noEmit -p tsconfig.json',
        dependsOn: [{ task: 'build', from: 'dependencies' }],
        cache: { output: [] },
      },
      build: {
        command: 'vp pack',
        dependsOn: [{ task: 'build', from: 'dependencies' }],
        cache: { output: ['dist/**'] },
      },
    },
  },
})
import { defineConfig } from '@vizejs/vite-plugin/vite-plus'

export default defineConfig({
  pack: {
    entry: ['./src/cli.ts', './src/index.ts'],
    format: 'esm',
    sourcemap: true,
    dts: { tsrs: { moduleUrl: '../../node_modules/tsrs/bin/tsrs' } },
  },
  run: {
    tasks: {
      build: { command: 'vp pack', cache: { output: ['dist/**'] } },
      typecheck: {
        command: 'tsrs --fast --runExternalCode -p tsconfig.json',
        cache: { output: [] },
      },
    },
  },
  test: { environment: 'node', include: ['test/**/*.test.ts'] },
}).withVue({})
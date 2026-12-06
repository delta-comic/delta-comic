import { defineConfig } from 'vite-plus'

export default defineConfig({
  pack: [
    {
      entry: ['./lib/index.ts', './lib/vite.ts'],
      sourcemap: true,
      dts: {
        tsconfig: './tsconfig.json',
        resolver: 'tsc',
        compilerOptions: { stripInternal: true },
        tsrs: { runExternalCode: true },
        tsgo: { runExternalCode: true },
      },
      deps: {
        alwaysBundle: [/^@delta-comic\//],
        dts: { alwaysBundle: id => id.startsWith('@delta-comic/') || id.includes('/packages/') },
      },
    },
    {
      entry: { ui: '../app/src/ui/components.ts' },
      dts: {
        dtsOnly: true,
        tsconfig: '../app/tsconfig.app.json',
        resolver: 'tsc',
        tsc: { vue: true },
      },
      deps: { dts: { neverBundle: true } },
      outputOptions: { paths: { '@delta-comic/platform/model': '@delta-comic/client' } },
    },
  ],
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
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
      },
      deps: {
        alwaysBundle: [/^@delta-comic\//],
        dts: { alwaysBundle: id => id.startsWith('@delta-comic/') || id.includes('/packages/') },
      },
    },
    {
      entry: { ui: '../app/src/ui/components.ts' },
      dts: { emitDtsOnly: true, tsconfig: '../app/tsconfig.app.json', vue: true, resolver: 'tsc' },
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
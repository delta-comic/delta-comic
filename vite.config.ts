import { defineConfig } from '@vizejs/vite-plugin/vite-plus'
import { defaultClientConditions } from 'vite-plus'
import type { OxfmtConfig } from 'vite-plus/fmt'
import type { OxlintConfig } from 'vite-plus/lint'

import fmt from './.oxfmtrc.json' with { type: 'json' }
import lint from './.oxlintrc.json' with { type: 'json' }

export default defineConfig(
  {
    resolve: { conditions: ['delta-comic-workspace', ...defaultClientConditions] },
    staged: {
      '*': () => [
        'vp run codegen:all',
        'vp check --fix',
        'vp run lint:tailwind',
        'vp run codegen:check',
      ],
      '*.{ts,tsx,mts,js,jsx,mjs,vue,html,md,json,yaml,toml}': 'vp exec cspell --no-must-find-files',
    },
    fmt: { ...fmt, vue: false } as OxfmtConfig,
    lint: lint as OxlintConfig,
    run: {
      cache: { tasks: true, scripts: false },
      tasks: {
        // dev
        'dev': { command: 'vp run @delta-comic/app#dev:desktop', cache: false },
        'dev:android': { command: 'vp run @delta-comic/app#dev:mobile', cache: false },
        'dev:web': { command: 'vp run @delta-comic/app#dev:web:mobile', cache: false },
        // build
        'build:packages': {
          command: 'vp run --filter "@delta-comic/*" --filter "!@delta-comic/app" build',
          cache: { output: [] },
        },
        'build': { command: 'vp run @delta-comic/app#build:web' },
        'release-cli': {
          command: 'vp run --filter @delta-comic/release-cli build',
          cache: { output: ['script/manager/dist/**'] },
        },
        'codegen-cli': {
          command: 'vp run --filter @delta-comic/codegen-cli build',
          cache: { output: ['script/codegen/dist/**'] },
        },
        // release
        'branch:develop': {
          command: 'vp exec dr branch prepare develop',
          dependsOn: ['release-cli'],
          cache: false,
        },
        'release': { command: 'vp exec dr release run', dependsOn: ['release-cli'], cache: false },
        'release:preview': {
          command: 'vp exec dr branch promote preview',
          dependsOn: ['release-cli'],
          cache: false,
        },
        'release:stable': {
          command: 'vp exec dr branch promote stable',
          dependsOn: ['release-cli'],
          cache: false,
        },
        // linter
        // Vue SFC 的完整文件坐标与 Oxlint 的 script 坐标不一致，单独检查 canonical class。
        'lint:tailwind': {
          command: 'vp exec twlinter --files "**/*.vue" --no-cache',
          cache: false,
        },
        'typecheck': {
          command: [
            'vp exec tsrs --fast --runExternalCode -p ./tsconfig.json',
            'vp run -r --ignore-depends-on typecheck',
          ],
          dependsOn: ['build:packages'],
        },
        'codegen:check': { command: 'vp exec dcg check', dependsOn: ['codegen-cli'], cache: false },
        // codegen
        'codegen': {
          command: 'vp exec dcg generate client',
          dependsOn: ['codegen-cli'],
          cache: false,
        },
        'codegen:all': {
          command: 'vp exec dcg generate all',
          dependsOn: ['codegen-cli'],
          cache: false,
        },
      },
    },
    test: {
      clearMocks: true,
      restoreMocks: true,
      unstubEnvs: true,
      unstubGlobals: true,
      coverage: {
        provider: 'v8',
        include: ['packages/*/{lib,src}/**/*.ts', 'script/**/*.{ts,mts}'],
        exclude: ['**/*.d.ts', '**/{test,dist,generated}/**', '**/*.test.ts', '**/src/router.ts'],
        thresholds: { lines: 20, functions: 20, branches: 20, statements: 20 },
      },
      exclude: ['**/node_modules/**', '**/.git/**'],
      projects: ['script/*/vite.config.*', 'packages/*/vite.config.*'],
    },
  },
  { lint: false, fmt: false },
).withVue({})
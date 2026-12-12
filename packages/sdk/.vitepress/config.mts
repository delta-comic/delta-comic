import { defineConfig } from 'vitepress'
import { withOxContentApiDocs } from 'vitepress-api-references'

import pkg from '../package.json' with { type: 'json' }

// throw new Error('fuck')

export default defineConfig(
  await withOxContentApiDocs({
    base: process.env.VITEPRESS_BASE || '/',
    lang: 'zh-CN',
    title: 'Delta Comic',
    description: '「Per aspera Ad astra」',
    themeConfig: {
      sidebar: [
        { text: '简介', link: '/' },
        { text: '快速入门', link: '/getting-started' },
        { text: '进阶教程', link: '/getting-deeper' },
        { text: 'API 参考' },
      ],
    },
    apiDocs: {
      entryPoints: Object.values(pkg.exports).map(entry => entry.types),
      outDir: 'docs/api',
      basePath: '/api',
      markdown: {
        pathStrategy: 'typedoc',
        singleEntryRoot: 'flatten',
        renderStyle: 'markdown',
        indexFormat: 'table',
      },
      nav: {
        section: { text: 'API 参考' },
        collapsed: true,
        insert: 'replace',
        replaceText: 'API 参考',
      },
    },
    srcDir: 'docs',
  }),
)
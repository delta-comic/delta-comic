import { defineConfig } from 'vitepress'
import { withOxContentApiDocs } from 'vitepress-api-references'

import pkg from '../package.json' with { type: 'json' }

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
        { text: '资源与下载', link: '/resources-and-downloads' },
        { text: '跨插件共享模块', link: '/sharing' },
        { text: '调试与交付', link: '/troubleshooting' },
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
        insert(sidebar, section) {
          // 各模块生成在 <module>/index.md，保留目录斜杠，避免导航指向 <module>.html。
          for (const item of section.items ?? []) {
            if (item.link && !item.link.endsWith('/')) item.link += '/'
          }
          return [...(Array.isArray(sidebar) ? sidebar : []), section]
        },
      },
    },
    srcDir: 'docs',
  }),
)
import { defineConfig } from 'vitepress'

export default defineConfig({
  base: process.env.VITEPRESS_BASE || '/',
  lang: 'zh-CN',
  title: 'Delta Comic SDK',
  description: '插件开发指南与 API 参考',
  themeConfig: {
    nav: [
      { text: '开发指南', link: '/guide' },
      { text: 'API 参考', link: '/api/' },
    ],
    sidebar: [
      {
        text: '插件开发',
        items: [
          { text: 'SDK 概览', link: '/' },
          { text: '编写阅读器插件', link: '/guide' },
        ],
      },
      { text: 'API 参考', link: '/api/' },
    ],
    search: { provider: 'local' },
    outline: { label: '本页目录' },
  },
})
import { expect, it, vi } from 'vite-plus/test'
import { createApp, nextTick } from 'vue'

import DownloadList from '@/components/download/DownloadList.vue'

vi.mock('vue-i18n', () => ({ useI18n: () => ({ t: (key: string) => key }) }))
vi.mock('@/components/download/DownloadTaskInfo.vue', () => ({ default: () => null }))

it('routes each visible download action to its own task', async () => {
  const tasks = ['queued', 'paused', 'failed'].map(status => ({
    id: status,
    status,
    title: status,
    relativePath: status,
    downloadedBytes: 0,
  }))
  const actions = { pause: vi.fn(), resume: vi.fn(), retry: vi.fn() }
  const root = document.createElement('div')
  const app = createApp(DownloadList, { tasks, actions })
  try {
    app.mount(root)
    await nextTick()
    expect(root.querySelectorAll('article')).toHaveLength(
      __DC_APP_TARGET__ === 'desktop' ? 0 : tasks.length,
    )
    const buttons = [...root.querySelectorAll('button')]
    Object.entries(actions).forEach(([name, handler], index) => {
      buttons.find(button => button.textContent?.includes(`download.actions.${name}`))?.click()
      expect(handler).toHaveBeenCalledExactlyOnceWith(tasks[index])
    })
  } finally {
    app.unmount()
  }
})
import { expect, it, vi } from 'vite-plus/test'
import { createApp, h, markRaw, nextTick, ref } from 'vue'

import { hostSeed } from '../../../src/plugin/seed'
import * as components from '../../../src/ui/components'
import { environmentRegistry } from '../../../src/ui/environment/registry'

it('shares every Dc component with plugins under its source name', () => {
  const sources = import.meta.glob('../../../src/ui/**/{Dc*.vue,Dc*/index.vue}')
  const names = Object.keys(sources).map(path => {
    const parts = path.split('/')
    const filename = parts.at(-1)
    return filename === 'index.vue' ? parts.at(-2) : filename?.slice(0, -4)
  })
  expect(Object.keys(components).sort()).toEqual(names.sort())
  expect(hostSeed.get('@delta-comic/client/ui')).toBe(components)
})

it('renders changes to the host registry in the shared environment component', async () => {
  const key = 'plugin-test'
  const title = ref('Chapter one')
  const element = document.createElement('div')
  const app = createApp(() => h(components.DcEnvironment, { name: key, args: {} }))
  app.mount(element)
  const unregister = environmentRegistry.register(
    key,
    markRaw(() => h('span', title.value)),
  )
  try {
    await vi.waitFor(() => expect(element.textContent).toBe('Chapter one'))
    title.value = 'Chapter two'
    await nextTick()
    expect(element.textContent).toBe('Chapter two')
    unregister()
    await nextTick()
    expect(element.textContent).toBe('')
  } finally {
    unregister()
    app.unmount()
  }
})
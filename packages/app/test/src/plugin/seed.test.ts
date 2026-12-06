import { environmentKey } from '@delta-comic/ui'
import * as components from '@delta-comic/ui/components'
import { Context } from 'cordis'
import { expect, it, vi } from 'vite-plus/test'
import { createApp, h, nextTick, ref } from 'vue'

import { hostSeed } from '../../../src/plugin/seed'
import { EnvironmentService, UiService } from '../../../src/plugin/services'

it('shares every Dc component with plugins under its source name', () => {
  const sources = import.meta.glob('../../../../ui/src/**/{Dc*.vue,Dc*/index.vue}')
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
  const host = new Context()
  await host.use(ctx => {
    new EnvironmentService(ctx)
    new UiService(ctx, () => 'plugin-test', {})
  })
  app.provide(environmentKey, host.environments)
  app.mount(element)
  const plugin = host.use({
    inject: ['ui'],
    apply(ctx) {
      ctx.ui.registerEnvironment(key, () => h('span', title.value))
    },
  })
  try {
    await vi.waitFor(() => expect(element.textContent).toBe('Chapter one'))
    title.value = 'Chapter two'
    await nextTick()
    expect(element.textContent).toBe('Chapter two')
    await plugin.dispose()
    await nextTick()
    expect(element.textContent).toBe('')
  } finally {
    app.unmount()
    await host.fiber.dispose()
  }
})
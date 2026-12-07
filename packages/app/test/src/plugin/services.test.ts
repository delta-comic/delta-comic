import { UniResource, UniUser } from '@delta-comic/platform/model'
import { Context } from 'cordis'
import { expect, it, vi } from 'vite-plus/test'

import { ContentService, RemoteService, UiService, UserService } from '../../../src/plugin/services'

class Account extends UniUser {
  customUser = {}
}

async function mount(url: string) {
  const ctx = new Context()
  const owner = () => 'reader'
  new ContentService(ctx, owner)
  new RemoteService(ctx, owner)
  new UserService(ctx, owner)
  new UiService(ctx, owner, {})
  const handler = vi.fn()
  const fiber = ctx.use({
    inject: ['content', 'remote', 'user', 'ui'],
    async apply(plugin) {
      plugin.content.register({ models: [{ name: 'comic', Layout: { name: url } }] })
      plugin.user.registerAccount(new Account({ $$plugin: 'reader', id: 'user', name: url }))
      plugin.ui.registerCommand('open', handler)
      plugin.ui.registerNavItem({ path: '/open', title: url })
      await plugin.remote.register([
        {
          type: 'resource',
          name: 'images',
          test: async () => {},
          remotes: [{ name: 'mirror', url }],
          processors: [{ name: 'cover', call: async path => [path + '.jpg', false] }],
        },
      ])
    },
  })
  await fiber.await()
  return { ctx, fiber, handler }
}

it('owns model, account, command, navigation and endpoint registrations per Cordis scope', async () => {
  const first = await mount('https://first.test')
  const second = await mount('https://second.test')
  const resource = UniResource.create({
    $$plugin: 'reader',
    type: 'images',
    pathname: '1',
    processSteps: ['cover'],
  })
  try {
    expect(first.ctx.content.model('reader:comic')?.Layout).toEqual({ name: 'https://first.test' })
    expect(second.ctx.content.model(['reader', 'comic'])?.Layout).toEqual({
      name: 'https://second.test',
    })
    expect(await resource.getUrl(first.ctx.remote)).toBe('https://first.test/1.jpg')
    expect(await resource.getUrl(second.ctx.remote)).toBe('https://second.test/1.jpg')
    await first.fiber.dispose()
    expect(first.ctx.content.model('reader:comic')).toBeUndefined()
    expect(first.ctx.user.accounts.size).toBe(0)
    expect(first.ctx.ui.navigation).toHaveLength(0)
    expect(first.ctx.remote.groups.size).toBe(0)
    expect(first.ctx.remote.processor('reader', 'cover')).toBeUndefined()
    await expect(first.ctx.ui.invokeCommand('open')).rejects.toThrow()
    expect(second.ctx.user.accounts.get('reader')?.name).toBe('https://second.test')
    expect(second.ctx.ui.navigation[0]?.item.path).toBe('/plugins/reader/open')
    await second.ctx.ui.invokeCommand('open')
    expect(second.handler).toHaveBeenCalledOnce()
  } finally {
    await Promise.all([first.ctx.fiber.dispose(), second.ctx.fiber.dispose()])
  }
})
import { PageWebviewAuth } from '@delta-comic/platform/utils'
import { createForm } from '@delta-comic/ui'
import { NSelect } from 'naive-ui'
import { h, ref } from 'vue'

import { translateText } from '@/i18n/index'
import { localizeForm } from '@/i18n/pluginText'
import { pluginStore } from '@/plugin'
import type { PluginAuthGateway, User } from '@/plugin'
import { pluginContext } from '@/plugin/context'

import { createPluginAuthGateway as createCorePluginAuthGateway, raceAbort } from './gatewayCore'

const chooseSelection = async (
  plugin: string,
  selections: readonly User.Selection[],
  signal: AbortSignal,
  confirmText: () => string,
) => {
  const first = selections[0]
  if (!first) throw new Error(`plugin "${plugin}" did not provide an authentication method`)
  const value = ref(first.id)
  const result = Promise.withResolvers<string>()
  const dialog = pluginContext.feedback.dialog.create({
    closable: false,
    content: () =>
      h(NSelect, {
        'options': selections.map(selection => ({
          label: translateText(selection.name),
          value: selection.id,
        })),
        'value': value.value,
        'onUpdate:value': next => (value.value = next),
      }),
    maskClosable: false,
    onPositiveClick: () => result.resolve(value.value),
    positiveText: confirmText(),
    title: pluginStore.displayName(plugin),
  })
  try {
    return await raceAbort(result.promise, signal)
  } finally {
    dialog.destroy()
  }
}

const createAuthMethod = (plugin: string, signal: AbortSignal): User.Method => ({
  async form(form) {
    signal.throwIfAborted()
    const instance = createForm(localizeForm(form), pluginContext.translateUi)
    const dialog = pluginContext.feedback.dialog.create({
      closable: false,
      content: () => instance.comp,
      maskClosable: false,
      title: pluginStore.displayName(plugin),
    })
    try {
      return await raceAbort(instance.data, signal)
    } finally {
      dialog.destroy()
    }
  },
  async website<T>(url: string, injectCode: User.InjectCode) {
    signal.throwIfAborted()
    const page = new PageWebviewAuth<T>(url, injectCode, { title: pluginStore.displayName(plugin) })
    try {
      return await raceAbort(page.mount(), signal)
    } finally {
      await page.unmount()
    }
  },
})

export const createPluginAuthGateway = (confirmText: () => string): PluginAuthGateway =>
  createCorePluginAuthGateway(
    (plugin, selections, signal) => chooseSelection(plugin, selections, signal, confirmText),
    createAuthMethod,
  )
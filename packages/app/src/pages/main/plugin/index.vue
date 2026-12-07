<script setup lang="ts">
import { logger } from '@delta-comic/platform/logger'
import { type MenuOption, NIcon, NMenu, NButton } from 'naive-ui'
import { computed, h, shallowRef } from 'vue'
import type { Component } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter, RouterView } from 'vue-router'

import { Icons } from '@/components/icons'
import { loadEnabledPlugins, pluginSafeMode } from '@/plugin'
import { pluginContext } from '@/plugin/context'

const pluginPageLogger = logger.scoped('app:plugin-page')
const router = useRouter()
const { t } = useI18n()
const handlePluginNavigation = (value: string) =>
  router.force.replace({ path: `/main/plugin/${value}` })

const icon = (icon: Component) => () => h(NIcon, null, { default: () => h(icon) })
const menuOptions = computed<MenuOption[]>(() => [
  {
    label: t('plugin.menu.manage'),
    key: 'list',
    icon: icon(Icons.material.AutoAwesomeMosaicOutlined),
  },
  {
    label: t('plugin.menu.install'),
    key: 'download',
    icon: icon(Icons.material.FileDownloadOutlined),
  },
  { label: t('plugin.menu.market'), key: 'shop', icon: icon(Icons.material.ShoppingBagOutlined) },
  { label: t('plugin.menu.config'), key: 'config', icon: icon(Icons.antd.SettingOutlined) },
])

const reloading = shallowRef(false)
const reloadPlugins = async () => {
  if (reloading.value) return
  reloading.value = true
  pluginPageLogger.info('plugin reload started')
  try {
    await loadEnabledPlugins()
    pluginPageLogger.info('plugin reload completed')
    pluginContext.feedback.message.success(t('plugin.reload.success'))
  } catch (error) {
    pluginPageLogger.error('plugin reload failed', error)
    pluginContext.feedback.message.error(error instanceof Error ? error.message : String(error))
  } finally {
    reloading.value = false
  }
}
</script>

<template>
  <div class="w-full bg-(--dc-surface) pt-safe"></div>
  <div
    class="dc-hairline-bottom flex min-h-13 items-center bg-dc-surface [&_.n-menu-item-content-header]:max-[640px]:text-[0]!"
  >
    <NMenu
      class="min-w-0 flex-1"
      :value="$route.path.split('/').at(-1)!"
      @update:value="handlePluginNavigation"
      mode="horizontal"
      :options="menuOptions"
      responsive
    />
    <NButton
      class="mr-2 max-[640px]:px-2.5!"
      secondary
      type="primary"
      :loading="reloading"
      :disabled="pluginSafeMode"
      @click="reloadPlugins"
    >
      {{ t('plugin.reload.action') }}
    </NButton>
  </div>
  <div class="h-[calc(100%-var(--safe-area-inset-top)-52px)] w-full">
    <RouterView />
  </div>
</template>
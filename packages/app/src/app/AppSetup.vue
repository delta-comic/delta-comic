<script setup lang="ts">
import { useDialog, useMessage } from 'naive-ui'
import { onMounted, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'

import { appLogger } from '@/logger'
import { configurePluginHost, loadEnabledPlugins } from '@/plugin'
import { pluginContext } from '@/plugin/context'

import App from './App.vue'
import UpdateChecker from './UpdateChecker.vue'

const { t } = useI18n()
const releaseFeedback = pluginContext.provide('feedback', {
  message: useMessage(),
  dialog: useDialog(),
})
onUnmounted(releaseFeedback)
configurePluginHost({
  auth: {
    async authenticate(plugin, auth, signal) {
      const { createPluginAuthGateway } = await import('@/features/pluginAuth/gateway')
      return createPluginAuthGateway(() => t('common.actions.confirm')).authenticate(
        plugin,
        auth,
        signal,
      )
    },
  },
})

onMounted(() => {
  void loadEnabledPlugins().catch(error => {
    appLogger.scoped('plugin').error('plugin loading failed', error)
    pluginContext.feedback.message.error(t('plugin.list.safeMode'))
  })
})
</script>

<template>
  <Suspense><App /></Suspense>
  <UpdateChecker />
</template>
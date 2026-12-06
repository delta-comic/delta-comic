<script setup lang="ts">
import { useDialog, useLoadingBar, useMessage } from 'naive-ui'
import { onMounted } from 'vue'
import { useI18n } from 'vue-i18n'

import { appLogger } from '@/logger'
import { configurePluginHost, loadEnabledPlugins } from '@/plugin'

import App from './App.vue'
import UpdateChecker from './UpdateChecker.vue'

const { t } = useI18n()
window.$message = useMessage()
window.$loading = useLoadingBar()
window.$dialog = useDialog()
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
    window.$message.error(t('plugin.list.safeMode'))
  })
})
</script>

<template>
  <Suspense><App /></Suspense>
  <UpdateChecker />
</template>
<script setup lang="ts">
import { NPageHeader } from 'naive-ui'
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { translateText } from '@/i18n/index'
import { usePluginStore } from '@/plugin'

const $router = useRouter()
const $route = useRoute<'/user/action/[plugin]/[id]'>()
const plugin = computed(() => $route.params.plugin.toString())
const id = computed(() => $route.params.id.toString())
const pluginStore = usePluginStore()
const item = computed(() =>
  pluginStore.user
    .get(plugin.value)
    ?.userActionPages?.flatMap(page => page.items)
    .find(action => action.id === id.value),
)
</script>

<template>
  <div
    class="box-content flex h-(--dc-page-header-height) items-center bg-(--dc-surface) px-4 pt-safe"
  >
    <NPageHeader
      class="w-full"
      :title="item ? translateText(item.name) : pluginStore.displayName(plugin)"
      @back="$router.back()"
    />
  </div>
  <div class="h-[calc(100%-var(--dc-page-header-height)-var(--safe-area-inset-top))]! w-full">
    <component v-if="item?.type == 'button'" :is="item.page" />
  </div>
</template>
<script setup lang="ts">
import { contentKey } from '@delta-comic/platform/model'
import { NSelect, NDrawer } from 'naive-ui'
import { useI18n } from 'vue-i18n'

import { translateText } from '@/i18n/index'
import { usePluginStore } from '@/plugin'
import { pluginContext } from '@/plugin/context'

const show = defineModel<boolean>('show', { required: true })
const $emit = defineEmits<{ change: [] }>()
const { t } = useI18n()
const pluginStore = usePluginStore()
</script>

<template>
  <NDrawer v-model:show="show" placement="bottom">
    <div class="min-h-60 w-full px-2">
      <div class="mb-2 pt-3 pl-5 text-2xl">{{ t('source.changeTitle') }}</div>
      <div
        v-for="[plugin, value] in Object.entries(
          Object.groupBy(
            Array.from(pluginContext.remote.groups.entries()).map(([key, forks]) => {
              const [plugin, id] = contentKey.toJSON(key)
              return { plugin, id, ...forks }
            }),
            v => v.plugin,
          ),
        )"
        :key="plugin"
      >
        <div class="text-lg text-(--p-color)">{{ pluginStore.displayName(plugin) }}</div>
        <div v-for="v in value!" :key="v.id">
          <div class="-mt-1 pl-1 text-[14px]">{{ translateText(v.name) }}</div>
          <NSelect
            :options="
              v.endpoints.map(endpoint => ({
                value: endpoint.url,
                label: translateText(endpoint.name),
              }))
            "
            :value="v.selected"
            @update:value="
              url => {
                pluginContext.remote.select(plugin, v.id, url)
                $emit('change')
              }
            "
          />
        </div>
      </div>
    </div>
  </NDrawer>
</template>
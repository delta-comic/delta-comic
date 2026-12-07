<script setup lang="ts">
import { NGi, NGrid, NIcon, NStatistic } from 'naive-ui'
import { toRef } from 'vue'
import { useRouter } from 'vue-router'

import { translateText } from '@/i18n/index'
import { usePluginStore, type User } from '@/plugin'

defineProps<{ card: User.UserActionPage; pluginId: string; color?: string }>()
const pluginStore = usePluginStore()
const router = useRouter()
</script>

<template>
  <div class="flex min-h-20 w-full flex-col">
    <div class="w-full pl-4 text-lg font-semibold">
      {{ card.title }}
      <span class="text-[16px] text-(--dc-text-tertiary) italic"
        >#{{ pluginStore.displayName(pluginId) }}</span
      >
    </div>
    <NGrid class="w-full" :cols="4" :y-gap="10">
      <template v-for="item of card.items" :key="item.id">
        <NGi v-if="item.type == 'button'" span="1">
          <button
            class="flex dc-interactive flex-col items-center justify-center"
            @click="
              router.force.push({
                name: '/user/action/[plugin]/[id]',
                params: { plugin: pluginId, id: item.id },
              })
            "
          >
            <NIcon size="2rem" :color="color || 'var(--bili-blue)'">
              <component :is="item.icon" />
            </NIcon>
            <span class="mt-1 text-(--dc-text)">{{ translateText(item.name) }}</span>
          </button>
        </NGi>
        <NGi
          class="flex dc-interactive flex-col items-center justify-center"
          v-else-if="item.type == 'statistic'"
          span="1"
        >
          <NStatistic :label="translateText(item.name)" :value="toRef(item.value).value">
            <template #prefix>
              <NIcon size="2rem" :color="color || 'var(--bili-blue)'" v-if="item.icon">
                <component :is="item.icon" />
              </NIcon>
            </template>
          </NStatistic>
        </NGi>
      </template>
    </NGrid>
  </div>
</template>
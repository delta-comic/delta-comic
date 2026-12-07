<script setup lang="ts">
import { isEmpty } from 'es-toolkit/compat'
import { NScrollbar, NIcon } from 'naive-ui'
import { computed } from 'vue'
import { useRouter } from 'vue-router'

import HotMainListBlock from '@/components/home/HotMainListBlock.vue'
import { Icons } from '@/components/icons'
import { translateText } from '@/i18n/index'
import { pluginContext, usePluginStore } from '@/plugin'

const $router = useRouter()
const pluginStore = usePluginStore()
const leaderboards = computed(() =>
  [...pluginStore.content].flatMap(([plugin, content]) =>
    (content.promotes?.hotPageContent?.levelboard ?? []).map(value => ({ plugin, value })),
  ),
)
const hotList = computed(() =>
  [...pluginStore.content].flatMap(([plugin, content]) =>
    (content.promotes?.hotPageContent?.categories ?? []).map(category => ({
      block: {
        ...category,
        onClick: () => pluginContext.emit('content/hot-category', plugin, category),
      },
      plugin,
    })),
  ),
)
const topButtons = computed(() => {
  const buttons = [...pluginStore.content].flatMap(([plugin, content]) =>
    (content.promotes?.hotPageContent?.topButton ?? []).map(button => ({
      ...button,
      id: JSON.stringify([plugin, button.id]),
      onClick: () => pluginContext.emit('content/hot-button', plugin, button),
    })),
  )
  if (!isEmpty(leaderboards.value)) {
    buttons.unshift({
      bgColor: '#ff9212',
      id: 'ranking',
      name: 'home.ranking',
      icon: Icons.other.HotLevel,
      onClick() {
        void $router.force.push({
          name: '/hot/[plugin]',
          params: { plugin: leaderboards.value[0].plugin },
        })
      },
    })
  }
  return buttons
})
</script>

<template>
  <NScrollbar class="size-full">
    <div
      class="dc-scrollbar-hidden flex h-fit w-full gap-8 overflow-x-auto overflow-y-hidden bg-(--dc-surface) px-4 py-1"
    >
      <div
        class="flex h-full w-fit flex-col items-center justify-around"
        v-for="btn of topButtons"
        :key="btn.id"
      >
        <button
          type="button"
          class="flex size-12 dc-interactive items-center justify-center rounded-full"
          :aria-label="translateText(btn.name)"
          :style="{ backgroundColor: btn.bgColor }"
          @click="btn.onClick?.()"
        >
          <NIcon color="white" size="calc(var(--spacing) * 6.5)">
            <component :is="btn.icon" />
          </NIcon>
        </button>
        <div class="text-[13px]!">{{ translateText(btn.name) }}</div>
      </div>
    </div>
    <HotMainListBlock
      v-for="entry of hotList"
      :key="JSON.stringify([entry.plugin, entry.block.id])"
      v-bind="entry"
    >
      <template #arrow><Icons.material.ArrowForwardIosRound /></template>
    </HotMainListBlock>
  </NScrollbar>
</template>
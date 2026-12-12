<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { useRoute } from 'vue-router'

import AppNavigation from '@/components/navigation/AppNavigation.vue'

import ForkSelect from './ForkSelect.vue'
const isDesktop = __DC_APP_TARGET__ === 'desktop'
const route = useRoute()
const isStandalonePage = computed(() => route.name === '/main/search')
const activeNavigation = computed(() => {
  if (route.path.startsWith('/plugins/')) return route.path
  switch (route.name) {
    case '/main/home':
    case '/main/home/[id]':
    case '/main/home/hot':
    case '/main/home/random':
      return 'home'
    case '/main/subscribe':
      return 'subscribe'
    case '/main/plugin':
    case '/main/plugin/config':
    case '/main/plugin/download':
    case '/main/plugin/list':
    case '/main/plugin/shop':
      return 'plugin'
    case '/main/user':
      return 'user'
  }
  return 'home'
})

const showForkSelect = shallowRef(false)
</script>

<template>
  <div
    class="size-full overflow-hidden"
    :class="{
      'grid': isDesktop,
      'grid-cols-1': isDesktop && isStandalonePage,
      'grid-cols-[88px_minmax(0,1fr)]': isDesktop && !isStandalonePage,
    }"
  >
    <AppNavigation
      v-if="!isStandalonePage"
      :active="activeNavigation"
      @create="showForkSelect = true"
    />
    <main
      class="overflow-hidden"
      :class="
        isDesktop
          ? 'h-full min-w-0 bg-dc-page *:mx-auto *:max-w-[1600px]'
          : isStandalonePage
            ? 'h-full'
            : 'h-[calc(100%-var(--dc-navigation-height)-var(--safe-area-inset-bottom))]'
      "
    >
      <slot />
    </main>
  </div>
  <ForkSelect v-model:show="showForkSelect" />
</template>
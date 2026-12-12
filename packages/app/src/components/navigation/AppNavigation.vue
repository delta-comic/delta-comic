<script setup lang="ts">
import { DcImage } from '@delta-comic/ui'
import { NIcon } from 'naive-ui'
import { useI18n } from 'vue-i18n'

import userIcon from '@/assets/images/userIcon.webp'
import { Icons } from '@/components/icons'
import { useAppStore } from '@/stores/app'

import AppNavigationItem from './AppNavigationItem.vue'
import { useNavigationItems } from './useNavigationItems'

defineProps<{ active: string }>()
defineEmits<{ create: [] }>()
const { t } = useI18n()

const items = useNavigationItems()

const isDesktop = __DC_APP_TARGET__ === 'desktop'
const app = isDesktop ? useAppStore() : undefined
</script>

<template>
  <nav
    class="app-navigation"
    :class="
      isDesktop
        ? 'grid h-full w-22 grid-cols-1 grid-rows-[64px_repeat(2,64px)_72px_repeat(2,64px)_1fr] items-center gap-1 border-r border-dc-border bg-dc-surface px-2.5 py-3'
        : 'fixed inset-x-0 bottom-0 z-100 grid h-[calc(var(--dc-navigation-height)+var(--safe-area-inset-bottom))] grid-cols-5 items-center border-t border-dc-border bg-[color-mix(in_srgb,var(--dc-surface)_94%,transparent)] p-[5px_max(8px,var(--safe-area-inset-right))_var(--safe-area-inset-bottom)_max(8px,var(--safe-area-inset-left))] [box-shadow:0_-8px_30px_rgb(0_0_0/8%)] [backdrop-filter:blur(22px)_saturate(140%)]'
    "
    :aria-label="t('navigation.aria.main')"
  >
    <div v-if="app" class="mx-auto flex size-10.25 justify-center">
      <DcImage :src="app.activatedUser?.avatar ?? userIcon" :fallback="userIcon" round />
    </div>
    <AppNavigationItem
      v-for="item in items"
      :key="item.key"
      :active="active === item.key || active === item.to || active.startsWith(`${item.to}/`)"
      :icon="item.icon"
      :label="item.label"
      :to="item.to"
      :class="item.className"
    />
    <button
      class="app-navigation__create"
      :class="
        isDesktop
          ? 'col-start-1 row-start-4 m-auto grid size-13 cursor-pointer place-items-center rounded-[18px] border-0 bg-dc-primary p-0 text-white hover:brightness-110 active:scale-95'
          : 'col-start-3 row-start-1 mx-auto -mt-2.5 grid size-14.5 cursor-pointer place-items-center rounded-[21px] border-0 bg-[linear-gradient(145deg,color-mix(in_srgb,var(--p-color)_84%,white),var(--p-color))] p-0 text-white [box-shadow:0_10px_24px_color-mix(in_srgb,var(--p-color)_32%,transparent),inset_0_1px_0_rgb(255_255_255/28%)] [transition:transform_160ms_ease,filter_160ms_ease] hover:brightness-[1.04] focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-dc-primary active:scale-[0.94]'
      "
      type="button"
      :aria-label="t('navigation.aria.createFork')"
      @click="$emit('create')"
    >
      <NIcon size="36"><Icons.material.PlusFilled /></NIcon>
    </button>
  </nav>
</template>
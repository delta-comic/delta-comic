<script setup lang="ts">
import { DcImage } from '@delta-comic/ui'
import { NIcon } from 'naive-ui'
import { useI18n } from 'vue-i18n'

import userIcon from '@/assets/images/userIcon.webp'
import { Icons } from '@/components/icons'
import { useAppStore } from '@/stores/app'

import AppNavigationItem from './AppNavigationItem'
import { useNavigationItems } from './useNavigationItems'

defineProps<{ active: string }>()
defineEmits<{ create: [] }>()
const { t } = useI18n()

const items = useNavigationItems()

const app = useAppStore()
</script>

<template>
  <nav
    class="app-navigation grid h-full w-22 grid-cols-1 grid-rows-[64px_repeat(2,64px)_72px_repeat(2,64px)_1fr] items-center gap-1 border-r border-dc-border bg-dc-surface px-2.5 py-3"
    :aria-label="t('navigation.aria.main')"
  >
    <div class="mx-auto flex size-10.25 justify-center">
      <DcImage :src="app.activatedUser?.avatar ?? userIcon" :fallback="userIcon" round class="" />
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
      class="app-navigation__create col-start-1 row-start-4 m-auto grid size-13 cursor-pointer place-items-center rounded-[18px] border-0 bg-dc-primary p-0 text-white hover:brightness-110 active:scale-95"
      type="button"
      :aria-label="t('navigation.aria.createFork')"
      @click="$emit('create')"
    >
      <NIcon size="36"><Icons.material.PlusFilled /></NIcon>
    </button>
  </nav>
</template>
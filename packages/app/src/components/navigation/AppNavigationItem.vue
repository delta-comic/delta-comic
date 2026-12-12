<script setup lang="ts">
import { NIcon } from 'naive-ui'
import type { Component } from 'vue'
import { RouterLink } from 'vue-router'

const isDesktop = __DC_APP_TARGET__ === 'desktop'
defineProps<{ active: boolean; icon?: Component; label: string; to: string }>()
</script>

<template>
  <RouterLink
    :aria-current="active ? 'page' : undefined"
    :to
    class="app-navigation-item flex min-w-0 flex-col items-center justify-center gap-1 text-dc-text-tertiary no-underline"
    :class="[
      isDesktop
        ? 'h-15 rounded-2xl hover:bg-dc-page'
        : 'row-start-1 h-full [transition:color_160ms_ease,transform_160ms_ease] hover:text-dc-primary active:scale-[0.94]',
      active &&
        (isDesktop
          ? 'bg-[color-mix(in_srgb,var(--p-color)_10%,transparent)] text-dc-primary!'
          : 'text-dc-primary'),
    ]"
  >
    <NIcon
      class="shrink-0"
      size="26"
      :class="{
        'transition-transform duration-160': !isDesktop,
        '-translate-y-px scale-[1.06]': !isDesktop && active,
      }"
    >
      <component v-if="icon" :is="icon" />
    </NIcon>
    <span class="max-w-full dc-ellipsis text-xs leading-none">{{ label }}</span>
  </RouterLink>
</template>
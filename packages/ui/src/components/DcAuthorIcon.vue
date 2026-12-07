<script setup lang="ts">
import {
  UniImage,
  type UniImageRaw,
  modelViewKey,
  type UniResourceRaw,
} from '@delta-comic/platform/model'
import { isString } from 'es-toolkit'
import { computed, inject } from 'vue'

import DcImagedIcon from './DcImagedIcon.vue'

const $props = defineProps<{
  author: { $$plugin: string; icon: string | UniResourceRaw | UniImageRaw }
  sizeSpacing: number
}>()
const services = inject(modelViewKey)!
const icon = computed(() =>
  isString($props.author.icon)
    ? services.authorIcon($props.author.$$plugin, $props.author.icon)!
    : UniImage.create($props.author.icon),
)
</script>

<template>
  <DcImagedIcon :icon :sizeSpacing />
</template>
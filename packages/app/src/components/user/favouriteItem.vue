<script setup lang="ts">
import { type UniEp, type UniItemRaw } from '@delta-comic/platform/model'
import { NIcon } from 'naive-ui'
import { computed } from 'vue'

import { Icons } from '@/components/icons'
import { pluginContext } from '@/plugin/context'
const $props = defineProps<{ item: UniItemRaw; ep: UniEp['id'] }>()

const item = computed(() => pluginContext.content.createItem($props.item))
</script>

<template>
  <component :is="pluginContext.content.model(item.contentType)?.ItemCard" :item>
    <div class="flex flex-nowrap items-center dc-ellipsis *:text-nowrap">
      <NIcon color="var(--dc-text-secondary)" size="14px">
        <Icons.antd.UserOutlined />
      </NIcon>
      <span v-for="author of item.author" class="mr-2 dc-interactive">{{ author.label }}</span>
    </div>
  </component>
</template>
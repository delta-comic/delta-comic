<script setup lang="ts">
import type { ItemStoreDB } from '@delta-comic/platform/db'
import { DcVar } from '@delta-comic/ui'
import dayjs from 'dayjs'
import { NIcon } from 'naive-ui'
import { computed, type Component } from 'vue'

import { Icons } from '@/components/icons'
import { pluginContext } from '@/plugin/context'
import { createDateString } from '@/utils/date'
const $props = defineProps<{
  item: ItemStoreDB.StoredItem & { timestamp: number }
  timestampIcon: Component
}>()

const instance = computed(() => pluginContext.content.createItem($props.item.item))
</script>

<template>
  <DcVar v-if="item" :value="item?.item" v-slot="{ value }">
    <component :item="instance" :is="pluginContext.content.model(instance.contentType)?.ItemCard">
      <div class="flex flex-nowrap items-center dc-ellipsis *:text-nowrap">
        <NIcon color="var(--dc-text-secondary)" size="14px">
          <Icons.antd.UserOutlined />
        </NIcon>
        <span v-for="author of value.author" class="mr-2 dc-interactive">{{ author.label }}</span>
      </div>
      <div class="flex flex-nowrap items-center dc-ellipsis *:text-nowrap">
        <NIcon color="var(--dc-text-secondary)" size="14px">
          <component :is="timestampIcon" />
        </NIcon>
        <span class="mr-2 dc-interactive">{{ createDateString(dayjs(item.timestamp)) }}</span>
      </div>
    </component>
  </DcVar>
</template>
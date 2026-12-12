<script setup lang="ts">
import { SubscribeDB } from '@delta-comic/platform/db'
import { DcWaterfall } from '@delta-comic/ui'
import { useInfiniteQuery } from '@pinia/colada'
import { computed } from 'vue'

import { usePluginStore } from '@/plugin'

import Card from './subCard.vue'

const $props = defineProps<{ source: SubscribeDB.Item }>()
const $emit = defineEmits<{ unsubscribe: [] }>()

const pluginStore = usePluginStore()
const subscribe = computed(() => {
  const [plugin] = SubscribeDB.key.toJSON($props.source.key)
  if ($props.source.type == 'author') {
    const sub = pluginStore.share.get(plugin)?.subscribe
    if (!sub) throw new Error(`Can not find subscribe model for plugin: ${plugin}`)
    return sub
  }
  throw new Error('not impl')
})
const source = useInfiniteQuery({
  query: async ({ pageParam, signal }) =>
    subscribe.value.fetchAuthorContent.query({ author: $props.source.author! }, pageParam, signal),
  key: () => ['author-content', $props.source.plugin, $props.source.key],
  initialPageParam: subscribe.value.fetchAuthorContent.initPage,
  getNextPageParam: lastPage => lastPage.nextPage ?? null,
})
</script>

<template>
  <DcWaterfall
    :source="{ type: 'stream', value: source }"
    :padding="0"
    :col="1"
    :gap="4"
    v-slot="{ item }"
  >
    <Card :item @unsubscribe="$emit('unsubscribe')" />
  </DcWaterfall>
</template>
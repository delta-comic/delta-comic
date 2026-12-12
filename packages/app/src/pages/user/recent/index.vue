<script setup lang="ts">
import { RecentDB, useNativeStore } from '@delta-comic/platform/db'
import { DcState } from '@delta-comic/ui'
import { useI18n } from 'vue-i18n'

import { Icons } from '@/components/icons'
import ReadingActivityList from '@/components/user/ReadingActivityList.vue'
import { pluginId } from '@/symbol'

const { state: recentState } = RecentDB.useQuery(
  db =>
    db
      .innerJoin('itemStore', 'recentView.itemKey', 'itemStore.key')
      .selectAll()
      .orderBy('recentView.timestamp', 'desc')
      .execute(),
  ['list'],
  () => [],
)
const { remove } = RecentDB.useRemove()
const filters = useNativeStore(pluginId, 'recentView.filter', new Array<string>())
const { t } = useI18n()
</script>

<template>
  <DcState :state="recentState" v-slot="{ data }" class="size-fit" contentClass="size-fit">
    <ReadingActivityList
      :items="data"
      :title="t('recent.title')"
      :confirm-remove="t('recent.confirmRemove')"
      :timestamp-icon="Icons.material.TimerRound"
      :remove="items => remove({ items })"
      v-model:filters="filters"
    />
  </DcState>
</template>
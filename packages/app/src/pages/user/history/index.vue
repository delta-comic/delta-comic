<script setup lang="ts">
import { HistoryDB, useNativeStore } from '@delta-comic/platform/db'
import { DcState, DcCellGroup, DcCell } from '@delta-comic/ui'
import { NIcon, NButton, NDrawer, NSwitch } from 'naive-ui'
import { shallowRef } from 'vue'
import { useI18n } from 'vue-i18n'

import { Icons } from '@/components/icons'
import ReadingActivityList from '@/components/user/ReadingActivityList.vue'
import { Core, useConfig } from '@/plugin'
import { pluginId } from '@/symbol'

const { state: historiesState } = HistoryDB.useQuery(
  db =>
    db
      .innerJoin('itemStore', 'history.itemKey', 'itemStore.key')
      .selectAll()
      .orderBy('history.timestamp', 'desc')
      .execute(),
  ['list'],
  () => [],
)
const { remove } = HistoryDB.useRemove()
const filters = useNativeStore(pluginId, 'history.filter', new Array<string>())
const config = useConfig().load(Core.cfg)
const showConfig = shallowRef(false)
const { t } = useI18n()
</script>

<template>
  <DcState :state="historiesState" v-slot="{ data }" class="size-fit" contentClass="size-fit">
    <ReadingActivityList
      :items="data"
      :title="t('history.title')"
      :confirm-remove="t('history.confirmDelete')"
      :timestamp-icon="Icons.material.PhoneAndroidOutlined"
      :remove="keys => remove({ keys })"
      v-model:filters="filters"
    >
      <template #actions>
        <NButton
          class="size-6 rotate-90 dc-interactive"
          @click="showConfig = true"
          color="var(--dc-text-secondary)"
          quaternary
          circle
        >
          <template #icon>
            <NIcon>
              <Icons.material.MoreHorizRound />
            </NIcon>
          </template>
        </NButton>
      </template>
    </ReadingActivityList>
  </DcState>
  <NDrawer v-model:show="showConfig" placement="bottom" class="bg-(--dc-background)!">
    <div class="m-(--dc-content-padding) mt-4 mb-2! w-full font-semibold">
      {{ t('history.settings.title') }}
    </div>
    <DcCellGroup inset class="mb-6!">
      <DcCell
        center
        :title="t('history.settings.tracking')"
        :label="t('history.settings.trackingDescription')"
        @click="config.data.value.recordHistory = !config.data.value.recordHistory"
      >
        <template #right-icon>
          <span @click.stop>
            <NSwitch size="large" v-model:value="config.data.value.recordHistory" />
          </span>
        </template>
      </DcCell>
    </DcCellGroup>
  </NDrawer>
</template>
<script setup lang="ts">
import type { DownloadTask } from '@delta-comic/platform/downloader'
import { useVirtualList } from '@vueuse/core'
import { NEmpty, NProgress, NTag } from 'naive-ui'
import { computed, toRef } from 'vue'
import { useI18n } from 'vue-i18n'

import DownloadTaskActions from '@/components/download/DownloadTaskActions.vue'
import DownloadTaskInfo from '@/components/download/DownloadTaskInfo.vue'
import {
  formatBytes,
  taskDisplayName,
  taskProgress,
  taskProgressIsIndeterminate,
} from '@/features/downloads/format'
import type { DownloadActions } from '@/features/downloads/useDownloadManager'

import DownloadTaskCard from './DownloadTaskCard.vue'

const isDesktop = __DC_APP_TARGET__ === 'desktop'
const props = defineProps<{ actions: DownloadActions; disabled?: boolean; tasks: DownloadTask[] }>()
const { t } = useI18n()
const source = toRef(props, 'tasks')
const { containerProps, list, wrapperProps } = useVirtualList(source, {
  itemHeight: isDesktop ? 72 : 168,
  overscan: 6,
})

const empty = computed(() => props.tasks.length === 0)
</script>

<template>
  <div class="flex h-full min-h-0 flex-col">
    <div
      v-if="isDesktop && !empty"
      class="grid h-11 shrink-0 grid-cols-[minmax(12rem,2fr)_7rem_minmax(10rem,1fr)_8rem_12rem] items-center gap-3 border-b border-(--dc-border) bg-(--dc-surface) px-4 text-xs font-medium text-(--dc-text-secondary)"
    >
      <span>{{ t('download.fields.name') }}</span>
      <span>{{ t('download.fields.status') }}</span>
      <span>{{ t('download.fields.progress') }}</span>
      <span>{{ t('download.fields.speed') }}</span>
      <span class="text-right">{{ t('common.actions.actions') }}</span>
    </div>
    <div v-if="empty" class="flex flex-1 items-center justify-center p-8">
      <NEmpty :description="t('download.empty.description')">
        <template #extra>
          <span class="text-sm font-medium text-(--dc-text)">{{ t('download.empty.title') }}</span>
        </template>
      </NEmpty>
    </div>
    <div v-else v-bind="containerProps" class="min-h-0 flex-1 overscroll-contain">
      <div v-bind="wrapperProps">
        <div v-for="{ data: task } in list" :key="task.id">
          <DownloadTaskCard v-if="!isDesktop" :disabled :actions :task />
          <div
            v-else
            class="grid h-18 grid-cols-[minmax(12rem,2fr)_7rem_minmax(10rem,1fr)_8rem_12rem] items-center gap-3 border-b border-(--dc-border) px-4"
          >
            <DownloadTaskInfo :title="taskDisplayName(task)" :path="task.relativePath" />
            <NTag :bordered="false" size="small">
              {{ t(`download.status.${task.status}`) }}
            </NTag>
            <div class="min-w-0">
              <NProgress
                :percentage="taskProgress(task)"
                :processing="taskProgressIsIndeterminate(task)"
                :show-indicator="false"
              />
              <div class="mt-1 truncate text-[11px] text-(--dc-text-secondary)">
                {{ formatBytes(task.downloadedBytes) }} /
                {{ formatBytes(task.totalBytes) }}
              </div>
            </div>
            <span class="text-xs text-(--dc-text-secondary)">
              {{ task.speedBytesPerSecond ? `${formatBytes(task.speedBytesPerSecond)}/s` : '—' }}
            </span>
            <DownloadTaskActions :disabled :actions :task />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
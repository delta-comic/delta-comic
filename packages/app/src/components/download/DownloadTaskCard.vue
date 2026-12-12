<script setup lang="ts">
import type { DownloadTask } from '@delta-comic/platform/downloader'
import { NProgress, NTag } from 'naive-ui'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import DownloadTaskActions from '@/components/download/DownloadTaskActions.vue'
import DownloadTaskInfo from '@/components/download/DownloadTaskInfo.vue'
import {
  formatBytes,
  formatDuration,
  taskDisplayName,
  taskEta,
  taskProgress,
  taskProgressIsIndeterminate,
} from '@/features/downloads/format'
import type { DownloadActions } from '@/features/downloads/useDownloadManager'

const props = defineProps<{ actions: DownloadActions; disabled?: boolean; task: DownloadTask }>()
const { t } = useI18n()

const progress = computed(() => taskProgress(props.task))
const eta = computed(() => formatDuration(taskEta(props.task)))
const statusType = computed(() => {
  if (props.task.status === 'completed') return 'success'
  if (props.task.status === 'failed') return 'error'
  if (props.task.status === 'downloading') return 'info'
  if (['waitingForNetwork', 'waitingForSource'].includes(props.task.status)) return 'warning'
  return 'default'
})
</script>

<template>
  <article
    class="mx-3 my-1.5 flex h-39 flex-col justify-between rounded-xl border border-dc-border bg-dc-surface p-3 shadow-sm"
  >
    <div class="flex min-w-0 items-start justify-between gap-3">
      <DownloadTaskInfo :title="taskDisplayName(task)" :path="task.relativePath" />
      <NTag :bordered="false" :type="statusType" size="small">
        {{ t(`download.status.${task.status}`) }}
      </NTag>
    </div>
    <div>
      <div class="mb-1.5 flex justify-between text-xs text-dc-text-secondary">
        <span>{{ formatBytes(task.downloadedBytes) }} / {{ formatBytes(task.totalBytes) }}</span>
        <span v-if="task.speedBytesPerSecond">{{ formatBytes(task.speedBytesPerSecond) }}/s</span>
        <span v-else>{{ eta ?? t('download.units.unknownTime') }}</span>
      </div>
      <NProgress
        :percentage="progress"
        :processing="taskProgressIsIndeterminate(task)"
        :show-indicator="false"
        :status="task.status === 'failed' ? 'error' : undefined"
      />
    </div>
    <DownloadTaskActions compact :disabled :actions :task />
  </article>
</template>
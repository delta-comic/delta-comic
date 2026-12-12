<script setup lang="ts">
import type { DownloadTask } from '@delta-comic/platform/downloader'
import { NButton, NDropdown, NSpace } from 'naive-ui'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import { activeDownloadStatuses, resumableDownloadStatuses } from '@/features/downloads/format'
import type { DownloadActions } from '@/features/downloads/useDownloadManager'

const props = withDefaults(
  defineProps<{
    compact?: boolean
    actions: DownloadActions
    disabled?: boolean
    task: DownloadTask
  }>(),
  { compact: false, disabled: false },
)
const { t } = useI18n()

const primaryAction = computed(() => {
  const { status } = props.task
  if (activeDownloadStatuses.has(status) || status === 'queued') return 'pause'
  if (resumableDownloadStatuses.has(status) && status !== 'failed') return 'resume'
  if (status === 'failed' || status === 'cancelled') return 'retry'
  return undefined
})
const canCancel = computed(() => !['cancelled', 'completed'].includes(props.task.status))

const menuOptions = computed(() => [
  { key: 'details', label: t('download.actions.details') },
  ...(canCancel.value ? [{ key: 'cancel', label: t('download.actions.cancel') }] : []),
  { key: 'forget', label: t('download.actions.forget') },
  { key: 'deleteFiles', label: t('download.actions.deleteFiles') },
])

function handleMenu(key: string) {
  if (key === 'details' || key === 'cancel' || key === 'forget' || key === 'deleteFiles')
    props.actions[key]?.(props.task)
}
</script>

<template>
  <NSpace :size="6" :wrap="false" justify="end">
    <NButton
      v-if="primaryAction"
      :disabled
      size="small"
      :secondary="primaryAction === 'pause'"
      :type="primaryAction === 'pause' ? 'default' : 'primary'"
      @click="actions[primaryAction](task)"
    >
      {{ t(`download.actions.${primaryAction}`) }}
    </NButton>
    <NDropdown :disabled :options="menuOptions" trigger="click" @select="handleMenu">
      <NButton :aria-label="t('common.actions.more')" :disabled size="small" quaternary>
        {{ compact ? '•••' : t('common.actions.more') }}
      </NButton>
    </NDropdown>
  </NSpace>
</template>
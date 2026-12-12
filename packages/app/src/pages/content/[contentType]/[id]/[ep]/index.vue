<script setup lang="ts">
import { HistoryDB } from '@delta-comic/platform/db'
import { useFullscreen } from '@delta-comic/platform/utils'
import { usePreventBack } from '@delta-comic/ui'
import { NButton, NIcon, useMessage } from 'naive-ui'
import { storeToRefs } from 'pinia'
import { computed, onUnmounted, shallowRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'

import ContentDownloadDialog from '@/components/download/ContentDownloadDialog.vue'
import { Icons } from '@/components/icons'
import { contentPlanToEnqueueInput } from '@/features/downloads/contentPlan'
import type { ContentDownloadRequest } from '@/features/downloads/destination'
import { Core, useConfig } from '@/plugin'
import { pluginContext } from '@/plugin/context'
import { useDownloadsStore } from '@/stores/downloads'

const $route = useRoute<'/content/[contentType]/[id]/[ep]'>()
const page = computed(() =>
  pluginContext.content.openPage(
    $route.params.contentType,
    $route.params.id.toString(),
    $route.params.ep.toString(),
  ),
)

const layout = computed(() => pluginContext.content.model($route.params.contentType)?.Layout)
const downloadProvider = computed(
  () => pluginContext.content.model($route.params.contentType)?.DownloadProvider,
)

const { isFullscreen } = useFullscreen()
usePreventBack(isFullscreen)

// history
const { upsert } = HistoryDB.useUpsert()
const historyConfig = useConfig().load(Core.cfg)
watch(
  [page, () => historyConfig.data.value.recordHistory],
  ([current, enabled], _, cleanup) => {
    if (!current || !enabled) return
    const controller = new AbortController()
    cleanup(() => controller.abort())
    void current
      .fetchDetail(controller.signal)
      .then(item => {
        if (!controller.signal.aborted && historyConfig.data.value.recordHistory) {
          return upsert({ item: item.toJSON() })
        }
      })
      .catch(error => {
        if (!controller.signal.aborted) message.error(String(error))
      })
  },
  { immediate: true },
)

const { t } = useI18n()
const message = useMessage()
const downloads = useDownloadsStore()
const { destinations } = storeToRefs(downloads)
const resolvingDownload = shallowRef(false)
const showDownloadDialog = shallowRef(false)
let downloadController: AbortController | undefined

async function downloadContent(request: ContentDownloadRequest) {
  const provider = downloadProvider.value
  const currentPage = page.value
  if (!currentPage || !provider || resolvingDownload.value) return
  downloadController?.abort()
  const controller = new AbortController()
  downloadController = controller
  resolvingDownload.value = true
  try {
    const plan = await provider.resolve(
      { page: currentPage, selection: request.selection },
      controller.signal,
    )
    controller.signal.throwIfAborted()
    const input = await contentPlanToEnqueueInput(
      plan,
      currentPage,
      request.destinationId,
      provider,
    )
    controller.signal.throwIfAborted()
    await downloads.enqueuePlan(input)
    showDownloadDialog.value = false
    message.success(t('download.messages.added'))
  } catch (error) {
    if (controller.signal.aborted) return
    message.error(
      t('download.errors.actionFailed', {
        error: error instanceof Error ? error.message : String(error),
      }),
    )
  } finally {
    resolvingDownload.value = false
  }
}

onUnmounted(() => downloadController?.abort())
</script>

<template>
  <component :page :is="layout" v-if="page && layout">
    <template #view="{ item }">
      <component :page :is="page.ViewComponent" :union="item" />
    </template>
  </component>
  <NButton
    v-if="page && downloadProvider"
    circle
    class="fixed! right-4 bottom-[calc(var(--safe-area-inset-bottom)+1rem)] z-30 shadow-lg"
    :aria-label="t('download.actions.downloadCurrent')"
    :loading="resolvingDownload"
    size="large"
    type="primary"
    @click="showDownloadDialog = true"
  >
    <template #icon>
      <NIcon><Icons.material.FileDownloadOutlined /></NIcon>
    </template>
  </NButton>
  <ContentDownloadDialog
    v-if="page && downloadProvider"
    v-model:show="showDownloadDialog"
    :destinations
    :disabled="resolvingDownload"
    :page
    @submit="downloadContent"
  />
</template>

<route lang="json">
{ "meta": { "statusBar": "dark", "force": true } }
</route>
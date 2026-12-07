import {
  type ContentRefreshContext,
  type Destination,
  type DownloadCollection,
  type DownloaderCapabilities,
  type DownloaderEventHandlers,
  type DownloaderSettings,
  type DownloadSource,
  type DownloadTask,
  type DownloadTaskDetail,
  type EnqueuePlanInput,
  type EnqueueUrlInput,
  type TaskAttention,
  type TaskRemovedEvent,
  type TaskUpsertEvent,
} from '@delta-comic/platform/downloader'

export type {
  ContentRefreshContext,
  Destination,
  DownloadCollection,
  DownloadSource,
  DownloadTask,
  DownloadTaskDetail,
  DownloaderSettings,
  DownloaderCapabilities,
  EnqueuePlanInput,
  EnqueueUrlInput,
}

export type DownloadTaskUpsertEvent = TaskUpsertEvent
export type DownloadTaskRemovedEvent = TaskRemovedEvent
export type DownloadAttentionEvent = TaskAttention
export type DownloadEventHandlers = DownloaderEventHandlers
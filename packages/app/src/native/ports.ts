import type { DownloadMessageBind } from '@delta-comic/ui'
import type { Router, RouteRecordRaw } from 'vue-router'

import { pluginContext } from '@/plugin/context'

export interface PlatformPort {
  openExternal: (url: string) => Promise<void>
  isNative: () => boolean
  listenResume: (callback: () => void) => Promise<() => void>
}

export interface NavigationPort extends Pick<Router, 'currentRoute' | 'replace'> {
  hasRoute: (name: string) => boolean
  addRoute: (route: RouteRecordRaw) => () => void
  removeRoute: (name: string) => void
}

export interface UiPort {
  warning: (message: string) => void
  createDownloadMessage: <T>(
    title: string,
    bind: (method: DownloadMessageBind) => Promise<T>,
  ) => Promise<T>
}

export interface CoreHost {
  platform: PlatformPort
  navigation: NavigationPort
  ui: UiPort
}

declare module 'cordis' {
  interface Context {
    coreHost: CoreHost
  }
}
export function configureCoreHost(value: CoreHost) {
  pluginContext.provide('coreHost', value)
}
export function getCoreHost(): CoreHost {
  return pluginContext.coreHost
}
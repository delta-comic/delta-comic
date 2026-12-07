import { Context } from 'cordis'

export const pluginContext = new Context()

declare module 'cordis' {
  interface Context {
    http: import('@delta-comic/platform/http').CORSFetch
    feedback: {
      message: ReturnType<typeof import('naive-ui').useMessage>
      dialog: ReturnType<typeof import('naive-ui').useDialog>
    }
    translateUi: import('@delta-comic/ui').UiMessageResolver
    temp: import('@delta-comic/platform/utils').TempStore
    fullscreen: import('vue').ShallowRef<boolean>
  }
}
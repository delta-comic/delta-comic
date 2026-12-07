import type { UniContentType_, UniItem } from '@delta-comic/platform/model'

export interface ClientNavigation {
  routeToContent(
    contentType: UniContentType_,
    id: string,
    ep: string,
    preload?: UniItem,
  ): Promise<unknown>
  routeToSearch(
    input: string,
    source?: [plugin: string, method: string],
    sort?: string,
  ): Promise<unknown>
}

declare module 'cordis' {
  interface Context {
    navigation: ClientNavigation
  }
}
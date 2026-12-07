import type { MaybeRefOrGetter } from 'vue'
import type { _RouterClassic, RouteLocationRaw } from 'vue-router'

export interface DeltaRouterForce {
  push: (to: RouteLocationRaw) => ReturnType<_RouterClassic['push']>
  replace: (to: RouteLocationRaw) => ReturnType<_RouterClassic['replace']>
}

type RouterClassicPublicKey = Extract<keyof _RouterClassic, string>
export type DeltaRouter = Pick<_RouterClassic, RouterClassicPublicKey> & { force: DeltaRouterForce }

declare module 'vue-router' {
  interface TypesConfig {
    Router: DeltaRouter
    $router: DeltaRouter
  }
  interface RouteMeta {
    statusBar?: MaybeRefOrGetter<'dark' | 'light' | 'auto'>
    force?: boolean
  }
  interface RouterClassic {
    force: DeltaRouterForce
  }
}
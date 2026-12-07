import type { Component, InjectionKey } from 'vue'

import type { ResourceResolver } from './resource'

export interface ModelViewServices {
  remote: ResourceResolver
  authorIcon(plugin: string, iconId: string): Component | undefined
}
export const modelViewKey: InjectionKey<ModelViewServices> = Symbol('modelView')
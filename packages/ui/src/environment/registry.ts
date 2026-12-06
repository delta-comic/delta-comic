import type { Component, InjectionKey } from 'vue'

export interface GlobalEnvironments extends Record<string, Component> {}
export type EnvironmentKey = Extract<keyof GlobalEnvironments, string>

export interface EnvironmentRegistration {
  readonly key: EnvironmentKey
  readonly id: symbol
  readonly component: Component
  readonly condition: (args: Record<string, unknown>) => boolean | Promise<boolean>
}

export const environmentKey: InjectionKey<{
  forKey(key: EnvironmentKey): EnvironmentRegistration[]
}> = Symbol('environments')
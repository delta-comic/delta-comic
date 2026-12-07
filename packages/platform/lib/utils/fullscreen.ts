import { inject, type InjectionKey, type ShallowRef } from 'vue'

export const fullscreenKey: InjectionKey<ShallowRef<boolean>> = Symbol('fullscreen')
export const useFullscreen = () => {
  const isFullscreen = inject(fullscreenKey)!
  return {
    isFullscreen,
    entry() {
      isFullscreen.value = true
    },
    exit() {
      isFullscreen.value = false
    },
    toggle() {
      isFullscreen.value = !isFullscreen.value
    },
  }
}
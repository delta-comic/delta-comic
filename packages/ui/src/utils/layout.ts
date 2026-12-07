import { useTemp } from '@delta-comic/platform/utils'
import { tryOnUnmounted } from '@vueuse/core'
import { watch, type Ref } from 'vue'
import { useRouter } from 'vue-router'

/**
 * @description
 * isShow为真时会阻止替换路由返回。
 * 同时还会自动处理force路由
 */
export const usePreventBack = (isShow: Ref<boolean>): (() => void) => {
  const $router = useRouter()
  const preventIndexMap = useTemp().$applyRaw('preventBack', () => new Array<Ref<boolean>>())
  const remove = () => {
    const index = preventIndexMap.indexOf(isShow)
    if (index >= 0) preventIndexMap.splice(index, 1)
  }

  const isLast = () => preventIndexMap.at(-1) === isShow

  const watcher = watch(
    isShow,
    val => {
      if (val) preventIndexMap.push(isShow)
      else remove()
    },
    { immediate: true },
  )

  const stopRouter = $router.beforeEach(to => {
    const isForce = to.query['force'] == 'true'

    if (isForce || (isLast() && isShow.value)) {
      isShow.value = false
      remove()
      return true
    }

    return true
  })

  tryOnUnmounted(() => {
    stopRouter()
    watcher()
    remove()
  })
  return stopRouter
}
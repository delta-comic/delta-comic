<script setup lang="ts" generic="T">
import type { UseInfiniteQueryReturn, UseQueryReturn } from '@pinia/colada'
import { omit } from 'es-toolkit'
import { isEmpty } from 'es-toolkit/compat'
import { AnimatePresence, motion, type VariantType } from 'motion-v'
import { NButton, NEmpty, NIcon, NResult } from 'naive-ui'
import { type StyleValue, computed, useTemplateRef } from 'vue'

import { useUiTranslation } from '../i18n'
import { cn, type StyleProps } from '../utils'

import DcLoading from './DcLoading.vue'
import { ReloadOutlined, WifiTetheringErrorRound } from './icons'

const translateUi = useUiTranslation()
const $props = defineProps<
  {
    hideError?: boolean
    hideEmpty?: boolean
    hideLoading?: boolean
    source:
      | { type: 'query'; query: UseQueryReturn<T, any, any> }
      | { type: 'infinite'; stream: UseInfiniteQueryReturn<T, any, any> }
      | { type: 'raw'; data: T; isLoading: boolean; error?: Error | null; refetch?: () => any }
    classError?: any
    classEmpty?: any
    classLoading?: any
    styleError?: StyleValue
    styleEmpty?: StyleValue
    styleLoading?: any
  } & StyleProps
>()

const source = computed(() =>
  $props.source.type == 'query'
    ? {
        data: $props.source.query.data.value,
        isLoading: $props.source.query.isLoading.value,
        error: $props.source.query.error.value,
        refetch() {
          if ($props.source.type != 'query') return
          return $props.source.query.refetch(false)
        },
      }
    : $props.source.type == 'infinite'
      ? {
          data: $props.source.stream.data.value?.pages.flat(1) as T | undefined,
          isLoading: $props.source.stream.isLoading.value,
          error: $props.source.stream.error.value,
          refetch() {
            if ($props.source.type != 'infinite') return
            return $props.source.stream.refetch(false)
          },
        }
      : omit($props.source, ['type']),
)

type AllVariant =
  | 'isLoadingNoData'
  | 'isErrorNoData'
  | 'isLoadingData'
  | 'isErrorData'
  | 'isEmpty'
  | 'done'
const loadingVariants = computed<Record<AllVariant, VariantType>>(() => ({
  isLoadingNoData: {
    opacity: 1,
    translateY: 0,
    width: '2.5rem',
    height: '2.5rem',
    paddingBlock: '2px',
    paddingInline: '2px',
    left: '50%',
    top: '8px',
    translateX: '-50%',
    borderRadius: '100%',
  },
  isErrorNoData: {
    opacity: 1,
    translateY: '-50%',
    width: '70%',
    minHeight: source.value.refetch ? '22rem' : '20rem',
    paddingBlock: '2px',
    paddingInline: '2px',
    left: '50%',
    top: '50%',
    translateX: '-50%',
    borderRadius: '4px',
  },
  isLoadingData: {
    opacity: 0.7,
    translateY: '0%',
    width: '4rem',
    height: '1.3rem',
    paddingBlock: '2px',
    paddingInline: '8px',
    left: '4px',
    top: 'calc(100% - 8px - 1rem)',
    translateX: '0%',
    borderRadius: '1.3rem',
  },
  isErrorData: {
    opacity: 0.7,
    translateY: '0%',
    width: 'fit-content',
    height: '4rem',
    paddingBlock: '2px',
    paddingInline: '8px',
    left: '4px',
    top: 'calc(100% - 8px - 4rem)',
    translateX: '0%',
    borderRadius: '4px',
  },
  isEmpty: {
    opacity: 1,
    translateY: '-50%',
    width: '90%',
    height: '10rem',
    paddingBlock: '2px',
    paddingInline: '2px',
    left: '50%',
    top: '50%',
    translateX: '-50%',
    borderRadius: '4px',
  },
  done: {
    width: '4rem',
    height: '1.3rem',
    opacity: 0,
    translateY: '100%',
    paddingBlock: '0px',
    paddingInline: '0px',
    left: '4px',
    top: 'calc(100% - 8px - 1rem)',
    translateX: '0%',
    borderRadius: '4px',
  },
}))
const animateOn = computed<AllVariant>(() => {
  if (!$props.hideLoading && source.value.isLoading) {
    if (isEmpty(source.value.data)) return 'isLoadingNoData'
    else return 'isLoadingData'
  } else if (!$props.hideError && source.value.error) {
    if (isEmpty(source.value.data)) return 'isErrorNoData'
    else return 'isErrorData'
  } else if (!$props.hideEmpty && isEmpty(source.value.data)) {
    return 'isEmpty'
  }
  return 'done'
})
const isLoadingState = computed(
  () => animateOn.value === 'isLoadingNoData' || animateOn.value === 'isLoadingData',
)
const indicatorBackgroundColor = computed(() =>
  animateOn.value === 'isLoadingData' ||
  animateOn.value === 'isErrorData' ||
  animateOn.value === 'done'
    ? 'var(--p-color)'
    : 'var(--dc-color-surface)',
)

const conation = useTemplateRef('conation')
defineExpose({ cont: conation })
defineSlots<{ default(data: { data?: T }): any }>()
</script>

<template>
  <div
    class="relative size-full overflow-hidden"
    :style="{ '--dc-content-indicator-background': indicatorBackgroundColor }"
  >
    <div :class="cn('relative size-full', $props.class)" ref="conation">
      <slot v-if="!isEmpty(source.data)" :data="source.data" />
    </div>
    <AnimatePresence>
      <motion.div
        :initial="{ opacity: 0, translateY: '-100%', left: '50%', translateX: '-50%' }"
        :variants="loadingVariants"
        :animate="animateOn"
        :class="
          cn(
            'absolute flex scale-100 items-center justify-center bg-(--dc-content-indicator-background) whitespace-nowrap shadow',
            isLoadingState && classLoading,
          )
        "
        :style="isLoadingState ? styleLoading : undefined"
      >
        <Transition
          enter-active-class="transition-opacity duration-[var(--dc-duration-fast,200ms)] ease-[ease]"
          enter-from-class="opacity-0"
          leave-active-class="transition-opacity duration-[var(--dc-duration-fast,200ms)] ease-[ease]"
          leave-to-class="opacity-0"
        >
          <DcLoading size="25px" color="var(--p-color)" v-if="animateOn === 'isLoadingNoData'" />
          <DcLoading size="10px" color="white" v-else-if="animateOn === 'isLoadingData'">
            {{ translateUi('status.loading') }}
          </DcLoading>
          <div v-else-if="animateOn === 'isEmpty'">
            <NEmpty
              :description="translateUi('status.noResults')"
              :class="cn('w-full justify-center!', classEmpty)"
              :style="[style, styleEmpty]"
            />
          </div>
          <div v-else-if="animateOn === 'isErrorNoData'" class="size-full">
            <NResult
              status="error"
              :title="translateUi('status.networkError')"
              :class="
                cn(
                  'flex size-full! flex-col items-center! justify-center! text-wrap *:w-full',
                  classError,
                )
              "
              :style="[style, styleError]"
              :description="source.error?.message ?? translateUi('status.unknownReason')"
            >
              <template #footer>
                <NButton v-if="source.refetch" @click="source.refetch()" type="primary">
                  {{ translateUi('actions.retry') }}
                </NButton>
              </template>
              <template #icon>
                <NIcon size="10rem" color="var(--nui-error-color)">
                  <WifiTetheringErrorRound />
                </NIcon>
              </template>
            </NResult>
          </div>
          <div
            v-else-if="animateOn === 'isErrorData'"
            class="flex items-center justify-around gap-3"
          >
            <NIcon size="3rem" color="white">
              <WifiTetheringErrorRound />
            </NIcon>
            <div class="flex flex-col justify-center gap-2 text-white">
              <div class="text-sm">{{ translateUi('status.networkError') }}</div>
              <div class="text-xs text-wrap">
                {{ source.error?.message ?? translateUi('status.unknownReason') }}
              </div>
            </div>
            <NButton
              circle
              type="error"
              size="large"
              v-if="source.refetch"
              @click="source.refetch()"
            >
              <template #icon>
                <NIcon color="white">
                  <ReloadOutlined />
                </NIcon>
              </template>
            </NButton>
          </div>
        </Transition>
      </motion.div>
    </AnimatePresence>
  </div>
</template>
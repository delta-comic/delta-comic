<script setup lang="ts">
import type { ItemStoreDB } from '@delta-comic/platform/db'
import { DcWaterfall } from '@delta-comic/ui'
import { NIcon, NButton, NPopconfirm, useDialog } from 'naive-ui'
import { useTemplateRef, type Component } from 'vue'
import { useI18n } from 'vue-i18n'

import { Icons } from '@/components/icons'
import Action from '@/components/listAction.vue'
import Searcher from '@/components/listSearcher.vue'

import ReadingActivityCard from './ReadingActivityCard.vue'
import Layout from './userLayout.vue'

type Activity = ItemStoreDB.StoredItem & { timestamp: number }
const props = defineProps<{
  items: Activity[]
  title: string
  confirmRemove: string
  timestampIcon: Component
  remove: (timestamps: number[]) => Promise<unknown>
}>()
const filters = defineModel<string[]>('filters', { required: true })
const isDesktop = __DC_APP_TARGET__ === 'desktop'
const searcher = useTemplateRef('searcher')
const actionController = useTemplateRef('actionController')
const $dialog = useDialog()
const { t } = useI18n()

const removeItems = async (items: Activity[]) => {
  if (actionController.value) actionController.value.showSelect = false
  await props.remove(items.map(item => item.timestamp))
  actionController.value?.selectList.clear()
}
</script>

<template>
  <Action
    ref="actionController"
    :action="[
      {
        text: t('common.actions.delete'),
        color: 'var(--dc-error)',
        onTrigger(sel) {
          $dialog.create({
            type: 'warning',
            title: t('common.dialog.warning'),
            content: t('common.dialog.confirmDeleteItems', { count: sel.length }),
            positiveText: t('common.actions.confirm'),
            negativeText: t('common.actions.cancel'),
            onPositiveClick: () => removeItems(sel),
          })
        },
      },
    ]"
    :values="items"
    v-slot="{ ActionBar, SelectPacker }"
  >
    <Layout :title>
      <template #rightNav>
        <NButton
          class="size-6 dc-interactive"
          :disabled="!searcher"
          @click="searcher!.isSearching = true"
          color="var(--dc-text-secondary)"
          quaternary
          circle
        >
          <template #icon>
            <NIcon>
              <Icons.material.SearchFilled />
            </NIcon>
          </template>
        </NButton>
        <slot name="actions" />
      </template>
      <template #topNav>
        <component :is="ActionBar" />
        <Searcher ref="searcher" v-model:filters-history="filters" />
      </template>
      <template #bottomNav>
        <div class="flex h-12 w-full items-center justify-end bg-(--dc-surface) pt-4 pr-3 pb-2">
          <NButton
            class="size-6 dc-interactive"
            @click="actionController!.showSelect = true"
            quaternary
            circle
          >
            <template #icon>
              <NIcon>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
                  <g fill="none">
                    <path
                      d="M6.78 4.78a.75.75 0 0 0-1.06-1.06L3.75 5.69l-.47-.47a.75.75 0 0 0-1.06 1.06l1 1a.75.75 0 0 0 1.06 0l2.5-2.5zm14.47 13.227H9.75l-.102.007a.75.75 0 0 0 .102 1.493h11.5l.102-.007a.75.75 0 0 0-.102-1.493zm0-6.507H9.75l-.102.007A.75.75 0 0 0 9.75 13h11.5l.102-.007a.75.75 0 0 0-.102-1.493zm0-6.5H9.75l-.102.007A.75.75 0 0 0 9.75 6.5h11.5l.102-.007A.75.75 0 0 0 21.25 5zM6.78 17.78a.75.75 0 1 0-1.06-1.06l-1.97 1.97l-.47-.47a.75.75 0 0 0-1.06 1.06l1 1a.75.75 0 0 0 1.06 0l2.5-2.5zm0-7.56a.75.75 0 0 1 0 1.06l-2.5 2.5a.75.75 0 0 1-1.06 0l-1-1a.75.75 0 1 1 1.06-1.06l.47.47l1.97-1.97a.75.75 0 0 1 1.06 0z"
                      fill="currentColor"
                    ></path>
                  </g>
                </svg>
              </NIcon>
            </template>
          </NButton>
        </div>
      </template>
      <DcWaterfall
        class="h-full!"
        un-reloadable
        :source="{ type: 'array', value: items }"
        v-slot="{ item }"
        :col="1"
        :gap="0"
        :padding="0"
        :minHeight="0"
      >
        <div class="mx-auto flex w-full max-w-5xl items-stretch border-b border-(--dc-border)">
          <div class="min-w-0 flex-1">
            <component :is="SelectPacker" :it="item">
              <ReadingActivityCard :height="130" :item :timestamp-icon />
            </component>
          </div>
          <div
            :class="
              isDesktop
                ? 'flex w-24 shrink-0 items-center justify-center px-2'
                : 'flex w-18 shrink-0 items-center justify-center px-2'
            "
          >
            <NPopconfirm
              :positive-text="t('common.actions.delete')"
              :negative-text="t('common.actions.cancel')"
              @positive-click="removeItems([item])"
            >
              <template #trigger>
                <NButton type="error" secondary class="w-full">
                  {{ t('common.actions.delete') }}
                </NButton>
              </template>
              {{ confirmRemove }}
            </NPopconfirm>
          </div>
        </div>
      </DcWaterfall>
    </Layout>
  </Action>
</template>
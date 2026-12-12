<script setup lang="ts">
import { db, DBUtils, FavouriteDB, useNativeStore } from '@delta-comic/platform/db'
import { createLoadingMessage, DcState, DcWaterfall, DcCellGroup, DcCell } from '@delta-comic/ui'
import { useDialog, NIcon, NButton, NDrawer, NPopconfirm } from 'naive-ui'
import { computed, shallowRef } from 'vue'
import { useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import { Icons } from '@/components/icons'
import Action from '@/components/listAction.vue'
import Searcher from '@/components/listSearcher.vue'
import FavouriteItem from '@/components/user/favouriteItem.vue'
import FavouriteSelect from '@/components/user/userFavouriteSelect.vue'
import Layout from '@/components/user/userLayout.vue'
import { pluginContext } from '@/plugin/context'
import { pluginId } from '@/symbol'

const $route = useRoute<'/user/favourite/[id]'>()
const $router = useRouter()
const { t } = useI18n()

const cardKey = computed(() => Number($route.params.id))
const { state: cardState } = FavouriteDB.useQueryCard<FavouriteDB.Card | undefined>(
  db => db.where('createAt', '=', cardKey.value).selectAll().executeTakeFirst(),
  () => ['detail', cardKey.value],
)
const { state: itemsState } = FavouriteDB.useQueryItem<
  Array<FavouriteDB.Item & { item: import('@delta-comic/platform/model').UniItemRaw; key: string }>
>(
  db =>
    db
      .where('belongTo', '=', cardKey.value)
      .innerJoin('itemStore', 'favouriteItem.itemKey', 'itemStore.key')
      .selectAll()
      .orderBy('addTime', 'desc')
      .execute(),
  () => ['detail', cardKey.value],
  () => [],
)

const cancel = () => {
  actionController.value!.showSelect = false
  actionController.value?.selectList.clear()
}
const actionController = useTemplateRef('actionController')
const selCard = useTemplateRef('selCard')

const searcher = useTemplateRef('searcher')

const isShowMore = shallowRef(false)

const { move } = FavouriteDB.useMoveItem()
const { upsert } = FavouriteDB.useUpsertItem()
const PromiseAll = Promise.all

const infoFilters = useNativeStore(pluginId, 'favourite.infoFilters', new Array<string>())

const $dialog = useDialog()
</script>

<template>
  <FavouriteSelect ref="selCard" />
  <DcState :state="cardState" v-slot="{ data: card }">
    <DcState :state="itemsState" v-slot="{ data: items }">
      <Action
        ref="actionController"
        :action="[
          {
            text: t('common.actions.move'),
            async onTrigger(sel) {
              if (!selCard) return
              const selectCardKeys = await selCard!.create()

              createLoadingMessage(
                pluginContext.feedback.message,
                pluginContext.translateUi,
                t('common.progress.moving'),
              ).bind(
                DBUtils.withTransition(trx =>
                  PromiseAll(
                    sel.map(v => move({ from: cardKey, aims: selectCardKeys, item: v.item, trx })),
                  ),
                ),
              )
              cancel()
            },
          },
          {
            text: t('common.actions.copy'),
            async onTrigger(sel) {
              if (!selCard) return
              const selectCardKeys = await selCard!.create()
              createLoadingMessage(
                pluginContext.feedback.message,
                pluginContext.translateUi,
                t('common.progress.copying'),
              ).bind(
                DBUtils.withTransition(trx =>
                  PromiseAll(
                    sel.map(v => upsert({ item: v.item, belongTos: selectCardKeys, trx })),
                  ),
                ),
              )
              cancel()
            },
          },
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
                onPositiveClick: () => {
                  createLoadingMessage(
                    pluginContext.feedback.message,
                    pluginContext.translateUi,
                    t('common.progress.deleting'),
                  ).bind(
                    PromiseAll(
                      sel.map(v =>
                        db
                          .deleteFrom('favouriteItem')
                          .where('itemKey', '=', v.itemKey)
                          .where('belongTo', '=', cardKey)
                          .execute(),
                      ),
                    ),
                  )
                  cancel()
                },
              })
            },
          },
        ]"
        :values="items"
        v-slot="{ ActionBar, SelectPacker }"
      >
        <Layout title="">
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
            <NButton
              class="size-6 dc-interactive"
              @click="actionController!.showSelect = true"
              color="var(--dc-text-secondary)"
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
            <NButton
              class="size-6 rotate-90 dc-interactive"
              color="var(--dc-text-secondary)"
              @click="isShowMore = true"
              quaternary
              circle
            >
              <template #icon>
                <NIcon>
                  <Icons.material.MoreHorizRound />
                </NIcon>
              </template>
            </NButton>
          </template>
          <template #bottomNav>
            <div class="mt-3 mb-4 flex w-full flex-col pl-5" v-if="card">
              <div class="mb-1 text-lg font-semibold">{{ card.title }}</div>
              <div class="mb-2 text-sm text-(--dc-text-secondary)">{{ card.description }}</div>
              <div class="text-xs text-(--dc-text-secondary)/80">
                {{ t('common.units.contentCount', { count: items.length }) }}
              </div>
            </div>
          </template>
          <template #topNav>
            <component :is="ActionBar" />
            <Searcher v-model:filters-history="infoFilters" ref="searcher" />
          </template>
          <DcWaterfall
            class="h-full!"
            un-reloadable
            :source="{
              type: 'array',
              value: items.filter(v => v.item.title.includes(searcher?.searchText ?? '')),
            }"
            v-slot="{ item }"
            :col="1"
            :gap="0"
            :padding="0"
            :minHeight="0"
          >
            <component :is="SelectPacker" :it="item">
              <FavouriteItem :ep="item.item.thisEp.id" :item="item.item" />
            </component>
          </DcWaterfall>
        </Layout>
      </Action>
    </DcState>
  </DcState>

  <NDrawer v-model:show="isShowMore" placement="bottom">
    <DcCellGroup inset>
      <NPopconfirm
        @positive-click="
          $router.force
            .replace({ name: '/user/favourite' })
            .then(() => db.deleteFrom('favouriteCard').where('createAt', '=', cardKey).execute())
        "
      >
        <template #trigger>
          <DcCell center :title="t('favourite.actions.deleteFolder')">
            <template #icon>
              <NIcon size="1.4rem">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">
                  <g fill="none">
                    <path
                      d="M6.5 7v4a.5.5 0 0 0 1 0V7a.5.5 0 0 0-1 0zM9 6.5a.5.5 0 0 1 .5.5v4a.5.5 0 0 1-1 0V7a.5.5 0 0 1 .5-.5zM10 4h3a.5.5 0 0 1 0 1h-.553l-.752 6.776A2.5 2.5 0 0 1 9.21 14H6.79a2.5 2.5 0 0 1-2.485-2.224L3.552 5H3a.5.5 0 0 1 0-1h3a2 2 0 1 1 4 0zM8 3a1 1 0 0 0-1 1h2a1 1 0 0 0-1-1zM4.559 5l.74 6.666A1.5 1.5 0 0 0 6.79 13h2.42a1.5 1.5 0 0 0 1.49-1.334L11.442 5H4.56z"
                      fill="currentColor"
                    ></path>
                  </g>
                </svg>
              </NIcon>
            </template>
          </DcCell>
        </template>
        {{ t('favourite.deleteIrreversible') }}
      </NPopconfirm>
    </DcCellGroup>
  </NDrawer>
</template>
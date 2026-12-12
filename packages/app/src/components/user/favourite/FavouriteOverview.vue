<script setup lang="ts">
import { DBUtils, FavouriteDB, useNativeStore } from '@delta-comic/platform/db'
import { useTemp } from '@delta-comic/platform/utils'
import { createDownloadMessage, DcState } from '@delta-comic/ui'
import { uniqBy } from 'es-toolkit/compat'
import { useMessage, NIcon, NButton } from 'naive-ui'
import { computed, shallowRef, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

import { Icons } from '@/components/icons'
import Searcher from '@/components/listSearcher.vue'
import CreateFavouriteCard from '@/components/user/favourite/CreateFavouriteCard.vue'
import FavouriteFolderList from '@/components/user/favourite/FavouriteFolderList.vue'
import Layout from '@/components/user/userLayout.vue'
import { usePluginStore } from '@/plugin'
import { pluginContext } from '@/plugin/context'
import { pluginId } from '@/symbol'

const isCardMode = shallowRef(true)
const isSyncing = shallowRef(false)
const { t } = useI18n()
const message = useMessage()
const router = useRouter()
const store = useTemp()
const temp = store.$apply('favourite', () => ({ selectMode: 'pack' }))

const searcher = useTemplateRef<InstanceType<typeof Searcher>>('searcher')
const searchText = computed(() => searcher.value?.searchText ?? '')

const { state: allFavouriteCardsState } = FavouriteDB.useQueryCard<FavouriteDB.Card[]>(
  db =>
    db
      .selectAll()
      .where('title', 'like', `%${searchText.value}%`)
      .orderBy('createAt', 'desc')
      .execute(),
  () => ['search', searchText.value],
  () => [],
)

const { upsert: upsertFavouriteItem } = FavouriteDB.useUpsertItem()
const { createCard } = FavouriteDB.useCreateCard()

const pluginStore = usePluginStore()
const syncFromCloud = () =>
  createDownloadMessage(
    pluginContext.feedback.message,
    store,
    t('favourite.sync.start'),
    async ({ createLoading }) => {
      if (isSyncing.value) return
      isSyncing.value = true
      const controller = new AbortController()
      try {
        await Promise.all(
          Array.from(pluginStore.user.entries()).map(async ([plugin, user]) => {
            if (!user?.favourites) return

            const { download, upload } = user.favourites
            const downloadItems = await createLoading(
              t('favourite.sync.download', { plugin: pluginStore.displayName(plugin) }),
              async c => {
                c.retryable = true
                return await download(controller.signal)
              },
            )

            const diff = await createLoading(
              t('favourite.sync.persist', { plugin: pluginStore.displayName(plugin) }),
              c =>
                DBUtils.withTransition(async trx => {
                  c.retryable = true
                  c.description = t('favourite.sync.writing')
                  const allItems = await trx
                    .selectFrom('favouriteItem')
                    .innerJoin('itemStore', 'favouriteItem.itemKey', 'itemStore.key')
                    .selectAll()
                    .execute()

                  const pluginItems = allItems
                    .filter(item => item.item.$$plugin === plugin)
                    .map(item => item.item)
                  const remoteIds = new Set(downloadItems.map(item => item.id))
                  const cardId = await FavouriteDB.syncCardId(trx, plugin)
                  const existing = await trx
                    .selectFrom('favouriteCard')
                    .select('createAt')
                    .where('createAt', '=', cardId)
                    .executeTakeFirst()
                  if (!existing)
                    await createCard({
                      card: {
                        title: t('favourite.sync.folderName', { plugin }),
                        description: '',
                        createAt: cardId,
                        private: true,
                      },
                      trx,
                    })
                  for (const item of downloadItems) {
                    await upsertFavouriteItem({ item, belongTos: [cardId], trx })
                  }
                  c.description = t('favourite.sync.comparing')
                  return uniqBy(
                    pluginItems.filter(item => !remoteIds.has(item.id)),
                    item => item.id,
                  )
                }),
            )

            await createLoading(
              t('favourite.sync.upload', { plugin: pluginStore.displayName(plugin) }),
              async c => {
                c.retryable = true
                await upload(diff, controller.signal)
              },
            )
          }),
        )
      } finally {
        isSyncing.value = false
      }
    },
  )

const createFavouriteCard =
  useTemplateRef<InstanceType<typeof CreateFavouriteCard>>('createFavouriteCard')
const mainFilters = useNativeStore(pluginId, 'favourite.mainFilters', new Array<string>())

const toggleDisplayMode = () => {
  isCardMode.value = !isCardMode.value
}

const openFavouriteCard = (card: FavouriteDB.Card) =>
  router.push({ name: '/user/favourite/[id]', params: { id: card.createAt } })

const showPlayUnavailable = () => {
  message.error(t('favourite.feedback.playUnavailable'))
}
</script>

<template>
  <Layout :title="t('favourite.title')" :is-loading="isSyncing">
    <template #rightNav>
      <NButton @click="syncFromCloud" quaternary circle>
        <template #icon>
          <NIcon size="calc(var(--spacing) * 6.5)" color="var(--dc-text-secondary)">
            <Icons.antd.CloudSyncOutlined />
          </NIcon>
        </template>
      </NButton>
    </template>
    <template #topNav>
      <Searcher ref="searcher" v-model:filters-history="mainFilters" />
    </template>
    <template #bottomNav>
      <div
        class="flex h-12 w-full items-center justify-evenly gap-4 bg-(--dc-surface) pt-4 pr-4 pb-2"
      >
        <div class="w-full pl-4">
          <NButton
            v-for="item of [{ type: 'pack', name: t('favourite.folder') }]"
            :key="item.type"
            class="text-[0.9rem]!"
            size="small"
            :="
              item.type === temp.selectMode
                ? { strong: true, secondary: true, type: 'primary' }
                : { quaternary: true }
            "
            @click="temp.selectMode = item.type"
          >
            {{ item.name }}
          </NButton>
        </div>
        <NButton
          class="size-6 dc-interactive"
          :disabled="!searcher"
          @click="searcher && (searcher.isSearching = true)"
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
          @click="createFavouriteCard?.create()"
          color="var(--dc-text-secondary)"
          quaternary
          circle
        >
          <template #icon>
            <NIcon>
              <Icons.material.PlusFilled />
            </NIcon>
          </template>
        </NButton>
        <button
          type="button"
          class="flex size-7 dc-interactive items-center justify-center text-(--dc-text-secondary)"
          :aria-label="
            t(
              isCardMode
                ? 'favourite.actions.switchToListView'
                : 'favourite.actions.switchToCardView',
            )
          "
          @click="toggleDisplayMode"
        >
          <NIcon size="1.5rem">
            <Icons.material.CalendarViewDayRound v-if="isCardMode" />
            <svg v-else xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
              <g fill="none">
                <path
                  d="M3.5 4A1.5 1.5 0 0 0 2 5.5v2A1.5 1.5 0 0 0 3.5 9h2A1.5 1.5 0 0 0 7 7.5v-2A1.5 1.5 0 0 0 5.5 4h-2zM3 5.5a.5.5 0 0 1 .5-.5h2a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1-.5-.5v-2zM9.5 5a.5.5 0 0 0 0 1h8a.5.5 0 0 0 0-1h-8zm0 2a.5.5 0 0 0 0 1h6a.5.5 0 0 0 0-1h-6zm-6 4A1.5 1.5 0 0 0 2 12.5v2A1.5 1.5 0 0 0 3.5 16h2A1.5 1.5 0 0 0 7 14.5v-2A1.5 1.5 0 0 0 5.5 11h-2zM3 12.5a.5.5 0 0 1 .5-.5h2a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1-.5-.5v-2zm6.5-.5a.5.5 0 0 0 0 1h8a.5.5 0 0 0 0-1h-8zm0 2a.5.5 0 0 0 0 1h6a.5.5 0 0 0 0-1h-6z"
                  fill="currentColor"
                />
              </g>
            </svg>
          </NIcon>
        </button>
      </div>
    </template>
    <DcState :state="allFavouriteCardsState" v-slot="{ data: allFavouriteCards }">
      <FavouriteFolderList
        :cards="allFavouriteCards"
        :is-card-mode="isCardMode"
        @create="createFavouriteCard?.create()"
        @open="openFavouriteCard"
        @play="showPlayUnavailable"
      />
    </DcState>
  </Layout>
  <CreateFavouriteCard ref="createFavouriteCard" />
</template>
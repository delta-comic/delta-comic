<script setup lang="ts">
import { NPageHeader, NScrollbar, NH1, NText, NButton } from 'naive-ui'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

import { translateText } from '@/i18n/index'
import { usePluginStore } from '@/plugin'
import { pluginContext } from '@/plugin/context'

const $router = useRouter()
const pluginStore = usePluginStore()
const { t } = useI18n()
const categoryEntries = computed(() =>
  [...pluginStore.content].flatMap(([plugin, content]) =>
    content.promotes?.categories
      ? [
          [
            plugin,
            Object.groupBy(content.promotes.categories, category => category.group.id),
          ] as const,
        ]
      : [],
  ),
)
</script>

<template>
  <div class="size-full bg-(--dc-background)">
    <div
      class="box-content flex h-(--dc-page-header-height) items-center bg-(--dc-surface) px-4 pt-safe"
    >
      <NPageHeader class="w-full" :title="t('category.all')" @back="$router.back()" />
    </div>
    <NScrollbar class="h-[calc(100%-var(--dc-page-header-height)-var(--safe-area-inset-top))]!">
      <div class="mx-auto w-full max-w-6xl py-2">
        <div v-for="[plugin, groups] in categoryEntries" :key="plugin">
          <NH1 prefix="bar" align-text type="success" class="mb-0! ml-2!">
            <NText type="primary">
              {{ pluginStore.displayName(plugin) }}
            </NText>
          </NH1>
          <div
            v-for="[id, categories] in Object.entries(groups)"
            :key="id"
            class="mx-auto mb-2 w-[calc(100%-8px)] rounded-2xl bg-(--dc-surface) py-3"
          >
            <div class="mb-2 pl-5 text-xl" v-if="categories?.[0]?.group.name">
              {{ translateText(categories[0].group.name) }}
            </div>
            <div v-if="categories" class="flex flex-wrap gap-3 px-2">
              <NButton
                ghost
                v-for="cate in categories"
                :key="cate.id"
                @click="
                  pluginContext.navigation.routeToSearch(
                    cate.search.input,
                    [plugin, cate.search.search.method],
                    cate.search.search.sort,
                  )
                "
              >
                {{ translateText(cate.name) }}
              </NButton>
            </div>
          </div>
        </div>
      </div>
    </NScrollbar>
  </div>
</template>
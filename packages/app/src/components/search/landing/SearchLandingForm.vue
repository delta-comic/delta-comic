<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'

import { Icons } from '@/components/icons'

const query = defineModel<string>({ required: true })
const emit = defineEmits<{ back: []; submit: [] }>()
const { t } = useI18n()
const input = useTemplateRef<HTMLInputElement>('input')

onMounted(() => input.value?.focus({ preventScroll: true }))
</script>

<template>
  <form
    class="sticky top-0 z-10 grid min-h-[calc(var(--dc-page-header-height)+var(--safe-area-inset-top))] grid-cols-[36px_minmax(0,1fr)_auto] items-center gap-2 border-b border-dc-border bg-[color-mix(in_srgb,var(--dc-surface)_94%,transparent)] p-[var(--safe-area-inset-top)_12px_0] backdrop-blur-2xl"
    action="/"
    @submit.prevent="emit('submit')"
  >
    <button
      type="button"
      class="cursor-pointer border-0 bg-transparent p-0 text-4xl leading-none text-dc-text"
      :aria-label="t('common.actions.back')"
      @click="emit('back')"
    >
      <span aria-hidden="true">‹</span>
    </button>
    <div
      class="flex h-8.5 min-w-0 items-center gap-2 rounded-full border border-dc-border bg-dc-surface px-3 focus-within:border-dc-primary"
    >
      <Icons.material.SearchFilled aria-hidden="true" class="size-5 shrink-0" />
      <input
        ref="input"
        v-model="query"
        type="text"
        autocomplete="off"
        enterkeyhint="search"
        :spellcheck="false"
        :placeholder="t('search.placeholder.full')"
        :aria-label="t('search.placeholder.full')"
        class="min-w-0 flex-1 border-0 bg-transparent p-0 text-sm text-dc-text outline-none"
      />
      <button
        v-if="query"
        type="button"
        :aria-label="t('search.actions.clear')"
        class="cursor-pointer border-0 bg-transparent p-0 text-dc-text-secondary"
        @mousedown.prevent
        @click="
          query = '';
          input?.focus()
        "
      >
        <Icons.material.CloseRound aria-hidden="true" class="size-4" />
      </button>
    </div>
    <button
      type="submit"
      class="cursor-pointer border-0 bg-transparent px-1 text-base text-dc-primary"
    >
      {{ t('search.actions.search') }}
    </button>
  </form>
</template>
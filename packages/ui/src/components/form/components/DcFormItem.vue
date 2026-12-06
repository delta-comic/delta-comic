<script setup lang="ts" generic="T extends FormSingleConfigure">
import type {
  FormTypeToConfigure,
  FormSingleConfigure,
  FormSingleResult,
} from '@delta-comic/platform/model'
import { NFormItem } from 'naive-ui'
import { computed, type Component } from 'vue'

import DcFormCheckbox from './DcFormCheckbox.vue'
import DcFormDate from './DcFormDate.vue'
import DcFormDateRange from './DcFormDateRange.vue'
import DcFormNumber from './DcFormNumber.vue'
import DcFormPairs from './DcFormPairs.vue'
import DcFormRadio from './DcFormRadio.vue'
import DcFormString from './DcFormString.vue'
import DcFormSwitch from './DcFormSwitch.vue'

const props = defineProps<{ config: T; path: string | number | symbol }>()
const store = defineModel<FormSingleResult<T>>({ required: true })
const fields = {
  switch: DcFormSwitch,
  string: DcFormString,
  number: DcFormNumber,
  radio: DcFormRadio,
  checkbox: DcFormCheckbox,
  date: DcFormDate,
  dateRange: DcFormDateRange,
  pairs: DcFormPairs,
} satisfies {
  [K in keyof FormTypeToConfigure]: new (...args: never[]) => {
    $props: {
      config?: FormTypeToConfigure[K]
      modelValue?: FormSingleResult<FormTypeToConfigure[K]>
    }
  }
}
const field = computed<Component | undefined>(() =>
  Object.hasOwn(fields, props.config.type) ? fields[props.config.type] : undefined,
)
</script>

<template>
  <NFormItem :label="config.info" :path="path.toString()" :required="config.required ?? true">
    <component :is="field" :config v-model="store" />
  </NFormItem>
</template>
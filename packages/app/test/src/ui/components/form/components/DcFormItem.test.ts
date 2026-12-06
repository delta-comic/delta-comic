import type { FormSingleConfigure } from '@delta-comic/platform/model'
import { expect, it, vi } from 'vite-plus/test'
import { createApp } from 'vue'

import DcFormItem from '@/ui/components/form/components/DcFormItem.vue'

const configs: FormSingleConfigure[] = [
  { type: 'switch', info: 'Switch', defaultValue: false },
  { type: 'string', info: 'String', defaultValue: '' },
  { type: 'number', info: 'Number', defaultValue: 0 },
  { type: 'radio', info: 'Radio', defaultValue: '', selects: [], comp: 'radio' },
  { type: 'checkbox', info: 'Checkbox', defaultValue: [], selects: [], comp: 'checkbox' },
  { type: 'date', info: 'Date', defaultValue: '2025-01-01', time: true, format: 'yyyy-MM-dd' },
  {
    type: 'dateRange',
    info: 'DateRange',
    defaultValue: ['2025-01-01', '2025-01-02'],
    time: true,
    format: 'yyyy-MM-dd',
  },
  { type: 'pairs', info: 'Pairs', defaultValue: [] },
]

it.each(configs)('mounts the $type field and forwards its model update', config => {
  const updated = vi.fn()
  const app = createApp(DcFormItem, {
    config,
    'path': 'field',
    'modelValue': config.defaultValue,
    'onUpdate:modelValue': updated,
  })
  app.mixin({
    mounted() {
      if (this.$options.__name === `DcForm${config.info}`) {
        expect(this.$props).toMatchObject({ config, modelValue: config.defaultValue })
        // A distinct value lets defineModel emit even for primitives.
        this.$emit('update:modelValue', null)
      }
    },
  })
  try {
    app.mount(document.createElement('div'))
    expect(updated).toHaveBeenCalledWith(null)
  } finally {
    app.unmount()
  }
})
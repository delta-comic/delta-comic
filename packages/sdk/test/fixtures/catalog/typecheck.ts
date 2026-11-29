import { DcForm, DcLoading, DcVirtualWaterfall } from '@delta-comic/client/ui'
import parse from '@fixture/parser/text'
const parsed = parse('Delta')
// @ts-expect-error the parser exposes only title
export const author = parsed.author

type LoadingProps = InstanceType<typeof DcLoading>['$props']
export const loading: LoadingProps = { spinning: true }
// @ts-expect-error spinning accepts a boolean
export const invalidLoading: LoadingProps = { spinning: 'yes' }

DcVirtualWaterfall({ items: [{ id: 1 }], calcItemHeight: item => item.id })
const configs = {
  title: { type: 'string', info: 'Title', defaultValue: '' },
} satisfies import('@delta-comic/client').FormConfigure
DcForm({ configs, modelValue: { title: 'Delta' } })
// @ts-expect-error the configured string field requires a string model value
DcForm({ configs, modelValue: { title: 123 } })
/** 表单字段的公共展示与校验选项。 */
export interface Base {
  /** 表单项旁显示的说明文字。 */
  info: string
  /** 输入为空时的提示文字，不会写入结果。 */
  placeholder?: string
  /**
   * 是否必须填写该项。
   * @default true
   */
  required?: boolean
}

/** 单行文本输入框，结果为字符串。 */
export interface FormString extends Base {
  /** 使用文本输入框。 */
  type: 'string'
  /** 用于校验文本的正则表达式，字段名保留拼写 `patten`。 */
  patten?: RegExp
  /** 初次显示时填入的文本。 */
  defaultValue?: string
}

/** 数字输入框，可限制取值范围和小数位。 */
export interface FormNumber extends Base {
  /** 使用数字输入框。 */
  type: 'number'
  /** 按 `[最小值, 最大值]` 指定输入范围。 */
  range?: [number, number]
  /** 为真时允许小数，否则输入精度为零位小数。 */
  float?: boolean
  /** 初始数值，建议落在指定的范围内。 */
  defaultValue?: number
}

/** 从一组选项中选出一个值。 */
export interface FormRadio extends Base {
  /** 使用单选控件。 */
  type: 'radio'
  /** `label` 用于展示，提交结果使用对应的 `value`。 */
  selects: { label: string; value: string }[]
  /** `radio` 平铺单选按钮，`select` 使用下拉框。 */
  comp: 'radio' | 'select'
  /** 默认选中的选项值，而非显示文字。 */
  defaultValue?: string
}

/** 从一组选项中选择多个值，结果为字符串数组。 */
export interface FormCheckbox extends Base {
  /** 使用多选控件。 */
  type: 'checkbox'
  /** `label` 用于展示，提交结果使用对应的 `value`。 */
  selects: { label: string; value: string }[]
  /** `checkbox` 平铺复选框，`multipleSelect` 使用多选下拉框。 */
  comp: 'checkbox' | 'multipleSelect'
  /** 默认选中的选项值列表；空数组表示不选。 */
  defaultValue?: string[]
}

/** 表示启用或停用状态的布尔开关。 */
export interface FormSwitch extends Base {
  /** 使用开关控件。 */
  type: 'switch'
  /** 关闭时显示的文字，提交值仍为 `false`。 */
  close?: string
  /** 打开时显示的文字，提交值仍为 `true`。 */
  open?: string
  /** 初始开关状态。 */
  defaultValue?: boolean
}

/** 选择一个日期或日期时间，返回格式化后的字符串。 */
export interface FormDate extends Base {
  /** 使用单个日期选择器。 */
  type: 'date'
  /** 日期选择器的显示格式，例如 `yyyy-MM-dd`。 */
  format: string
  /** 当前内置组件为 `true` 时只选日期，为 `false` 或省略时可选日期和时间。 */
  time?: boolean
  /** 初始日期字符串，需与选择器的格式匹配。 */
  defaultValue?: string
}

/** 选择一段日期或日期时间，返回起止字符串组成的二元组。 */
export interface FormDateRange extends Base {
  /** 使用日期范围选择器。 */
  type: 'dateRange'
  /** 日期选择器的显示格式，例如 `yyyy-MM-dd`。 */
  format: string
  /** 当前内置组件为 `true` 时只选日期，为 `false` 或省略时可选日期和时间。 */
  time?: boolean
  /** 初始范围，按开始、结束的顺序提供。 */
  defaultValue?: [string, string]
}
/** 以键值对数组编辑配置；同名键不会因对象合并而丢失。 */
export interface FormPairs extends Base {
  /** 使用键值对编辑器。 */
  type: 'pairs'
  /** 初始行列表，每一行分别指定 `key` 和 `value`。 */
  defaultValue?: { key: string; value: string }[]
  /** 为真时限制为一行，结果仍是数组。 */
  noMultiple?: boolean
}

/** 单个字段的配置联合，按 `type` 缩小到具体控件。 */
export type FormSingleConfigure =
  | FormString
  | FormNumber
  | FormRadio
  | FormCheckbox
  | FormSwitch
  | FormDate
  | FormDateRange
  | FormPairs

/** 从单个字段配置的 `defaultValue` 推导其结果类型。 */
export type FormSingleResult<T extends FormSingleConfigure> = T extends { defaultValue?: infer V }
  ? V
  : never

/** 按控件类型查找对应的初始值类型。 */
export type FormDefaultValue = {
  [T in FormSingleConfigure as T['type']]: FormSingleResult<T>
}

/** 按控件类型查找完整配置，例如 `FormTypeToConfigure['number']`。 */
export type FormTypeToConfigure = {
  [T in FormSingleConfigure as T['type']]: T
}

/** 表单的字段名到控件配置的映射。结果对象沿用这些字段名。 */
export type FormConfigure = {
  [x in string]: FormSingleConfigure
}

/** 逐项推导表单结果，保留配置中的键并将各控件转换为对应的值类型。 */
export type FormResult<T extends FormConfigure> = {
  [K in keyof T]: FormSingleResult<T[K]>
}
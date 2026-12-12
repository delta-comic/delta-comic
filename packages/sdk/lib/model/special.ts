/** 按执行顺序组织的一组自定义步骤。 */
export type SpecialModel = Step[]

/** 可报告当前进度说明的异步步骤。 */
export interface Step {
  /** 界面展示的步骤名称。 */
  name: string
  /**
   * 执行本步骤，在处理过程中通过 `setDescription` 更新进度文案。
   * @param setDescription 更新当前步骤状态文字的回调，可在异步处理过程中调用。
   */
  call: (setDescription: (description: string) => void) => Promise<void>
}
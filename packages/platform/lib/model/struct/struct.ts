/**
 * 可以结构化的数据，调用`toJSON`获取纯粹的json(没有get/set或method)
 */
export class Struct<TRaw extends object> {
  /** 经 JSON 序列化往返复制原始记录，结果不含类方法或计算属性。 */
  public toJSON(): TRaw {
    return JSON.parse(JSON.stringify(this.$$raw))
  }
  /**
   * 保存原始记录，供子类读取和导出。
   * @param $$raw 只包含可序列化数据的原始对象，不传入带方法的实例。
   */
  constructor(
    /** 构造时传入的原始对象。实例其他字段的后续赋值不会自动同步到这里。 */
    protected $$raw: TRaw,
  ) {}
}
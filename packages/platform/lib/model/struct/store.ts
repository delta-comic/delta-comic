import { isString } from 'es-toolkit'
import { shallowReactive } from 'vue'

/**
 * 在来源二元组和字符串键之间转换，例如将插件 ID 和模型 ID 组合为 `reader:chapter`。
 */
export class SourcedValue<T extends [string, string]> {
  /**
   * 将字符串键拆为二元组；已是二元组则原样返回。
   * @param value 需要转换的字符串键或二元组。
   */
  public toJSON(value: T | string) {
    if (isString(value)) return this.parse(value)
    return value
  }
  /**
   * 只在第一个分隔符处切分；后续分隔符保留在第二项中。
   * @param value 由来源和标识组成的字符串键，例如 `reader:chapter`。
   */
  public parse(value: string) {
    const splited = value.split(this.separator)
    return <T>[splited[0], splited.slice(1).join(this.separator)]
  }
  /**
   * 将二元组转为字符串键；已是字符串则原样返回。
   * @param value 需要转换的字符串键或二元组。
   */
  public toString(value: T | string) {
    if (isString(value)) return value
    return this.stringify(value)
  }
  /**
   * 按来源、值的顺序连接成字符串键。
   * @param value 来源在前、对应标识在后的二元组。
   */
  public stringify(value: T) {
    return value.join(this.separator)
  }
  /**
   * 选择一种不会出现在来源标识中的分隔符。
   * @param separator 来源和值之间的分隔字符串，默认 `:`。
   */
  constructor(
    /** 分隔来源与值的字符串，默认为冒号。 */
    public separator = ':',
  ) {}
}
/**
 * 同时接受来源二元组和字符串键的映射。内部统一使用 `key.toString` 转换后的字符串。
 */
export class SourcedKeyMap<TKey extends [string, string], TValue> implements Map<string, TValue> {
  /**
   * 返回已有值；仅在键不存在时插入并返回传入的值。
   * @param key 二元组或已拼接的字符串键。
   * @param value 仅当键不存在时保存的默认值。
   */
  public getOrInsert(key: string | TKey, value: TValue): TValue {
    const storeKey = this.key.toString(key)
    if (this.store.has(storeKey)) {
      return this.store.get(storeKey) as TValue
    }
    this.store.set(storeKey, value)
    return value
  }

  /**
   * 仅在键不存在时，用规范化后的字符串键计算并保存新值。
   * @param key 二元组或已拼接的字符串键。
   * @param compute 仅在没有该键时调用，接收转换后的字符串键。
   */
  public getOrInsertComputed(key: string | TKey, compute: (key: string) => TValue): TValue {
    const storeKey = this.key.toString(key)
    if (this.store.has(storeKey)) {
      return this.store.get(storeKey) as TValue
    }
    const value = compute(storeKey)
    this.store.set(storeKey, value)
    return value
  }
  /**
   * 创建浅响应式映射，不递归转换存入的值。
   * @param separator 来源和值之间的分隔字符串，默认 `:`。
   */
  public static createReactive<TKey extends [string, string], TValue>(separator = ':') {
    return shallowReactive(new this<TKey, TValue>(separator))
  }
  /**
   * 创建空映射并指定内部键的分隔符，默认为冒号。
   * @param separator 来源和值之间的分隔字符串，默认 `:`。
   */
  public constructor(separator = ':') {
    this.key = new SourcedValue<TKey>(separator)
  }
  /** 将来源二元组和字符串键相互转换的工具。 */
  public key: SourcedValue<TKey>
  private store = shallowReactive(new Map<string, TValue>())
  /** 当前不同字符串键的数量。 */
  public get size(): number {
    return this.store.size
  }
  public [Symbol.toStringTag] = 'SourcedKeyMap'
  /** 删除全部键值对。 */
  public clear(): void {
    this.store.clear()
  }
  /**
   * 按二元组或字符串键删除条目；键不存在时返回 `false`。
   * @param key 二元组或已拼接的字符串键。
   */
  public delete(key: string | TKey): boolean {
    return this.store.delete(this.key.toString(key))
  }
  /**
   * 按插入顺序回调，依次传入值、字符串键和映射自身。
   * @param callbackfn 依次接收值、字符串键和当前映射的回调。
   * @param thisArg 调用回调时绑定的 `this`。
   */
  public forEach(
    callbackfn: (value: TValue, key: string, map: Map<string, TValue>) => void,
    thisArg?: unknown,
  ): void {
    this.store.forEach((v, k) => {
      callbackfn.call(thisArg, v, k, this)
    })
  }
  /**
   * 按二元组或字符串键查找，未命中时返回 `undefined`。
   * @param key 二元组或已拼接的字符串键。
   */
  public get(key: string | TKey): TValue | undefined {
    return this.store.get(this.key.toString(key))
  }
  /**
   * 检查规范化后的字符串键是否存在。
   * @param key 二元组或已拼接的字符串键。
   */
  public has(key: string | TKey): boolean {
    return this.store.has(this.key.toString(key))
  }
  /**
   * 新增或覆盖指定键的值，返回映射自身以便链式调用。
   * @param key 二元组或已拼接的字符串键。
   * @param value 与该键关联的新值。
   */
  public set(key: string | TKey, value: TValue): this {
    this.store.set(this.key.toString(key), value)
    return this
  }
  /** 按插入顺序迭代字符串键和值组成的二元组。 */
  public entries() {
    return this.store.entries()
  }
  /** 迭代规范化后的字符串键，而非来源二元组。 */
  public keys() {
    return this.store.keys()
  }
  /** 按键的插入顺序迭代对应的值。 */
  public values() {
    return this.store.values()
  }
  public [Symbol.iterator]() {
    return this.entries()
  }
}

/** 提取来源映射或转换工具接受的二元组类型，同时允许字符串键。 */
export type SourcedKeyType<
  T extends SourcedKeyMap<[string, string], any> | SourcedValue<[string, string]>,
> =
  T extends SourcedKeyMap<infer K, any>
    ? K | string
    : T extends SourcedValue<infer K>
      ? K | string
      : never
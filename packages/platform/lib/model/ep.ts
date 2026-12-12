import { MetaStruct, type Metadatable } from './struct'

/** 章节目录与作品快照共用的原始章节记录。 */
export interface UniEpRaw extends Metadatable {
  /** 展示给读者的章节名，不要求与 ID 相同。 */
  name: string
  /** 作品内稳定的章节 ID，用于换章、勾选下载与目录去重。 */
  id: string
}

/** 可由目录查询返回的章节对象。 */
export class UniEp extends MetaStruct<UniEpRaw> implements UniEpRaw {
  /** 展示给读者的章节名，不要求与 ID 相同。 */
  name = this.$$raw.name
  /** 作品内稳定的章节 ID，用于换章、勾选下载与目录去重。 */
  id = this.$$raw.id
}
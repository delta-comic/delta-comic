/** 插件对外提供的对象接口，具体成员由提供方定义。 */
export type ExposeModel = object

/** 按插件 ID 记录公开接口。消费方可通过模块扩充追加类型声明。 */
export interface PluginExposeRegistry {}
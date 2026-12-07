import { type Component } from 'vue'

import * as comment from './comment'
import * as ep from './ep'
import * as item from './item'
import { SourcedValue, type StreamQuery } from './struct'

export type UniContentPageLike = new (
  preload: item.UniItem | undefined,
  id: string,
  ep: string,
) => UniContentPage

export type UniContentType = [plugin: string, modelId: string]
export type UniContentType_ = UniContentType | string
export const contentKey = new SourcedValue<UniContentType>()

export type UniContentViewComponent = Component<{ page: UniContentPage; union?: item.UniItem }>
export type UniContentLayoutComponent = Component<
  { page: UniContentPage },
  {},
  {},
  {},
  {},
  {},
  { view(args: { item?: item.UniItem }): unknown }
>

export abstract class UniContentPage {
  constructor(
    public preload: item.UniItem | undefined,
    public id: string,
    public ep: string,
  ) {}
  public abstract plugin: string
  public abstract contentType: UniContentType

  public abstract fetchShortId(signal?: AbortSignal): Promise<string>

  public abstract fetchDetail(signal?: AbortSignal): Promise<item.UniItem>

  public abstract fetchRecommends: StreamQuery<item.UniItem>

  public abstract fetchComments: StreamQuery<comment.UniComment>

  public abstract fetchEps: StreamQuery<ep.UniEp>

  public abstract ViewComponent: UniContentViewComponent
}
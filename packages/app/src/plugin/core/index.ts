import type { Component, Context } from 'cordis'

export { cfg } from './config'

import { coreI18n } from './i18n'
import { tokenInit, nativeInit, tokenShare } from './share'

function core(ctx: Context) {
  ctx.i18n.register(coreI18n)
  ctx.share.register({
    share: { initiative: [tokenInit, nativeInit(ctx)], tokenListen: [tokenShare(ctx)] },
  })
}

core.inject = ['i18n', 'share', 'navigation']
export default [core] satisfies readonly Component.Function[]
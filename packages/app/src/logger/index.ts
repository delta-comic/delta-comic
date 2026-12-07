import { logger } from '@delta-comic/platform/logger'

import { TauriLoggerClient } from '@/logger/TauriLoggerClient'
import { pluginContext } from '@/plugin/context'

logger.setTransport(new TauriLoggerClient())
logger.minLevel = import.meta.env.DEV ? 'trace' : 'info'
pluginContext.effect(() => {
  logger.proxyConsole()
  logger.captureGlobalErrors()
  logger.flushOnLifecycle()
  return () => logger.dispose()
})

export const appLogger = logger.scoped('app')

appLogger.info('frontend bootstrap started')
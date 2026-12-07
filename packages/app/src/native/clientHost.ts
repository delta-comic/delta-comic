import { type ClientRouteRegistration } from '@delta-comic/client'
import { db, PluginDiagnosticLogDB } from '@delta-comic/platform/db'
import type { RouteRecordRaw } from 'vue-router'

import { i18nAdapter, localeMessages } from '@/i18n'
import { appLogger } from '@/logger'
import { configurePluginHost, disposePluginHost, preparePluginHost } from '@/plugin/composition'

import { getCoreHost } from './ports'

const registerRoute = (route: ClientRouteRegistration, owner: string) => {
  const router = getCoreHost().navigation
  if (!route.component) throw new Error(`Client route ${route.path} requires a component`)
  const path = route.path
  const name = `plugin:${owner}:${path}`
  if (router.hasRoute(name)) throw new Error(`App route is already registered: ${path}`)
  const record: RouteRecordRaw = {
    component: route.component,
    meta: { title: route.title },
    name,
    path,
  }
  router.addRoute(record)
  // Vue Router keeps the previous matched record when its registration is replaced.
  if (router.currentRoute.value.matched.some(match => match.name === name)) {
    const { path: currentPath, query, hash } = router.currentRoute.value
    void router.replace({ path: currentPath, query, hash, force: true })
  }
  return () => router.hasRoute(name) && router.removeRoute(name)
}

let diagnosticWrites = Promise.resolve()

export const prepareAppPluginHost = () => {
  configurePluginHost({
    diagnosticSink: record => {
      diagnosticWrites = diagnosticWrites
        .then(() =>
          PluginDiagnosticLogDB.append(db, {
            id: record.id,
            pluginId:
              record.pluginId ??
              (typeof record.details?.pluginId === 'string' ? record.details.pluginId : 'app'),
            timestamp: record.timestamp,
            level: record.level,
            source: record.source,
            message: record.message,
            details: record.details,
            fiberId:
              typeof record.details?.fiberId === 'string' ? record.details.fiberId : undefined,
          }),
        )
        .catch(error => {
          appLogger.scoped('diagnostics').error('failed to persist diagnostic record', error)
        })
      return diagnosticWrites
    },
  })
  return preparePluginHost({
    database: { db, query: (_name, operation) => operation(db) },
    locales: [i18nAdapter, localeMessages],
    uiRegistrars: { route: registerRoute },
  })
}

export const disposeAppPluginHost = async () => {
  await disposePluginHost()
  await diagnosticWrites
}
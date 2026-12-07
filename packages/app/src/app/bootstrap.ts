import { modelViewKey } from '@delta-comic/platform/model'
import { tempKey, fullscreenKey, TempStore } from '@delta-comic/platform/utils'
import {
  uiTranslationKey,
  environmentKey,
  DcConfigProvider,
  type UiMessageKey,
  type UiMessageParams,
} from '@delta-comic/ui'
import { PiniaColada } from '@pinia/colada'
import { isTauri } from '@tauri-apps/api/core'
import { listen, TauriEvent } from '@tauri-apps/api/event'
import { reactiveComputed, useDark } from '@vueuse/core'
import Color from 'color'
import {
  NConfigProvider,
  NMessageProvider,
  NDialogProvider,
  NLoadingBarProvider,
  dateZhCN,
  zhCN as naiveZhCN,
  type GlobalThemeOverrides,
  darkTheme,
  lightTheme,
  NGlobalStyle,
} from 'naive-ui'
import { createPinia, setActivePinia } from 'pinia'
import { shallowRef } from 'vue'
import { createApp, defineComponent, h, vaporInteropPlugin, watch } from 'vue'
import { DataLoaderPlugin } from 'vue-router/experimental'

import { i18n } from '@/i18n'
import '@/index.css'
import { appLogger } from '@/logger'
import {
  prepareAppPluginHost,
  disposeAppPluginHost,
  configureCoreHost,
  initializePlatform,
  openExternal,
} from '@/native'
import { pluginContext, useConfig } from '@/plugin'
import { router } from '@/router'

import AppSetup from './AppSetup.vue'

pluginContext.provide('translateUi', (key: UiMessageKey, params?: UiMessageParams) =>
  i18n.global.t(`ui.${key}`, params as Record<string, number | string>),
)
document.addEventListener('contextmenu', e => e.preventDefault())
document.documentElement.lang = 'zh-CN'
const temp = new TempStore()
pluginContext.provide('temp', temp)
const fullscreen = shallowRef(!!document.fullscreenElement)
pluginContext.provide('fullscreen', fullscreen)
pluginContext.effect(() => {
  const change = () => {
    fullscreen.value = !!document.fullscreenElement
  }
  document.addEventListener('fullscreenchange', change)
  return () => document.removeEventListener('fullscreenchange', change)
})
configureCoreHost({
  navigation: router,
  platform: {
    openExternal,
    isNative: isTauri,
    listenResume: callback => listen(TauriEvent.WINDOW_RESUMED, callback),
  },
  ui: {
    warning: message => pluginContext.feedback.message.warning(message),
    async createDownloadMessage(title, bind) {
      const { createDownloadMessage } = await import('@delta-comic/ui/download')
      return createDownloadMessage(pluginContext.feedback.message, pluginContext.temp, title, bind)
    },
  },
})
const platformReady = initializePlatform().then(v => {
  appLogger.scoped('platform').info('platform initialized', { nativeInsets: v || undefined })
  for (const direction of ['Top', 'Bottom', 'Left', 'Right'] as const)
    document.documentElement.style.setProperty(
      `--safe-area-inset-${direction.toLowerCase()}`,
      `${(v || {})[`adjustedInset${direction}`] ?? 0}px`,
    )
})
const pinia = createPinia()
setActivePinia(pinia)
await Promise.all([platformReady, prepareAppPluginHost()])
const app = createApp(
  defineComponent(() => {
    const themeColor = Color('#fb7299').hex()
    const themeColorDark = Color(themeColor).darken(0.2).hex()
    const config = useConfig()
    const naiveLocale = { dateLocale: dateZhCN, locale: naiveZhCN }
    const themeOverrides = reactiveComputed<GlobalThemeOverrides>(() => ({
      common: {
        primaryColor: themeColor,
        primaryColorHover: Color(themeColor).lighten(0.2).hex(),
        primaryColorPressed: themeColorDark,
        primaryColorSuppl: themeColorDark,
        cardColor: config.isDark ? '#17181a' : undefined,
      },
    }))
    const isUseDarkMode = useDark({ listenToStorageChanges: false })
    watch(
      () => config.isDark,
      isDark => {
        isUseDarkMode.value = isDark
        document.documentElement.dataset.theme = isDark ? 'dark' : 'light'
      },
      { immediate: true },
    )
    return () =>
      h(
        NConfigProvider,
        {
          locale: naiveLocale.locale,
          dateLocale: naiveLocale.dateLocale,
          abstract: true,
          theme: config.isDark ? darkTheme : lightTheme,
          themeOverrides: themeOverrides,
        },
        () =>
          h(DcConfigProvider, { locale: 'zh-CN', theme: config.isDark ? 'dark' : 'light' }, () => [
            h(NGlobalStyle, undefined),
            h(NLoadingBarProvider, undefined, () =>
              h(NDialogProvider, undefined, () =>
                h(NMessageProvider, { max: 5 }, () => h(AppSetup)),
              ),
            ),
          ]),
      )
  }),
)
app.provide(uiTranslationKey, pluginContext.translateUi)
app.provide(tempKey, pluginContext.temp)
app.provide(fullscreenKey, pluginContext.fullscreen)
app.provide(modelViewKey, {
  remote: pluginContext.remote,
  authorIcon: (plugin, iconId) => pluginContext.content.entries.get(plugin)?.authorIcons?.[iconId],
})
app.provide(environmentKey, pluginContext.environments)
app.use(vaporInteropPlugin)
app.use(DataLoaderPlugin, { router })
app.use(pinia)
app.use(PiniaColada)
app.use(i18n)
app.use(router)
const meta = document.createElement('meta')
meta.name = 'naive-ui-style'
app.mount('#app')
document.head.appendChild(meta)
appLogger.info('frontend application mounted')
window.addEventListener('beforeunload', () => void disposeAppPluginHost())
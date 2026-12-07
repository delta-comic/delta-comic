<script setup lang="ts">
import { logger } from '@delta-comic/platform/logger'
import {
  NScrollbar,
  NAlert,
  NEmpty,
  NButton,
  NCard,
  NDropdown,
  NIcon,
  NModal,
  NInput,
} from 'naive-ui'
import type { DropdownOption } from 'naive-ui'
import semver from 'semver'
import { computed, shallowReactive, shallowRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

import { Icons } from '@/components/icons'
import PluginIcon from '@/components/plugin/PluginIcon.vue'
import { usePluginInstall } from '@/features/pluginInstall/usePluginInstall'
import { translateText } from '@/i18n/index'
import { isTauriRuntime, openPluginDirectory } from '@/native/platform'
import {
  setPluginConfig,
  pluginFiberStates,
  reconnectDevPlugin,
  setPluginEnabled,
  uninstallPlugin,
  updatePluginById,
  type PluginInstallation,
  usePluginStore,
} from '@/plugin'
import { pluginContext } from '@/plugin/context'

const pluginListLogger = logger.scoped('app:plugin-list')

const updating = shallowReactive(new Set<string>())
const { t } = useI18n()
const { runPluginInstall } = usePluginInstall()
const router = useRouter()
const openMarketplace = () => router.force.replace({ name: '/main/plugin/shop' })
type ManagedPlugin = {
  enable: boolean
  config: PluginInstallation['config']
  meta: Pick<
    NonNullable<PluginInstallation['manifest']>,
    'name' | 'version' | 'icon' | 'description'
  >
  origin: PluginInstallation['origin']
  pluginId: string
}
const updatePlugin = async (plugin: ManagedPlugin) => {
  if (updating.has(plugin.pluginId)) throw new Error(t('plugin.list.feedback.alreadyUpdating'))
  updating.add(plugin.pluginId)
  pluginListLogger.info('plugin update started', { plugin: plugin.pluginId })
  try {
    await runPluginInstall(
      t('plugin.progress.updateTitle', { plugin: translateText(plugin.meta.name) }),
      options => updatePluginById(plugin.pluginId, options),
    )
    pluginListLogger.info('plugin update completed', { plugin: plugin.pluginId })
  } catch (error) {
    pluginListLogger.error('plugin update failed', { plugin: plugin.pluginId }, error)
    throw error
  } finally {
    updating.delete(plugin.pluginId)
  }
}

const getCardClass = (plugin: ManagedPlugin) => {
  if (!plugin.enable)
    return 'bg-(--nui-icon-color-disabled)/20! border-(--nui-icon-color-pressed)/20!'
  return 'border-(--nui-primary-color)/20! bg-(--nui-primary-color-hover)/10!'
}

const pluginStore = usePluginStore()
const plugins = computed<ManagedPlugin[]>(() =>
  [...pluginStore.installations].map(([pluginId, candidate]) => ({
    enable: candidate.enabled,
    config: candidate.config,
    meta: candidate.manifest ?? { name: candidate.displayName ?? 'plugin.unnamed', version: '' },
    origin: candidate.origin,
    pluginId,
  })),
)
const isBuiltIn = (plugin: ManagedPlugin) => plugin.origin === 'builtin'
const canOpenLocally = (plugin: ManagedPlugin) => isTauriRuntime() && !isBuiltIn(plugin)
const isDevServerPlugin = (plugin: ManagedPlugin) =>
  pluginStore.installations.get(plugin.pluginId)?.loaderId === 'dev-server'
const editing = shallowRef<ManagedPlugin>()
const configText = shallowRef('')
const saveConfig = async () => {
  if (!editing.value) return
  try {
    const value: unknown = JSON.parse(configText.value)
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      throw new Error(t('plugin.list.configObject'))
    }
    await setPluginConfig(editing.value.pluginId, Object.fromEntries(Object.entries(value)))
    editing.value = undefined
  } catch (error) {
    pluginContext.feedback.message.error(error instanceof Error ? error.message : String(error))
  }
}
const fiberState = (id: string) =>
  Object.entries(pluginFiberStates).find(
    ([, state]) => state === (pluginStore.statuses.get(id)?.state ?? pluginFiberStates.DISPOSED),
  )?.[0]
const actionsFor = (plugin: ManagedPlugin): DropdownOption[] => {
  const actions: DropdownOption[] = !isBuiltIn(plugin)
    ? [
        {
          key: 'toggle',
          label: plugin.enable ? t('plugin.list.actions.disable') : t('plugin.list.actions.enable'),
        },
      ]
    : []
  if (isBuiltIn(plugin)) return actions
  if (!pluginStore.fibers.has(plugin.pluginId) && plugin.enable) {
    actions.unshift({ key: 'activate', label: t('plugin.list.actions.enable') })
  }
  const installedActions: DropdownOption[] = [
    { key: 'config', label: t('plugin.menu.config') },
    { key: 'remove', label: t('common.actions.delete') },
  ]
  if (
    isDevServerPlugin(plugin) &&
    pluginStore.statuses.get(plugin.pluginId)?.state === pluginFiberStates.FAILED
  ) {
    installedActions.unshift({
      key: 'reconnect',
      label: t('plugin.list.actions.reconnectDevServer', {
        source: pluginStore.installations.get(plugin.pluginId)?.installInput,
      }),
    })
  }
  {
    installedActions.splice(installedActions.length - 1, 0, {
      key: 'update',
      label: t('plugin.list.actions.updateFromSource'),
      disabled: updating.has(plugin.pluginId),
    })
  }
  if (canOpenLocally(plugin)) {
    installedActions.unshift({ key: 'open-local', label: t('plugin.list.actions.openLocal') })
  }
  return actions.concat(installedActions)
}

const handleAction = async (plugin: ManagedPlugin, key: string) => {
  pluginListLogger.debug('plugin action requested', { action: key, plugin: plugin.pluginId })
  try {
    switch (key) {
      case 'activate':
        await setPluginEnabled(plugin.pluginId, true)
        break
      case 'config':
        configText.value = JSON.stringify(plugin.config, null, 2)
        editing.value = plugin
        break
      case 'toggle': {
        const enabled = !plugin.enable
        const name = translateText(plugin.meta.name)
        try {
          await setPluginEnabled(plugin.pluginId, enabled)
          pluginContext.feedback.message.success(
            enabled
              ? t('plugin.list.feedback.enabled', { plugin: name })
              : t('plugin.list.feedback.disabled', { plugin: name }),
          )
        } catch (error) {
          pluginListLogger.error(
            'plugin toggle failed',
            { plugin: plugin.pluginId, enabled },
            error,
          )
          pluginContext.feedback.message.error(
            error instanceof Error ? error.message : String(error),
          )
        }
        break
      }
      case 'update':
        await updatePlugin(plugin)
        break
      case 'reconnect':
        await reconnectDevPlugin(plugin.pluginId)
        break
      case 'remove':
        await uninstallPlugin(plugin.pluginId)
        pluginListLogger.info('plugin removed', { plugin: plugin.pluginId })
        break
      case 'open-local':
        await openPluginDirectory(plugin.pluginId)
        break
    }
  } catch (error) {
    pluginContext.feedback.message.error(error instanceof Error ? error.message : String(error))
  }
}
</script>

<template>
  <NScrollbar class="size-full">
    <NAlert v-if="pluginStore.safeMode.value" type="warning" class="mb-2">
      {{ t('plugin.list.safeMode') }}
    </NAlert>
    <NEmpty
      v-if="plugins.length === 0"
      :description="t('plugin.list.empty.description')"
      class="pt-20"
    >
      <template #extra>
        <NButton type="primary" @click="openMarketplace">
          {{ t('plugin.list.empty.action') }}
        </NButton>
      </template>
    </NEmpty>
    <TransitionGroup tag="ul" name="list">
      <NCard
        v-for="plugin of plugins"
        :key="plugin.pluginId"
        header-class="pt-1! pb-0! px-3!"
        content-class="pb-1! px-3!"
        :class="[getCardClass(plugin)]"
        class="mx-auto mt-1 w-[calc(100%-6px)]! duration-100!"
      >
        <template #header>
          <div class="flex min-w-0 items-center gap-2.5">
            <PluginIcon
              :name="translateText(plugin.meta.name)"
              :plugin-id="plugin.pluginId"
              :icon="plugin.meta.icon"
              size="small"
            />
            <span class="dc-ellipsis">
              <span class="mr-0.5 font-thin italic">{{
                isBuiltIn(plugin) ? t('plugin.list.kind.builtInPrefix') : ''
              }}</span>
              {{ translateText(plugin.meta.name) }}
            </span>
          </div>
        </template>
        <template #header-extra>
          <span class="ml-2 font-light text-(--nui-text-color-3) italic">
            {{ plugin.enable ? t('plugin.list.status.enabled') : t('plugin.list.status.disabled') }}
            · {{ fiberState(plugin.pluginId) }}
          </span>
          <NDropdown
            v-if="actionsFor(plugin).length > 0"
            :options="actionsFor(plugin)"
            placement="bottom-end"
            @select="(key: string | number) => handleAction(plugin, String(key))"
          >
            <NButton circle quaternary class="ml-3!" :aria-label="t('plugin.list.actions.menu')">
              <template #icon>
                <NIcon><Icons.material.MenuRound /></NIcon>
              </template>
            </NButton>
          </NDropdown>
        </template>
        <span
          class="mr-3 font-bold text-(--nui-text-color-disabled) italic"
          v-if="plugin.meta.version"
        >
          {{ semver.valid(semver.coerce(plugin.meta.version)) }}
        </span>
        <span class="text-(--nui-text-color-3)">
          {{ translateText(plugin.meta.description ?? '') }}
        </span>
        <div
          v-if="pluginStore.statuses.get(plugin.pluginId)?.error"
          class="mb-1 text-xs text-(--nui-warning-color)"
        >
          {{ pluginStore.statuses.get(plugin.pluginId)?.source }}:
          {{ pluginStore.statuses.get(plugin.pluginId)?.error }}
        </div>
      </NCard>
    </TransitionGroup>
  </NScrollbar>
  <NModal
    :show="!!editing"
    preset="dialog"
    :title="t('plugin.menu.config')"
    :positive-text="t('common.actions.confirm')"
    @positive-click="saveConfig"
    @update:show="
      value => {
        if (!value) editing = undefined
      }
    "
  >
    <NInput v-model:value="configText" type="textarea" :autosize="{ minRows: 8, maxRows: 20 }" />
  </NModal>
</template>
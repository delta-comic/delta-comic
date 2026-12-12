import { computed, type Component } from 'vue'
import { useI18n } from 'vue-i18n'

import { Icons } from '@/components/icons'
import { pluginContext } from '@/plugin/context'

const isDesktop = __DC_APP_TARGET__ === 'desktop'

export function useNavigationItems() {
  const { t } = useI18n()
  const tab = (
    key: 'home' | 'subscribe' | 'plugin' | 'user',
    icon: Component,
    row: string,
    column: string,
  ) => ({
    key,
    icon,
    className: isDesktop ? row : column,
    label: t(`navigation.${key}`),
    to: `/main/${key}`,
  })

  return computed(() => [
    tab('home', Icons.other.HomeTab, 'row-start-2', 'col-start-1'),
    tab('subscribe', Icons.other.SubscribeTab, 'row-start-3', 'col-start-2'),
    tab('plugin', Icons.material.ShoppingBagOutlined, 'row-start-5', 'col-start-4'),
    tab('user', Icons.other.UserTab, 'row-start-6', 'col-start-5'),
    ...pluginContext.ui.navigation
      .filter(({ item }) => item.navigation)
      .map(({ item, owner }) => ({
        className: isDesktop ? 'row-start-7' : 'col-start-1',
        icon: item.icon,
        key: `${owner}:${item.path}`,
        label: item.title,
        to: item.path,
      })),
  ])
}
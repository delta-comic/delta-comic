import { computed, type Component } from 'vue'
import { useI18n } from 'vue-i18n'

import { Icons } from '@/components/icons'
import { pluginContext } from '@/plugin/context'

const isDesktop = __DC_APP_TARGET__ === 'desktop'

export function useNavigationItems() {
  const { t } = useI18n()
  return computed<
    Array<{ className: string; icon?: Component; key: string; label: string; to: string }>
  >(() => [
    {
      className: isDesktop ? 'row-start-2' : 'col-start-1',
      icon: Icons.other.HomeTab,
      key: 'home',
      label: t('navigation.home'),
      to: '/main/home',
    },
    {
      className: isDesktop ? 'row-start-3' : 'col-start-2',
      icon: Icons.other.SubscribeTab,
      key: 'subscribe',
      label: t('navigation.subscribe'),
      to: '/main/subscribe',
    },
    {
      className: isDesktop ? 'row-start-5' : 'col-start-4',
      icon: Icons.material.ShoppingBagOutlined,
      key: 'plugin',
      label: t('navigation.plugin'),
      to: '/main/plugin',
    },
    {
      className: isDesktop ? 'row-start-6' : 'col-start-5',
      icon: Icons.other.UserTab,
      key: 'user',
      label: t('navigation.user'),
      to: '/main/user',
    },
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
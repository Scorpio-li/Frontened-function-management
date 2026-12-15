/**
 * @file 职责：插件管理平台模块的对外出口：平台描述、路由、侧边栏子菜单与组件/类型再导出。
 * 依赖：./PluginHubPage、./VuePluginPage、./LibraryPluginsPage、./LibraryPluginPage、./plugins、./libraryPlugins。
 * 关键导出：pluginHubPlatform（宿主注册入口）、usePluginNavItems（Vue 插件子菜单 + 组件库插件入口）、
 *           PluginHubPage / VuePluginPage / LibraryPluginsPage / LibraryPluginPage、
 *           VUE_PLUGINS / LIBRARY_PLUGINS 与相关类型。
 * 易踩坑：
 *   1. 平台模块不进入 FeatureRegistry；路由 path 必须是宿主可直接挂载的绝对路径；
 *   2. 详情路由对 `/plugins` 的选中态无影响，故标记 hidden；`/plugins/libraries` 是真实页面，
 *      由静态项渲染，useNavItems 里再追加同名入口时必须去重，否则侧边栏会出现两条；
 *   3. 静态段 `/plugins/libraries` 必须排在动态段 `/plugins/:pluginId` 之前，避免被当作插件 id。
 */
import type { ComponentType } from 'react';

import { LibraryPluginPage } from './LibraryPluginPage';
import { LibraryPluginsPage } from './LibraryPluginsPage';
import { PluginHubPage } from './PluginHubPage';
import { VuePluginPage } from './VuePluginPage';
import { VUE_PLUGINS } from './plugins';

/** 平台模块路由：path 为宿主可直接挂载的绝对路径。 */
export interface PluginHubRoute {
  readonly path: string;
  readonly label: string;
  readonly element: ComponentType;
  /** 为 true 时不渲染为侧边栏静态项（由动态子菜单提供入口）。 */
  readonly hidden?: boolean;
}

/** 侧边栏子菜单项。 */
export interface PluginNavItem {
  readonly label: string;
  readonly to: string;
}

/** 插件管理平台模块描述，供宿主注册路由与导航。 */
export interface PluginHubPlatform {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly basePath: string;
  readonly routes: readonly PluginHubRoute[];
  /** 侧边栏动态子菜单（各 Vue 插件实例 + 组件库插件入口）。 */
  readonly useNavItems: () => readonly PluginNavItem[];
}

/** 组件库插件列表页地址。 */
const LIBRARY_PLUGINS_PATH = '/plugins/libraries';

export const pluginHubPlatform: PluginHubPlatform = {
  id: 'plugin-hub',
  name: '插件管理',
  description: '以同源 iframe 运行 Vue 插件实例与组件库示例，验证异构技术栈接入路径',
  basePath: '/plugins',
  routes: [
    { path: '/plugins', label: '插件总览', element: PluginHubPage },
    { path: LIBRARY_PLUGINS_PATH, label: '组件库插件', element: LibraryPluginsPage },
    { path: '/plugins/:pluginId', label: '插件详情', element: VuePluginPage, hidden: true },
    {
      path: `${LIBRARY_PLUGINS_PATH}/:libraryId`,
      label: '组件库插件详情',
      element: LibraryPluginPage,
      hidden: true,
    },
  ],
  useNavItems: usePluginNavItems,
};

/**
 * 侧边栏「插件管理」分组下的入口：先按注册表顺序列出 Vue 插件，再追加组件库插件。
 * 组件库插件同时是静态路由项，若已由静态项渲染则不再重复输出。
 */
export function usePluginNavItems(): readonly PluginNavItem[] {
  const items: readonly PluginNavItem[] = [
    ...VUE_PLUGINS.map((plugin) => ({
      label: plugin.name,
      to: `/plugins/${plugin.id}`,
    })),
    { label: '组件库插件', to: LIBRARY_PLUGINS_PATH },
  ];
  const staticPaths = new Set(
    pluginHubPlatform.routes.filter((route) => route.hidden !== true).map((route) => route.path),
  );
  return items.filter((item) => !staticPaths.has(item.to));
}

export { LibraryPluginPage, LibraryPluginsPage, PluginHubPage, VuePluginPage };
export {
  DOCS_LIBRARY_PLUGINS,
  LIBRARY_PLUGINS,
  RUNNABLE_LIBRARY_PLUGINS,
  getLibraryPlugin,
} from './libraryPlugins';
export type {
  LibraryPluginEntry,
  LibraryPluginKind,
  LibraryPluginView,
  LibrarySnippet,
} from './libraryPlugins';
export {
  VUE_PLUGINS,
  VUE_PLUGIN_BASE,
  VUE_PLUGIN_READY_TYPE,
  getVuePlugin,
  isVuePluginReadyMessage,
} from './plugins';
export type { VuePluginEntry, VuePluginReadyMessage, VuePluginView } from './plugins';

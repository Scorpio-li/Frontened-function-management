import { cssEffectPlatform } from '@repo/css-effect';
import { pluginHubPlatform } from '@repo/plugin-hub';
import type { ComponentType } from 'react';

/** 平台模块统一契约：与「功能管理」平级，自带绝对路由与动态子菜单。 */
export interface PlatformModuleRoute {
  readonly path: string;
  readonly label: string;
  readonly element: ComponentType;
  readonly hidden?: boolean;
}

export interface PlatformNavItem {
  readonly label: string;
  readonly to: string;
}

export interface PlatformModule {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly basePath: string;
  readonly routes: readonly PlatformModuleRoute[];
  readonly useNavItems: () => readonly PlatformNavItem[];
}

/**
 * 平台模块：与「功能管理」平级的独立模块（不属于 FeatureRegistry 的功能包）。
 * 每个模块自带路由与侧边栏动态子菜单。
 */
export const platformModules: readonly PlatformModule[] = [cssEffectPlatform, pluginHubPlatform];

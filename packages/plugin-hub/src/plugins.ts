/**
 * @file 职责：Vue 插件实例注册表与「宿主 ↔ iframe」握手消息契约。
 * 依赖：无（纯数据 + 纯函数，可直接单测）。
 * 关键导出：
 *   - VUE_PLUGINS：插件注册表，侧边栏子菜单与总览页的唯一数据源；
 *   - getVuePlugin：按 id 查找插件，未注册返回 undefined；
 *   - isVuePluginReadyMessage：校验 iframe 上报的 ready 消息（origin 由调用方校验）；
 *   - VUE_PLUGIN_BASE：静态产物基地址，组件库插件注册表复用它拼接 iframeSrc。
 * 易踩坑：iframeSrc 必须与 Vue 应用 `base: '/vue-plugins/vue-demo/'` 和 hash 路由保持一致，
 *        否则插件白屏或 404。
 */

/** Vue 插件视图：对应 Vue 应用 hash 路由的 path 片段。 */
export type VuePluginView = 'counter' | 'todo' | 'progress';

/** iframe 上报给宿主的就绪消息类型。 */
export const VUE_PLUGIN_READY_TYPE = 'ffm:vue-plugin-ready';

/** 插件静态产物基地址：由宿主同源托管，开发态经 Vite 代理转发。组件库插件实例同样复用此基地址。 */
export const VUE_PLUGIN_BASE = '/vue-plugins/vue-demo/';

/** 单个 Vue 插件实例的元数据。 */
export interface VuePluginEntry {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly version: string;
  /** 详情页 iframe 加载的 Vue 路由视图。 */
  readonly view: VuePluginView;
  readonly tags: readonly string[];
  /** 同源 iframe 地址：`/vue-plugins/vue-demo/#/<view>`。 */
  readonly iframeSrc: string;
}

/** 插件挂载完成后上报的 ready 消息。 */
export interface VuePluginReadyMessage {
  readonly type: typeof VUE_PLUGIN_READY_TYPE;
  readonly pluginId: string;
}

function toIframeSrc(view: VuePluginView): string {
  return `${VUE_PLUGIN_BASE}#/${view}`;
}

/** 已注册的 Vue 插件实例，顺序即侧边栏与总览页的展示顺序。 */
export const VUE_PLUGINS: readonly VuePluginEntry[] = [
  {
    id: 'vue-counter',
    name: 'Vue 响应式计数器',
    description: '演示 Vue 3 ref / computed / watch 的响应式数据流，计数变化实时派生统计值。',
    version: '0.1.0',
    view: 'counter',
    tags: ['Vue 3', 'Composition API'],
    iframeSrc: toIframeSrc('counter'),
  },
  {
    id: 'vue-todo',
    name: 'Vue 待办清单',
    description: '演示 v-model 与列表渲染，待办数据写入 localStorage，刷新页面后仍然保留。',
    version: '0.1.0',
    view: 'todo',
    tags: ['Vue 3', 'localStorage'],
    iframeSrc: toIframeSrc('todo'),
  },
  {
    id: 'vue-progress',
    name: 'Vue 数据看板',
    description: '演示纯 CSS / SVG 柱状图与响应式数据联动，切换数据集时图表同步重绘。',
    version: '0.1.0',
    view: 'progress',
    tags: ['Vue 3', 'SVG'],
    iframeSrc: toIframeSrc('progress'),
  },
];

/** 按 id 查找插件；未注册时返回 undefined。 */
export function getVuePlugin(id: string): VuePluginEntry | undefined {
  return VUE_PLUGINS.find((plugin) => plugin.id === id);
}

/**
 * 校验 iframe 上报的 ready 消息：类型与 pluginId 都必须匹配。
 * 注意：调用方必须先校验 `event.origin === window.location.origin`。
 */
export function isVuePluginReadyMessage(data: unknown, pluginId: string): boolean {
  if (typeof data !== 'object' || data === null) return false;
  const message = data as { type?: unknown; pluginId?: unknown };
  return message.type === VUE_PLUGIN_READY_TYPE && message.pluginId === pluginId;
}
